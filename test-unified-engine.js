const http = require('http');
require('dotenv').config();

function post(path, body) {
    return new Promise((resolve, reject) => {
        const data = JSON.stringify(body);
        const req = http.request({
            hostname: 'localhost', port: 5000, path, method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) }
        }, (res) => {
            let raw = '';
            res.on('data', c => raw += c);
            res.on('end', () => {
                try { resolve({ status: res.statusCode, body: JSON.parse(raw) }); }
                catch (e) { resolve({ status: res.statusCode, body: raw }); }
            });
        });
        req.on('error', reject);
        req.write(data);
        req.end();
    });
}

async function main() {
    const mongoose = require('mongoose');
    const Problem = require('./models/Problem');
    await mongoose.connect(process.env.MONGO_URI);
    const p = await Problem.findOne({ title: 'Two Sum' });
    await mongoose.disconnect();

    if (!p) { console.error('Two Sum not found'); process.exit(1); }
    const problemId = p._id.toString();
    console.log('problemId:', problemId);
    console.log('Total testCases:', p.testCases.length);
    console.log('Visible testCases:', p.testCases.filter(tc => tc.isVisible).length);

    const correctCode = [
        'class Solution:',
        '    def twoSum(self, nums: list, target: int) -> list:',
        '        seen = {}',
        '        for i, num in enumerate(nums):',
        '            comp = target - num',
        '            if comp in seen:',
        '                return [seen[comp], i]',
        '            seen[num] = i',
        '        return []'
    ].join('\n');

    // Test RUN mode
    console.log('\n--- RUN mode ---');
    const runResult = await post('/api/judge/execute', {
        problemId, code: correctCode, language: 'python', mode: 'RUN'
    });
    console.log('Status:', runResult.status);
    console.log('Verdict:', runResult.body.verdict);
    console.log('Passed:', runResult.body.passed, '/', runResult.body.total);
    console.log('Cases:', JSON.stringify(runResult.body.cases));
    console.log('Has "expected" in response:', 'expected' in runResult.body);

    // Test SUBMIT mode
    console.log('\n--- SUBMIT mode ---');
    const subResult = await post('/api/judge/execute', {
        problemId, code: correctCode, language: 'python', mode: 'SUBMIT'
    });
    console.log('Status:', subResult.status);
    console.log('Verdict:', subResult.body.verdict);
    console.log('Passed:', subResult.body.passed, '/', subResult.body.total);
    console.log('Has "cases" in response:', 'cases' in subResult.body);

    // Test WA case — wrong code
    const wrongCode = [
        'class Solution:',
        '    def twoSum(self, nums: list, target: int) -> list:',
        '        return [0, 0]  # always wrong'
    ].join('\n');

    console.log('\n--- SUBMIT mode (wrong code) ---');
    const waResult = await post('/api/judge/execute', {
        problemId, code: wrongCode, language: 'python', mode: 'SUBMIT'
    });
    console.log('Status:', waResult.status);
    console.log('Verdict:', waResult.body.verdict);
    console.log('Passed:', waResult.body.passed, '/', waResult.body.total);
}

main().catch(e => { console.error('ERROR:', e.message); process.exit(1); });
