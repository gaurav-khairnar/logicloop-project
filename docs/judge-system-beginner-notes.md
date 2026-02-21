# Judge System Beginner Notes

This is a simple explanation of how your judge works.

## What this system does

When a user clicks **Run** or **Submit**:

1. Backend reads problem config (`executionSpec`)
2. Backend builds a full runnable program (with template)
3. Backend sends that program to runtime (Piston)
4. Backend compares output with expected output
5. Backend sends verdict + performance to frontend

Frontend only shows results. Frontend does not decide correctness.

## Main idea in one line

**One pipeline, one verdict authority, no fallback guessing.**

## The 5 layers (easy)

1. **ExecutionSpec**: rule sheet for this problem/language
2. **ProgramGenerator**: creates runnable code using template
3. **RuntimeClient**: compiles/runs code in Piston
4. **VerdictComparator**: decides AC/WA/RE/TLE/MLE
5. **PerformanceReporter**: adds runtime/memory info

---

## File-by-file (simple)

## 1) `backend/routes/judgeRoutes.js`

This is the main judge API route.

- takes `problemId`, `code`, `language`, `mode`
- mode `RUN` => only visible test cases
- mode `SUBMIT` => all test cases
- runs full pipeline for each case
- returns final verdict and performance

Important:

- no silent fallback
- if spec/template is missing, it fails loudly
- hidden expected outputs are not leaked on submit

## 2) `backend/execution/runtimeClient.js`

This file talks to Piston.

- sends generated code for execution
- gets back stdout/stderr/exitCode/time/memory

If infrastructure fails:

- HTTP 429 => `SYSTEM_BUSY` + `retryAfterMs`
- other runtime failures => `SYSTEM_ERROR`

This avoids false WA/RE when problem is actually server-side.

## 3) `backend/execution/comparator/verdictComparator.js`

This is the **only place** that decides verdict.

Order of checks:

1. crash/stderr => `RE`
2. time over limit => `TLE`
3. memory over limit => `MLE`
4. output mismatch => `WA`
5. otherwise => `AC`

Also has `normalize()` so output comparison is consistent.

## 4) `backend/execution/generator/programGenerator.js`

Chooses template from spec and generates complete runnable code.

- validates spec first
- fails if template not supported

So judge route does not need custom logic per problem type.

## 5) `backend/execution/spec/executionSpec.schema.js`

Defines allowed templates and allowed types.

Think of this as allowed "shape" of judge configs.

## 6) `backend/execution/spec/executionSpec.validator.js`

Checks that each problem's `executionSpec` is valid.

Stops bad config early before runtime errors.

## 7) Template files

- `backend/execution/generator/templates/VALUE_RETURN.js`
- `backend/execution/generator/templates/STRUCT_LINKED_LIST.js`
- `backend/execution/generator/templates/STRUCT_BINARY_TREE.js`
- `backend/execution/generator/templates/STRUCT_GRAPH.js`
- `backend/execution/generator/templates/STDIN_PROGRAM.js`

What templates do:

- create inputs in correct structure
- call user function/program
- serialize output in stable format

`STDIN_PROGRAM` is pass-through style for classic stdin/stdout problems.

## 8) `backend/execution/performance/performanceReporter.js`

Creates performance data shown in UI:

- runtime
- memory
- time limit
- memory limit
- theoretical time/space complexity

Performance is for display and analysis, not for WA/AC logic.

## 9) `src/pages/ProblemPage.js`

Handles Run/Submit button actions and API calls.

- sends one request to judge endpoint
- shows backend verdict directly
- does not calculate verdict in frontend

Also renders summary metrics from backend response.

## 10) `src/components/solver/ExecutionPanel.js`

Shows result panel.

- verdict banner
- case breakdown for RUN
- performance block

Security point:

- no Expected Output column in run table

## 11) Test files (`backend/tests/judge/*`)

Each template has tests for:

- correct answer => `AC`
- wrong answer => `WA`
- crash => `RE`
- long execution => `TLE`

This protects the execution contract from regressions.

---

## Why this architecture is good

- predictable behavior
- easier debugging
- no hidden magic logic
- safer output handling
- same behavior across Run and Submit pipeline

---

## Quick debug checklist

If something breaks, check in this order:

1. `executionSpec` valid?
2. generated code correct?
3. runtime call successful?
4. comparator verdict logic correct?
5. frontend only rendering (not judging)?

---

## Tiny example flow

User clicks **Run** for linked-list problem:

1. route loads linked-list `executionSpec`
2. linked-list template builds `ListNode` input
3. runtime executes generated program
4. comparator checks output + limits
5. frontend displays returned verdict

Done.
