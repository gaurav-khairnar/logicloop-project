// test-cpp-debug.js — inspect generated C++ code and full error
const fs = require("fs");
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

const testInput = "[2,7,11,15]\n9";

const { runtimeLanguage, executableSourceCode } = buildExecutable({
    userCode: userCppCode,
    stdin: testInput,
    language: "cpp",
    executionModel: "FUNCTION",
    functionSignature
});

fs.writeFileSync("generated_twosum.cpp", executableSourceCode);
console.log("Generated C++ written to generated_twosum.cpp");

executeWithPiston({ language: runtimeLanguage, code: executableSourceCode, stdin: testInput })
    .then(run => {
        console.log("stdout:", JSON.stringify(run.stdout));
        console.log("stderr:", JSON.stringify(run.stderr));
        console.log("code:", run.code);
    })
    .catch(e => console.error("ERROR:", e.message));
