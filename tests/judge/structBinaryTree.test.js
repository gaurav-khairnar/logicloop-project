const test = require('node:test');
const { assert, buildProgram, verdictOf } = require('./helpers');

const executionSpec = {
  templateId: 'STRUCT_BINARY_TREE',
  deterministic: true,
  functionName: 'maxDepth',
  params: [{ name: 'root', type: 'binary_tree<int>' }],
  returnType: 'int'
};

const testCase = {
  input: '["[3,9,20,null,null,15,7]"]',
  expectedOutput: '3'
};

const userCode = `class Solution:
    def maxDepth(self, root):
        if not root:
            return 0
        return 1 + max(self.maxDepth(root.left), self.maxDepth(root.right))
`;

test('STRUCT_BINARY_TREE correct -> AC', () => {
  buildProgram({ executionSpec, testCase, userCode });
  assert.equal(verdictOf({ stdout: '3', expected: '3' }), 'AC');
});

test('STRUCT_BINARY_TREE wrong -> WA', () => {
  buildProgram({ executionSpec, testCase, userCode });
  assert.equal(verdictOf({ stdout: '2', expected: '3' }), 'WA');
});

test('STRUCT_BINARY_TREE crash -> RE', () => {
  buildProgram({ executionSpec, testCase, userCode });
  assert.equal(verdictOf({ stderr: 'RecursionError', exitCode: 1, expected: '3' }), 'RE');
});

test('STRUCT_BINARY_TREE infinite loop -> TLE', () => {
  buildProgram({ executionSpec, testCase, userCode });
  assert.equal(verdictOf({ stdout: '3', expected: '3', wallMs: 51, timeLimitMs: 50 }), 'TLE');
});
