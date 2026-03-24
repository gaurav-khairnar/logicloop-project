/**
 * test-submit-ac-isolated.js
 * Single isolated test: SUBMIT mode with correct code.
 * Run this alone (no other Piston calls before it) to avoid rate limiting.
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

const CORRECT_PYTHON = `class Solution:
    def twoSum(self, nums, target):
        seen = {}
        for i, n in enumerate(nums):
            if target - n in seen:
                return [seen[target - n], i]
            seen[n] = i
        return []`;

async function main() {
    await mongoose.connect(process.env.MONGO_URI);
    const problem = await Problem.findOne({ title: 'Two Sum' });
    await mongoose.disconnect();

    const id = problem._id.toString();
    console.log(`Testing SUBMIT/AC for problem: ${problem.title} (${id})`);
    console.log(`testCases: ${problem.testCases.length} total, ${problem.testCases.filter(t => t.isVisible).length} visible`);

    const r = await post('/api/judge/execute', {
        problemId: id, code: CORRECT_PYTHON, language: 'python', mode: 'SUBMIT'
    });

    console.log('\nRaw response:');
    console.log(JSON.stringify(r.body, null, 2));
    console.log(`\n[SUBMIT/AC] verdict=${r.body.verdict} passed=${r.body.passed}/${r.body.total} noCases=${!r.body.cases}`);
    console.log(r.body.verdict === 'AC' ? 'PASS' : 'FAIL');
}

main().catch(err => { console.error('Test failed:', err.message); process.exit(1); });
