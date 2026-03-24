import React, { useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import Editor from "@monaco-editor/react";
import KnowledgeTabsPanel from "../components/solver/KnowledgeTabsPanel";
import SolverToolbar from "../components/solver/SolverToolbar";
import ExecutionPanel from "../components/solver/ExecutionPanel";
import "./ProblemWorkspace.css";
import { useAuth } from "../context/AuthContext";
import {
  clearSolverDraftForProblem,
  readProgressMap, 
  readSolverDraft,
  writeProgressMap,
  writeSolverDraft
} from "../utils/persistence";
import { pushSolutionToGitHub } from "../services/githubService";

const DEFAULT_CODE_TEMPLATES = {
  java: `public class Main {
    public static void main(String[] args) {
        // Write your solution
    }
}`,
  cpp: `#include <bits/stdc++.h>
using namespace std;

int main() {
    // Write your solution
    return 0;
}`,
  python: `def solve():
    # Write your solution
    pass

if __name__ == "__main__":
    solve()
`
};

const FALLBACK_PROBLEM = {
  title: "Practice Workspace Problem",
  difficulty: "Medium",
  statement:
    "Given an array of integers, return the count of unique values. This placeholder keeps the workspace functional while backend integrations evolve.",
  inputFormat: "A list of integers.",
  outputFormat: "A single integer representing the unique count.",
  examples: [
    {
      input: "nums = [1, 1, 2, 2, 3]",
      output: "3",
      explanation: "Unique values are 1, 2, and 3."
    }
  ],
  constraints: ["1 <= nums.length <= 10^5", "-10^9 <= nums[i] <= 10^9"],
  starterCode: DEFAULT_CODE_TEMPLATES
};

const SOLVER_STATE = {
  IDLE: "IDLE",
  RUNNING: "RUNNING",
  SUBMITTING: "SUBMITTING",
  RESULT: "RESULT",
  ERROR: "ERROR"
};

const PENDING_VERDICT = {
  source: "NONE",
  verdict: "PENDING",
  explanation: "Run or submit code to view results.",
  passed: 0,
  total: 0,
  failedCase: null,
  error: "",
  performance: null
};

// normalizeText DELETED — frontend must never normalize output for comparison.
// All normalization happens in judgeRoutes.js normalize() — one place, one function.
const sanitizeError = (message) =>
  (message || "Execution failed")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/[A-Z]:\\[^\s]+/g, "")
    .slice(0, 800);

const ProblemPage = () => {
  const { id } = useParams();
  const { profile, token, updateStreak } = useAuth();
  const [problemState, setProblemState] = useState({
    status: "loading",
    problem: null
  });

  const [activeKnowledgeTab, setActiveKnowledgeTab] = useState("description");
  const [language, setLanguage] = useState("java");
  const [codeByLanguage, setCodeByLanguage] = useState(DEFAULT_CODE_TEMPLATES);

  const [solverStatus, setSolverStatus] = useState(SOLVER_STATE.IDLE);
  const [saveLabel, setSaveLabel] = useState("Saved");
  const [reaction, setReaction] = useState("none");
  const [isStarred, setIsStarred] = useState(false);

  const [isExecutionVisible, setIsExecutionVisible] = useState(false);
  const [activeExecutionTab, setActiveExecutionTab] = useState("testcase");
  const [testInput, setTestInput] = useState("5\n1 1 2 2 3");
  const [verdictView, setVerdictView] = useState(PENDING_VERDICT);
  const [isSubmitUnlocked, setIsSubmitUnlocked] = useState(false);
  // runCaseBreakdown DELETED — per-case data now comes from backend response cases[]

  // GitHub push state: 'idle' | 'pushing' | 'success' | 'error' | 'needs_connect'
  const [githubPush, setGithubPush] = useState({ state: "idle", message: "", url: null });

  const tabContentRef = useRef(null);
  const scrollPositionsRef = useRef({});
  const requestSequenceRef = useRef(0);
  const draftSaveTimeoutRef = useRef(null);
  const isPageActiveRef = useRef(true);

  useEffect(() => {
    isPageActiveRef.current = true;
    return () => {
      isPageActiveRef.current = false;
    };
  }, []);

  useEffect(() => {
    setProblemState({ status: "loading", problem: null });

    fetch(`http://localhost:5000/api/problems/${id}`)
      .then((res) => {
        if (!res.ok) throw new Error("Problem fetch failed");
        return res.json();
      })
      .then((problem) => {
        const starterCode = { ...DEFAULT_CODE_TEMPLATES, ...(problem.starterCode || {}) };
        const draft = readSolverDraft(profile, id);
        const draftCodes = draft.codeByLanguage || {};

        // Draft code is scoped by profile + problem to prevent cross-user leakage.
        setCodeByLanguage({ ...starterCode, ...draftCodes });
        setLanguage(draft.language || "java");
        setTestInput(draft.testInput || "5\n1 1 2 2 3");
        setProblemState({ status: "ready", problem: { ...problem, starterCode } });
      })
      .catch(() => {
        const fallback = { ...FALLBACK_PROBLEM, title: `Problem ${id}` };
        const draft = readSolverDraft(profile, id);
        setCodeByLanguage({ ...fallback.starterCode, ...(draft.codeByLanguage || {}) });
        setLanguage(draft.language || "java");
        setTestInput(draft.testInput || "5\n1 1 2 2 3");
        setProblemState({ status: "ready", problem: fallback });
      });
  }, [id, profile]);

  useEffect(() => {
    if (!tabContentRef.current) return;
    tabContentRef.current.scrollTop = scrollPositionsRef.current[activeKnowledgeTab] || 0;
  }, [activeKnowledgeTab]);

  useEffect(() => {
    if (problemState.status !== "ready") return;
    if (draftSaveTimeoutRef.current) window.clearTimeout(draftSaveTimeoutRef.current);
    draftSaveTimeoutRef.current = window.setTimeout(() => {
      // Persist only workspace draft state; verdicts remain volatile per session.
      writeSolverDraft(profile, id, {
        language,
        codeByLanguage,
        testInput
      });
      setSaveLabel((prev) => (prev === "Saving..." ? "Saved" : prev));
    }, 180);
    return () => {
      if (draftSaveTimeoutRef.current) window.clearTimeout(draftSaveTimeoutRef.current);
    };
  }, [profile, id, language, codeByLanguage, testInput, problemState.status]);

  useEffect(() => {
    const beforeUnload = (event) => {
      if (solverStatus === SOLVER_STATE.SUBMITTING) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", beforeUnload);
    return () => window.removeEventListener("beforeunload", beforeUnload);
  }, [solverStatus]);

  const problem = problemState.problem || FALLBACK_PROBLEM;
  const currentCode = codeByLanguage[language] || "";
  const performanceSummary = verdictView?.performance;

  useEffect(() => {
    // Any code/language/problem change requires a fresh successful full run before submit.
    setIsSubmitUnlocked(false);
  }, [currentCode, language, id]);

  const handleKnowledgeTabChange = (nextTab) => {
    if (tabContentRef.current) {
      scrollPositionsRef.current[activeKnowledgeTab] = tabContentRef.current.scrollTop;
    }
    setActiveKnowledgeTab(nextTab);
  };

  const handleLanguageChange = (nextLanguage) => {
    setLanguage(nextLanguage);
  };

  const handleCodeChange = (value) => {
    if (solverStatus === SOLVER_STATE.SUBMITTING) return;
    const safeValue = value || "";
    setCodeByLanguage((prev) => ({ ...prev, [language]: safeValue }));
    setSaveLabel("Unsaved changes");
  };

  const handleResetCode = () => {
    setCodeByLanguage((prev) => ({
      ...prev,
      [language]: problem.starterCode?.[language] || DEFAULT_CODE_TEMPLATES[language]
    }));
    setSaveLabel("Saved");
  };

  const handleFormatPlaceholder = () => {
    // Placeholder: wire to formatter service per language when backend tooling is ready.
    setSaveLabel("Format tool coming soon");
  };

  // ─── Single Execution Handler ──────────────────────────────────────────────
  // This is the ONLY function that triggers code execution.
  // mode = "RUN"    → calls /api/judge/execute with mode:"RUN"
  //                   backend executes isVisible test cases only
  //                   returns { verdict, passed, total, cases: [{input, actual, passed}] }
  // mode = "SUBMIT" → calls /api/judge/execute with mode:"SUBMIT"
  //                   backend executes ALL test cases
  //                   returns { verdict, passed, total }
  // Frontend NEVER computes verdicts. It only renders what the backend returns.
  const handleExecute = async (action) => {
    if (solverStatus === SOLVER_STATE.RUNNING || solverStatus === SOLVER_STATE.SUBMITTING) {
      return;
    }
    if (action === "SUBMIT" && !isSubmitUnlocked) {
      return;
    }

    // RUN now performs full-judge evaluation so user sees final status before submit.
    const mode = action === "RUN" ? "SUBMIT" : "SUBMIT";
    const source = action;
    const requestId = requestSequenceRef.current + 1;
    requestSequenceRef.current = requestId;

    setIsExecutionVisible(true);
    setActiveExecutionTab("test-result");
    setSolverStatus(action === "RUN" ? SOLVER_STATE.RUNNING : SOLVER_STATE.SUBMITTING);
    setSaveLabel("Saving...");
    setVerdictView({
      ...PENDING_VERDICT,
      source,
      explanation: action === "RUN"
        ? "Running full evaluation on all test cases..."
        : "Submitting with full re-check on all test cases..."
    });

    try {
      // ── One fetch. One endpoint. One verdict authority. ──────────────────────
      const response = await fetch("http://localhost:5000/api/judge/execute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          problemId: problem._id || id,
          code: currentCode,
          language,
          mode
        })
      });
      const result = await response.json();
      if (!response.ok) {
        // HTTP 503: infrastructure failure (SYSTEM_BUSY or SYSTEM_ERROR).
        // These are NOT user code errors — never show as WA/RE.
        if (response.status === 503) {
          const verdict503 = result.verdict || "SYSTEM_BUSY";
          setVerdictView({
            source,
            verdict: verdict503,
            explanation: result.error || "The execution service is temporarily unavailable. Please retry.",
            passed: 0,
            total: 0,
            failedCase: null,
            cases: [],
            error: "",
            performance: null
          });
          if (action === "RUN") setIsSubmitUnlocked(false);
          setSolverStatus(SOLVER_STATE.RESULT);
          setSaveLabel("Saved");
          return;
        }
        throw new Error(result.message || result.error || "Execution failed");
      }
      if (!isPageActiveRef.current || requestSequenceRef.current !== requestId) return;

      // ── Render backend verdict — no local computation ─────────────────────────
      // Frontend NEVER computes verdicts. It only renders what the backend returns.
      const explanationMap = {
        AC: action === "RUN" ? "All test cases passed. Submit is now enabled." : "Submission accepted on all test cases.",
        WA: action === "RUN" ? "Wrong answer on at least one test case." : "Wrong answer on judge test cases.",
        RE: "Runtime or compilation error.",
        TLE: "Execution time exceeded the problem's time limit.",
        MLE: "Memory usage exceeded the problem's memory limit.",
        SYSTEM_BUSY: "The execution service is temporarily busy. Please retry in a moment.",
        SYSTEM_ERROR: "The execution service encountered an error. Please retry."
      };
      setVerdictView({
        source,
        verdict: result.verdict || "RE",
        explanation: explanationMap[result.verdict] || "Unexpected verdict.",
        passed: result.passed ?? 0,
        total: result.total ?? 0,
        failedCase: result.failedCase ?? null,
        // Full evaluation uses SUBMIT backend mode, so no per-case hidden details are exposed.
        cases: [],
        error: result.verdict === "RE" ? sanitizeError(result.error) : "",
        // Performance metrics from Layer 5 (orthogonal to verdict)
        performance: result.performance || null
      });
      if (action === "RUN") {
        setIsSubmitUnlocked(result.verdict === "AC");
      }
      setSolverStatus(SOLVER_STATE.RESULT);
      setSaveLabel("Saved");

      if (action === "SUBMIT" && result.verdict === "AC" && problem._id) {
        try {
          const progress = readProgressMap(profile);
          progress[problem._id] = "Solved";
          writeProgressMap(profile, progress);
          clearSolverDraftForProblem(profile, problem._id);
          setGithubPush({ state: "idle", message: "", url: null });

          // 🔥 Real-time Streak Update
          if (token) {
            fetch("http://localhost:5000/api/user/profile", {
              headers: { Authorization: `Bearer ${token}` }
            })
              .then(res => res.json())
              .then(data => {
                if (data && data.streak) {
                  updateStreak(data.streak.current, true);
                }
              })
              .catch(err => console.error("Could not sync profile streak data after submission:", err));
          }
        } catch {
          // Ignore local progress persistence errors.
        }
      }
    } catch (error) {
      if (!isPageActiveRef.current || requestSequenceRef.current !== requestId) return;
      setSolverStatus(SOLVER_STATE.ERROR);
      setSaveLabel("Save failed");
      setVerdictView({
        source,
        verdict: "RE",
        explanation: "Request failed before judge completed.",
        passed: 0,
        total: 0,
        failedCase: null,
        cases: [],
        error: sanitizeError(error.message),
        performance: null
      });
      if (action === "RUN") setIsSubmitUnlocked(false);
    }
  };



  const handlePushToGitHub = async () => {
    if (githubPush.state === "pushing") return;
    setGithubPush({ state: "pushing", message: "Pushing to GitHub...", url: null });
    try {
      const result = await pushSolutionToGitHub(token, {
        problemTitle: problem.title,
        problemId: problem._id || id,
        language,
        code: currentCode,
      });
      setGithubPush({
        state: "success",
        message: result.message || "Pushed to GitHub!",
        url: result.fileUrl || result.repo || null,
      });
    } catch (err) {
      const needsConnect = err.data?.needsConnect;
      setGithubPush({
        state: needsConnect ? "needs_connect" : "error",
        message: err.message || "Failed to push to GitHub",
        url: null,
      });
    }
  };

  const knowledgeTabs = useMemo(
    () => [
      {
        key: "description",
        label: "Description",
        content: (
          <div className="knowledge-block">
            <h3>Statement</h3>
            <p>{problem.statement}</p>
            <h3>Input / Output</h3>
            <p>
              <strong>Input:</strong> {problem.inputFormat || "Not specified"}
            </p>
            <p>
              <strong>Output:</strong> {problem.outputFormat || "Not specified"}
            </p>
            <h3>Examples</h3>
            {(problem.examples || []).map((example, index) => (
              <pre key={`${example.input}-${index}`} className="knowledge-example">
                {`Input: ${example.input || "N/A"}
Output: ${example.output || "N/A"}
${example.explanation ? `Explanation: ${example.explanation}` : ""}`}
              </pre>
            ))}
            <h3>Constraints</h3>
            <ul className="knowledge-list">
              {(problem.constraints || []).map((constraint, index) => (
                <li key={`${constraint}-${index}`}>{constraint}</li>
              ))}
            </ul>
          </div>
        )
      },
      {
        key: "editorial",
        label: "Editorial",
        content: (
          <div className="knowledge-block">
            <h3>Editorial Placeholder</h3>
            <p>
              Add multi-step strategy notes, complexity tradeoffs, and pattern guidance from
              backend content later.
            </p>
          </div>
        )
      },
      {
        key: "solutions",
        label: "Solutions",
        content: (
          <div className="knowledge-block">
            <h3>Solutions Placeholder</h3>
            <p>
              Reserved for community and official solutions per language with voting and sorting.
            </p>
          </div>
        )
      },
      {
        key: "submissions",
        label: "Submissions",
        content: (
          <div className="knowledge-block">
            <h3>Submissions Placeholder</h3>
            <p>
              Future integration: show attempt history, verdict timeline, and runtime distribution.
            </p>
          </div>
        )
      },
      {
        key: "discussion",
        label: "Discussion",
        content: (
          <div className="knowledge-block">
            <h3>Discussion Placeholder</h3>
            <p>
              Future integration: problem-specific comments, threads, and moderation actions.
            </p>
          </div>
        )
      }
    ],
    [problem]
  );

  if (problemState.status === "loading") {
    return <div className="solver-loading">Loading solver workspace...</div>;
  }

  const isRunDisabled =
    solverStatus === SOLVER_STATE.RUNNING || solverStatus === SOLVER_STATE.SUBMITTING;
  const isSubmitDisabled =
    solverStatus === SOLVER_STATE.SUBMITTING ||
    solverStatus === SOLVER_STATE.RUNNING ||
    !isSubmitUnlocked;

  return (
    <div className="solver-page">
      <div className="solver-layout">
        <KnowledgeTabsPanel
          title={problem.title}
          difficulty={problem.difficulty || "Medium"}
          tabs={knowledgeTabs}
          activeTabKey={activeKnowledgeTab}
          onTabChange={handleKnowledgeTabChange}
          contentRef={tabContentRef}
        />

        <section className="editor-panel">
          <SolverToolbar
            status={solverStatus}
            saveLabel={saveLabel}
            reaction={reaction}
            isStarred={isStarred}
            isRunDisabled={isRunDisabled}
            isSubmitDisabled={isSubmitDisabled}
            onRun={() => handleExecute("RUN")}
            onSubmit={() => handleExecute("SUBMIT")}
            onReactionChange={setReaction}
            onStarToggle={() => setIsStarred((prev) => !prev)}
          />

          <div className="editor-controls">
            <label htmlFor="language-select">Language</label>
            <select
              id="language-select"
              value={language}
              onChange={(event) => handleLanguageChange(event.target.value)}
            >
              <option value="java">Java</option>
              <option value="cpp">C++</option>
              <option value="python">Python</option>
            </select>
            <button type="button" onClick={handleResetCode}>
              Reset
            </button>
            <button type="button" onClick={handleFormatPlaceholder}>
              Format
            </button>
          </div>

          <div className="editor-shell">
            <Editor
              height="100%"
              theme="vs-dark"
              language={language}
              value={currentCode}
              onChange={handleCodeChange}
              options={{
                fontSize: 14,
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                automaticLayout: true,
                readOnly: solverStatus === SOLVER_STATE.SUBMITTING
              }}
            />
          </div>

          <ExecutionPanel
            visible={isExecutionVisible}
            activeTab={activeExecutionTab}
            onTabChange={setActiveExecutionTab}
            testInput={testInput}
            onTestInputChange={setTestInput}
            verdictView={verdictView}
            sourceCode={currentCode}
            status={solverStatus}
          />

          {performanceSummary && (
            <div className="solver-performance-summary">
              <p><strong>Verdict:</strong> {verdictView.verdict || "N/A"}</p>
              <p><strong>Runtime:</strong> {performanceSummary.executionMs ?? "N/A"} ms</p>
              <p><strong>Memory:</strong> {performanceSummary.peakMemKb ?? "N/A"} KB</p>
              <p><strong>Time Limit:</strong> {performanceSummary.timeLimitMs ?? "N/A"} ms</p>
              <p><strong>Memory Limit:</strong> {performanceSummary.memLimitKb ?? "N/A"} KB</p>
              <p><strong>Theoretical Time:</strong> {performanceSummary.timeComplexity || "N/A"}</p>
              <p><strong>Theoretical Space:</strong> {performanceSummary.spaceComplexity || "N/A"}</p>
            </div>
          )}

          {/* Push to GitHub – shown only after a successful submit */}
          {verdictView.source === "SUBMIT" && verdictView.verdict === "AC" && (
            <div className="github-push-bar">
              {githubPush.state === "success" ? (
                <span className="github-push-bar__success">
                  ✅ {githubPush.message}
                  {githubPush.url && (
                    <a
                      href={githubPush.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="github-push-bar__link"
                    >
                      View on GitHub ↗
                    </a>
                  )}
                </span>
              ) : githubPush.state === "needs_connect" ? (
                <span className="github-push-bar__error">
                  ⚠️ Connect your GitHub account (click the GitHub icon in the navbar first)
                </span>
              ) : githubPush.state === "error" ? (
                <span className="github-push-bar__error">
                  ❌ {githubPush.message}
                  <button
                    type="button"
                    className="github-push-bar__btn"
                    onClick={handlePushToGitHub}
                  >
                    Retry
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  className="github-push-bar__btn"
                  onClick={handlePushToGitHub}
                  disabled={githubPush.state === "pushing"}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style={{ marginRight: 6 }}>
                    <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z" />
                  </svg>
                  {githubPush.state === "pushing" ? "Pushing..." : "Push to GitHub"}
                </button>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default ProblemPage;
