# Architecture and decisions

## Current boundary

Static HTML and classic scripts keep the original demo usable from disk. The JS oracle enumerates all nonempty segments independently of Kadane's algorithm. Exhaustive depth-first generation visits 5 + 25 + 125 + 625 + 3125 arrays. Deletion then same-sign magnitude reduction strictly decreases (length, sum of absolute values) lexicographically. Restart after each successful change. The original unbounded shrink helper uses these moves. The interactive search is budgeted as described below.

## Decision 1 · Browser compiler spike

Evaluate [browsercc](https://github.com/BertalanD/browsercc) with [browser_wasi_shim](https://github.com/bjorn3/browser_wasi_shim). Clang and LLD produce a WASI module from a C++17 translation unit. This avoids a paid backend and keeps execution local. Cost is a large toolchain download and a narrower ABI than a desktop judge. The initial spike used public fixtures. See Decision 3 for self-hosted delivery and the remaining compiler limits.

Use one disposable worker per compilation. Send source or a fixture ID, compile once per program and run batches via memory-backed stdin/stdout. Replay both saved examples before enumerating the suite. Reuse the module with fresh WASI instances per batch. Parse exactly one integer per case. Compare in JS and reduce by running new batches. No process state may affect the answer in a supported solution. For pasted programs, rerun candidate reductions independently and check reproducibility before storing.

## Decision 2 · Failure boundaries

The page owns cancellation and deadlines because a blocked worker cannot service its own timer. Terminate and discard workers on completion, failure or stop. Bound combined output. Separate compiler diagnostics, traps, invalid output, timeouts and wrong answers. Never shrink infrastructure errors. A worker alone does not enforce memory limits. Require a tested linear-memory maximum, compiler resource controls and isolated runs before accepting arbitrary code. Do not grant host filesystem, network or environment imports to candidates.

## Target interfaces

Problem definitions supply validate, generate, serialize, parse, oracle, properties and shrink moves. The runner returns tagged outcomes. A comparison includes failure kind and property ID. Accept a shrink only when validation and that signature match. Opt-in replay stores the generator version via a versioned localStorage key, problem, original, reduction, seed, bounds and verdicts. Exclude source and clear incompatible records on version changes. Run independent fresh seeds after replay and fixed coverage.

## Release checks

Serve relative paths under a static project subdirectory. Keep the lightweight demo independent of compiler availability. Measure cold transfer via network tools, warm compile/link with a monotonic clock and cases per second separately from oracle and rendering. Exercise syntax error, endless loop, output flood, allocation failure, repeated runs and interrupted download. Verify a clean subsequent control. Record observed outcomes in evidence before promotion.

## Decision 3 · Editable problem library and delivery

The static build packages Monaco 0.52.2 with the compiler and WASI shim. The editor hands a function to a disposable worker through structured cloning. Source is inserted into a C++ translation unit inside the worker and never interpolated into JavaScript. The page uses textContent for diagnostics and results. Each problem supplies an independent oracle, starter and control. The problem ID keys volatile drafts and saved regressions to prevent cross-problem replay.

The worker accepts only selected WASI function imports and provides three memory-backed streams and no mounted directories. The linker receives --max-memory=67108864. The UI bounds submitted source and worker lifetimes. Compiler memory is not capped by this linker flag. A test probes attempted 64 MiB memory growth, and a second test checks excess output. Browser verification is required before deployment. The CI job serves the build under /WrongAnswer/ and blocks off-origin HTTP requests. Only successful main builds can publish dist/ through the GitHub Pages environment.

## Decision 4 · Array comparison and replay

Custom mode switches the Monaco buffer between two volatile drafts. The worker compiles them separately and instantiates each module with independent memory and streams for batches of at most 2,048 inputs. Execution, compilation and malformed-output failures abort comparison. A mismatch means different integer answers. Reversal, sorting and nonnegativity check the candidate independently. No user program serves as an authoritative oracle for a custom problem.

Version 2 uses a seeded 32-bit linear congruential generator with explicit boundary patterns. Custom fresh draws use the seed XOR 0x9e3779b9. Repeats are possible. Unique means distinct elements within each array. The generator rejects impossible lengths before sampling and resolves duplicate values by advancing with wraparound.

For each failing category pick a longest witness. Probe chunk deletions and smaller magnitudes in batches, revalidate values, order and uniqueness, keep the first failure of the same kind and repeat. Stop on exhaustion or 72 accepted moves. Confirm both recorded outputs along the trace in another batch. Default fresh input reductions respect the separate 6–10 length domain.

Replay keys include problem, bounds, sample count and property, excluding seed and source. The first witness supplies the prominent regression pair. Further failures and other witness endpoints are deduplicated by input and separated by check type in memory. Opt-in storage keeps up to 20 summaries with a pair and seed per entry. This small payload avoids a database and never persists compiler output, source or entire failing suites. A history restore replaces the active regression state for that key. A future incompatible generator must bump the storage key.

The static build versions first-party CSS and scripts by content. The HTML selects the matching resources under the project subdirectory. A cached HTML document can itself remain stale until refreshed. Benchmarks use worker resource entries and monotonic time. Network spans are merged to avoid counting overlapping requests twice. Compile time includes compiler initialization and lazy downloads. Batch times include serialization and WASI startup. Throughput divides main and fresh case counts by generation and test time including replay and properties.
