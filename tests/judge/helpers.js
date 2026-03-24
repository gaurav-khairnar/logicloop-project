const assert = require('node:assert/strict');
const { generate } = require('../../execution/generator/programGenerator');
const { compare } = require('../../execution/comparator/verdictComparator');

function buildProgram({ executionSpec, testCase, userCode, language = 'python' }) {
  const source = generate({ executionSpec, testCase, userCode, language });
  assert.equal(typeof source, 'string');
  assert.ok(source.length > 0);
  return source;
}

function verdictOf({
  stdout = '',
  stderr = '',
  exitCode = 0,
  wallMs = 1,
  peakMemKb = 0,
  expected = '',
  timeLimitMs = 50,
  memLimitKb = 262144,
  deterministic = true
}) {
  return compare({
    stdout,
    stderr,
    exitCode,
    wallMs,
    peakMemKb,
    expected,
    timeLimitMs,
    memLimitKb,
    deterministic
  }).verdict;
}

module.exports = {
  assert,
  buildProgram,
  verdictOf
};
