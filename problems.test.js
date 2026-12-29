const test = require('node:test')
const assert = require('node:assert/strict')
const {problems, starter} = require('./problems')
const {evaluate, arrays} = require('./engine')
const {submission, browserFlags} = require('./compiler')

test('library oracles agree with independent controls throughout the bounded domain', () => {
  for (const a of arrays()) {
    assert.equal(problems.distinct.oracle(a), a.filter((x,i) => a.indexOf(x) === i).length)
    let min = Infinity, profit = 0, pair = 0
    const seen = new Set()
    for (const x of a) {
      profit = Math.max(profit, x-min)
      min = Math.min(min, x)
      if (seen.has(-x)) pair = 1
      seen.add(x)
    }
    assert.equal(problems.profit.oracle(a), profit)
    assert.equal(problems.pair.oracle(a), pair)
  }
})
test('the submission wrapper preserves edits and rejects oversized and empty input', () => {
  for (const p of Object.values(problems)) {
    assert.notEqual(starter(p), starter(p,true))
    assert.ok(submission(starter(p)).includes(starter(p)))
  }
  assert.ok(submission('// $&').includes('// $&'))
  assert.throws(() => submission(' '), /solve/)
  assert.throws(() => submission('λ'.repeat(17000)), /32 KiB/)
  assert.ok(browserFlags().includes('-Wl,--max-memory=67108864'))
})
test('unstable reductions are rejected', () => {
  let calls = 0
  assert.throws(() => evaluate(inputs => inputs.map(() => ++calls), [], 123,
    problems.distinct.oracle, true), /Inconsistent/)
})
