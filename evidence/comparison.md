# Comparison lab · 2 January 2027

## Question and contribution

Can a browser compare independent C++ programs on constrained inputs, reduce a new mismatch and detect a bug common to both programs? Codex extended the existing worker, generator, reduction player, Monaco workflow and tests. It used the repository, native fixtures and interactive browser checks to validate results. Model and reasoning effort were not recorded by the project. Only demo functions were used in this experiment.

## Reproduction

Use the pinned build commands in the README. Serve dist over loopback and open the site. These observations came from the ChatGPT in-app browser on an arm64 Mac. The cache was not manually cleared. Timings describe individual local runs and do not predict public hosting latency.

1. Open Compare C++. Keep the demo functions, lengths 1–12, values −20 to 20 and 5,000 draws. Enable reversal and use seed 123. Run tests. The initial run showed 607 main mismatches, 16 of 128 fresh mismatches and 3,664 distinct main inputs. The optimized function returned 0 on the reduced input [−1], while the brute-force function returned −1. Both Suite and Fresh were selectable.
2. Initialize the optimized maximum to INT_MIN and choose Verify fix. Both regression inputs and 180 previous distinct cases passed. Main, fresh and reversal failures were zero. Enable history, reload, restore the failing entry and check that seed 123 returns. This worked in the local browser. Persistence was then switched off.
3. In the updated build set both functions to return the first element. Select distinct values within each array, 10,000 samples and reversal, otherwise the same settings. The functions agreed on every input but 9,284 of 10,128 property checks failed. The witness reduced to [0, −1] versus [−1, 0]. Replace both with sums, one using accumulate and the other a loop. The pair, 7,245 retained property cases and all new checks passed. At 390 × 844 the page and settings dialog had no horizontal page overflow. A low-contrast submit button was subsequently restyled.

## Observed benchmark

| Local comparison | Load and compile | Run and compare |
| --- | ---: | ---: |
| First demo run | 3,116 ms | 115 ms |
| Corrected demo with replay | 1,729 ms | 102 ms |
| Shared error, 10,000 draws | 2,705 ms | 163 ms |
| Corrected sum with replay | 2,040 ms | 224 ms |

The first run reported 90.20 MiB transferred, 538.8 ms of resource requests, 18.2 ms importing modules, 1,954.2 ms compiling the optimized solution and 1,143.5 ms compiling the reference. Generation and checks took 110.4 ms, with another 2.8 ms on reduction and verification (172 probes). The reported throughput was 46,449 main plus fresh cases per second. Timers overlap. These are single observations without controlled cold caches or cross-browser comparisons.

## Engineering checks and limits

- `node --test` passed 19 tests including tight sorted and unique bounds, fresh-only reduction, property replay and asset versioning.
- `node scripts/check-native.js` checked all ten C++ starter/control pairs against JavaScript oracles with seed 123. All starters failed and all controls passed replay, main, fresh and configured properties. Maximum Subarray had 62, 5 and 0 main failures for the original, partial patch and correction.
- The separate Playwright Chrome launch failed locally before page load. The in-app browser ran actual WebAssembly. The expanded CI smoke script still needs a hosted run. The public site was not updated during these measurements.
- The build now versions first-party script and style URLs to address stale assets. Recheck controls on the deployed revision. The runner accepts trusted array functions only. The reduction budget does not establish global minimality.

## Follow-up · Adding personal code

The editable Monaco buffer was difficult to discover. Codex added a Paste code dialog for built-in problems and both comparison tabs, local file reading, and an editable adapter for single-array Solution methods. The previous release at 765517f passed GitHub Actions run 53272726230. That run predates this dialog.

Local in-app browser checks after running `node scripts/build-site.mjs` and serving dist over HTTP used a demo Maximum Subarray class. The zero-initialized method failed 62 of 3,905 main inputs. The INT_MIN correction passed both regressions, all main inputs and 128 additional inputs. Two pasted array sum functions agreed on 5,000 main and 128 additional inputs. A narrow preview revealed off-screen actions. The revised dialog kept both actions visible and compiled the failing demo again.

All 19 tests passed with `node --test`, including simulated file reads, oversized file rejection, adapter reuse and independent tab drafts. A real file chooser test was added to the browser smoke script for CI. Only pasted text was exercised interactively. Method detection is a convenience heuristic and users can specify the name manually.

## Regression · Direct Monaco paste

The driver calls solve(nums). The import dialog supplied a wrapper for a Solution class, but direct editor replacement skipped it. Both entry paths now use the same adapter before dispatch, including the reference tab. A direct run leaves the visible source unchanged. Ambiguous class methods require explicit selection in Paste code.

After building with `node scripts/build-site.mjs`, pasting a demo Kadane class directly into Monaco and pressing Run tests passed 3,905 exhaustive cases and 128 fresh cases (seed 683410406), with zero reversal violations. The deployed 4429d48 version separately passed the same sample through the Paste code dialog (seed 894295322). Only the local build was tested for direct class submission. The 19 Node tests passed, including direct class dispatch and reference adaptation. The CI browser script now checks direct Monaco replacement as well.

## Success message

The success badge now reads “All test cases passed ✓” in green. Comparison mode also explains that the programs agreed on the tested inputs. The simulated UI checks cover success, a failing preview and a fresh failure despite a clean main suite. All 19 tests passed with `node --test` and the static build succeeded. The browser smoke test now checks the exact badge after compiling a corrected class.
