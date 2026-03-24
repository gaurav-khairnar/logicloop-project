/**
 * judgeRoutes.js — Unified Execution Engine (5-Layer Architecture)
 *
 * POST /execute — the only route. Handles both RUN and SUBMIT modes.
 *
 * Layer flow per test case:
 *   1. ExecutionSpec  → validated from problem.executionSpec[language]
 *   2. ProgramGenerator → generates complete standalone source file
 *   3. ExecutionEngine  → compiles + executes via Piston (stdin ALWAYS empty)
 *   4. VerdictComparator → single normalize() + compare() call
 *   5. PerformanceReporter → surfaces time/memory (orthogonal to verdict)
 *
 * RUN mode:
 *   - Executes testCases where isVisible === true
 *   - Does NOT short-circuit on WA (collects all case results)
 *   - Returns { verdict, passed, total, cases: [{input, actual, passed}], performance }
 *   - expectedOutput is NEVER in the response
 *
 * SUBMIT mode:
 *   - Executes ALL testCases
 *   - Short-circuits immediately on first non-AC verdict
 *   - Returns { verdict, passed, total, performance }
 *   - No per-case data (protects hidden tests)
 *
 * Infrastructure failures:
 *   - SYSTEM_BUSY (429) → HTTP 503 — never reported as WA/RE
 *   - SYSTEM_ERROR      → HTTP 503 — never reported as WA/RE
 */

const express = require('express');
const Problem = require('../models/Problem');
const { generate } = require('../execution/generator/programGenerator');
const { executeWithDocker } = require('../execution/dockerRuntimeClient');
const { compare } = require('../execution/comparator/verdictComparator');
const { report } = require('../execution/performance/performanceReporter');
const { VALID_TEMPLATES } = require('../execution/spec/executionSpec.schema');

const router = express.Router();

const LANGUAGE_MAP = {
  python: { pistonLang: 'python3', specKey: 'python' },
  java: { pistonLang: 'java', specKey: 'java' },
  cpp: { pistonLang: 'cpp', specKey: 'cpp' },
  'c++': { pistonLang: 'cpp', specKey: 'cpp' }
};

function assertContract(condition, message) {
  if (!condition) {
    const err = new Error(message);
    err.code = 'EXECUTION_CONTRACT_VIOLATION';
    throw err;
  }
}

// ─── OPTIONAL AUTH MIDDLEWARE ──────────────────────────────────────────────
const jwt = require("jsonwebtoken");
const User = require('../models/User');

const optionalAuth = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    try {
      const decoded = jwt.verify(authHeader.split(" ")[1], process.env.JWT_SECRET || "secret123");
      req.userId = decoded.userId;
    } catch(err) {} // ignore invalid tokens, let user be anonymous
  }
  next();
};

async function recordSubmission(userId, problemId, verdict, language, difficulty) {
  if (!userId) return;

  try {
    const user = await User.findById(userId);
    if (!user) return;

    // 1. Unique AC constraint
    if (verdict === 'AC' && difficulty) {
      const diffKey = difficulty.toLowerCase(); // 'easy', 'medium', 'hard'
      const alreadySolved = user.submissions.some(
        s => s.problemId.toString() === problemId.toString() && s.verdict === 'AC'
      );
      if (!alreadySolved && user.solvedProblems[diffKey] !== undefined) {
        user.solvedProblems[diffKey] += 1;
      }
    }

    // 2. Add submission
    user.submissions.push({ problemId, verdict, language, createdAt: new Date() });

    // 3. Update Streak
    if (!user.streak) user.streak = { current: 0, longest: 0, lastSubmissionDate: null };
    
    const today = new Date().toISOString().slice(0, 10);
    const last = user.streak.lastSubmissionDate ? user.streak.lastSubmissionDate.toISOString().slice(0, 10) : null;

    if (today !== last) {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const y = yesterday.toISOString().slice(0, 10);

      if (last === y) {
        user.streak.current += 1;
      } else {
        user.streak.current = 1;
      }

      user.streak.lastSubmissionDate = new Date();
      user.streak.longest = Math.max(user.streak.longest, user.streak.current);
    }

    // Only save the changes
    await user.save();
  } catch (err) {
    console.error('[judgeRoutes] Failed to record submission:', err);
  }
}

// ─── EXECUTE ─────────────────────────────────────────────────────────────
router.post('/execute', optionalAuth, async (req, res) => {
  const { problemId, code, language, mode } = req.body;

  if (!problemId || !code || !language || !mode) {
    return res.status(400).json({ error: 'problemId, code, language, and mode are required' });
  }

  if (!['RUN', 'SUBMIT'].includes(mode)) {
    return res.status(400).json({ error: 'mode must be RUN or SUBMIT' });
  }

  // Require auth for submitting
  if (mode === 'SUBMIT' && !req.userId) {
    return res.status(401).json({ error: 'You must be logged in to submit code.' });
  }

  const langConfig = LANGUAGE_MAP[language.toLowerCase()];
  if (!langConfig) {
    return res.status(400).json({ error: `Unsupported language: ${language}` });
  }

  try {
    const problem = await Problem.findById(problemId);
    if (!problem) return res.status(404).json({ error: 'Problem not found' });

    const executionSpec = problem.executionSpec?.[langConfig.specKey];
    assertContract(!!executionSpec, `Missing executionSpec for language "${language}"`);
    assertContract(VALID_TEMPLATES.includes(executionSpec.templateId), `Invalid templateId for language "${language}"`);

    if (!problem.testCases?.length) {
      return res.status(400).json({ error: 'No test cases found' });
    }

    const casesToRun = mode === 'RUN' ? problem.testCases.filter(tc => tc.isVisible) : problem.testCases;

    let passed = 0;
    let totalWallMs = 0;
    let totalMemKb = 0;
    const caseResults = [];

    for (let i = 0; i < casesToRun.length; i++) {
      const tc = casesToRun[i];

      const sourceCode = generate({ executionSpec, testCase: tc, userCode: code, language: langConfig.specKey });
      const run = await executeWithDocker({ language: langConfig.pistonLang, code: sourceCode, stdin: '' });

      if (run.systemError === 'SYSTEM_BUSY') return res.status(503).json({ verdict: 'SYSTEM_BUSY' });
      if (run.systemError === 'SYSTEM_ERROR') return res.status(503).json({ verdict: 'SYSTEM_ERROR' });

      totalWallMs += run.wallMs;
      totalMemKb += run.peakMemKb;

      const result = compare({
        stdout: run.stdout,
        stderr: run.stderr,
        exitCode: run.exitCode,
        wallMs: run.wallMs,
        peakMemKb: run.peakMemKb,
        expected: tc.expectedOutput,
        timeLimitMs: problem.timeLimitMs || 5000,
        memLimitKb: problem.memLimitKb || 262144,
        deterministic: executionSpec.deterministic !== false
      });

      if (result.verdict !== 'AC') {
        if (mode === 'SUBMIT') {
          // Record failed submission for user
          await recordSubmission(req.userId, problemId, result.verdict, language, null);
          return res.json({ verdict: result.verdict, passed, total: casesToRun.length, error: result.detail });
        }
        caseResults.push({ case: i + 1, input: tc.input, actual: result.actual, passed: false, verdict: result.verdict, error: result.detail });
        continue;
      }

      passed++;
      if (mode === 'RUN') {
        caseResults.push({ case: i + 1, input: tc.input, actual: result.actual, passed: true, verdict: 'AC' });
      }
    }

    let finalVerdict = 'AC';
    let firstError = null;

    if (passed < casesToRun.length) {
      const precedence = { 'RE': 4, 'TLE': 3, 'MLE': 2, 'WA': 1, 'AC': 0 };
      for (const res of caseResults) {
        if (precedence[res.verdict] > precedence[finalVerdict]) {
          finalVerdict = res.verdict;
          firstError = res.error;
        }
      }
      if (finalVerdict === 'AC') finalVerdict = 'WA';
    }

    const performance = report({
      wallMs: totalWallMs,
      peakMemKb: totalMemKb,
      timeLimitMs: problem.timeLimitMs || 5000,
      memLimitKb: problem.memLimitKb || 262144
    });

    if (mode === 'SUBMIT') {
      await recordSubmission(req.userId, problemId, finalVerdict, language, problem.difficulty);
    }

    return res.json({
      verdict: finalVerdict,
      passed,
      total: casesToRun.length,
      cases: mode === 'RUN' ? caseResults : undefined,
      error: firstError,
      performance
    });

  } catch (err) {
    if (err.code === 'EXECUTION_CONTRACT_VIOLATION') {
      return res.status(500).json({ error: err.message });
    }

    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// ─── HEALTH ───────────────────────────────────────────────────────────────
router.get('/health', async (req, res) => {
  const { healthCheck } = require('../execution/dockerRuntimeClient');
  const health = await healthCheck();

  return health.healthy
    ? res.json({ status: 'healthy' })
    : res.status(503).json({ status: 'unhealthy', error: health.error });
});

// ─── QUEUE ROUTES ─────────────────────────────────────────────────────────
const { submitJob, getResult } = require('../controllers/judgeController');

router.post('/submit', submitJob);
router.get('/result/:jobId', getResult);

module.exports = router;