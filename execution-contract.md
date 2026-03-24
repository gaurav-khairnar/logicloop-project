# Execution Contract

**Status: FROZEN**
**Version: 1.0**
**Date: 2026-02-19**

This document is the authoritative specification of the LogicLoop judge execution system.
Any deviation from this contract is a bug.

---

## Core Invariants

### I-1: User code is never the executable program
The judge always generates a complete standalone program via `ProgramGenerator`.
User code is injected verbatim into the generated program. It is never executed directly.

### I-2: stdin is always empty for structured problems
All input data is embedded in the generated source file.
`executeWithPiston({ ..., stdin: '' })` — always.

### I-3: All inputs are constructed, not parsed heuristically
`testCase.input` is a JSON array string: `["arg1", "arg2", ...]`.
The generated program parses this at compile time. No runtime inference.

### I-4: There is exactly one execution pipeline
`POST /api/judge/execute` — the only route.
`/api/judge/run`, `/api/judge/submit`, `/api/compiler/run` — all deleted (return 404).

### I-5: There is exactly one verdict authority
`verdictComparator.compare()` — the only function that produces verdicts.
Frontend never compares outputs. Frontend never calls `normalize()`.

### I-6: `normalize()` exists in exactly one place
`backend/execution/comparator/verdictComparator.js`
It is not duplicated anywhere.

### I-7: `expectedOutput` is never in the API response
The judge response never includes `expected` or `expectedOutput`.
Frontend can never accidentally display or compare expected output.

### I-8: Infrastructure failures are never misreported as user errors
- HTTP 429 → `SYSTEM_BUSY` (HTTP 503) — never WA or RE
- HTTP 5xx / network → `SYSTEM_ERROR` (HTTP 503) — never WA or RE

### I-9: Correctness, performance, and complexity are strictly separated
- Verdict: `compare()` only
- Performance: `report()` only (orthogonal to verdict)
- Complexity: declared in problem metadata, never inferred from execution

---

## Layer Contracts

### Layer 1 — ExecutionSpec

```json
{
  "executionSpec": {
    "templateId": "VALUE_RETURN | STRUCT_LINKED_LIST | STRUCT_BINARY_TREE | STRUCT_GRAPH | STDIN_PROGRAM",
    "functionName": "string",
    "params": [{ "name": "string", "type": "string" }],
    "returnType": "string",
    "deterministic": true
  }
}
```

- Validated at problem-save time by `executionSpec.validator.js`
- Runtime never sees an invalid spec (validator throws before execution)
- Types must be from the closed set in `executionSpec.schema.js`

### Layer 2 — ProgramGenerator

```
(executionSpec, testCase, userCode, language) → complete standalone source file
```

- Pure function — no side effects, no I/O
- Dispatches to template by `executionSpec.templateId`
- Adding a new template: touch only the template file, never the generator core

### Layer 3 — ExecutionEngine

```
(language, sourceCode, stdin='') → { stdout, stderr, exitCode, wallMs, peakMemKb }
```

- No knowledge of problem type
- No verdict logic
- No output interpretation
- `stdin` is always `''`

### Layer 4 — VerdictComparator

```
(stdout, stderr, exitCode, wallMs, peakMemKb, expected, timeLimitMs, memLimitKb, deterministic)
→ { verdict, actual, expected, detail }
```

Verdict precedence:
1. `RE` — exitCode ≠ 0 or stderr present
2. `TLE` — wallMs > timeLimitMs
3. `MLE` — peakMemKb > 0 AND peakMemKb > memLimitKb
4. `WA` — normalized(actual) ≠ normalized(expected)
5. `AC` — all correct

### Layer 5 — PerformanceReporter

```
(wallMs, peakMemKb, timeLimitMs, memLimitKb, timeComplexity, spaceComplexity)
→ { executionMs, peakMemKb, timeLimitMs, memLimitKb, timeComplexity, spaceComplexity }
```

- Never affects verdict
- `timeComplexity` and `spaceComplexity` are declared by problem setter, never inferred

---

## API Contract

### `POST /api/judge/execute`

**Request:**
```json
{
  "problemId": "string",
  "code": "string",
  "language": "python | java | cpp",
  "mode": "RUN | SUBMIT"
}
```

**RUN Response:**
```json
{
  "verdict": "AC | WA | RE | TLE | MLE",
  "passed": 1,
  "total": 1,
  "cases": [
    { "case": 1, "input": "...", "actual": "...", "passed": true, "verdict": "AC" }
  ],
  "performance": {
    "executionMs": 42,
    "peakMemKb": 0,
    "timeLimitMs": 5000,
    "memLimitKb": 262144,
    "timeComplexity": null,
    "spaceComplexity": null
  }
}
```

**SUBMIT Response:**
```json
{
  "verdict": "AC | WA | RE | TLE | MLE",
  "passed": 3,
  "total": 3,
  "performance": { ... }
}
```

**Infrastructure Failure (503):**
```json
{
  "verdict": "SYSTEM_BUSY | SYSTEM_ERROR",
  "error": "human-readable message"
}
```

**Guarantees:**
- `expected` / `expectedOutput` never appear in any response
- `cases` never appears in SUBMIT response
- `verdict` is always one of: `AC`, `WA`, `RE`, `TLE`, `MLE`, `SYSTEM_BUSY`, `SYSTEM_ERROR`

---

## Forbidden Practices

These are invalid if found anywhere in the codebase:

| Practice | Why |
|----------|-----|
| Executing user code directly | User code is never the executable |
| Parsing structured input from stdin | All inputs are constructed |
| Adapter chains | Templates are the only extensibility mechanism |
| Heuristic type detection | Types are declared in executionSpec |
| Frontend verdict logic | Verdict authority is verdictComparator.compare() only |
| Inferring complexity from runtime | Complexity is declared, never inferred |
| Silent fallbacks | Fail loudly on invalid configuration |
| `normalize()` outside verdictComparator | normalize() exists in exactly one place |

---

## Template Registry

| templateId | Use case | Supported languages |
|------------|----------|---------------------|
| `VALUE_RETURN` | Primitive/array params + return | python, java, cpp |
| `STRUCT_LINKED_LIST` | Singly linked list | python, java, cpp |
| `STRUCT_BINARY_TREE` | Binary tree (level-order) | python, java, cpp |
| `STRUCT_GRAPH` | Graph (edge list or grid) | python, java, cpp |
| `STDIN_PROGRAM` | Raw competitive programming | python, java, cpp |

Adding a new template:
1. Create `backend/execution/generator/templates/NEW_TEMPLATE.js`
2. Register in `programGenerator.js` TEMPLATES map
3. Add `templateId` to `executionSpec.schema.js` VALID_TEMPLATES
4. Never modify generator core, comparator, or existing templates

---

## Known Limitations (Piston v1)

- `peakMemKb` is always `0` — Piston v1 does not report peak memory
- MLE verdict will not trigger until Piston v2 or a memory-reporting runtime is used
- `wallMs` is measured by the judge server (network RTT included), not by Piston
- Rate limiting: Piston v1 has undocumented rate limits; SYSTEM_BUSY handles this gracefully
