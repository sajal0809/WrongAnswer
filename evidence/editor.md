# 29 December 2026 · Editable solutions and additional problems

Question: Can the same driver distinguish faulty and corrected functions for four problems without a compilation service?

Codex implemented the responsive editor, self-hosted Monaco build, independent references, per-problem replay, submission limits and tests. The earlier passing Chrome run covered fixed examples. It does not validate this revision.

Command: node scripts/check-native.js with local Apple Clang and seed 123. Each row shows failures.

| Problem | Starter / 3905 | Starter / 128 fresh | Control / 3905 | Control / 128 fresh |
| --- | ---: | ---: | ---: | ---: |
| Maximum Subarray | 62 | 29 | 0 | 0 |
| Zero Sum Pair | 457 | 10 | 0 | 0 |
| Distinct Values | 3905 | 128 | 0 | 0 |
| Best Single Trade | 470 | 3 | 0 | 0 |

All corrected functions passed original and reduced regression replay. This tests native fixture behavior only. Browser checks are in scripts/check-browser.mjs. The local shell could not resolve the npm registry or GitHub. The Pages address returned 404 before publication. Do not treat the new editor, memory limits or live deployment as verified until the workflow and public site are checked.

Local outcome: node --test --test-reporter=spec passed 12/12, including a simulated DOM preview and worker dispatch. The simulation does not render Monaco.

## Run 5 · Worker regressions

[Run 5](https://github.com/sajal0809/WrongAnswer/actions/runs/52583967001) on 04180fe failed during the browser check. The supplied logs show a missing Monaco worker at the origin root and an undefined regressions function during candidate evaluation. Deployment was skipped.

Codex reproduced the relative loader path and missing helper with node --test --test-reporter=spec app.test.js compiler.test.js (two failures before the patch). The loader now uses an absolute URL derived from the document and the isolated worker includes regressions. The browser check also rejects missing Monaco assets. After the patch, node --test --test-reporter=spec passed 13/13. The worker unit check uses simulated candidate outputs. Actual Chrome verification and Pages publication require another run.

## 30 December 2026 · Public deployment and browser replay

[Run 6](https://github.com/sajal0809/WrongAnswer/actions/runs/52586451941) passed for 2e0860d. Codex opened [WrongAnswer](https://sajal0809.github.io/WrongAnswer/) and checked the C++17 / WASM results after pressing Run tests, separate from the JS preview.

Maximum Subarray, buggy example: 62/3905 exhaustive failures and 34/128 fresh failures (seed 959515535). The trace reached [-1], expected -1 and actual 0. Select Corrected example and press Run tests again. Original [-2,-2,-2,-2,-2] and reduced [-1] passed, with 0/3905 exhaustive and 0/128 fresh failures (seed 3266297910). This live check covers one problem in one browser, with different fresh seeds.

## 30 December 2026 · Interactive results

Codex added playback, step-specific outputs, a paged case explorer, focus mode and tab-only run summaries. The evaluator now returns failing inputs grouped by length and the recorded candidate output for each accepted reduction. No extra candidate execution is needed when scrubbing.

Command: node --test --test-reporter=spec. All 14 tests passed, including the zero and −1 examples, corrected control, grouping totals, simulated playback, navigation and focus mode. The test double cannot check browser layout. The local shell denied a loopback listener and could not resolve GitHub. The updated scripts/check-browser.mjs adds checks for stepping, case browsing, focus mode, history and horizontal overflow at 390px. Run 6 predates this change.
