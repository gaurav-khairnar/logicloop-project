# Execution Contract (Frozen)

This system uses a closed 5-layer pipeline:

`executionSpec -> programGenerator -> runtimeClient -> verdictComparator -> performanceReporter`

## Non-negotiable rules

1. User code is never executed directly for structured templates.
2. `stdin` is empty for structured problems.
3. `executionSpec` is mandatory per language.
4. Templates are the only extension point (`VALUE_RETURN`, `STRUCT_LINKED_LIST`, `STRUCT_BINARY_TREE`, `STRUCT_GRAPH`, `STDIN_PROGRAM`).
5. No silent fallback is allowed anywhere in the pipeline.

## Runtime assertions (enforced)

The runtime rejects contract violations with hard server errors:

1. Missing `executionSpec` for selected language.
2. Invalid or missing `templateId`.
3. Structured template trying to execute raw user code directly.
4. Structured template with non-empty stdin.

## Failure semantics

1. Infrastructure failures are not user verdicts.
2. HTTP 429 from runtime returns `SYSTEM_BUSY` with `retryAfterMs`.
3. Runtime service failures return `SYSTEM_ERROR`.
4. Verdicts (`AC`, `WA`, `RE`, `TLE`, `MLE`) are produced only by `verdictComparator`.
