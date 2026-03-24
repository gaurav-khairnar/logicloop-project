// test-adapter.js — inspect the generated code from the python adapter
const { buildExecutable, resolveExecutionModel, resolveFunctionSignature, getLanguageKey } = require("./execution");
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

console.log("runtimeLanguage:", runtimeLanguage);
console.log("--- Generated code ---");
console.log(executableSourceCode);
console.log("--- End ---");

executeWithPiston({ language: runtimeLanguage, code: executableSourceCode, stdin: testInput })
    .then(run => {
        console.log("\nstdout:", JSON.stringify(run.stdout));
        console.log("stderr:", JSON.stringify(run.stderr));
        console.log("code:", run.code);
        const actual = (run.stdout || "").trim();
        console.log("MATCH:", actual === "8", "| got:", JSON.stringify(actual), "| want: \"8\"");
    })
    .catch(e => console.error("ERROR:", e.message));
