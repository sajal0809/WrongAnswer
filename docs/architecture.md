# Architecture and decisions

## Current boundary

Static HTML and classic scripts keep the original demo usable from disk. The JS oracle enumerates all nonempty segments independently of Kadane's algorithm. Exhaustive depth-first generation visits 5 + 25 + 125 + 625 + 3125 arrays. Deletion then same-sign magnitude reduction strictly decreases (length, sum of absolute values) lexicographically. Restart after each successful change. This gives a local minimum under those moves.

## Decision 1 · Browser compiler spike

Evaluate [browsercc](https://github.com/BertalanD/browsercc) with [browser_wasi_shim](https://github.com/bjorn3/browser_wasi_shim). Clang and LLD produce a WASI module from a C++17 translation unit. This avoids a paid backend and keeps execution local. Cost is a large toolchain download and a narrower ABI than a desktop judge. Use pinned on-demand assets for public fixtures only. Before private input, audit dependencies, self-host immutable assets with verified hashes and licenses, restrict network access and validate browser compatibility.

Use one disposable worker per compilation. Send a fixture ID, compile once and run batches via memory-backed stdin/stdout. Replay both saved examples before enumerating the suite. Reuse the module with fresh WASI instances per batch. Parse exactly one integer per case. Compare in JS and reduce using the exhaustive result map. No process state may affect the answer in a supported solution. For pasted programs, rerun candidate reductions independently and check reproducibility before storing.

## Decision 2 · Failure boundaries

The page owns cancellation and deadlines because a blocked worker cannot service its own timer. Terminate and discard workers on completion, failure or stop. Bound combined output. Separate compiler diagnostics, traps, invalid output, timeouts and wrong answers. Never shrink infrastructure errors. A worker alone does not enforce memory limits. Require a tested linear-memory maximum, compiler resource controls and isolated runs before accepting arbitrary code. Do not grant host filesystem, network or environment imports to candidates.

## Target interfaces

Problem definitions supply validate, generate, serialize, parse, oracle, properties and shrink moves. The runner returns tagged outcomes. A comparison includes failure kind and property ID. Accept a shrink only when validation and that signature match. Replay stores problem version, original, reduction, seed, bounds and verdicts in IndexedDB with explicit consent. Exclude source and clear incompatible records on version changes. Run independent fresh seeds after replay and fixed coverage.

## Release checks

Serve relative paths under a static project subdirectory. Keep the lightweight demo independent of compiler availability. Measure cold transfer via network tools, warm compile/link with a monotonic clock and cases per second separately from oracle and rendering. Exercise syntax error, endless loop, output flood, allocation failure, repeated runs and interrupted download. Verify a clean subsequent control. Record observed outcomes in evidence before promotion.

## Decision 3 · Editable problem library and delivery

The static build packages Monaco 0.52.2 with the compiler and WASI shim. The editor hands a function to a disposable worker through structured cloning. Source is inserted into a C++ translation unit inside the worker and never interpolated into JavaScript. The page uses textContent for diagnostics and results. Each problem supplies an independent oracle, starter and control. The problem ID keys volatile drafts and saved regressions to prevent cross-problem replay.

The worker accepts only selected WASI function imports and provides three memory-backed streams and no mounted directories. The linker receives --max-memory=67108864. The UI bounds submitted source and worker lifetimes. Compiler memory is not capped by this linker flag. A test probes attempted 64 MiB memory growth, and a second test checks excess output. Browser verification is required before deployment. The CI job serves the build under /WrongAnswer/ and blocks off-origin HTTP requests. Only successful main builds can publish dist/ through the GitHub Pages environment.
