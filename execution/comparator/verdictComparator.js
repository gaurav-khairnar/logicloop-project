/**
 * verdictComparator.js — Layer 4: Single Verdict Authority
 *
 * This is the ONLY place in the system that decides AC/WA/RE/TLE/MLE.
 * No frontend comparison. No fallback behavior. No heuristics.
 *
 * normalize() is defined once here. It is not duplicated anywhere.
 *
 * Verdict precedence (highest to lowest):
 *   RE  — non-zero exit or stderr present
 *   TLE — wallMs > timeLimitMs
 *   MLE — peakMemKb > memLimitKb
 *   WA  — output mismatch
 *   AC  — all correct
 */

/**
 * Normalizes a string for comparison.
 * Trims whitespace, normalizes line endings, collapses trailing newlines.
 * Does NOT lowercase (output is case-sensitive by default).
 */
function normalize(str) {
    return (str || '')
        .replace(/\r\n/g, '\n')  // Windows → Unix line endings
        .replace(/\r/g, '\n')    // Old Mac → Unix
        .trim();                  // Remove leading/trailing whitespace
}

/**
 * Compares two JSON-serialized values as sets (order-independent).
 * Used when executionSpec.deterministic = false.
 */
function setEqual(actual, expected) {
    try {
        const a = JSON.parse(actual);
        const e = JSON.parse(expected);
        if (!Array.isArray(a) || !Array.isArray(e)) return normalize(actual) === normalize(expected);
        if (a.length !== e.length) return false;
        const sortedA = [...a].sort((x, y) => JSON.stringify(x) < JSON.stringify(y) ? -1 : 1);
        const sortedE = [...e].sort((x, y) => JSON.stringify(x) < JSON.stringify(y) ? -1 : 1);
        return JSON.stringify(sortedA) === JSON.stringify(sortedE);
    } catch {
        return normalize(actual) === normalize(expected);
    }
}

/**
 * Produces a verdict from a raw execution result.
 *
 * @param {object} params
 * @param {string}  params.stdout        - Raw program stdout
 * @param {string}  params.stderr        - Raw program stderr
 * @param {number}  params.exitCode      - Process exit code
 * @param {number}  params.wallMs        - Wall-clock execution time (ms)
 * @param {number}  [params.peakMemKb]   - Peak memory usage (KB)
 * @param {string}  params.expected      - Expected output string
 * @param {number}  [params.timeLimitMs] - Time limit in ms (default: 5000)
 * @param {number}  [params.memLimitKb]  - Memory limit in KB (default: 262144 = 256 MB)
 * @param {boolean} [params.deterministic] - If false, use set equality
 * @returns {{ verdict: string, actual: string, expected: string, detail?: string }}
 */
function compare({
    stdout,
    stderr,
    exitCode,
    wallMs,
    peakMemKb = 0,
    expected,
    timeLimitMs = 5000,
    memLimitKb = 262144,
    deterministic = true
}) {
    const actual = normalize(stdout);
    const exp = normalize(expected);

    // ── RE: non-zero exit or stderr present ───────────────────────────────────
    // Check before TLE/MLE: a crash is always RE regardless of timing.
    if (exitCode !== 0 || (stderr && stderr.trim())) {
        return {
            verdict: 'RE',
            actual,
            expected: exp,
            detail: (stderr || '').trim()
        };
    }

    // ── TLE: wall-clock exceeded ───────────────────────────────────────────────
    if (wallMs > timeLimitMs) {
        return {
            verdict: 'TLE',
            actual,
            expected: exp,
            detail: `Execution time ${wallMs}ms exceeded limit ${timeLimitMs}ms`
        };
    }

    // ── MLE: peak memory exceeded ──────────────────────────────────────────────
    if (peakMemKb > memLimitKb) {
        return {
            verdict: 'MLE',
            actual,
            expected: exp,
            detail: `Memory usage ${peakMemKb}KB exceeded limit ${memLimitKb}KB`
        };
    }

    // ── AC / WA ────────────────────────────────────────────────────────────────
    const passed = deterministic
        ? actual === exp
        : setEqual(actual, exp);

    return {
        verdict: passed ? 'AC' : 'WA',
        actual,
        expected: exp,
        detail: passed ? null : `Expected: ${exp}\nActual:   ${actual}`
    };
}

module.exports = { normalize, compare, setEqual };
