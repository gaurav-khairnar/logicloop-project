// test-pipeline.js — quick end-to-end test of the FUNCTION judge pipeline
require("dotenv").config();
const mongoose = require("mongoose");
const Problem = require("./models/Problem");
const { buildExecutable, resolveExecutionModel, resolveFunctionSignature, getLanguageKey } = require("./execution");
const { executeWithPiston } = require("./execution/runtimeClient");

function normalize(str) { return (str || "").trim().replace(/\r\n/g, "\n"); }

async function testProblem(title, language) {
    const p = await Problem.findOne({ title }).lean();
    if (!p) { console.log("NOT FOUND:", title); return; }

    const executionModel = resolveExecutionModel(p);
    const langKey = getLanguageKey(language);
    const functionSignature = resolveFunctionSignature(p, langKey);

    console.log("\n--- " + title + " [" + language + "] ---");
    console.log("model:", executionModel, "| fn:", functionSignature?.functionName, "| TCs:", p.testCases.length);

    if (!functionSignature) {
        console.log("  ERROR: no functionSignature found");
        return;
    }

    let passed = 0;
    for (const tc of p.testCases) {
        let run;
        try {
            const { runtimeLanguage, executableSourceCode } = buildExecutable({
                userCode: p.starterCode[language],
                stdin: tc.input,
                language,
                executionModel,
                functionSignature
            });
            run = await executeWithPiston({ language: runtimeLanguage, code: executableSourceCode, stdin: tc.input });
        } catch (e) {
            console.log("  BUILD/RUN ERROR:", e.message);
            continue;
        }

        const actual = normalize(run.stdout);
        const expected = normalize(tc.expectedOutput);
        const ok = actual === expected && !run.stderr;
        if (ok) {
            passed++;
        } else {
            console.log("  FAIL | input:", JSON.stringify(tc.input));
            console.log("        got:", JSON.stringify(actual), "| want:", JSON.stringify(expected));
            if (run.stderr) console.log("        stderr:", run.stderr.slice(0, 150));
        }
    }
    console.log("  Result:", passed === p.testCases.length ? "AC ✓" : passed + "/" + p.testCases.length + " passed");
}

mongoose.connect(process.env.MONGO_URI).then(async () => {
    await testProblem("Climbing Stairs", "python");
    await testProblem("Two Sum", "python");
    await testProblem("Valid Parentheses", "python");
    await testProblem("Single Number", "python");
    mongoose.disconnect();
}).catch(e => console.error("DB ERROR:", e.message));
