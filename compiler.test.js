const test = require('node:test')
const assert = require('node:assert/strict')
const {fixture, encodeCases, parseOutput} = require('./compiler')

test('fixture and batch protocol', () => {
  assert.match(fixture('fixed'), /best = INT_MIN/)
  assert.throws(() => fixture('custom'))
  assert.equal(encodeCases([[-2, 1], [0]]), '2 -2 1\n1 0\n')
  assert.deepEqual(parseOutput(' -2\r\n1\n'), [-2, 1])
  assert.throws(() => parseOutput('1.5'))
})

function buildWorker() {
  const vm = require('node:vm')
  const fs = require('node:fs')
  const scripts = ['engine.js', 'problems.js', 'compiler.js'].map(name => fs.readFileSync(name, 'utf8'))
  return vm.runInNewContext([...scripts, 'workerSource()'].join('\n'), {})
}

test('isolated worker confirms reductions and replays both cases on a fix', () => {
  const vm = require('node:vm')
  const context = {self:{}, candidate:require('./engine').candidate}
  vm.runInNewContext(buildWorker(), context)
  const check = (initial, saved) => context.evaluate(
    inputs => inputs.map(a => context.candidate(a, initial)), saved, 123, context.oracle, true)
  const first = check(0, [])
  assert.equal(first.failures, 62)
  const saved = context.regressions(first.trace)
  assert.deepEqual(Array.from(check(-1, saved).replay), [false, true])
  assert.deepEqual(Array.from(check(-2147483648, saved).replay), [true, true])
})

test('standalone worker reports loading failures', async () => {
  const vm = require('node:vm')
  const source = buildWorker()
  const messages = []
  const self = {}
  // No import callback in this VM. The worker must explicitly surface that error.
  const context = {self, performance, URL, postMessage: m => messages.push(m)}
  vm.runInNewContext(source, context)
  assert.deepEqual(Array.from(context.fixtureFlags()),
    ['-std=c++17', '-fno-exceptions'])
  await self.onmessage({data: {id:'zero', saved:[], assets:'https://example.org/WrongAnswer/vendor/'}})
  assert.match(messages[0].error, /Loading compiler failed.*import/i)
})
