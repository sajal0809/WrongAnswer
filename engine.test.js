const test = require('node:test')
const assert = require('node:assert/strict')
const {verify, oracle, candidate, arrays, shrink} = require('./engine')
test('covers the bounded domain exactly once', () => {
  const seen = new Set()
  for (const a of arrays()) {
    assert.ok(a.length && a.length <= 5 && a.every(x => Number.isInteger(x) && Math.abs(x)<=2))
    seen.add(String(a))
  }
  assert.equal(seen.size, 3905)
  assert.equal(verify(0).total, 3905)
})
test('replay catches a partial repair only with wider verification', () => {
  const first = verify(0)
  assert.equal(first.failures, 62)
  assert.deepEqual(first.trace.at(-1), [-1])
  const partial = verify(-1, [-1])
  assert.equal(partial.replay, true)
  assert.equal(partial.failures, 5)
  assert.deepEqual(partial.trace.at(-1), [-2])
  assert.equal(verify(-2147483648, [-2]).failures, 0)
})
test('shrinking preserves a nonempty mismatch', () => {
  for (const a of arrays()) {
    const fails = x => candidate(x, 0) !== oracle(x)
    if (fails(a)) for (const b of shrink(a, fails)) assert.ok(b.length && fails(b))
  }
  assert.throws(() => shrink([], () => true))
})
