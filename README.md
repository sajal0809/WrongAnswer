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

Open index.html directly in a browser. Try −1, click Verify fix, then repeat with INT_MIN. The preview mirrors a fixed JavaScript implementation. Arbitrary C++ compilation remains pending.

Run tests with Node 22 using `node --test`.
