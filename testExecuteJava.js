const { generate } = require('./execution/generator/programGenerator');
const { executeWithDocker } = require('./execution/dockerRuntimeClient');
const mongoose = require('mongoose');
const Problem = require('./models/Problem');
const fs = require('fs');
require('dotenv').config();

async function run() {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/leetcodeDB');
  const problem = await Problem.findOne({ title: /Palindrome/ });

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

  const sourceCode = generate({
    executionSpec: problem.executionSpec.java,
    testCase: problem.testCases[0],
    userCode: code,
    language: 'java'
  });

  const res = await executeWithDocker({ language: 'java', code: sourceCode });
  fs.writeFileSync('debug_result.json', JSON.stringify({ sourceCode, res }, null, 2));

  process.exit(0);
}

run();
