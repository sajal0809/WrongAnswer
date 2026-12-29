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

function verify(initial, saved) {
  let total = 0, failures = 0, original
  const fails = a => candidate(a, initial) !== oracle(a)
  for (const a of arrays()) {
    total++
    if (!fails(a)) continue
    failures++
    if (!original || a.length > original.length) original = a
  }
  return {total, failures, replay: saved ? !fails(saved) : null,
    trace: original ? shrink(original, fails) : []}
}
if (typeof module !== 'undefined') module.exports = {verify, oracle, candidate, arrays, shrink}
