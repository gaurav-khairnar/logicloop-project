const express = require('express');
const router = express.Router();
const Problem = require('../models/Problem');
const User = require('../models/User');
const authMiddleware = require('../middleware/auth');

// ─── Helper: today's date string YYYY-MM-DD (UTC) ────────────────────────────
const todayStr = () => new Date().toISOString().slice(0, 10);

// ─── Helper: deterministic daily seed from date string ───────────────────────
// Converts "2026-03-22" to a numeric seed by summing char codes.
const dateSeed = (dateStr) =>
  dateStr.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);

/**
 * GET /api/streak/today
 * Returns today's streak question + user streak status.
 * Auth required.
 */
router.get('/today', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.userId).select(
      'streakCount lastSolvedDate bestStreak'
    );
    if (!user) return res.status(404).json({ message: 'User not found' });

    // Fetch all problem IDs + basic info (no huge executionSpec blobs)
    const problems = await Problem.find({}, '_id title difficulty').lean();
    if (!problems.length) {
      return res.status(404).json({ message: 'No problems available for streak' });
    }

    // Pick today's problem deterministically using date seed
    const today = todayStr();
    const seed = dateSeed(today);
    const idx = seed % problems.length;
    const question = problems[idx];

    const alreadySolvedToday = user.lastSolvedDate === today;

    return res.json({
      question,
      alreadySolvedToday,
      streakCount: user.streakCount,
      bestStreak: user.bestStreak
    });
  } catch (err) {
    console.error('[streakRoutes] GET /today error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
});

/**
 * POST /api/streak/solve
 * Body: { problemId }
 * Marks today's streak question as solved. Increments streak if not already done today.
 * Auth required.
 */
router.post('/solve', authMiddleware, async (req, res) => {
  const { problemId, language } = req.body;
  if (!problemId) {
    return res.status(400).json({ message: 'problemId is required' });
  }

  try {
    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const today = todayStr();

    // Guard: already solved today → idempotent, just return current state
    if (user.lastSolvedDate === today) {
      return res.json({
        streakCount: user.streakCount,
        bestStreak: user.bestStreak,
        alreadySolvedToday: true,
        message: 'Already solved today'
      });
    }

    // Verify this problem is today's streak problem
    const problems = await Problem.find({}, '_id title difficulty').lean();
    const seed = dateSeed(today);
    const todayProblem = problems[seed % problems.length];

    if (todayProblem._id.toString() !== problemId.toString()) {
      return res.status(400).json({ message: 'This is not today\'s streak problem' });
    }

    const problem = await Problem.findById(problemId, 'title difficulty').lean();
    if (!problem) return res.status(404).json({ message: 'Problem not found' });

    // ─── Streak logic ─────────────────────────────────────────────────────────
    // If last solved was yesterday → continue streak, otherwise reset to 1
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().slice(0, 10);

    if (user.lastSolvedDate === yesterdayStr) {
      user.streakCount += 1;
    } else {
      user.streakCount = 1; // reset
    }

    if (user.streakCount > user.bestStreak) {
      user.bestStreak = user.streakCount;
    }

    user.lastSolvedDate = today;
    user.totalSolved = (user.totalSolved || 0) + 1;

    // Push to solved history (avoid duplicates for same problemId on same day)
    const alreadyInHistory = user.solvedProblems.some(
      (sp) => sp.problemId.toString() === problemId.toString() &&
              sp.solvedAt.toISOString().slice(0, 10) === today
    );
    if (!alreadyInHistory) {
      user.solvedProblems.push({
        problemId,
        title: problem.title,
        difficulty: problem.difficulty,
        language: language || 'unknown',
        solvedAt: new Date()
      });
    }

    await user.save();

    return res.json({
      streakCount: user.streakCount,
      bestStreak: user.bestStreak,
      alreadySolvedToday: true,
      message: '🔥 Streak updated!'
    });
  } catch (err) {
    console.error('[streakRoutes] POST /solve error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
});

/**
 * GET /api/streak/status
 * Returns the user's current streak status without selecting today's question.
 * Auth required.
 */
router.get('/status', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.userId).select(
      'streakCount bestStreak lastSolvedDate totalSolved'
    );
    if (!user) return res.status(404).json({ message: 'User not found' });

    const today = todayStr();
    return res.json({
      streakCount: user.streakCount,
      bestStreak: user.bestStreak,
      lastSolvedDate: user.lastSolvedDate,
      totalSolved: user.totalSolved,
      alreadySolvedToday: user.lastSolvedDate === today
    });
  } catch (err) {
    console.error('[streakRoutes] GET /status error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
