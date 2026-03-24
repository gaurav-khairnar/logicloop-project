/**
 * runtimeClient.js — Layer 3: Execution Engine (Runtime Only)
 *
 * Responsibilities:
 *   sourceCode → compile → run → capture stdout, stderr, exitCode, wallMs, peakMemKb
 *
 * This module has NO knowledge of:
 *   - Problem type or template
 *   - Verdict logic
 *   - Output interpretation
 *
 * stdin is ALWAYS empty. Input data is embedded in the generated program.
 *
 * Error contract:
 *   - HTTP 429 (rate limit) → returns { systemError: 'SYSTEM_BUSY', retryAfterMs }
 *   - HTTP 5xx / network error → returns { systemError: 'SYSTEM_ERROR' }
 *   - Successful execution (even if user code crashed) → returns result object
 */

const axios = require('axios');

// Piston v1 API endpoint (public, no auth required)
const PISTON_API_URL = 'https://emkc.org/api/v1/piston/execute';

// Piston v1 language name mapping
const PISTON_LANG = {
  python: 'python3',
  java: 'java',
  cpp: 'cpp',
  'c++': 'cpp'
};

/**
 * Executes a complete standalone source file via Piston v1 (public API).
 *
 * @param {object} params
 * @param {string} params.language  - 'python' | 'java' | 'cpp'
 * @param {string} params.code      - Complete standalone source file (judge-generated)
 * @param {string} [params.stdin]   - Always '' for structured problems
 * @returns {Promise<{stdout, stderr, exitCode, wallMs, peakMemKb} | {systemError: string, retryAfterMs?: number}>}
 */
async function executeWithPiston({ language, code, stdin = '' }) {
  const lang = PISTON_LANG[language] || language;

  const wallStart = Date.now();

  let response;
  try {
    response = await axios.post(
      PISTON_API_URL,
      {
        language: lang,
        source: code,
        stdin: stdin  // always '' for structured problems
      },
      { timeout: 20000 }
    );
  } catch (axiosErr) {
    console.error('❌ Piston request failed:', axiosErr.message);
    
    if (axiosErr.response?.status === 429) {
      const retryAfterHeader = axiosErr.response?.headers?.['retry-after'];
      const retryAfterSeconds = Number.parseInt(retryAfterHeader, 10);
      const retryAfterMs = Number.isFinite(retryAfterSeconds) && retryAfterSeconds >= 0
        ? retryAfterSeconds * 1000
        : 1500;
      return { systemError: 'SYSTEM_BUSY', retryAfterMs };
    }

    return { systemError: 'SYSTEM_ERROR' };
  }

  const wallMs = Date.now() - wallStart;

  if (!response.data) {
    return { systemError: 'SYSTEM_ERROR' };
  }

  const { ran, stdout, stderr, output } = response.data;

  // Piston v1: ran=false means compilation or execution failed at the infra level
  if (!ran) {
    return {
      stdout: '',
      stderr: stderr || output || 'Execution failed (ran=false)',
      exitCode: 1,
      wallMs,
      peakMemKb: 0  // Piston v1 does not report memory
    };
  }

  // Piston v1: stderr presence means user code wrote to stderr or crashed.
  // This is a user-code error (RE), NOT an infra error.
  return {
    stdout: stdout || '',
    stderr: stderr || '',
    exitCode: stderr ? 1 : 0,
    wallMs,
    peakMemKb: 0  // Piston v1 does not report peak memory; use 0 until v2
  };
}

module.exports = { executeWithPiston };
