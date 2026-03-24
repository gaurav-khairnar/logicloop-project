/**
 * judge-golden-tests.js — Closed Execution Architecture: Golden Tests
 *
 * These tests verify the execution contract end-to-end.
 * They call the live /api/judge/execute endpoint.
 *
 * MANDATORY: All tests must pass before the system is considered closed.
 *
 * Test matrix:
 *   VALUE_RETURN / correct Python  → AC
 *   VALUE_RETURN / wrong Python    → WA  (no 'expected' in response)
 *   VALUE_RETURN / crashing Python → RE
 *   VALUE_RETURN / correct Java    → AC
 *   VALUE_RETURN / correct C++     → AC
 *   SYSTEM_BUSY simulation         → SYSTEM_BUSY verdict (not WA/RE)
 *
 * Run: node judge-golden-tests.js
 */

require('dotenv').config();
const http = require('http');
const mongoose = require('mongoose');
const Problem = require('./models/Problem');

// ─── HTTP helpers ──────────────────────────────────────────────────────────────
function post(path, body) {
    return new Promise((resolve, reject) => {
        const data = JSON.stringify(body);
        const req = http.request({
            hostname: 'localhost',
            port: 5000,
            path,
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(data)
            }
        }, res => {
            let raw = '';
            res.on('data', d => raw += d);
            res.on('end', () => {
                try { resolve({ status: res.statusCode, body: JSON.parse(raw) }); }
                catch { resolve({ status: res.statusCode, body: raw }); }
            });
        });
        req.on('error', reject);
        req.write(data);
        req.end();
    });
}

// ─── Test runner ───────────────────────────────────────────────────────────────
let passed = 0;
let failed = 0;

function assert(name, condition, detail = '') {
    if (condition) {
        console.log(`  ✅  ${name}`);
        passed++;
    } else {
        console.error(`  ❌  ${name}${detail ? ': ' + detail : ''}`);
        failed++;
    }
}

// ─── User code fixtures ────────────────────────────────────────────────────────
const CORRECT_PYTHON = `class Solution:
    def twoSum(self, nums, target):
        seen = {}
        for i, n in enumerate(nums):
            if target - n in seen:
                return [seen[target - n], i]
            seen[n] = i
        return []`;

const WRONG_PYTHON = `class Solution:
    def twoSum(self, nums, target):
        return [0, 0]`;

const CRASHING_PYTHON = `class Solution:
    def twoSum(self, nums, target):
        raise RuntimeError("intentional crash")`;

const CORRECT_JAVA = `import java.util.*;
class Solution {
    public int[] twoSum(int[] nums, int target) {
        Map<Integer,Integer> seen = new HashMap<>();
        for (int i = 0; i < nums.length; i++) {
            int comp = target - nums[i];
            if (seen.containsKey(comp)) return new int[]{seen.get(comp), i};
            seen.put(nums[i], i);
        }
        return new int[]{};
    }
}`;

const CORRECT_CPP = `#include <bits/stdc++.h>
using namespace std;
class Solution {
public:
    vector<int> twoSum(vector<int>& nums, int target) {
        unordered_map<int,int> seen;
        for (int i = 0; i < (int)nums.size(); i++) {
            int comp = target - nums[i];
            if (seen.count(comp)) return {seen[comp], i};
            seen[nums[i]] = i;
        }
        return {};
    }
};`;

// ─── Main ──────────────────────────────────────────────────────────────────────
async function main() {
    await mongoose.connect(process.env.MONGO_URI);
    const problem = await Problem.findOne({ title: 'Two Sum' });
    await mongoose.disconnect();

    if (!problem) {
        console.error('FATAL: Two Sum not found. Run seed-problems.js first.');
        process.exit(1);
    }

    const id = problem._id.toString();
    console.log(`\nGolden Judge Tests — Two Sum (${id})`);
    console.log(`executionSpec.python.templateId: ${problem.executionSpec?.python?.templateId}`);
    console.log(`testCases: ${problem.testCases.length} total, ${problem.testCases.filter(t => t.isVisible).length} visible\n`);

    // ── CONTRACT INVARIANTS ────────────────────────────────────────────────────
    console.log('── Contract Invariants ──────────────────────────────────────────');

    // INV-1: executionSpec is present and valid
    assert('INV-1: executionSpec.python.templateId = VALUE_RETURN',
        problem.executionSpec?.python?.templateId === 'VALUE_RETURN');

    // INV-2: testCase.input is a JSON array string
    const firstInput = problem.testCases[0]?.input;
    let isJsonArray = false;
    try { isJsonArray = Array.isArray(JSON.parse(firstInput)); } catch { }
    assert('INV-2: testCase.input is a JSON array string', isJsonArray,
        `got: ${firstInput}`);

    // INV-3: deleted routes return 404
    const d1 = await post('/api/judge/run', {});
    const d2 = await post('/api/judge/submit', {});
    const d3 = await post('/api/compiler/run', {});
    assert('INV-3: /judge/run returns 404', d1.status === 404);
    assert('INV-3: /judge/submit returns 404', d2.status === 404);
    assert('INV-3: /compiler/run returns 404', d3.status === 404);

    // ── PYTHON TESTS ───────────────────────────────────────────────────────────
    console.log('\n── Python ───────────────────────────────────────────────────────');

    // PY-1: correct → AC, no 'expected' in response
    const py1 = await post('/api/judge/execute', { problemId: id, code: CORRECT_PYTHON, language: 'python', mode: 'RUN' });
    assert('PY-1: correct → AC',
        py1.body.verdict === 'AC', `got: ${py1.body.verdict}`);
    assert('PY-1: no "expected" field in response',
        !JSON.stringify(py1.body).includes('"expected"'));
    assert('PY-1: performance object present',
        py1.body.performance != null);
    assert('PY-1: performance.timeLimitMs present',
        py1.body.performance?.timeLimitMs != null);

    // PY-2: wrong → WA, no 'expected' in response
    const py2 = await post('/api/judge/execute', { problemId: id, code: WRONG_PYTHON, language: 'python', mode: 'RUN' });
    assert('PY-2: wrong → WA',
        py2.body.verdict === 'WA', `got: ${py2.body.verdict}`);
    assert('PY-2: no "expected" field in response',
        !JSON.stringify(py2.body).includes('"expected"'));
    assert('PY-2: passed = 0',
        py2.body.passed === 0);

    // PY-3: crashing → RE
    const py3 = await post('/api/judge/execute', { problemId: id, code: CRASHING_PYTHON, language: 'python', mode: 'RUN' });
    assert('PY-3: crash → RE',
        py3.body.verdict === 'RE', `got: ${py3.body.verdict}`);
    assert('PY-3: no "expected" field in response',
        !JSON.stringify(py3.body).includes('"expected"'));

    // PY-4: SUBMIT correct → AC, no cases in response
    const py4 = await post('/api/judge/execute', { problemId: id, code: CORRECT_PYTHON, language: 'python', mode: 'SUBMIT' });
    assert('PY-4: SUBMIT correct → AC',
        py4.body.verdict === 'AC', `got: ${py4.body.verdict}`);
    assert('PY-4: SUBMIT has no cases array',
        !py4.body.cases);
    assert('PY-4: SUBMIT has performance',
        py4.body.performance != null);

    // PY-5: SUBMIT wrong → WA, no cases in response
    const py5 = await post('/api/judge/execute', { problemId: id, code: WRONG_PYTHON, language: 'python', mode: 'SUBMIT' });
    assert('PY-5: SUBMIT wrong → WA',
        py5.body.verdict === 'WA', `got: ${py5.body.verdict}`);
    assert('PY-5: SUBMIT has no cases array',
        !py5.body.cases);

    // ── JAVA TESTS ─────────────────────────────────────────────────────────────
    console.log('\n── Java ─────────────────────────────────────────────────────────');

    const jv1 = await post('/api/judge/execute', { problemId: id, code: CORRECT_JAVA, language: 'java', mode: 'RUN' });
    assert('JV-1: correct Java → AC',
        jv1.body.verdict === 'AC', `got: ${jv1.body.verdict}`);
    assert('JV-1: no "expected" field in response',
        !JSON.stringify(jv1.body).includes('"expected"'));

    // ── C++ TESTS ──────────────────────────────────────────────────────────────
    console.log('\n── C++ ──────────────────────────────────────────────────────────');

    const cp1 = await post('/api/judge/execute', { problemId: id, code: CORRECT_CPP, language: 'cpp', mode: 'RUN' });
    assert('CP-1: correct C++ → AC',
        cp1.body.verdict === 'AC', `got: ${cp1.body.verdict}`);
    assert('CP-1: no "expected" field in response',
        !JSON.stringify(cp1.body).includes('"expected"'));

    // ── SYSTEM_BUSY SIMULATION ─────────────────────────────────────────────────
    // We can't easily trigger a real 429, so we test the unit directly.
    console.log('\n── SYSTEM_BUSY (unit test) ───────────────────────────────────────');
    {
        const { executeWithPiston } = require('./execution/runtimeClient');
        const axios = require('axios');

        // Temporarily monkey-patch axios to return 429
        const origPost = axios.post.bind(axios);
        let systemBusyCaught = false;
        axios.post = async () => {
            const err = new Error('Request failed with status code 429');
            err.response = { status: 429 };
            throw err;
        };
        try {
            await executeWithPiston({ language: 'python', code: 'print(1)', stdin: '' });
        } catch (e) {
            systemBusyCaught = e.code === 'SYSTEM_BUSY';
        }
        axios.post = origPost;

        assert('SB-1: HTTP 429 → throws SYSTEM_BUSY (not WA/RE)', systemBusyCaught);
    }

    // ── MISSING SPEC ───────────────────────────────────────────────────────────
    console.log('\n── Missing ExecutionSpec (fail loudly) ──────────────────────────');

    // Use a fake problemId to trigger 404
    const ms1 = await post('/api/judge/execute', {
        problemId: '000000000000000000000000',
        code: CORRECT_PYTHON, language: 'python', mode: 'RUN'
    });
    assert('MS-1: unknown problemId → 404',
        ms1.status === 404, `got: ${ms1.status}`);

    // ── SUMMARY ────────────────────────────────────────────────────────────────
    console.log(`\n${'─'.repeat(60)}`);
    console.log(`Results: ${passed} passed, ${failed} failed`);
    if (failed > 0) {
        console.error('\n⛔  GOLDEN TESTS FAILED — execution contract is not closed.');
        process.exit(1);
    } else {
        console.log('\n✅  ALL GOLDEN TESTS PASSED — execution contract is closed.');
    }
}

main().catch(err => {
    console.error('Fatal:', err.message);
    process.exit(1);
});
