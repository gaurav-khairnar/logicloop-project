const test = require('node:test');
const { assert, buildProgram, verdictOf } = require('./helpers');

const executionSpec = {
  templateId: 'VALUE_RETURN',
  deterministic: true,
  functionName: 'sumArr',
  params: [{ name: 'nums', type: 'int[]' }],
  returnType: 'int'
};

const testCase = {
  input: '["[1,2,3]"]',
  expectedOutput: '6'
};

const userCode = `class Solution:
    def sumArr(self, nums):
        return sum(nums)
`;

test('VALUE_RETURN correct -> AC', () => {
  buildProgram({ executionSpec, testCase, userCode });
  assert.equal(verdictOf({ stdout: '6', expected: '6' }), 'AC');
});

test('VALUE_RETURN wrong -> WA', () => {
  buildProgram({ executionSpec, testCase, userCode });
  assert.equal(verdictOf({ stdout: '5', expected: '6' }), 'WA');
});

test('VALUE_RETURN crash -> RE', () => {
  buildProgram({ executionSpec, testCase, userCode });
  assert.equal(verdictOf({ stderr: 'Traceback', exitCode: 1, expected: '6' }), 'RE');
});

test('VALUE_RETURN infinite loop -> TLE', () => {
  buildProgram({ executionSpec, testCase, userCode });
  assert.equal(verdictOf({ stdout: '6', expected: '6', wallMs: 51, timeLimitMs: 50 }), 'TLE');
});
