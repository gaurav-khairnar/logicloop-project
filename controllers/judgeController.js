/**
 * judgeController.js — HTTP Request Handlers for Queue-Based Execution
 *
 * submitJob  → POST /api/judge/submit
 * getResult  → GET  /api/judge/result/:jobId
 */

const { addJob, judgeQueue } = require("../queues/judgeQueue");

// Supported languages (mirrors LANGUAGE_CONFIG in dockerRuntimeClient)
const SUPPORTED_LANGUAGES = ["python", "python3", "java", "cpp"];

// ── POST /api/judge/submit ───────────────────────────────────────────────────
/**
 * Validates the request, enqueues the job, and returns the jobId immediately.
 *
 * Request body: { language, code, stdin? }
 * Response:     { jobId, status: "queued" }
 */
async function submitJob(req, res) {
  const { language, code, stdin = "" } = req.body;

  // ── Input validation ──────────────────────────────────────────────────────
  if (!language || !code) {
    return res.status(400).json({
      error: "Both 'language' and 'code' are required.",
    });
  }

  if (!SUPPORTED_LANGUAGES.includes(language.toLowerCase())) {
    return res.status(400).json({
      error: `Unsupported language: '${language}'. Supported: ${SUPPORTED_LANGUAGES.join(", ")}`,
    });
  }

  if (typeof code !== "string" || code.trim().length === 0) {
    return res.status(400).json({ error: "'code' must be a non-empty string." });
  }

  // ── Enqueue ───────────────────────────────────────────────────────────────
  try {
    const jobId = await addJob({
      language: language.toLowerCase(),
      code,
      stdin: typeof stdin === "string" ? stdin : "",
    });

    return res.status(202).json({
      jobId,
      status: "queued",
      pollUrl: `/api/judge/result/${jobId}`,
    });
  } catch (err) {
    // addJob throws { systemError: 'SYSTEM_BUSY' } when Redis is down
    if (err.systemError === "SYSTEM_BUSY") {
      return res.status(503).json({
        verdict: "SYSTEM_BUSY",
        error: "Execution queue is temporarily unavailable. Please retry shortly.",
      });
    }

    console.error("[judgeController] Unexpected error in submitJob:", err);
    return res.status(500).json({ error: "Internal server error." });
  }
}

// ── GET /api/judge/result/:jobId ─────────────────────────────────────────────
/**
 * Fetches the current state of a queued job.
 *
 * States returned:
 *   waiting   → job is in queue, not yet picked up
 *   active    → worker is currently executing the job
 *   completed → job finished; result is included
 *   failed    → job exhausted all retries; error reason included
 *
 * Response on completed:
 *   { status: "completed", result: { stdout, stderr, exitCode, wallMs, peakMemKb } }
 *
 * Response on failed:
 *   { status: "failed", error: "..." }
 */
async function getResult(req, res) {
  const { jobId } = req.params;

  if (!jobId) {
    return res.status(400).json({ error: "jobId is required." });
  }

  try {
    const job = await judgeQueue.getJob(jobId);

    if (!job) {
      return res.status(404).json({
        error: `Job '${jobId}' not found. It may have been removed after completion.`,
      });
    }

    const state = await job.getState(); // waiting | active | completed | failed | delayed | unknown

    if (state === "completed") {
      return res.json({
        jobId,
        status: "completed",
        result: job.returnvalue,
      });
    }

    if (state === "failed") {
      return res.json({
        jobId,
        status: "failed",
        error: job.failedReason || "Execution failed.",
        attempts: job.attemptsMade,
      });
    }

    // waiting | active | delayed
    return res.json({
      jobId,
      status: state,
    });
  } catch (err) {
    console.error("[judgeController] Error fetching job result:", err.message);
    return res.status(500).json({ error: "Failed to fetch job result." });
  }
}

module.exports = { submitJob, getResult };
