/**
 * STDIN_PROGRAM.js — Template for raw competitive-programming style problems.
 *
 * Passthrough: user code reads from stdin directly.
 * No harness injected. testCase.input is raw stdin text.
 * No type definitions, no builders, no serializers.
 */

const templateId = 'STDIN_PROGRAM';
const supportedLanguages = ['python', 'java', 'cpp'];

function generate({ userCode }) {
    // Pure passthrough — user code is the entire program
    return userCode;
}

module.exports = { templateId, supportedLanguages, generate };
