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

    // Raw SUBMIT response
    const r = await post('/api/judge/execute', { problemId, code: correctCode, language: 'python', mode: 'SUBMIT' });
    process.stdout.write('HTTP status: ' + r.status + '\n');
    process.stdout.write('Raw body: ' + JSON.stringify(r.body, null, 2) + '\n');
}

main().catch(e => { process.stderr.write('ERROR: ' + e.message + '\n'); process.exit(1); });
