// test-adapter2.js — write generated code to file for inspection
const fs = require("fs");
const { buildExecutable } = require("./execution");
const { executeWithPiston } = require("./execution/runtimeClient");

const functionSignature = {
    functionName: "climbStairs",
    params: [{ name: "n", type: "int" }],
    returnType: "int",
    inputMode: "lines"
};

const userCode = `class Solution:
    def climbStairs(self, n: int) -> int:
        if n <= 2: return n
        a, b = 1, 2
        for _ in range(3, n + 1):
            a, b = b, a + b
        return b
`;

const testInput = "5";

const { runtimeLanguage, executableSourceCode } = buildExecutable({
    userCode,
    stdin: testInput,
    language: "python",
    executionModel: "FUNCTION",
    functionSignature
});

fs.writeFileSync("generated_code.py", executableSourceCode);
console.log("runtimeLanguage:", runtimeLanguage);
console.log("Generated code written to generated_code.py");

executeWithPiston({ language: runtimeLanguage, code: executableSourceCode, stdin: testInput })
    .then(run => {
        console.log("stdout:", JSON.stringify(run.stdout));
        console.log("stderr:", JSON.stringify(run.stderr));
        console.log("code:", run.code);
    })
    .catch(e => console.error("ERROR:", e.message));
