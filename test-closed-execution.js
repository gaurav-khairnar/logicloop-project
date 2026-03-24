/**
 * test-closed-execution.js
 * End-to-end test for the Closed Execution Architecture.
 *
 * Tests:
 *  1. VALUE_RETURN/RUN  — correct code → AC
 *  2. VALUE_RETURN/RUN  — wrong code → WA (no expected in response)
 *  3. VALUE_RETURN/SUBMIT — correct code → AC
 *  4. VALUE_RETURN/SUBMIT — wrong code → WA (no per-case data)
 *  5. Deleted routes return 404
 *  6. executionSpec is present in DB
 *  7. testCase.input is JSON array format
 */

const http = require('http');
require('dotenv').config();
const mongoose = require('mongoose');
const Problem = require('./models/Problem');

function post(path, body) {
    return new Promise((resolve, reject) => {
        const data = JSON.stringify(body);
        const req = http.request({
            hostname: 'localhost', port: 5000, path, method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) }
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

function get(path) {
    return new Promise((resolve, reject) => {
        const req = http.request({ hostname: 'localhost', port: 5000, path, method: 'GET' }, res => {
            let raw = '';
            res.on('data', d => raw += d);
            res.on('end', () => resolve({ status: res.statusCode, body: raw }));
        });
        req.on('error', reject);
        req.end();
    });
}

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

async function main() {
    await mongoose.connect(process.env.MONGO_URI);

    // Find Two Sum
    const problem = await Problem.findOne({ title: 'Two Sum' });
    if (!problem) { console.error('Two Sum not found'); process.exit(1); }

    const id = problem._id.toString();

    // Test 1: DB — executionSpec present
    const hasSpec = !!(problem.executionSpec && problem.executionSpec.python);
    const specOk = hasSpec && problem.executionSpec.python.templateId === 'VALUE_RETURN';
    console.log(`[DB/SPEC]    executionSpec.python.templateId=${problem.executionSpec?.python?.templateId} — ${specOk ? 'PASS' : 'FAIL'}`);

    // Test 2: DB — testCase.input is JSON array format
    const firstInput = problem.testCases[0]?.input;
    let inputIsJsonArray = false;
    try {
        const parsed = JSON.parse(firstInput);
        inputIsJsonArray = Array.isArray(parsed);
    } catch { }
    console.log(`[DB/INPUT]   testCase[0].input=${firstInput} — ${inputIsJsonArray ? 'PASS (JSON array)' : 'FAIL (not JSON array)'}`);

    await mongoose.disconnect();

    // Test 3: RUN mode — correct code → AC
    const r1 = await post('/api/judge/execute', { problemId: id, code: CORRECT_PYTHON, language: 'python', mode: 'RUN' });
    const runAC = r1.body.verdict === 'AC' && r1.body.passed === 1;
    const noExpected = !JSON.stringify(r1.body).includes('"expected"');
    console.log(`[RUN/AC]     verdict=${r1.body.verdict} passed=${r1.body.passed}/${r1.body.total} noExpected=${noExpected} — ${runAC && noExpected ? 'PASS' : 'FAIL'}`);

    // Test 4: RUN mode — wrong code → WA (no expected in response)
    const r2 = await post('/api/judge/execute', { problemId: id, code: WRONG_PYTHON, language: 'python', mode: 'RUN' });
    const runWA = r2.body.verdict === 'WA' && r2.body.passed === 0;
    const noExpected2 = !JSON.stringify(r2.body).includes('"expected"');
    console.log(`[RUN/WA]     verdict=${r2.body.verdict} passed=${r2.body.passed}/${r2.body.total} noExpected=${noExpected2} — ${runWA && noExpected2 ? 'PASS' : 'FAIL'}`);

    // Test 5: SUBMIT mode — correct code → AC
    const r3 = await post('/api/judge/execute', { problemId: id, code: CORRECT_PYTHON, language: 'python', mode: 'SUBMIT' });
    const submitAC = r3.body.verdict === 'AC';
    const noCases = !r3.body.cases;
    console.log(`[SUBMIT/AC]  verdict=${r3.body.verdict} noCases=${noCases} — ${submitAC && noCases ? 'PASS' : 'FAIL'}`);

    // Test 6: SUBMIT mode — wrong code → WA (no per-case data)
    const r4 = await post('/api/judge/execute', { problemId: id, code: WRONG_PYTHON, language: 'python', mode: 'SUBMIT' });
    const submitWA = r4.body.verdict === 'WA';
    const noCases2 = !r4.body.cases;
    console.log(`[SUBMIT/WA]  verdict=${r4.body.verdict} noCases=${noCases2} — ${submitWA && noCases2 ? 'PASS' : 'FAIL'}`);

    // Test 7: Deleted routes return 404
    const d1 = await post('/api/judge/run', {});
    const d2 = await post('/api/judge/submit', {});
    const d3 = await post('/api/compiler/run', {});
    console.log(`[DELETED]    /judge/run=${d1.status} /judge/submit=${d2.status} /compiler/run=${d3.status} — ${d1.status === 404 && d2.status === 404 && d3.status === 404 ? 'PASS' : 'FAIL'}`);

    console.log('\nDONE');
}

main().catch(err => { console.error('Test failed:', err.message); process.exit(1); });
