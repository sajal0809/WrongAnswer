# WrongAnswer contributor instructions

- Keep the end-user workflow entirely in the browser. Keep submitted source and inputs on the device.
- Check candidate outputs against an independent oracle. Label a disagreement between two user programs as a mismatch.
- Preserve valid inputs and failure category during shrinking. Replay the original and reduced examples before verifying over fresh cases.
- Run node --test before committing engine changes. Include a failing example and a corrected control.
- Record experiments under evidence/ with scope, command, outcome and limitations. Record model and effort only when observed. Never publish private prompts, tokens or user code.
