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

function validateBounds(b) {
  if (!b || ![b.minN,b.maxN,b.low,b.high,b.count].every(Number.isSafeInteger) ||
      b.minN < 1 || b.maxN > 32 || b.minN > b.maxN ||
      b.low < -10000 || b.high > 10000 || b.low > b.high ||
      b.count < 1 || b.count > 10000)
    throw Error('Use whole numbers: lengths 1–32, values −10000 to 10000, runs 1–10000. Check minimums and maximums.')
  if (b.unique && b.maxN > b.high-b.low+1) throw Error('Too few different values for unique arrays of this length.')
  return b
}

function validInput(a, b) {
  return Array.isArray(a) && a.length >= b.minN && a.length <= b.maxN &&
    a.every((x,i) => Number.isInteger(x) && x >= b.low && x <= b.high &&
      (!b.sorted || !i || a[i-1] <= x)) && (!b.unique || new Set(a).size === a.length)
}

function generate(b, seed) {
  validateBounds(b)
  let state = seed >>> 0
  const draw = n => {
    state = (Math.imul(state,1664525) + 1013904223) >>> 0
    return Math.floor(state / 4294967296 * n)
  }
  const width = b.high - b.low + 1
  return Array.from({length:b.count}, (_,i) => {
    const length = i === 0 ? b.maxN : i === 1 ? b.minN : b.minN + draw(b.maxN-b.minN+1)
    const a = []
    for (let j=0; j<length; j++) {
      let v = b.low + draw(width)
      if (i % 19 === 0) v = b.low + (b.unique ? j : 0)
      else if (i % 19 === 1) v = b.high - (b.unique ? j : 0)
      else if (i % 19 === 2) v = j%2 ? b.high : b.low
      else if (i % 19 === 3) v = Math.max(b.low,Math.min(0,b.high))
      if (b.unique) while (a.includes(v)) v = v === b.high ? b.low : v+1
      a.push(v)
    }
    return b.sorted ? a.sort((x,y) => x-y) : a
  })
}

// Try an entire neighborhood in a batch to amortize WASI startup.
function reduceWitness(first, bounds, inspect) {
  const rows = [first]
  let probes = 0
  while (rows.length <= 72) {
    const a = rows.at(-1).input, next = []
    for (let size=a.length<=5 ? Math.min(1,a.length-bounds.minN) : a.length-bounds.minN; size>0; size=Math.floor(size/2)) {
      for (let i=0; i+size<=a.length; i++) next.push(a.slice(0,i).concat(a.slice(i+size)))
    }
    for (const [i,x] of a.entries()) {
      const target = Math.max(bounds.low,Math.min(0,bounds.high))
      const sign = Math.sign(x-target)
      const values = new Set([target,target+sign,Math.trunc((x+target)/2),x-sign])
      for (const v of values) {
        if (Math.abs(v) >= Math.abs(x)) continue
        const copy = a.slice()
        copy[i] = v
        if (bounds.sorted) copy.sort((p,q)=>p-q)
        if (validInput(copy,bounds)) next.push(copy)
      }
    }
    if (!next.length) break
    probes += next.length
    const match = inspect(next).find(row => row.failed)
    if (!match) break
    rows.push(match)
  }
  return {rows, probes, limited:rows.length>72}
}

function evaluate(runBatch, saved = [], seed, reference = oracle, confirm = false, options = {}) {
  const {bounds, compare, property = 'none'} = options
  if (bounds) validateBounds(bounds)
  if (bounds?.sorted && property === 'reverse') throw Error('Reverse order is incompatible with sorted inputs.')
  const clock = () => typeof performance === 'undefined' ? Date.now() : performance.now()
  const start = clock()
  const metrics = {candidate:0, reference:0, execution:0, shrink:0, probes:0}
  function run(fn, inputs, label) {
    const t = clock()
    const values = fn(inputs)
    metrics[label] += clock()-t
    if (values.length !== inputs.length || !values.every(Number.isSafeInteger))
      throw Error(label + ' expected one integer per case')
    return values
  }
  function inspect(inputs, mode='compare') {
    if (!inputs.length) return []
    const actual = run(runBatch,inputs,'candidate')
    let expected
    if (mode === 'property') {
      if (property === 'reverse' || property === 'sort') {
        const changed = inputs.map(a => property === 'reverse' ? a.slice().reverse() : a.slice().sort((x,y)=>x-y))
        expected = run(runBatch,changed,'candidate')
      } else if (property === 'nonnegative') expected = actual.map(v => Math.max(0,v))
      else throw Error('Unknown property')
    } else expected = run(compare || (cases => cases.map(reference)),inputs,'reference')
    return inputs.map((input,i) => ({input, actual:actual[i], expected:expected[i], failed:actual[i] !== expected[i]}))
  }

  const standard = {minN:1,maxN:5,low:-2,high:2}
  const larger = {minN:6,maxN:10,low:-10,high:10}
  const valid = a => bounds ? validInput(a,bounds) : validInput(a,standard) || validInput(a,larger)
  if (!saved.every(valid)) throw Error('Saved inputs do not match the current constraints.')
  const replayRows = inspect(saved, options.replayMode)
  const replay = replayRows.map(row=>!row.failed)
  const prior = (options.previous || []).filter(valid)
  const remaining = inspect(prior).filter(row=>row.failed)
  const priorProperties = (options.previousProperties || []).filter(valid)
  const unresolved = inspect(priorProperties,'property').filter(row=>row.failed)
  const cases = bounds ? generate(bounds,seed) : [...arrays()]
  const main = inspect(cases)
  const random = seed === undefined ? [] : inspect(bounds ? generate({...bounds,count:128},seed ^ 0x9e3779b9) : freshCases(seed))
  const groupsByLength = new Map()
  for (const row of main) {
    const length = row.input.length
    if (!groupsByLength.has(length)) groupsByLength.set(length,{length,total:0,failures:[]})
    const group = groupsByLength.get(length)
    group.total++
    if (row.failed) group.failures.push(row)
  }
  const bad = main.filter(r=>r.failed), freshBad = random.filter(r=>r.failed)
  const checks = property === 'none' ? [] : inspect(cases.concat(random.map(r=>r.input)), 'property')
  const violations = checks.filter(r=>r.failed)
  metrics.execution = clock()-start
  const began = clock()
  const witnesses = []
  function minimize(rows, label, mode='compare') {
    if (!rows.length) return
    const first = rows.reduce((x,y) => x.input.length >= y.input.length ? x : y)
    const limits = bounds || (first.input.length > 5 ? larger : standard)
    const result = reduceWitness(first,limits, inputs=>inspect(inputs,mode))
    metrics.probes += result.probes
    if (confirm) {
      const observed = inspect(result.rows.map(row=>row.input),mode)
      if (observed.some((r,i) => r.actual !== result.rows[i].actual || r.expected !== result.rows[i].expected))
        throw Error('Inconsistent output during reduction. Reset any state between cases.')
    }
    witnesses.push({...result,label,mode})
  }
  minimize(bad,'Suite')
  minimize(freshBad,'Fresh')
  minimize(violations,'Property','property')
  if (!witnesses.length) {
    minimize(replayRows.filter(r=>r.failed),'Replay',options.replayMode)
    if (!witnesses.length) minimize(remaining,'Previous failures')
    if (!witnesses.length) minimize(unresolved,'Previous property','property')
  }
  metrics.shrink = clock()-began
  function failingInputs(rows, mode) {
    const all = rows.concat(witnesses.filter(w=>w.mode===mode).flatMap(w=>[w.rows[0],w.rows.at(-1)]))
    return [...new Map(all.map(r=>[String(r.input),r.input])).values()]
  }
  const rows = witnesses[0]?.rows || []
  return {metrics,witnesses, trace:rows.map(r=>r.input), traceOutputs:rows.map(r=>r.actual),
    actual:rows.at(-1)?.actual, groups:[...groupsByLength.values()].sort((a,b)=>a.length-b.length),
    total:cases.length, unique:new Set(cases.map(String)).size, failures:bad.length, replay,
    previous:{total:prior.length,failures:remaining.length,checks:priorProperties.length,violations:unresolved.length},
    property:{name:property,total:checks.length,failures:violations.length},
    fresh:{seed,total:random.length,failures:freshBad.length,first:freshBad[0]?.input},
    failedInputs:failingInputs(bad.concat(freshBad,remaining),'compare'),
    failedProperties:failingInputs(violations.concat(unresolved),'property')}
}

function verify(initial, saved = [], seed) {
  return evaluate(inputs => inputs.map(a => candidate(a, initial)), saved, seed)
}
if (typeof module !== 'undefined') module.exports = {verify, oracle, candidate, arrays, shrink, regressions, evaluate, freshCases, generate, validateBounds, validInput, reduceWitness}
