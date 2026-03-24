/**
 * test-java-cpp.js — Diagnose Java and C++ generated programs
 */
require('dotenv').config();
const mongoose = require('mongoose');
const Problem = require('./models/Problem');
const { generate } = require('./execution/generator/programGenerator');
const { executeWithPiston } = require('./execution/runtimeClient');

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

async function main() {
    await mongoose.connect(process.env.MONGO_URI);
    const problem = await Problem.findOne({ title: 'Two Sum' });
    await mongoose.disconnect();

    const tc = problem.testCases[0];
    console.log('TestCase:', JSON.stringify(tc));

    // Java
    console.log('\n=== JAVA GENERATED PROGRAM ===');
    const javaSpec = problem.executionSpec.java;
    const javaCode = generate({ executionSpec: javaSpec, testCase: tc, userCode: CORRECT_JAVA, language: 'java' });
    console.log(javaCode);

    console.log('\n=== JAVA EXECUTION ===');
    const javaRun = await executeWithPiston({ language: 'java', code: javaCode, stdin: '' });
    console.log('stdout:', JSON.stringify(javaRun.stdout));
    console.log('stderr:', JSON.stringify(javaRun.stderr));
    console.log('exitCode:', javaRun.exitCode);

    // C++
    console.log('\n=== C++ GENERATED PROGRAM ===');
    const cppSpec = problem.executionSpec.cpp;
    const cppCode = generate({ executionSpec: cppSpec, testCase: tc, userCode: CORRECT_CPP, language: 'cpp' });
    console.log(cppCode);

    console.log('\n=== C++ EXECUTION ===');
    const cppRun = await executeWithPiston({ language: 'cpp', code: cppCode, stdin: '' });
    console.log('stdout:', JSON.stringify(cppRun.stdout));
    console.log('stderr:', JSON.stringify(cppRun.stderr));
    console.log('exitCode:', cppRun.exitCode);
}

main().catch(console.error);
