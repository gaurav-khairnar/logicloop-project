/**
 * testQueue.js — End-to-End Queue Test Script
 *
 * Usage:
 *   node testQueue.js
 *
 * What it does:
 *   1. Submits a Python job via POST /api/judge/submit
 *   2. Polls GET /api/judge/result/:jobId every 500ms
 *   3. Prints the final result when completed/failed
 *
 * Prerequisites:
 *   - Redis running: docker run -d -p 6379:6379 redis
 *   - Docker images built: docker-compose build
 *   - Server running: npm run dev     (in a separate terminal)
 */

const http = require("http");

const BASE_URL = "http://localhost:5000";
const POLL_INTERVAL_MS = 500;
const MAX_POLLS = 40; // 20 seconds max wait

// ── Simple HTTP helpers ──────────────────────────────────────────────────────
function post(path, body) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(body);
    const options = {
      hostname: "localhost",
      port: 5000,
      path,
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Content-Length": Buffer.byteLength(data),
      },
    };

    const req = http.request(options, (res) => {
      let raw = "";
      res.on("data", (chunk) => (raw += chunk));
      res.on("end", () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(raw) });
        } catch {
          reject(new Error(`Invalid JSON response: ${raw}`));
        }
      });
    });

    req.on("error", reject);
    req.write(data);
    req.end();
  });
}

function get(path) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: "localhost",
      port: 5000,
      path,
      method: "GET",
    };

    const req = http.request(options, (res) => {
      let raw = "";
      res.on("data", (chunk) => (raw += chunk));
      res.on("end", () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(raw) });
        } catch {
          reject(new Error(`Invalid JSON response: ${raw}`));
        }
      });
    });

    req.on("error", reject);
    req.end();
  });
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

// ── Test Jobs ────────────────────────────────────────────────────────────────
const TEST_JOBS = [
  {
    label: "Python — Hello World",
    language: "python",
    code: 'print("Hello from Queue 🚀")',
    stdin: "",
    expectedStdout: "Hello from Queue 🚀",
  },
  {
    label: "Python — Arithmetic",
    language: "python",
    code: "print(2 + 2)",
    stdin: "",
    expectedStdout: "4",
  },
  {
    label: "C++ — Hello World",
    language: "cpp",
    code: `#include <iostream>
int main() {
    std::cout << "Hello from C++ Queue!" << std::endl;
    return 0;
}`,
    stdin: "",
    expectedStdout: "Hello from C++ Queue!",
  },
];

// ── Main Test Runner ─────────────────────────────────────────────────────────
async function runTest(testJob) {
  console.log(`\n${"─".repeat(60)}`);
  console.log(`🧪 Test: ${testJob.label}`);
  console.log(`${"─".repeat(60)}`);

  // 1. Submit job
  console.log(`📤 Submitting job (lang=${testJob.language})...`);
  let submitResp;
  try {
    submitResp = await post("/api/judge/submit", {
      language: testJob.language,
      code: testJob.code,
      stdin: testJob.stdin,
    });
  } catch (err) {
    console.error("❌ Submit failed:", err.message);
    console.error("   Is the server running? npm run dev');");
    return false;
  }

  if (submitResp.status !== 202) {
    console.error(`❌ Submit returned HTTP ${submitResp.status}:`, submitResp.body);
    return false;
  }

  const { jobId } = submitResp.body;
  console.log(`✅ Job queued — jobId: ${jobId}`);
  console.log(`🔗 Poll URL: ${BASE_URL}/api/judge/result/${jobId}`);

  // 2. Poll for result
  console.log(`\n⏳ Polling (every ${POLL_INTERVAL_MS}ms, max ${MAX_POLLS} attempts)...`);
  let polls = 0;

  while (polls < MAX_POLLS) {
    await sleep(POLL_INTERVAL_MS);
    polls++;

    let pollResp;
    try {
      pollResp = await get(`/api/judge/result/${jobId}`);
    } catch (err) {
      console.error(`   Poll ${polls}: error — ${err.message}`);
      continue;
    }

    const { status, result, error } = pollResp.body;
    process.stdout.write(`   Poll ${polls}: status=${status}\r`);

    if (status === "completed") {
      console.log(`\n✅ Job completed after ${polls * POLL_INTERVAL_MS}ms!`);
      console.log("\n📊 Result:");
      console.log(JSON.stringify(result, null, 2));

      // Verify expected output
      const actualStdout = (result.stdout || "").trim();
      const expectedStdout = testJob.expectedStdout.trim();

      if (actualStdout === expectedStdout) {
        console.log(`\n✅ PASS — stdout matches: "${actualStdout}"`);
        return true;
      } else {
        console.error(`\n❌ FAIL — expected: "${expectedStdout}"`);
        console.error(`          actual:   "${actualStdout}"`);
        return false;
      }
    }

    if (status === "failed") {
      console.log(`\n❌ Job failed: ${error}`);
      return false;
    }

    if (pollResp.status === 404) {
      console.log(`\n❌ Job not found — may have expired.`);
      return false;
    }
  }

  console.log(`\n⏱  Timeout after ${MAX_POLLS * POLL_INTERVAL_MS}ms`);
  return false;
}

async function main() {
  console.log("╔══════════════════════════════════════════════════════════╗");
  console.log("║        LogicLoop — Queue Execution Test Suite           ║");
  console.log("╚══════════════════════════════════════════════════════════╝");
  console.log(`Server: ${BASE_URL}`);
  console.log(`Jobs: ${TEST_JOBS.length}`);

  const results = [];
  for (const job of TEST_JOBS) {
    const passed = await runTest(job);
    results.push({ label: job.label, passed });
  }

  // Summary
  console.log(`\n${"═".repeat(60)}`);
  console.log("📋 SUMMARY");
  console.log("═".repeat(60));
  let allPassed = true;
  for (const r of results) {
    const icon = r.passed ? "✅" : "❌";
    console.log(`${icon} ${r.label}`);
    if (!r.passed) allPassed = false;
  }
  console.log("═".repeat(60));
  console.log(allPassed ? "✅ ALL TESTS PASSED" : "❌ SOME TESTS FAILED");
  process.exit(allPassed ? 0 : 1);
}

main().catch((err) => {
  console.error("Fatal error:", err.message);
  process.exit(1);
});
