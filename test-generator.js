/**
 * test-generator.js — Diagnose the generated program for Two Sum
 */
require('dotenv').config();
const mongoose = require('mongoose');
const Problem = require('./models/Problem');
const { generate } = require('./execution/generator/programGenerator');

async function main() {
    await mongoose.connect(process.env.MONGO_URI);
    const problem = await Problem.findOne({ title: 'Two Sum' });
    await mongoose.disconnect();

    const spec = problem.executionSpec.python;
    const tc = problem.testCases[0];

    console.log('=== ExecutionSpec ===');
    console.log(JSON.stringify(spec, null, 2));
    console.log('\n=== TestCase ===');
    console.log('input:', tc.input);
    console.log('expectedOutput:', tc.expectedOutput);
    console.log('isVisible:', tc.isVisible);

    const userCode = `class Solution:
    def twoSum(self, nums, target):
        seen = {}
        for i, n in enumerate(nums):
            if target - n in seen:
                return [seen[target - n], i]
            seen[n] = i
        return []`;

    try {
        const generated = generate({
            executionSpec: spec,
            testCase: tc,
            userCode,
            language: 'python'
        });
        console.log('\n=== Generated Program ===');
        console.log(generated);
    } catch (err) {
        console.error('Generation failed:', err.message);
    }
}

main().catch(console.error);
