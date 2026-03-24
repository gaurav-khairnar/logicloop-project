const test = require('node:test');
const { assert, buildProgram, verdictOf } = require('./helpers');

const executionSpec = {
  templateId: 'STRUCT_GRAPH',
  deterministic: true,
  functionName: 'countEdges',
  params: [{ name: 'edges', type: 'graph_edges' }],
  returnType: 'int'
};

const testCase = {
  input: '["[[0,1],[1,2],[2,3]]"]',
  expectedOutput: '3'
};

const userCode = `class Solution:
    def countEdges(self, edges):
        return len(edges)
`;

test('STRUCT_GRAPH correct -> AC', () => {
  buildProgram({ executionSpec, testCase, userCode });
  assert.equal(verdictOf({ stdout: '3', expected: '3' }), 'AC');
});

test('STRUCT_GRAPH wrong -> WA', () => {
  buildProgram({ executionSpec, testCase, userCode });
  assert.equal(verdictOf({ stdout: '2', expected: '3' }), 'WA');
});

test('STRUCT_GRAPH crash -> RE', () => {
  buildProgram({ executionSpec, testCase, userCode });
  assert.equal(verdictOf({ stderr: 'IndexError', exitCode: 1, expected: '3' }), 'RE');
});

test('STRUCT_GRAPH infinite loop -> TLE', () => {
  buildProgram({ executionSpec, testCase, userCode });
  assert.equal(verdictOf({ stdout: '3', expected: '3', wallMs: 51, timeLimitMs: 50 }), 'TLE');
});
