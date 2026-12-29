# WrongAnswer

A browser experiment for competitive programmers. Find an input that breaks a solution, simplify it, and check whether a proposed fix also works on other inputs.

## First milestone

Maximum Subarray must return the largest sum of a **nonempty** contiguous segment. Initializing the answer to zero fails on negative arrays. Changing zero to −1 fixes one example while leaving other failures.

The first experiment covers every array of length 1–5 over integers from −2 to 2. A bounded pass only covers that domain.

## Browser plan

Use a dedicated worker to run a locally loaded C++17 compiler and WebAssembly output. Before enabling pasted solutions, verify STL support, compilation diagnostics, bounded memory and output, cancellation of infinite loops and isolation between runs. Measure cold download, warm compile time and test throughput separately. No server execution fallback without an explicit product decision.

## Why verify fixes?

[ccmin](https://github.com/binxgtl/ccmin) already shrinks failing inputs. Our focus is showing when a proposed fix passes a saved regression yet still fails the wider suite.

## Run the prototype

Open index.html for the standalone JS demo. Select the partial fix and verify, then try the corrected control. The original and reduced failures replay first. Each run also checks 128 new seeded arrays outside the exhaustive domain. The fresh sample uses lengths 6–10, values −10 to 10 and a bias toward all-negative arrays. Reproduce a sample with `node -p "require('./engine').freshCases(123)"`, replacing 123 with the displayed seed. Reduction currently covers the exhaustive suite only.

**Experimental C++17** runs built-in fixtures only. These compile with `-std=c++17 -fno-exceptions`. C++ throw and catch are unsupported. Serve the built dist/ directory over HTTP(S), select an example and press Compile & run C++17. This loads browsercc 0.1.1 and browser_wasi_shim 0.4.2 on demand from the same site. Allow a large initial download. The page stops loading/compilation after 120 seconds and execution after five seconds. Errors are surfaced separately. Browser compatibility and compiler asset delivery still need validation. The timings combine setup with compilation and execution with checking. No arbitrary code entry yet.

## Contributor checks

- `node --test` with Node 22 covers the engine, protocol and worker loading failure.
- `node scripts/check-native.js` uses local clang++ on trusted fixtures only. This checks fixture semantics independently of browser support.
- The browser test uses installed Google Chrome. Build the static site and run the test with the following commands. The build replaces the generated dist/ folder.

```sh
npm install --no-save --ignore-scripts playwright@1.56.1 browsercc@0.1.1 @bjorn3/browser_wasi_shim@0.4.2
node scripts/build-site.mjs
node scripts/check-browser.mjs
```

Publish the contents of dist/ with WebAssembly MIME support. Visitors need only a browser. GitHub Actions runs these checks on push and pull request.

See the [PRD](docs/PRD.md), [architecture](docs/architecture.md) and [Codex evidence pack](evidence/README.md).
