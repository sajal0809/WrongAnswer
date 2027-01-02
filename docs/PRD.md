# WrongAnswer product requirements

Solo challenge project · Workshop 26 December 2026 · Internal release 23 January 2027 · Estimated deadline 26 January, pending confirmation.

## User and success criterion

A competitive programmer has an accepted sample and a hidden wrong answer. Within one browser session they should find a valid input, explain the discrepancy, and distinguish a narrow patch from a fix that survives wider testing. No installation, account, paid service or upload of programs or test data.

## Release acceptance

1. Choose one of ten documented array problems or compare two user functions with the same C++17 signature. Show function signature, input bounds, output contract and sample. Load Monaco asynchronously with keyboard navigation, visible focus and accessible status. Start with a runnable example. Preserve edits on compile errors.
2. Compile C++17 locally. Show diagnostics, progress, cancellation, unsupported browser and asset failures separately. Require STL vector, algorithm and integer limits. Document unsupported GNU extensions. No silent simulation fallback.
3. Generate only valid cases from explicit bounds. Record generator version, seed and count. Support exhaustive small domains and reproducible boundary-biased random sampling. Compare with an independent oracle. Separately test properties such as reversal invariance. Two user programs disagreeing yields a mismatch with no presumed winner.
4. On failure, show exact input, expected and actual results. Animate each accepted reduction, support reduced motion and allow copying. Keep the same failure category. State local minimality and any exhausted budget.
5. After an edit replay original and reduced inputs first, then run the bounded suite and new seeded cases. Display each verdict and coverage separately. Never infer universal correctness. Save regressions locally with opt-in history, individual deletion and clear all. No source persistence by default.
6. Show measured download, compile, execution and shrink costs separately. Report browser, hardware, cache state, sample count and limits with benchmarks. Keep the UI responsive and cancellation available.
7. Publish a free static site and public repository. Test a clean visit, mobile layout, keyboard flow, offline asset failure, cancellation and recovery. Inspect network requests for leaks. Link reproducible evidence and known limitations.

## Custom comparison acceptance

Two independently compiled functions receive identical nonempty int arrays. Each returns one int. Validate lengths, inclusive values, distinctness and ordering before generation. Offer 1–10,000 main draws plus 128 additional draws or the built-in exhaustive suite. Report repeated inputs accurately. Only apply a user-selected property to the optimized program. Reject reversal when ordering is required. A passing comparison cannot override a failed property or regression. History restore must reconstruct the seed and settings without saving either program.

## Demonstration and schedule

The baseline is a zero-initialized maximum on nonempty arrays. Expect 62 failures in 3,905. A −1 patch passes the reduced case but misses five. INT_MIN passes the bounded set. Reproduce with real compiled code before making a C++ claim.

- Through 3 January, validate browser compiler, diagnostics, isolation and timeouts.
- Through 10 January, integrate editor, generators, properties and replay.
- Through 17 January, add second problem, history, trace controls and performance measurements.
- By 23 January, test deployment, freeze scope and assemble evidence. Reserve remaining time for defects and submission.

If compiler limits fail, keep the trusted fixture lab clearly labeled and defer arbitrary source. Out of scope are remote judging, accounts, multi-language support and proof of correctness.
