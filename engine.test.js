const test = require('node:test')
const assert = require('node:assert/strict')
const {verify, oracle, candidate, arrays, shrink, regressions, evaluate} = require('./engine')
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
  const partial = verify(-1, regressions(first.trace))
  assert.deepEqual(partial.replay, [false, true])
  assert.equal(partial.failures, 5)
  assert.deepEqual(partial.trace.at(-1), [-2])
  assert.equal(verify(-2147483648, regressions(partial.trace)).failures, 0)
})
test('shrinking preserves a nonempty mismatch', () => {
  for (const a of arrays()) {
    const fails = x => candidate(x, 0) !== oracle(x)
    if (fails(a)) for (const b of shrink(a, fails)) assert.ok(b.length && fails(b))
  }
  assert.throws(() => shrink([], () => true))
})
test('replay runs before suite and invalid output cannot count as a wrong answer', () => {
  const saved = regressions(verify(0).trace)
  const sizes = []
  const fixed = evaluate(inputs => {
    sizes.push(inputs.length)
    return inputs.map(a => candidate(a, -2147483648))
  }, saved)
  assert.deepEqual(sizes, [2, 3905])
  assert.deepEqual(fixed.replay, [true, true])
  assert.throws(() => evaluate(() => []), /integer/)
  assert.throws(() => evaluate(inputs => inputs.map(() => NaN)), /integer/)
})
test('fresh samples are reproducible and outside exhaustive coverage', () => {
  const {freshCases} = require('./engine')
  const cases = freshCases(123)
  assert.deepEqual(cases, freshCases(123))
  assert.notDeepEqual(cases, freshCases(124))
  assert.equal(cases.length, 128)
  assert.ok(cases.every(a => a.length >= 6 && a.length <= 10 &&
    a.every(x => Number.isInteger(x) && Math.abs(x) <= 10)))
  const sizes = []
  const result = evaluate(inputs => {
    sizes.push(inputs.length)
    return inputs.map(a => candidate(a, -1))
  }, regressions(verify(0).trace), 123)
  assert.deepEqual(sizes.slice(0,3), [2, 3905, 128])
  assert.ok(sizes.length > 3)
  assert.ok(result.fresh.failures > 0)
  assert.equal(verify(-2147483648, [], 123).fresh.failures, 0)
})

test('explorer groups and step values reflect candidate outputs', () => {
  for (const initial of [0,-1,-2147483648]) {
    const result = verify(initial, [], 123)
    assert.equal(result.groups.length, 5)
    assert.equal(result.groups.flatMap(g => g.failures).length, result.failures)
    for (const group of result.groups) {
      assert.equal(group.total, 5 ** group.length)
      for (const {input, actual} of group.failures) {
        assert.equal(input.length, group.length)
        assert.equal(actual, candidate(input,initial))
        assert.notEqual(actual, oracle(input))
      }
    }
    assert.deepEqual(result.traceOutputs, result.trace.map(a => candidate(a,initial)))
  }
})
