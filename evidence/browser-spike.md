# 29 December 2026 · Audit and compiler feasibility

Codex inspected the seven tracked files, history and remotes, reproduced the baseline, and drafted acceptance criteria and worker architecture. Model and effort settings were not observed.

- git status -sb, git log --oneline --all and git branch -avv showed a clean main at 51885ef with three commits and no tracking branch.
- node --test on Node 22.24.0 passed 3/3. Inspection found only the reduced example replayed, after enumeration.
- git ls-remote origin, gh repo view and git push -u origin main could not reach GitHub. The public web view showed an empty repository. No successful push observed.
- python3 -m http.server 8765 --bind 127.0.0.1 was denied socket binding. Shell DNS also failed for registry.npmjs.org. Browser validation must be recorded separately.

## Experiment · Do the actual C++ fixtures reproduce the simulation?

Codex implemented a shared batch evaluator, paired regression replay, a seeded sampler and an experimental worker adapter. The independent JS oracle is unchanged. Run node scripts/check-native.js with Apple Clang 21.0.0 and Node 22.24.0. The script compiles each built-in fixture with -std=c++17, feeds arrays through stdin and checks parsed stdout.

| Initializer | Original / reduced replay | Exhaustive failures / 3905 | Seed 123 failures / 128 |
| --- | --- | ---: | ---: |
| 0 | No prior case | 62 | 29 |
| −1 | Failed / passed | 5 | 17 |
| INT_MIN | Passed / passed | 0 | 0 |

The first trace goes from five −2 values to [−1]. The partial repair still fails the original and reduces to [−2]. The fresh sample is deliberately biased and cannot estimate real-world failure rates. The native run does not establish browser performance or WASI compatibility.

## Engineering checks and limitations

- node --test passed 7/7 including replay order, deterministic samples, malformed output and worker import failure. The import failure test uses a Node VM with no dynamic import handler.
- Browser policy rejected local file navigation. The planned node scripts/check-browser.mjs test and GitHub workflow remain unexecuted. Verify asset imports, STL, diagnostics, stop, loop termination and recovery before claiming feasibility. Check memory controls separately. No browser benchmark recorded.
- The worker uses fixed examples only. Fresh failures are reported separately and are not yet shrunk. The seed is visible, with reproduction available through the engine.
- git add docs evidence failed because the workspace denied creation of .git/index.lock. Changes remain in the working tree. There is no published site or verified remote commit from this run.

## Follow-up · First public CI run

[Run 1](https://github.com/sajal0809/WrongAnswer/actions/runs/52577680869) confirms the push of ff1a4a8 to main. Node tests, native C++ checks and npm installation passed. The command `npx playwright install --with-deps chromium` failed before the browser test. Detailed logs required sign-in, so the underlying install error is unknown.

Codex changed the workflow to launch Chrome on the [Ubuntu 24.04 runner](https://github.com/actions/runner-images/blob/main/images/ubuntu/Ubuntu2404-Readme.md) via PLAYWRIGHT_CHANNEL=chrome. Local runs still default to Playwright Chromium. The replacement needs a new CI run. Browser version and compatibility remain unverified.

## Follow-up · Module loading

[Run 2](https://github.com/sajal0809/WrongAnswer/actions/runs/52579814132) on ee7d414 reached the zero fixture in node scripts/check-browser.mjs. Chrome launched but importing browsercc from the UNPKG package root failed. The npm metadata for browsercc 0.1.1 and browser_wasi_shim 0.4.2 lists dist/index.js. The log did not include an HTTP status.

Codex changed the build to copy both dist trees into the site and the smoke test to use installed Chrome under a project subpath with external HTTP requests blocked. Run node --test to check asset layout with temporary fixture files. Shell DNS failed for the npm registry, so real toolchain loading still requires a CI run.

## Follow-up · C++ exception linkage

[Run 3](https://github.com/sajal0809/WrongAnswer/actions/runs/52580335592) on bf6dc41 reached wasm-ld in the zero fixture. The supplied log shows unresolved __cxa_allocate_exception and __cxa_throw. No candidate result was produced.

Codex added -fno-exceptions to the shared C++17 fixture flags and checked that the worker includes them. Explicit C++ exception handling is outside this prototype. node --test passed 8/8. node scripts/check-native.js reproduced 62, 5 and 0 exhaustive failures and 29, 17 and 0 fresh failures with seed 123. These checks confirm native behavior only. The next Chrome run must verify WASI linking and execution.

## 29 December 2026 · First passing browser run

[GitHub Actions run 4](https://github.com/sajal0809/WrongAnswer/actions/runs/52580684167) on bc05c2a succeeded. Codex checked the public job summary. The workflow ran node --test, node scripts/check-native.js, node scripts/build-site.mjs and PLAYWRIGHT_CHANNEL=chrome node scripts/check-browser.mjs on Ubuntu 24.04.

The Chrome assertions covered cancellation, 62 and 5 failures out of 3,905, original and reduced replay, syntax diagnostics, loop timeout and recovery with zero control failures. This supports browser compilation and execution for these built-in fixtures with exceptions disabled. The 51-second job duration includes setup and tests and is not a compiler benchmark. Other browsers, user submissions, memory limits and public deployment remain unverified. GitHub flagged the Node 20 runtime targets of checkout@v4 and setup-node@v4.
