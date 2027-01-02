const test = require('node:test')
const assert = require('node:assert/strict')
const {evaluate, generate, validInput, regressions, oracle, candidate} = require('./engine')
const {problems} = require('./problems')
const bounds = {minN:1,maxN:12,low:-20,high:20,count:5000}
const batch = f => inputs => inputs.map(f)

test('seeded generation respects tight constraints even at the 10,000 case limit',()=>{
  const b = {...bounds,minN:3,maxN:8,low:-5,high:2,sorted:true,unique:true,count:10000}
  const cases = generate(b,42)
  assert.equal(cases.length,10000)
  assert.ok(cases.every(a=>validInput(a,b)))
  assert.deepEqual(cases,generate(b,42))
  assert.notDeepEqual(cases,generate(b,43))
  assert.throws(()=>generate({...b,maxN:9},0),/unique/)
  for (const count of [0,1.1,10001]) assert.throws(()=>generate({...b,count},1))
  assert.throws(()=>evaluate(batch(oracle),[],1,oracle,true,{bounds:b,property:'reverse'}),/sorted/)
  assert.deepEqual(generate({...bounds,low:0,high:0,maxN:1,count:2},0),[[0],[0]])
})

test('two independent functions mismatch, shrink, replay, then agree on a new seed',()=>{
  const options = {bounds,compare:batch(oracle),property:'reverse'}
  const r = evaluate(batch(a=>candidate(a,0)),[],123,null,true,options)
  assert.equal(r.failures,607)
  assert.equal(r.fresh.failures,16)
  assert.equal(r.property.failures,0)
  assert.deepEqual(r.trace.at(-1),[-1])
  assert.deepEqual(r.witnesses.map(w=>w.label),['Suite','Fresh'])
  const calls = []
  const saved = regressions(r.trace)
  const fixed = evaluate(inputs=>{
    calls.push(inputs)
    return inputs.map(a=>candidate(a,-Infinity))
  },saved,222,null,true,{...options,previous:r.failedInputs})
  assert.deepEqual(calls.slice(0,2),[saved,r.failedInputs])
  assert.deepEqual(fixed.replay,[true,true])
  assert.equal(fixed.previous.failures+fixed.failures+fixed.fresh.failures,0)
  assert.equal(fixed.witnesses.length,0)
  assert.ok(r.metrics.probes>0)
})

test('a shared bug can violate an independent property and is replayed as that property',()=>{
  const first = batch(a=>a[0])
  const r = evaluate(first,[],0,null,true,{bounds,compare:first,property:'reverse'})
  assert.equal(r.failures+r.fresh.failures,0)
  assert.ok(r.property.failures>0)
  assert.equal(r.witnesses[0].mode,'property')
  assert.ok(r.trace.every(a=>a[0]!==a.at(-1)))
  const sum = batch(a=>a.reduce((x,y)=>x+y,0))
  const fixed = evaluate(sum,regressions(r.trace),1,null,true,{bounds,compare:sum,
    property:'reverse',replayMode:'property',previousProperties:r.failedProperties})
  assert.deepEqual(fixed.replay,[true,true])
  assert.equal(fixed.previous.checks,r.failedProperties.length)
  assert.equal(fixed.previous.violations+fixed.property.failures,0)
})

test('fresh-only and constrained witnesses never leave their domains',()=>{
  const fresh = evaluate(batch(a=>Number(a.length>5)),[],123,()=>0,true)
  assert.equal(fresh.failures,0)
  assert.equal(fresh.witnesses[0].label,'Fresh')
  assert.equal(fresh.trace.at(-1).length,6)
  const b = {...bounds,sorted:true,unique:true,minN:3,low:1}
  const r = evaluate(batch(()=>1),[],123,()=>0,true,{bounds:b})
  for (const w of r.witnesses) assert.ok(w.rows.every(row=>row.failed && validInput(row.input,b)))
  assert.throws(()=>evaluate(batch(oracle),[[0]],123,oracle,true,{bounds:b}),/constraints/)
})

test('ten library statements include two valid examples and compatible default properties',()=>{
  assert.equal(Object.keys(problems).length,10)
  for (const p of Object.values(problems)) {
    assert.ok(p.detail && p.reason && p.sample.length && p.edge.length)
    for (const a of [p.sample,p.edge]) assert.ok(Number.isInteger(p.oracle(a)))
    const r = evaluate(batch(p.oracle),[],123,p.oracle,true,{property:p.property})
    assert.equal(r.property.failures,0,p.title)
  }
})
