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

    const problemId = p._id.toString();
    const visible = p.testCases.filter(tc => tc.isVisible).length;
    const total = p.testCases.length;
    process.stdout.write(`DB: ${visible} visible / ${total} total testCases\n`);

    const correctCode = [
        'class Solution:',
        '    def twoSum(self, nums: list, target: int) -> list:',
        '        seen = {}',
        '        for i, num in enumerate(nums):',
        '            comp = target - num',
        '            if comp in seen: return [seen[comp], i]',
        '            seen[num] = i',
        '        return []'
    ].join('\n');

    const wrongCode = [
        'class Solution:',
        '    def twoSum(self, nums: list, target: int) -> list:',
        '        return [0, 0]'
    ].join('\n');

    // 1. Correct code, RUN mode
    let r = await post('/api/judge/execute', { problemId, code: correctCode, language: 'python', mode: 'RUN' });
    process.stdout.write(`[CORRECT/RUN]    verdict=${r.body.verdict} passed=${r.body.passed}/${r.body.total} hasExpected=${JSON.stringify(r.body).includes('"expected"')}\n`);

    // 2. Correct code, SUBMIT mode
    r = await post('/api/judge/execute', { problemId, code: correctCode, language: 'python', mode: 'SUBMIT' });
    process.stdout.write(`[CORRECT/SUBMIT] verdict=${r.body.verdict} passed=${r.body.passed}/${r.body.total} hasCases=${!!r.body.cases}\n`);

    // 3. Wrong code, RUN mode (should be WA on visible case)
    r = await post('/api/judge/execute', { problemId, code: wrongCode, language: 'python', mode: 'RUN' });
    process.stdout.write(`[WRONG/RUN]      verdict=${r.body.verdict} passed=${r.body.passed}/${r.body.total}\n`);

    // 4. Wrong code, SUBMIT mode (should be WA)
    r = await post('/api/judge/execute', { problemId, code: wrongCode, language: 'python', mode: 'SUBMIT' });
    process.stdout.write(`[WRONG/SUBMIT]   verdict=${r.body.verdict} passed=${r.body.passed}/${r.body.total}\n`);

    // 5. Verify /api/compiler/run is gone (404)
    r = await post('/api/compiler/run', { code: correctCode, language_id: 'python', stdin: '' });
    process.stdout.write(`[COMPILER/RUN]   status=${r.status} (expect 404)\n`);

    // 6. Verify /api/judge/submit is gone (404)
    r = await post('/api/judge/submit', { problemId, code: correctCode, language: 'python' });
    process.stdout.write(`[JUDGE/SUBMIT]   status=${r.status} (expect 404)\n`);

    process.stdout.write('DONE\n');
}

main().catch(e => { process.stderr.write('ERROR: ' + e.message + '\n'); process.exit(1); });
