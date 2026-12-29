const {execFileSync} = require('node:child_process')
const {mkdtempSync, rmSync} = require('node:fs')
const {tmpdir} = require('node:os')
const {join} = require('node:path')
const assert = require('node:assert/strict')
const {fixture, fixtureFlags, encodeCases, parseOutput} = require('../compiler')
const {evaluate, regressions} = require('../engine')
const dir = mkdtempSync(join(tmpdir(), 'wronganswer-'))
const bin = join(dir, 'fixture')
try {
  let saved = []
  for (const [id, count] of [['zero',62], ['partial',5], ['fixed',0]]) {
    execFileSync('clang++', [...fixtureFlags(), '-x', 'c++', '-', '-o', bin], {input:fixture(id)})
    const result = evaluate(inputs => parseOutput(execFileSync(bin, [], {
      input: encodeCases(inputs), encoding:'utf8', timeout:5000
    })), saved, 123)
    console.log(id, result)
    assert.equal(result.failures, count)
    saved = regressions(result.trace)
  }
} finally {
  rmSync(dir, {recursive:true})
}
