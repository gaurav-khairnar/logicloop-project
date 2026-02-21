import React from "react";
import {
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Hourglass,
  MemoryStick,
  Clock
} from "lucide-react";

const PANEL_TABS = [
  { key: "testcase", label: "Testcase" },
  { key: "test-result", label: "Test Result" },
  { key: "source", label: "Source" }
];

// ─── Verdict metadata ──────────────────────────────────────────────────────────
function getVerdictMeta(verdict) {
  switch (verdict) {
    case "AC":
      return {
        icon: <CheckCircle2 size={16} />,
        title: "Accepted",
        description: "All test cases passed.",
        className: "ac"
      };
    case "WA":
      return {
        icon: <XCircle size={16} />,
        title: "Wrong Answer",
        description: "Output did not match expected result for at least one test case.",
        className: "wa"
      };
    case "RE":
      return {
        icon: <AlertTriangle size={16} />,
        title: "Runtime Error",
        description: "Execution failed before completing all test cases.",
        className: "re"
      };
    case "TLE":
      return {
        icon: <Hourglass size={16} />,
        title: "Time Limit Exceeded",
        description: "Execution time exceeded the problem's time limit.",
        className: "tle"
      };
    case "MLE":
      return {
        icon: <MemoryStick size={16} />,
        title: "Memory Limit Exceeded",
        description: "Memory usage exceeded the problem's memory limit.",
        className: "mle"
      };
    case "SYSTEM_BUSY":
      return {
        icon: <Clock size={16} />,
        title: "System Busy",
        description: "The execution service is temporarily busy. Please retry in a moment.",
        className: "system-busy"
      };
    case "SYSTEM_ERROR":
      return {
        icon: <AlertTriangle size={16} />,
        title: "System Error",
        description: "The execution service encountered an error. Please retry.",
        className: "re"
      };
    default:
      return {
        icon: <Hourglass size={16} />,
        title: "Awaiting Result",
        description: "Run or submit code to view results.",
        className: "pending"
      };
  }
}

// ─── Performance section ───────────────────────────────────────────────────────
function PerformanceSection({ performance }) {
  if (!performance) return null;

  const {
    executionMs,
    peakMemKb,
    timeLimitMs,
    memLimitKb,
    timeComplexity,
    spaceComplexity
  } = performance;

  return (
    <div className="performance-section">
      <h5 className="performance-title">Performance</h5>
      <div className="performance-grid">
        <div className="performance-item">
          <span className="perf-label">Runtime</span>
          <strong className="perf-value">
            {executionMs != null ? `${executionMs} ms` : "N/A"}
          </strong>
          <span className="perf-limit">
            {timeLimitMs != null ? `/ ${timeLimitMs} ms limit` : ""}
          </span>
        </div>
        <div className="performance-item">
          <span className="perf-label">Memory</span>
          <strong className="perf-value">
            {peakMemKb > 0 ? `${peakMemKb} KB` : "N/A"}
          </strong>
          <span className="perf-limit">
            {memLimitKb != null ? `/ ${Math.round(memLimitKb / 1024)} MB limit` : ""}
          </span>
        </div>
        {timeComplexity && (
          <div className="performance-item">
            <span className="perf-label">Time Complexity</span>
            <strong className="perf-value">{timeComplexity}</strong>
          </div>
        )}
        {spaceComplexity && (
          <div className="performance-item">
            <span className="perf-label">Space Complexity</span>
            <strong className="perf-value">{spaceComplexity}</strong>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Main component ────────────────────────────────────────────────────────────
const ExecutionPanel = ({
  visible,
  collapsed,
  activeTab,
  onTabChange,
  onToggleCollapse,
  testInput,
  onTestInputChange,
  verdictView,
  sourceCode,
  status
}) => {
  if (!visible) return null;

  const verdict = verdictView?.verdict || "PENDING";
  const verdictMeta = getVerdictMeta(verdict);
  const isBusy = status === "RUNNING" || status === "SUBMITTING";

  return (
    <section className="execution-panel" aria-label="Execution output panel">
      <header className="execution-header">
        <div className="execution-tabs" role="tablist" aria-label="Execution tabs">
          {PANEL_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              className={`execution-tab ${activeTab === tab.key ? "active" : ""}`}
              aria-selected={activeTab === tab.key}
              onClick={() => onTabChange(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          className="execution-collapse-btn"
          onClick={onToggleCollapse}
          aria-expanded={!collapsed}
        >
          {collapsed ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          {collapsed ? "Expand" : "Collapse"}
        </button>
      </header>

      {!collapsed && (
        <div className="execution-body">

          {/* ── Testcase tab ─────────────────────────────────────────────── */}
          {activeTab === "testcase" && (
            <div className="execution-section">
              <label htmlFor="testcase-input" className="execution-label">
                Custom Input
              </label>
              <textarea
                id="testcase-input"
                className="execution-textarea"
                value={testInput}
                onChange={(event) => onTestInputChange(event.target.value)}
              />
              <p className="execution-note">
                This input is used for Run execution.
              </p>
            </div>
          )}

          {/* ── Test Result tab ───────────────────────────────────────────── */}
          {activeTab === "test-result" && (
            <div className="execution-section">
              <p className="execution-status">
                State: <strong>{status}</strong>
              </p>

              {/* Verdict banner */}
              <div className={`verdict-banner ${verdictMeta.className}`}>
                <div className="verdict-banner-header">
                  {verdictMeta.icon}
                  <strong>{verdictMeta.title}</strong>
                </div>
                <p>
                  {isBusy
                    ? "Execution in progress..."
                    : verdictView?.explanation || verdictMeta.description}
                </p>
              </div>

              {/* Summary stats */}
              <div className="verdict-details">
                <p>
                  <span>Passed</span>
                  <strong>
                    {verdictView?.passed ?? 0}/{verdictView?.total ?? 0}
                  </strong>
                </p>
                <p>
                  <span>Failed Case</span>
                  <strong>{verdictView?.failedCase || "N/A"}</strong>
                </p>
              </div>

              {/* RE error output */}
              {verdict === "RE" && verdictView?.error && (
                <pre className="execution-pre error-output">{verdictView.error}</pre>
              )}

              {/* RUN case breakdown — Input / Actual / Status only.
                  Expected is intentionally omitted: the judge never reveals expected output. */}
              {verdictView?.source === "RUN" && verdictView?.cases?.length > 0 && (
                <div className="run-breakdown">
                  <h5>Run Case Breakdown</h5>
                  <table className="run-breakdown-table">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Input</th>
                        <th>Actual Output</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {verdictView.cases.map((c) => (
                        <tr key={c.case}>
                          <td>#{c.case}</td>
                          <td><pre>{c.input}</pre></td>
                          <td>
                            <pre>
                              {c.error
                                ? `(${c.verdict || "RE"}: ${c.error.slice(0, 200)})`
                                : c.actual}
                            </pre>
                          </td>
                          <td>
                            <span className={`run-case-status ${c.passed ? "pass" : "fail"}`}>
                              {c.verdict || (c.passed ? "AC" : "WA")}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Performance metrics — orthogonal to verdict */}
              <PerformanceSection performance={verdictView?.performance} />
            </div>
          )}

          {/* ── Source tab ────────────────────────────────────────────────── */}
          {activeTab === "source" && (
            <div className="execution-section">
              <pre className="execution-pre">{sourceCode}</pre>
            </div>
          )}

        </div>
      )}
    </section>
  );
};

export default ExecutionPanel;
