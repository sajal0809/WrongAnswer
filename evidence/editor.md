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
