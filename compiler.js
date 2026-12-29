function submission(source) {
  if (typeof source !== 'string' || !source.trim()) throw Error('Enter a solve function')
  if (new TextEncoder().encode(source).length > 32768) throw Error('Source exceeds 32 KiB')
  return fixture('zero').replace('#include <vector>', `#include <vector>
#include <numeric>
#include <set>
#include <map>
#include <unordered_set>
#include <unordered_map>
#include <stack>
#include <queue>
#include <string>`).replace(/int solve[\s\S]*?(?=int main)/, () =>
    '#line 1 "solution.cpp"\n' + source + '\n#line 1 "driver.cpp"\n')
}

function browserFlags() {
  return [...fixtureFlags(), '-Wl,--max-memory=67108864']
}

function fixture(id) {
  const initial = {zero: '0', partial: '-1', fixed: 'INT_MIN', syntax: '', loop: '0'}
  if (!Object.hasOwn(initial, id)) throw Error('Unknown fixture')
  return `#include <algorithm>
#include <climits>
#include <iostream>
#include <vector>
using namespace std;

int solve(const vector<int>& nums) {
    int best = ${initial[id]}, sum = 0;
    for (int x : nums) {
        sum = max(0, sum) + x;
        best = max(best, sum);
    }
    return best;
}

int main() {
    ${id === 'loop' ? 'volatile int flag = 1; while (flag) {}' : ''}
    int n;
    while (cin >> n) {
        vector<int> nums(n);
        for (int& x : nums) cin >> x;
        cout << solve(nums) << '\\n';
    }
    return 0;
}`
}

function encodeCases(inputs) {
  return inputs.map(a => a.length + ' ' + a.join(' ') + '\n').join('')
}

function parseOutput(text) {
  if (!text.trim()) return []
  return text.trim().split(/\s+/).map(token => {
    if (!/^[+-]?\d+$/.test(token)) throw Error('Invalid integer output')
    return Number(token)
  })
}

function execute(module, runtime, inputs) {
  const {WASI, File, OpenFile, ConsoleStdout} = runtime
  const stdin = new TextEncoder().encode(encodeCases(inputs))
  let bytes = 0, out = '', err = ''
  const capture = append => new ConsoleStdout(data => {
    bytes += data.byteLength
    if (bytes > 65536) throw Error('Output exceeded 64 KiB')
    append(new TextDecoder().decode(data))
  })
  const wasi = new WASI(['solution'], [], [
    new OpenFile(new File(stdin)), capture(s => out += s), capture(s => err += s)
  ])
  for (const item of WebAssembly.Module.imports(module)) {
    if (item.module !== 'wasi_snapshot_preview1' || item.kind !== 'function' ||
        !/^(fd_(read|write|seek|close|fdstat_get|fdstat_set_flags|prestat_get|prestat_dir_name|filestat_get|tell)|proc_exit|args_(get|sizes_get)|environ_(get|sizes_get)|clock_time_get|random_get)$/.test(item.name))
      throw Error('Unsupported WebAssembly import')
  }
  const instance = new WebAssembly.Instance(module, {wasi_snapshot_preview1: wasi.wasiImport})
  const status = wasi.start(instance)
  if (status) throw Error('Exit ' + status + ' ' + err.slice(0, 512))
  return parseOutput(out)
}

// browsercc's WASI libraries do not provide the C++ exception runtime.
function fixtureFlags() {
  return ['-std=c++17', '-fno-exceptions']
}

async function compileFixture({id, saved, seed, assets, source, problem = "max"}) {
  let phase = 'Loading compiler'
  try {
    const start = performance.now()
    const [{compile}, runtime] = await Promise.all([
      import(new URL('browsercc/index.js', assets).href),
      import(new URL('@bjorn3/browser_wasi_shim/index.js', assets).href)
    ])
    phase = 'Compiling'
    postMessage({phase})
    const {module, compileOutput} = await compile({
      source: source === undefined ? fixture(id) : submission(source),
      fileName: 'main.cpp', flags: browserFlags()
    })
    if (!module) throw Error(compileOutput || 'No module returned')
    const ready = performance.now()
    phase = 'Executing'
    postMessage({phase})
    const result = evaluate(inputs => execute(module, runtime, inputs), saved, seed, problems[problem].oracle, true)
    postMessage({result, setupMs: Math.round(ready - start), checkMs: Math.round(performance.now() - ready)})
  } catch (error) {
    postMessage({error: phase + ' failed · ' + String(error.message || error).slice(0, 2048)})
  }
}

// The blob has no relative base URL. The page supplies its absolute vendor URL.
function workerSource() {
  return [submission, browserFlags, fixture, fixtureFlags, encodeCases, parseOutput, execute, compileFixture,
    oracle, arrays, shrink, regressions, freshCases, evaluate].join('\n') + '\nconst problems = {' +
    Object.entries(problems).map(([id,p]) => id + ':{oracle:' + p.oracle + '}').join(',') +
    '}\nself.onmessage = event => compileFixture(event.data)'
}

if (typeof module !== 'undefined') module.exports = {submission, browserFlags, fixture, fixtureFlags, encodeCases, parseOutput, execute}
