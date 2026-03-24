/**
 * judgeWorker.js — BullMQ Worker (Execution Engine)
 *
 * Responsibilities:
 *   - Pulls execution jobs off the "judge" queue
 *   - Calls executeWithDocker() for each job
 *   - Returns structured results back to BullMQ job state
 *   - Handles SYSTEM_BUSY (retriable) vs SYSTEM_ERROR (non-retriable)
 *   - Logs job lifecycle + perf metrics
 *
 * Concurrency: 3 (3 parallel Docker containers)
 */

const { Worker } = require("bullmq");
const { executeWithDocker } = require("../execution/dockerRuntimeClient");

const CONCURRENCY = 3;

const redisConnection = {
  host: "localhost",
  port: 6379,
  maxRetriesPerRequest: null,
};

// ── Processor ───────────────────────────────────────────────────────────────
/**
 * Core job processor — invoked by BullMQ for each job.
 * BullMQ stores the return value as job.returnvalue on completion.
 *
 * Throws to signal failure; BullMQ will retry based on job's attempts/backoff.
 */
async function processJob(job) {
  const { language, code, stdin = "" } = job.data;
  const startTime = Date.now();

  console.log(
    `[Worker] ▶  Job ${job.id} started — lang=${language} attempt=${job.attemptsMade + 1}`
  );

  const result = await executeWithDocker({ language, code, stdin });

  const elapsed = Date.now() - startTime;

  // ── Infrastructure failures ───────────────────────────────────────────────
  if (result.systemError === "SYSTEM_BUSY") {
    console.warn(
      `[Worker] ⚠  Job ${job.id} — SYSTEM_BUSY after ${elapsed}ms (will retry)`
    );
    // Throwing allows BullMQ to retry according to the job's backoff policy
    throw new Error("SYSTEM_BUSY");
  }

  if (result.systemError === "SYSTEM_ERROR") {
    console.error(
      `[Worker] ✖  Job ${job.id} — SYSTEM_ERROR after ${elapsed}ms (non-retriable)`
    );
    // Mark the job as permanently failed — no retry
    const err = new Error("SYSTEM_ERROR");
    err.failedReason = "Execution engine encountered an unrecoverable error.";
    // BullMQ respects job.opts.attempts — to skip retries we exhaust them:
    await job.discard();
    throw err;
  }

  // ── Success ───────────────────────────────────────────────────────────────
  const { stdout, stderr, exitCode, wallMs, peakMemKb } = result;

  console.log(
    `[Worker] ✔  Job ${job.id} completed — ` +
      `exit=${exitCode} wall=${wallMs}ms mem=${peakMemKb}KB total=${elapsed}ms`
  );

  // Return value is stored as job.returnvalue by BullMQ
  return { stdout, stderr, exitCode, wallMs, peakMemKb };
}

// ── Worker instance ─────────────────────────────────────────────────────────
function createWorker() {
  const worker = new Worker("judge", processJob, {
    connection: redisConnection,
    concurrency: CONCURRENCY,
  });

  // ── Lifecycle events ──────────────────────────────────────────────────────
  worker.on("completed", (job) => {
    const r = job.returnvalue;
    if (r) {
      console.log(
        `[Worker] ✔  Job ${job.id} result stored — ` +
          `stdout="${r.stdout?.slice(0, 60)}" exit=${r.exitCode}`
      );
    }
  });

  worker.on("failed", (job, err) => {
    console.error(
      `[Worker] ✖  Job ${job?.id} failed (attempt ${job?.attemptsMade}/${job?.opts?.attempts}) — ${err.message}`
    );
  });

  worker.on("error", (err) => {
    console.error("[Worker] Redis/BullMQ error:", err.message);
  });

  console.log(
    `🟢 Judge worker started (concurrency: ${CONCURRENCY})`
  );

  return worker;
}

module.exports = { createWorker };
