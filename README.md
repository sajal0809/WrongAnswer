# WrongAnswer

[Open WrongAnswer](https://sajal0809.github.io/WrongAnswer/) · A browser lab for competitive programmers. Find an input that breaks a solution, simplify it, and check whether a proposed fix also works on other inputs.

## First milestone

Maximum Subarray must return the largest sum of a **nonempty** contiguous segment. Initializing the answer to zero fails on negative arrays. Changing zero to −1 fixes one example while leaving other failures.

The first experiment covers every array of length 1–5 over integers from −2 to 2. A bounded pass only covers that domain.

## Browser workspace

Choose a problem and click **Paste code**. Paste a C++17 solve function or open a local .cpp file, then choose **Load in editor** or **Paste & run**. For a LeetCode-style class Solution, check the detected public method name. The editor adds a visible solve wrapper that calls the method with a copy of the array. Only one vector of integers and one integer result are supported. Leave out main and use standard C++ headers. Applying replaces the current draft. Code stays in the tab.

Choose **Compare C++** to test your own array problem.

1. Paste one C++17 function into **Optimized** and another into **Brute force**. Both use `int solve(const vector<int>& nums)`. The starter pair demonstrates Maximum Subarray. Full programs with their own main, arbitrary input formats and multiple outputs are outside this interface.
2. In **Test settings**, choose lengths 1–32, values −10,000 to 10,000, optional ascending order and uniqueness, and 1–10,000 samples. Blank seeds randomize each run. A fixed unsigned 32-bit seed reproduces both sets. Boundary cases and repeats are intentional. The results include the distinct main input count.
3. Optionally check a property your optimized solution must satisfy. Reversal and sorting compare the answer with the answer on a transformed input. Nonnegativity rejects negative answers. A property can fail even when both functions agree.
4. **Run tests** compiles both functions locally. A mismatch gives no verdict on which function is right. Inspect Suite, Fresh and Property traces, edit either function and choose **Verify fix**. Replay checks the original and reduced case first, then prior failing inputs from the session, then the wider suites.
5. **History** can remember the last 20 completed summaries, metrics, constraints, seeds and regression pairs on this device. Opt in explicitly. Restore uses current code. Repaste your functions after reload. Delete individual records, clear all, or disable persistence to remove stored history. **Benchmarks** shows the last completed run. History also offers per-run metrics.

**Problems** includes Maximum Subarray, Zero Sum Pair, Distinct Values, Best Single Trade, Inversion Count, Longest Increasing Run, Equilibrium Index, First Missing Positive, Zero Sum Subarrays and Trapped Rainwater. Open Problem details for the contract, a worked example and an edge case. The initial preview uses JavaScript. Compiled results are labeled C++17 / WASM.

The driver supplies common STL headers and a main function. Return one integer per case without printing. Use stateless functions. C++17 exceptions are disabled. For each run a disposable worker loads the self-hosted compiler, links a WASI module and executes batches with fresh memory-backed stdio. No submitted functions go to CI or to a compilation server. The native contributor tests compile only built-in examples.

Limits are 32 KiB of source, a 64 MiB linker limit for candidate linear memory, 64 KiB combined output per batch, 120 seconds for setup and compilation and 5 seconds for execution. Compiler memory and browser overhead are separate. Large or pathological source can still exhaust tab resources. Run trusted solutions only. This is an experimental local developer tool.

With default built-in settings, 128 fresh cases have lengths 6–10, values −10 to 10 and a bias toward all-negative arrays. Reproduce them with `node -p "require('./engine').freshCases(123)"`, replacing 123 with the displayed seed. Custom sampling uses the same constraints for the main and 128 additional cases. Reduction covers main, fresh and property failures. It searches for a smaller witness within the applicable bounds, with a 72-step limit and no global minimality guarantee. It confirms the trace in a separate batch and rejects inconsistent outputs.

## Contributor checks

- `node --test` with Node 22 covers the engine, protocol and worker loading failure.
- `node scripts/check-native.js` uses local clang++ on trusted fixtures only. This checks fixture semantics independently of browser support.
- The browser test uses installed Google Chrome. Build the static site and run the test with the following commands. The build replaces the generated dist/ folder.

```sh
npm install --no-save --ignore-scripts playwright@1.56.1 monaco-editor@0.52.2 browsercc@0.1.1 @bjorn3/browser_wasi_shim@0.4.2
node scripts/build-site.mjs
node scripts/check-browser.mjs
```

Serve dist/ over HTTP(S) with WebAssembly MIME support. Opening index.html from disk is limited to a preview. Enable GitHub Pages with GitHub Actions as the source. Successful main builds publish the tested dist/ artifact. Pull requests run checks only.

See the [PRD](docs/PRD.md), [architecture](docs/architecture.md) and [Codex evidence pack](evidence/README.md).

## Exploring a result

Play the reduction or use the slider and arrow controls. Each step shows its own input, expected value and recorded output. Copy input uses the current step and includes the array length. Case explorer groups main-suite failures by input length. Choose a group to page through the failing inputs. History excludes preview runs and source text. Focus mode expands the editor until you run, toggle it off or press Escape.
