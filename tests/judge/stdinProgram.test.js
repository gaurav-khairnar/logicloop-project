const test = require('node:test');
const { assert, buildProgram, verdictOf } = require('./helpers');

const executionSpec = {
  templateId: 'STDIN_PROGRAM',
  deterministic: true
};

const testCase = {
  input: '2 3\n',
  expectedOutput: '5'
};

const userCode = `import sys
data = sys.stdin.read().strip().split()
if len(data) >= 2:
    print(int(data[0]) + int(data[1]))
`;

test('STDIN_PROGRAM correct -> AC', () => {
  const source = buildProgram({ executionSpec, testCase, userCode });
  assert.equal(source, userCode);
  assert.equal(verdictOf({ stdout: '5', expected: '5' }), 'AC');
});

test('STDIN_PROGRAM wrong -> WA', () => {
  buildProgram({ executionSpec, testCase, userCode });
  assert.equal(verdictOf({ stdout: '4', expected: '5' }), 'WA');
});

test('STDIN_PROGRAM crash -> RE', () => {
  buildProgram({ executionSpec, testCase, userCode });
  assert.equal(verdictOf({ stderr: 'ValueError', exitCode: 1, expected: '5' }), 'RE');
});

test('STDIN_PROGRAM infinite loop -> TLE', () => {
  buildProgram({ executionSpec, testCase, userCode });
  assert.equal(verdictOf({ stdout: '5', expected: '5', wallMs: 51, timeLimitMs: 50 }), 'TLE');
});
