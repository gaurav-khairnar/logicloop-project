# Judge System Detailed Guide

This document explains the judge system in detail: each file, why it exists, and the logic behind the architecture.

## 1) Big Picture

The judge uses a **closed 5-layer execution architecture**:

1. `ExecutionSpec` (what to execute)
2. `ProgramGenerator` (build standalone runnable source)
3. `ExecutionEngine` / `runtimeClient` (compile + run)
4. `VerdictComparator` (single verdict authority)
5. `PerformanceReporter` (metrics only)

Pipeline:

`executionSpec -> programGenerator -> runtimeClient -> verdictComparator -> performanceReporter`

### Why this architecture exists

- Removes ambiguity and hidden behavior.
- Prevents frontend from deciding correctness.
- Prevents silent fallback paths that cause nondeterministic behavior.
- Makes debugging easier: failures map cleanly to one layer.

## 2) Core Concepts

### 2.1 ExecutionSpec is mandatory

`executionSpec` defines exactly how a problem-language pair should be executed:

- which template to use (`templateId`)
- function signature (params, return type) where needed
- deterministic comparison behavior

Without it, execution is not allowed.

### 2.2 Templates are the only extension point

Supported templates:

- `VALUE_RETURN`
- `STRUCT_LINKED_LIST`
- `STRUCT_BINARY_TREE`
- `STRUCT_GRAPH`
- `STDIN_PROGRAM`

This avoids ad-hoc adapters and runtime guessing.

### 2.3 Structured input is constructed, not parsed heuristically

For structured templates, the generator injects judge harness code that:

- builds linked lists / trees / graph structures
- calls user solution
- serializes output in deterministic form

`stdin` remains empty for structured problems.

### 2.4 One verdict authority

Only comparator decides: `AC/WA/RE/TLE/MLE`.

No frontend normalization/comparison.
No duplicate verdict logic elsewhere.

### 2.5 Infra errors are not user errors

If runtime backend is overloaded/unavailable:

- return `SYSTEM_BUSY` (429 path) or `SYSTEM_ERROR`
- never misreport as WA/RE

## 3) Backend File-by-File

## 3.1 `backend/routes/judgeRoutes.js`

### Responsibility

Single API entrypoint for execution (`POST /api/judge/execute`) for both:

- `RUN`: visible tests only, case breakdown allowed
- `SUBMIT`: all tests, no per-case leak

### Internal flow

1. Validate request fields and language.
2. Load problem from DB.
3. Enforce execution contract:
   - `executionSpec` must exist
   - `templateId` must be valid
4. Select test cases by mode.
5. For each case:
   - call generator
   - call runtime client
   - if infra error: return 503 system verdict
   - compare output with comparator
6. Aggregate and return:
   - verdict
   - pass counts
   - performance
   - RUN-only cases (input/actual/status)

### Behind logic

- A single route removes run/submit divergence.
- Contract assertions fail fast on misconfiguration (500), avoiding hidden fallback behavior.
- SUBMIT never exposes hidden-case internals.

## 3.2 `backend/execution/runtimeClient.js`

### Responsibility

Execute generated code through Piston and return raw runtime data.

### Output shape

- success path: `stdout`, `stderr`, `exitCode`, `wallMs`, `peakMemKb`
- infra failure path:
  - `{ systemError: 'SYSTEM_BUSY', retryAfterMs }` for HTTP 429
  - `{ systemError: 'SYSTEM_ERROR' }` for other infra failures

### Behind logic

Keeps runtime transport concerns isolated from verdict logic.
Comparator should not handle network/rate-limit semantics.

## 3.3 `backend/execution/comparator/verdictComparator.js`

### Responsibility

Single place for verdict decisions.

### Precedence

1. `RE`: non-zero exit OR stderr has content
2. `TLE`: `wallMs > timeLimitMs`
3. `MLE`: `peakMemKb > memLimitKb`
4. `WA`: normalized mismatch
5. `AC`: normalized match

### Helper logic

- `normalize()` standardizes line endings + trims whitespace.
- `setEqual()` supports order-independent comparison when deterministic is false.

### Behind logic

One file, one policy prevents inconsistent verdicts across routes/UI.

## 3.4 `backend/execution/performance/performanceReporter.js`

### Responsibility

Produce display-only performance object:

- measured: runtime, memory
- limits: time/memory limits
- metadata: theoretical time/space complexity

### Behind logic

Performance is orthogonal to correctness decision.
Comparator decides verdict; reporter only reports metrics.

## 3.5 `backend/execution/generator/programGenerator.js`

### Responsibility

Given `(executionSpec, testCase, userCode, language)`, pick template and generate standalone source.

### Guarantees

- validates spec before generation
- fails if template missing/unsupported language

### Behind logic

A unified generator removes per-language execution branches in routes.

## 3.6 `backend/execution/spec/executionSpec.schema.js`

### Responsibility

Defines allowed templates and types for the closed system.

### Behind logic

Schema bounds complexity and blocks unsupported runtime shapes.

## 3.7 `backend/execution/spec/executionSpec.validator.js`

### Responsibility

Enforce schema constraints for one language spec or full problem spec.

### Validates

- template validity
- deterministic flag
- function signatures and typed returns where required

### Behind logic

Validation early means runtime behavior is predictable and deterministic.

## 3.8 Template files (Generator Layer)

- `backend/execution/generator/templates/VALUE_RETURN.js`
- `backend/execution/generator/templates/STRUCT_LINKED_LIST.js`
- `backend/execution/generator/templates/STRUCT_BINARY_TREE.js`
- `backend/execution/generator/templates/STRUCT_GRAPH.js`
- `backend/execution/generator/templates/STDIN_PROGRAM.js`

### Responsibility

Each template injects language-specific harness code to:

1. construct inputs
2. call user solution
3. serialize output

### Special note on `STDIN_PROGRAM`

Pass-through template: user code is treated as full program.
Used for classic stdin/stdout problems.

### Behind logic

Templates isolate data-shape complexity and keep `judgeRoutes` simple.

## 4) Frontend File-by-File

## 4.1 `src/pages/ProblemPage.js`

### Responsibility

UI orchestration for Run/Submit:

- sends one request to `/api/judge/execute`
- renders backend verdict directly
- stores no local verdict logic

### Important behavior

- handles `SYSTEM_BUSY`/`SYSTEM_ERROR` as infrastructure states
- includes performance block rendering (verdict/runtime/memory/limits/complexity)
- for RUN uses backend `cases`; for SUBMIT hides per-case data

### Behind logic

Frontend is renderer only, not judge authority.

## 4.2 `src/components/solver/ExecutionPanel.js`

### Responsibility

Display layer for result panel:

- verdict banner
- RUN case table (`input`, `actual`, `status`)
- performance section

### Security behavior

No expected output column.
No frontend comparison.

### Behind logic

Avoids leakage of hidden answers and avoids duplicate correctness logic.

## 5) Tests

Files:

- `backend/tests/judge/helpers.js`
- `backend/tests/judge/valueReturn.test.js`
- `backend/tests/judge/structLinkedList.test.js`
- `backend/tests/judge/structBinaryTree.test.js`
- `backend/tests/judge/structGraph.test.js`
- `backend/tests/judge/stdinProgram.test.js`

### What they verify

For each template:

- Correct output -> `AC`
- Wrong output -> `WA`
- Crash path -> `RE`
- Time exceed simulation -> `TLE`

### Behind logic

Template-level golden tests guarantee the contract across all execution shapes.

## 6) Contract Doc

`docs/execution-contract.md` is the short frozen rules document.

This file (`judge-system-detailed.md`) is the explanatory companion.

## 7) End-to-End Request Walkthrough

When user clicks Run/Submit:

1. Frontend posts `{ problemId, code, language, mode }`.
2. Route loads problem + executionSpec.
3. Generator builds standalone source for each case.
4. Runtime executes source in Piston.
5. Comparator returns verdict.
6. Reporter adds metrics.
7. Response is returned and rendered as-is by frontend.

## 8) Why this design is reliable

- No guessing: everything explicit in executionSpec/templates.
- No split authority: comparator only.
- No hidden route branches: single pipeline.
- Deterministic debugging: issue location is clear by layer.
- Security-preserving responses: hidden expected values never exposed.

## 9) Practical debugging map

If something fails, check in this order:

1. `executionSpec` validity (`validator`, schema)
2. template generation output (`programGenerator`, template file)
3. runtime transport/infra (`runtimeClient`)
4. verdict policy (`verdictComparator`)
5. response rendering (`ProblemPage`, `ExecutionPanel`)

This sequence matches the execution pipeline and minimizes false leads.
