const test = require('node:test');
const { assert, buildProgram, verdictOf } = require('./helpers');

const executionSpec = {
  templateId: 'STRUCT_LINKED_LIST',
  deterministic: true,
  functionName: 'reverseList',
  params: [{ name: 'head', type: 'linked_list<int>' }],
  returnType: 'linked_list<int>'
};

const testCase = {
  input: '["[1,2,3]"]',
  expectedOutput: '[3,2,1]'
};

const userCode = `class Solution:
    def reverseList(self, head):
        prev = None
        cur = head
        while cur:
            nxt = cur.next
            cur.next = prev
            prev = cur
            cur = nxt
        return prev
`;

test('STRUCT_LINKED_LIST correct -> AC', () => {
  buildProgram({ executionSpec, testCase, userCode });
  assert.equal(verdictOf({ stdout: '[3,2,1]', expected: '[3,2,1]' }), 'AC');
});

test('STRUCT_LINKED_LIST wrong -> WA', () => {
  buildProgram({ executionSpec, testCase, userCode });
  assert.equal(verdictOf({ stdout: '[1,2,3]', expected: '[3,2,1]' }), 'WA');
});

test('STRUCT_LINKED_LIST crash -> RE', () => {
  buildProgram({ executionSpec, testCase, userCode });
  assert.equal(verdictOf({ stderr: 'AttributeError', exitCode: 1, expected: '[3,2,1]' }), 'RE');
});

test('STRUCT_LINKED_LIST infinite loop -> TLE', () => {
  buildProgram({ executionSpec, testCase, userCode });
  assert.equal(verdictOf({ stdout: '[3,2,1]', expected: '[3,2,1]', wallMs: 51, timeLimitMs: 50 }), 'TLE');
});
