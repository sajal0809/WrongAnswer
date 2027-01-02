const {execFileSync} = require('node:child_process')
const {mkdtempSync, rmSync} = require('node:fs')
const {tmpdir} = require('node:os')
const {join} = require('node:path')
const assert = require('node:assert/strict')
const {problems, starter} = require("../problems")
const {submission, fixture, fixtureFlags, encodeCases, parseOutput} = require('../compiler')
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
    console.log(id, result.failures, result.fresh.failures)
    assert.equal(result.failures, count)
    saved = regressions(result.trace)
  }
  for (const [key, problem] of Object.entries(problems)) {
    let savedCases = []
    for (const fixed of [false,true]) {
      execFileSync('clang++', [...fixtureFlags(), '-x', 'c++', '-', '-o', bin], {
        input:submission(starter(problem, fixed))
      })
      const result = evaluate(inputs => parseOutput(execFileSync(bin, [], {
        input:encodeCases(inputs), encoding:'utf8', timeout:5000
      })), savedCases, 123, problem.oracle, true, {property:problem.property})
      console.log(key, fixed ? 'control' : 'starter', result.failures, result.fresh.failures)
      if (!fixed) {
        assert.ok(result.failures > 0)
        savedCases = regressions(result.trace)
      } else {
        assert.deepEqual(result.replay, [true, true])
        assert.equal(result.failures + result.fresh.failures + result.property.failures, 0)
      }
    }
  }
} finally {
  rmSync(dir, {recursive:true})
}
