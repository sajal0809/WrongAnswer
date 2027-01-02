function oracle(a) {
  let best = -Infinity
  for (let i = 0; i < a.length; i++) {
    let sum = 0
    for (let j = i; j < a.length; j++) {
      sum += a[j]
      best = Math.max(best, sum)
    }
  }
  return best
}

function candidate(a, initial) {
  let best = initial, sum = 0
  for (const value of a) {
    sum = Math.max(0, sum) + value
    best = Math.max(best, sum)
  }
  return best
}

function* arrays(prefix = []) {
  if (prefix.length) yield prefix
  if (prefix.length < 5)
    for (let x = -2; x <= 2; x++) yield* arrays([...prefix, x])
}

function shrink(input, fails) {
  if (!input.length || !fails(input)) throw Error('Expected a failing nonempty array')
  const trace = [input]
  let current = input
  while (true) {
    let next
    for (let i = 0; i < current.length && !next; i++) {
      const reduced = current.filter((_, j) => j !== i)
      if (reduced.length && fails(reduced)) next = reduced
    }
    for (let i = 0; i < current.length && !next; i++) {
      for (let v = 0; v < Math.abs(current[i]); v++) {
        const reduced = current.slice()
        reduced[i] = v * Math.sign(current[i]) || 0
        if (fails(reduced)) { next = reduced; break }
      }
    }
    if (!next) return trace
    trace.push(next)
    current = next
  }
}

function regressions(trace) {
  return trace.length ? [trace[0], trace.at(-1)] : []
}

function freshCases(seed) {
  let state = seed >>> 0
  const draw = n => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return Math.floor(state * n / 4294967296)
  }
  return Array.from({length: 128}, () => {
    const negative = draw(4) === 0
    return Array.from({length: 6 + draw(5)}, () => negative ? -1 - draw(10) : draw(21) - 10)
  })
}

// Both runners evaluate the replays before starting independent suite coverage.
function evaluate(runBatch, saved = [], seed, reference = oracle, confirm = false) {
  function run(inputs) {
    const values = runBatch(inputs)
    if (values.length !== inputs.length || !values.every(Number.isSafeInteger))
      throw Error('Expected one integer per case')
    return values
  }
  const replay = saved.length ? run(saved).map((v, i) => v === reference(saved[i])) : []
  const cases = [...arrays()]
  const outputs = run(cases)
  const results = new Map(cases.map((a, i) => [String(a), outputs[i]]))
  const fails = a => results.get(String(a)) !== reference(a)
  const bad = cases.filter(fails)
  const groups = Array.from({length:5}, (_,i) => ({length:i+1, total:0, failures:[]}))
  for (const a of cases) groups[a.length-1].total++
  for (const a of bad) groups[a.length-1].failures.push({input:a, actual:results.get(String(a))})
  const original = bad.reduce((best, a) => a.length > best.length ? a : best, [])
  const trace = bad.length ? shrink(original, fails) : []
  let fresh
  if (seed !== undefined) {
    const inputs = freshCases(seed)
    const values = run(inputs)
    const failures = inputs.filter((a, i) => values[i] !== reference(a))
    fresh = {seed, total: inputs.length, failures: failures.length, first: failures[0]}
  }
  if (confirm && trace.length) {
    const checks = [...trace, ...regressions(trace)]
    const observed = run(checks)
    if (checks.some((a,i) => observed[i] !== results.get(String(a))))
      throw Error('Inconsistent output during reduction. Reset any state between cases.')
  }
  return {groups, traceOutputs:trace.map(a => results.get(String(a))), fresh, total: cases.length, failures: bad.length, replay, trace,
    actual: results.get(String(trace.at(-1)))}
}

function verify(initial, saved = [], seed) {
  return evaluate(inputs => inputs.map(a => candidate(a, initial)), saved, seed)
}
if (typeof module !== 'undefined') module.exports = {verify, oracle, candidate, arrays, shrink, regressions, evaluate, freshCases}
