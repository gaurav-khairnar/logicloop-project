/**
 * performanceReporter.js — Layer 5: Performance & Complexity Reporting
 *
 * Completely orthogonal to correctness.
 * Never affects verdict. Never reads expectedOutput.
 * Surfaces measured metrics (from engine) and declared complexity (from problem metadata).
 */

/**
 * Builds a performance report from raw execution data and problem metadata.
 *
 * @param {object} params
 * @param {number}  params.wallMs          - Measured wall-clock time (ms)
 * @param {number}  params.peakMemKb       - Measured peak memory (KB), 0 if unavailable
 * @param {number}  params.timeLimitMs     - Problem time limit (ms)
 * @param {number}  params.memLimitKb      - Problem memory limit (KB)
 * @param {string}  [params.timeComplexity] - Declared by problem setter (e.g. "O(n)")
 * @param {string}  [params.spaceComplexity] - Declared by problem setter (e.g. "O(1)")
 * @returns {object} Performance report (display-only, never used for verdict)
 */
function report({
    wallMs,
    peakMemKb = 0,
    timeLimitMs = 5000,
    memLimitKb = 262144,  // 256 MB default
    timeComplexity = null,
    spaceComplexity = null
}) {
    return {
        // Measured at runtime by the execution engine
        executionMs: typeof wallMs === 'number' ? wallMs : null,
        peakMemKb: typeof peakMemKb === 'number' ? peakMemKb : null,

        // Problem constraints (from problem metadata, not inferred)
        timeLimitMs,
        memLimitKb,

        // Theoretical complexity — authored by problem setter, NEVER inferred from execution
        // null means "not yet authored" — displayed as "N/A" in the UI
        timeComplexity,
        spaceComplexity
    };
}

module.exports = { report };
