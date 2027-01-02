# WrongAnswer

A browser experiment for competitive programmers. Find an input that breaks a solution, simplify it, and check whether a proposed fix also works on other inputs.

## First milestone

Maximum Subarray must return the largest sum of a **nonempty** contiguous segment. Initializing the answer to zero fails on negative arrays. Changing zero to −1 fixes one example while leaving other failures.

The first experiment covers every array of length 1–5 over integers from −2 to 2. A bounded pass only covers that domain.

## Browser workspace

Choose Maximum Subarray, Zero Sum Pair, Distinct Values or Best Single Trade. Edit `int solve(const vector<int>& nums)` in Monaco and press Run tests. The initial Maximum Subarray preview is a JS simulation. Compiled results are labeled C++17 / WASM. The partial example demonstrates a patch that passes the reduced case yet fails the original. Drafts and regression inputs stay in the tab until reload.

The driver supplies common STL headers and a main function. Return one integer per case without printing. Use stateless functions. C++17 exceptions are disabled. For each run a disposable worker loads the self-hosted compiler, links a WASI module and executes batches with fresh memory-backed stdio. No submitted functions go to CI or to a compilation server. The native contributor tests compile only built-in examples.

Limits are 32 KiB of source, a 64 MiB linker limit for candidate linear memory, 64 KiB combined output per batch, 120 seconds for setup and compilation and 5 seconds for execution. Compiler memory and browser overhead are separate. Large or pathological source can still exhaust tab resources. Run trusted solutions only. This is an experimental local developer tool.

Fresh cases have lengths 6–10, values −10 to 10 and a bias toward all-negative arrays. Reproduce them with `node -p "require('./engine').freshCases(123)"`, replacing 123 with the displayed seed. Reduction covers exhaustive failures. It confirms the trace in a separate batch and rejects inconsistent outputs.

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

Play the reduction or use the slider and arrow controls. Each step shows its own input, expected value and recorded output. Copy input uses the current step and includes the array length. Case explorer groups exhaustive failures by input length. Choose a group to page through the failing inputs. History keeps up to 20 completed C++ summaries in memory for this tab. It excludes the preview and source text. Focus mode expands the editor until you run, toggle it off or press Escape.
