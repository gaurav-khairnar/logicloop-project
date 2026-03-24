// test-cpp-twosum.js — test the user's exact C++ Two Sum code
const { buildExecutable } = require("./execution");
const { executeWithPiston } = require("./execution/runtimeClient");

const userCppCode = `#include <iostream>
#include <vector>
#include <unordered_map>

using namespace std;

class Solution {
public:
    vector<int> twoSum(vector<int>& nums, int target) {
        unordered_map<int, int> prevMap;
        
        for (int i = 0; i < nums.size(); i++) {
            int complement = target - nums[i];
            
            if (prevMap.find(complement) != prevMap.end()) {
                return {prevMap[complement], i};
            }
            
            prevMap[nums[i]] = i;
        }
        return {};
    }
};`;

const functionSignature = {
    functionName: "twoSum",
    params: [{ name: "nums", type: "int[]" }, { name: "target", type: "int" }],
    returnType: "int[]",
    inputMode: "lines"
};

const testCases = [
    { input: "[2,7,11,15]\n9", expected: "[0,1]" },
    { input: "[3,2,4]\n6", expected: "[1,2]" },
    { input: "[3,3]\n6", expected: "[0,1]" }
];

async function run() {
    let passed = 0;
    for (const tc of testCases) {
        const { runtimeLanguage, executableSourceCode } = buildExecutable({
            userCode: userCppCode,
            stdin: tc.input,
            language: "cpp",
            executionModel: "FUNCTION",
            functionSignature
        });

        const result = await executeWithPiston({ language: runtimeLanguage, code: executableSourceCode, stdin: tc.input });
        const actual = (result.stdout || "").trim().replace(/\r\n/g, "\n");
        const ok = actual === tc.expected && !result.stderr;
        if (ok) {
            passed++;
            console.log("  PASS | input:", JSON.stringify(tc.input), "| got:", JSON.stringify(actual));
        } else {
            console.log("  FAIL | input:", JSON.stringify(tc.input));
            console.log("        got:", JSON.stringify(actual), "| want:", JSON.stringify(tc.expected));
            if (result.stderr) console.log("        stderr:", result.stderr.slice(0, 200));
        }
    }
    console.log("\nResult:", passed === testCases.length ? "AC ✓" : passed + "/" + testCases.length + " passed");
}

run().catch(e => console.error("ERROR:", e.message));
