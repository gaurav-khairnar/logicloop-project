const fs = require('fs');

async function run() {
  try {
    const pRes = await fetch('http://localhost:5000/api/problems');
    const problems = await pRes.json();
    const problem = problems.find(p => p.title.includes('Palindrome')) || problems[0];

    // Assuming it's the Palindrome Number problem
    const code = `
class Solution {
    public boolean isPalindrome(int x) {
        if (x < 0) return false;
        int rev = 0;
        int tmp = x;
        while (tmp > 0) {
            rev = rev * 10 + tmp % 10;
            tmp /= 10;
        }
        return rev == x;
    }
}
    `;

    const res = await fetch('http://localhost:5000/api/judge/execute', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        problemId: problem._id,
        language: 'java',
        mode: 'RUN',
        code: code
      })
    });
    
    const data = await res.json();
    fs.writeFileSync('result.json', JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    fs.writeFileSync('result.json', JSON.stringify({ error: err.message, stack: err.stack }), 'utf-8');
  }
}

run();
