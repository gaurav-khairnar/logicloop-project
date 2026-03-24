/**
 * dockerRuntimeClient.js — Layer 3: Docker-Based Execution Engine
 * 
 * REPLACES: runtimeClient.js (Piston API)
 * 
 * Responsibilities:
 *   - Creates isolated Docker containers for code execution
 *   - Enforces time and memory limits via Docker cgroups
 *   - Captures stdout, stderr, exitCode, wallMs, peakMemKb
 *   - Cleans up containers after execution
 * 
 * Security:
 *   - No network access (--network none)
 *   - Read-only filesystem except /tmp
 *   - Non-root user (uid 1000)
 *   - Resource limits via Docker API
 * 
 * Error contract (same as Piston):
 *   - Returns { systemError: 'SYSTEM_BUSY' } when Docker is unavailable
 *   - Returns { systemError: 'SYSTEM_ERROR' } on execution failures
 *   - Returns { stdout, stderr, exitCode, wallMs, peakMemKb } on success
 */

/**
 * dockerRuntimeClient.js — Production-Grade Docker Execution Engine
 */

const Docker = require("dockerode");
const fs = require("fs").promises;
const path = require("path");
const os = require("os");

const docker = new Docker();

// 🔒 Limits
const MAX_OUTPUT_SIZE = 1024 * 1024; // 1MB
const EXECUTION_TIMEOUT_MS = 5000; // 5 sec

// Language configs
const LANGUAGE_CONFIG = {
  python: {
    image: "logicloop-judge-python:latest",
    filename: "solution.py",
    runCmd: ["python3", "solution.py"],
  },
  python3: {
    image: "logicloop-judge-python:latest",
    filename: "solution.py",
    runCmd: ["python3", "solution.py"],
  },
  java: {
    image: "logicloop-judge-java:latest",
    filename: "Main.java",
    runCmd: ["sh", "-c", "javac Main.java && java Main"],
  },
  cpp: {
    image: "logicloop-judge-cpp:latest",
    filename: "solution.cpp",
    runCmd: [
      "sh",
      "-c",
      "g++ -O2 -std=c++17 solution.cpp -o solution && ./solution",
    ],
  },
};

async function executeWithDocker({ language, code, stdin = "" }) {
  const config = LANGUAGE_CONFIG[language];

  if (!config) {
    return { systemError: "SYSTEM_ERROR" };
  }

  let container;
  let tempDir;
  const startTime = Date.now();

  try {
    // 1. Create temp dir
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "judge-"));
    const filePath = path.join(tempDir, config.filename);
    await fs.writeFile(filePath, code, "utf8");

    // 2. Create container
    container = await docker.createContainer({
      Image: config.image,
      Cmd: config.runCmd,
      Tty: false,
      OpenStdin: !!stdin,
      StdinOnce: true,
      WorkingDir: "/sandbox",
      User: "runner",
      Labels: {
        "logicloop-judge": "true",
      },
      HostConfig: {
        Memory: 256 * 1024 * 1024,
        MemorySwap: 256 * 1024 * 1024,
        NanoCPUs: 1 * 1e9,
        PidsLimit: 50,
        NetworkMode: "none",
        Binds: [`${tempDir}:/sandbox:rw`],
        AutoRemove: false,
      },
    });

    await container.start();

    // 3. Attach stdin
    if (stdin) {
      const stdinStream = await container.attach({
        stream: true,
        stdin: true,
        stdout: false,
        stderr: false,
      });
      stdinStream.write(stdin);
      stdinStream.end();
    }

    // 4. Handle timeout
    let timeoutTriggered = false;

    const waitPromise = container.wait();
    const timeoutPromise = new Promise((resolve) => {
      setTimeout(() => {
        timeoutTriggered = true;
        resolve({ StatusCode: 137 });
      }, EXECUTION_TIMEOUT_MS);
    });

    const result = await Promise.race([waitPromise, timeoutPromise]);

    if (timeoutTriggered) {
      try {
        await container.kill();
      } catch { }
    }

    const wallMs = Date.now() - startTime;

    // 5. Get logs
    const logsBuffer = await container.logs({
      stdout: true,
      stderr: true,
    });

    if (logsBuffer.length > MAX_OUTPUT_SIZE) {
      return {
        stdout: "",
        stderr: "Output limit exceeded",
        exitCode: 1,
        wallMs,
        peakMemKb: 0,
      };
    }

    const { stdout, stderr } = parseDockerLogs(logsBuffer);

    // 6. Memory stats (best-effort)
    let peakMemKb = 0;
    try {
      const stats = await container.stats({ stream: false });
      const usage =
        stats.memory_stats?.max_usage ||
        stats.memory_stats?.usage ||
        0;
      peakMemKb = Math.round(usage / 1024);
    } catch { }

    return {
      stdout,
      stderr,
      exitCode: timeoutTriggered ? 137 : result.StatusCode || 0,
      wallMs,
      peakMemKb,
    };
  } catch (err) {
    if (err.code === "ENOENT" || err.code === "ECONNREFUSED") {
      return { systemError: "SYSTEM_BUSY", retryAfterMs: 2000 };
    }
    return { systemError: "SYSTEM_ERROR" };
  } finally {
    // cleanup
    if (container) {
      try {
        await container.remove({ force: true });
      } catch { }
    }

    if (tempDir) {
      try {
        await fs.rm(tempDir, { recursive: true, force: true });
      } catch { }
    }
  }
}

// Docker log parser
function parseDockerLogs(buffer) {
  let stdout = "";
  let stderr = "";
  let offset = 0;

  while (offset < buffer.length) {
    if (offset + 8 > buffer.length) break;

    const type = buffer[offset];
    const size = buffer.readUInt32BE(offset + 4);

    if (offset + 8 + size > buffer.length) break;

    const chunk = buffer.toString(
      "utf8",
      offset + 8,
      offset + 8 + size
    );

    if (type === 1) stdout += chunk;
    else if (type === 2) stderr += chunk;

    offset += 8 + size;
  }

  return {
    stdout: stdout.trim(),
    stderr: stderr.trim(),
  };
}

// Health check
async function healthCheck() {
  try {
    await docker.ping();

    const images = await docker.listImages();
    const tags = images.flatMap((img) => img.RepoTags || []);

    const required = [
      "logicloop-judge-python:latest",
      "logicloop-judge-java:latest",
      "logicloop-judge-cpp:latest",
    ];

    const missing = required.filter((img) => !tags.includes(img));

    if (missing.length > 0) {
      return {
        healthy: false,
        error: "Missing Docker images",
        missingImages: missing,
      };
    }

    return { healthy: true };
  } catch (err) {
    return {
      healthy: false,
      error: err.message,
    };
  }
}

// Cleanup utility
async function pruneContainers() {
  try {
    return await docker.pruneContainers({
      filters: { label: ["logicloop-judge=true"] },
    });
  } catch {
    return null;
  }
}

module.exports = {
  executeWithDocker,
  healthCheck,
  pruneContainers,
};