(() => {
'use strict'
const el = id => document.getElementById(id)
const drafts = new Map(), saved = new Map()
const source = () => editor ? editor.getValue() : el('fallback').value
const seed = () => crypto.getRandomValues(new Uint32Array(1))[0]
const runs = []
let playback, position = 0, outputs = []
let editor, worker, timer, problem = 'max', currentTrace = [], updating = false
const selected = () => custom() ? customInfo : problems[problem]
const list = ['zero','partial','fixed','syntax','loop']
const labels = ['Buggy example','Partial fix','Corrected example','Syntax error','Infinite loop']

const custom = () => problem === 'custom'
const base = {minN:1,maxN:12,low:-20,high:20,count:5000,sorted:false,unique:false}
const labelsByRule = {reverse:'Reversal',sort:'Sort invariance',nonnegative:'Nonnegative',none:'Off'}
const defaults = key => ({bounds:key==='custom' ? {...base} : null, seed:null,
  property:problems[key]?.property || 'none'})
const setups = new Map(), memories = new Map()
const setup = () => setups.get(problem) || defaults(problem)
const keyFor = () => JSON.stringify([problem,setup().bounds,setup().property])
const customInfo = {title:'Compare C++ solutions', tag:'Differential testing',
  description:'Paste two solve functions. Find a small input where their answers differ.'}
const initialReference = `int solve(const vector<int>& nums) {
    int best = INT_MIN;
    for (int i = 0; i < (int)nums.size(); ++i) {
        int sum = 0;
        for (int j = i; j < (int)nums.size(); ++j) {
            sum += nums[j];
            best = max(best, sum);
        }
    }
    return best;
}`
const pair = [starter(problems.max), initialReference]
let side = 0, activeWitness, lastMetrics, currentResult
const storageKey = 'wronganswer.history.v2'
let persist = false
try {
  const entries = JSON.parse(localStorage.getItem(storageKey))
  if (Array.isArray(entries)) {
    persist = true
    for (const item of entries.slice(0,20)) {
      if (!item || !Object.hasOwn(labelsByRule,item.setup?.property) ||
          !(item.problem==='custom'||Object.hasOwn(problems,item.problem)) ||
          typeof item.summary !== 'string' || !Array.isArray(item.saved) || item.saved.length>2 ||
          !item.saved.every(a=>validInput(a,{minN:1,maxN:32,low:-10000,high:10000}))) continue
      if (item.setup.bounds) validateBounds(item.setup.bounds)
      runs.push(item)
    }
  }
} catch { persist = false }

function writeHistory() {
  try {
    if (persist) localStorage.setItem(storageKey,JSON.stringify(runs))
    else localStorage.removeItem(storageKey)
    return true
  } catch {
    persist = false
    return false
  }
}
function refreshConfig() {
  const {bounds,property,seed} = setup()
  el('configSummary').textContent = (bounds ?
    bounds.count.toLocaleString('en-US') + ' samples · n ' + bounds.minN + '–' + bounds.maxN +
    ' · [' + bounds.low + ', ' + bounds.high + ']' + (bounds.sorted ? ' sorted' : '') + (bounds.unique ? ' unique' : '') :
    '3,905 exhaustive') + ' + 128 fresh' + (property === 'none' ? '' : ' · ' + labelsByRule[property]) +
    (seed === null ? '' : ' · Seed ' + seed)
  el('rerun').hidden = !saved.get(keyFor())?.length
}
function fillSettings(config) {
  const bounds = config.bounds || base
  el('sampled').checked = !!config.bounds
  el('bounds').disabled = !config.bounds
  for (const name of Object.keys(base)) {
    if (typeof base[name] === 'boolean') el(name).checked = bounds[name]
    else el(name).value = bounds[name]
  }
  el('property').value = config.property
  el('seed').value = config.seed ?? ''
  el('issue').textContent = ''
}
el('sampled').onchange = () => el('bounds').disabled = !el('sampled').checked
el('configure').onclick = () => {
  pause()
  fillSettings(setup())
  el('settings').showModal()
}
el('dismiss').onclick = () => el('settings').close()
el('defaults').onclick = () => fillSettings(defaults(problem))
el('settingsForm').onsubmit = event => {
  event.preventDefault()
  try {
    let bounds = null
    if (el('sampled').checked) {
      bounds = {}
      for (const name of Object.keys(base))
        bounds[name] = typeof base[name] === 'boolean' ? el(name).checked : Number(el(name).value)
      validateBounds(bounds)
    }
    const property = el('property').value
    if (bounds?.sorted && property==='reverse') throw Error('Turn off sorted inputs to check reversal.')
    setups.set(problem, {bounds,property,seed:el('seed').value==='' ? null : Number(el('seed').value)})
    el('settings').close()
    refreshConfig()
    status('Settings applied', 'Run tests to check the new configuration.')
  } catch (error) { el('issue').textContent = error.message }
}
function switchSide(index) {
  side = index
  el('solutionTab').className = side ? '' : 'active'
  el('referenceTab').className = side ? 'active' : ''
  el('filename').textContent = side ? 'reference.cpp' : 'solution.cpp'
  setSource(pair[side])
  editor?.focus()
}
el('referenceTab').onclick = () => switchSide(1)
el('solutionTab').onclick = () => switchSide(0)
el('customMode').onclick = () => changeProblem(custom() ? 'max' : 'custom')
el('statement').onclick = () => {
  const p = selected()
  show(p.title,p.description,custom() ?
    'Put your fast implementation in Optimized and your independent check in Brute force. The editable demo compares two maximum-subarray algorithms. Change both to test your own problem. Neither program is presumed correct.' : p.detail,
    'C++17 · int solve(const vector<int>& nums)\nReturn one integer per nonempty array. The driver handles input and output. Use Test settings to change the domain.',
    el('configSummary').textContent)
  const sample = custom() ? problems.max : p
  for (const a of [sample.sample,sample.edge])
    entry((custom()?'Demo · ':'') + '[' + a.join(', ') + '] → ' + sample.oracle(a) +
      (a===sample.sample ? '\n'+sample.reason : ''))
}

function example(id) {
  const code = starter(selected(), id === 'fixed')
  if (id === 'partial') return code.replace('best = 0', 'best = -1')
  if (id === 'syntax') return code.replace('return best;', 'return + ;')
  if (id === 'loop') return code.replace('{', '{\n    volatile int flag = 1; while (flag) {}')
  return code
}
function setSource(code) {
  updating = true
  if (editor) editor.setValue(code)
  else el('fallback').value = code
  updating = false
}
function status(title, message = '', badge = 'Ready', version = 'C++17') {
  pause()
  el('groups').replaceChildren()
  el('properties').textContent = ''
  el('groupHint').textContent = worker ? 'Testing…' : 'Run tests to explore cases'
  el('result').textContent = title
  el('replay').textContent = message
  el('badge').className = ''
  el('badge').textContent = badge
  el('version').textContent = version
  el('meter').hidden = !worker
  el('meter').className = worker ? 'busy' : ''
  el('details').hidden = true
  el('fresh').textContent = el('timing').textContent = ''
}
function dirty() {
  if (updating || worker) return
  if (custom()) {
    pair[side] = source()
    status('Ready to compare','Both functions run on the same inputs.')
    return
  }
  el('choice').value = 'custom'
  drafts.set(problem, source())
  el('choice').querySelector('[value=custom]').disabled = false
  status('Ready to test', 'Run your solution against the reference implementation.')
}
// Keep incoming text separate until the user explicitly replaces this draft.
let readVersion = 0
function stripComments(text) {
  return text.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g,'')
}
function entryPoint(text) {
  const plain = stripComments(text)
  const solution = /\b(?:class|struct)\s+Solution\b[^;{]*\{/.exec(plain)
  // Only consider functions outside Solution when looking for a driver entry point.
  let outside = plain, body = plain
  if (solution) {
    const start = solution.index + solution[0].length
    let end = start, depth = 1
    while (end < plain.length && depth) {
      if (plain[end] === '{') depth++
      if (plain[end] === '}') depth--
      end++
    }
    body = plain.slice(start,end)
    outside = plain.slice(0,solution.index) + plain.slice(end)
  }
  const methods = [...body.matchAll(/\b(?:int|bool|long long)\s+(\w+)\s*\(\s*(?:const\s+)?(?:std::)?vector\s*<\s*int\s*>\s*(?:const\s*)?&?\s*\w*\s*\)/g)]
  return {hasMain:/\bmain\s*\(/.test(outside), hasSolve:/\bsolve\s*\(/.test(outside),
    isClass:!!solution, name:methods.length===1 ? methods[0][1] : ''}
}
function prepareCode(text, chosen, file='solution.cpp') {
  submission(text,file)
  const entry = entryPoint(text)
  if (entry.hasMain) throw Error('Remove main(). WrongAnswer supplies the test driver.')
  if (entry.hasSolve) return text
  const name = chosen ?? entry.name
  if (!/^[A-Za-z_]\w*$/.test(name)) {
    if (entry.isClass) throw Error(file + ' · Use Paste code and enter the Solution method name, for example maxSubArray.')
    throw Error(file + ' · Provide int solve(const vector<int>& nums) or a Solution method taking one integer array.')
  }
  const call = (entry.isClass ? 'Solution{}.' : '') + name
  const wrapped = text + '\n\nint solve(vector<int> nums) {\n    return ' + call + '(nums);\n}'
  submission(wrapped,file)
  return wrapped
}
function inspectIncoming() {
  readVersion++
  el('importError').textContent = ''
  const entry = entryPoint(el('incoming').value)
  el('methodRow').hidden = !entry.isClass || entry.hasSolve
  el('method').value = entry.name
}
el('pasteCode').onclick = () => {
  pause()
  el('destination').textContent = selected().title + ' · ' +
    (custom() ? (side ? 'Brute force' : 'Optimized') : 'My solution')
  el('incoming').value = ''
  inspectIncoming()
  el('importer').showModal()
  el('incoming').focus()
}
el('dismissImport').onclick = () => el('importer').close()
el('importer').onclose = () => {
  readVersion++
  el('incoming').value = el('cppFile').value = ''
}
el('incoming').oninput = inspectIncoming
el('template').onclick = () => {
  if (el('incoming').value && !window.confirm('Replace the pasted text with a template?')) return
  el('incoming').value = 'int solve(const vector<int>& nums) {\n    // Your logic here\n    return 0;\n}'
  inspectIncoming()
  el('incoming').focus()
}
el('chooseFile').onclick = () => el('cppFile').click()
el('cppFile').onchange = async () => {
  const file = el('cppFile').files[0]
  if (!file) return
  el('cppFile').value = ''
  const version = ++readVersion
  try {
    if (file.size > 32768) throw Error('Source exceeds 32 KiB')
    const text = await file.text()
    if (version !== readVersion || !el('importer').open) return
    el('incoming').value = text
    inspectIncoming()
  } catch (error) {
    if (version === readVersion) el('importError').textContent = error.message
  }
}
function applyIncoming(check) {
  let text = el('incoming').value
  try {
    text = prepareCode(text, el('methodRow').hidden ? undefined : el('method').value.trim())
  } catch (error) {
    el('importError').textContent = error.message
    return
  }
  el('importer').close()
  setSource(text)
  dirty()
  if (check) run()
  else editor?.focus()
}
el('applyCode').onclick = () => applyIncoming(false)
el('checkCode').onclick = () => applyIncoming(true)

function changeProblem(key) {
  problem = key
  el('title').textContent = selected().title
  el('description').textContent = selected().description
  el('number').textContent = 'Array ' + String(Object.keys(problems).indexOf(key)+1).padStart(2,'0')
  el('category').textContent = selected().tag
  el('tabs').hidden = !custom()
  el('choice').hidden = custom()
  el('filename').textContent = 'solution.cpp'
  el('customMode').textContent = custom() ? 'Built-in lab' : 'Compare C++'
  refreshConfig()
  if (custom()) {
    el('number').textContent = 'Custom'
    switchSide(0)
    status('Ready to compare','Edit both tabs or run the demo. A disagreement is a mismatch, not proof of which program is right.')
    return
  }
  const options = list.map((id,i) => new Option(labels[i],id))
  const draft = new Option('My solution','custom')
  draft.disabled = !drafts.has(key)
  el('choice').replaceChildren(...options.filter(o => key === 'max' || ['zero','fixed'].includes(o.value)), draft)
  el('choice').value = drafts.has(key) ? 'custom' : 'zero'
  loadExample()
}
function loadExample() {
  const id = el('choice').value
  setSource(id === 'custom' ? drafts.get(problem) : example(id))
  status('Ready to test', 'Run tests to compile this solution locally.')
}
function pause() {
  if (playback) clearInterval(playback)
  playback = null
  el('animate').textContent = '▶ Play'
}

function selectStep(index) {
  const last = currentTrace.length - 1
  if (last < 0) return
  position = Math.max(0, Math.min(index, last))
  const input = currentTrace[position]
  el('steps').max = last
  el('steps').value = position
  el('steps').disabled = el('animate').disabled = !last
  el('prev').disabled = !position
  el('next').disabled = position === last
  el('stepCount').textContent = (position + 1) + ' / ' + (last + 1)
  el('stepTitle').textContent = position === last ? 'Smallest found' : position ? 'Intermediate input' : 'Original input'
  el('sample').replaceChildren(...input.map(value => {
    const box = document.createElement('span')
    box.textContent = String(value)
    return box
  }))
  el('expected').textContent = activeWitness.rows[position].expected
  el('actual').textContent = outputs[position]
  const previous = currentTrace[position-1]
  let note = 'Original failing input'
  if (!last) note = 'No smaller failing input found.'
  else if (previous) {
    if (previous.length > input.length) note = 'Removed ' + (previous.length-input.length) + (previous.length-input.length===1?' element':' elements')
    else if (input.filter((x,i)=>x!==previous[i]).length>1) note = 'Simplified and sorted values'
    else {
      const i = input.findIndex((x,j) => x !== previous[j])
      note = 'Changed ' + previous[i] + ' to ' + input[i]
    }
    note += ' · Still fails'
  }
  if (activeWitness.limited) note += ' · Reduction budget reached'
  const rule = currentResult.property.name
  if (activeWitness.mode === 'property' && rule !== 'nonnegative')
    note += ' · Compared with [' + (rule==='reverse' ? input.slice().reverse() : input.slice().sort((a,b)=>a-b)) + ']'
  el('stepNote').textContent = note
  if (position === last) pause()
}

function groupResults(groups) {
  el('groupHint').textContent = 'Failures by array length'
  el('groups').replaceChildren(...groups.map(group => {
    const button = document.createElement('button')
    const count = group.failures.length
    button.title = 'View results for length ' + group.length
    const n = document.createElement('small')
    n.textContent = 'n = ' + group.length
    const bar = document.createElement('i')
    bar.style.setProperty('--part', (count/group.total*100) + '%')
    const value = document.createElement('span')
    value.textContent = count + '/' + group.total
    button.append(n, bar, value)
    button.onclick = () => showCases(group, 0)
    return button
  }))
}

function entry(text) {
  const row = document.createElement('div')
  row.className = 'entry'
  row.textContent = text
  el('body').append(row)
}

function showCases(group, offset) {
  const {length, total, failures} = group
  show('Arrays of length ' + length, failures.length + ' of ' + total + (custom() ? ' mismatches · ' : ' failed · ') + el('version').textContent)
  if (!failures.length) entry('Every input of this length passed.')
  for (const {input, actual, expected} of failures.slice(offset, offset + 8)) {
    entry('[' + input.join(', ') + ']\n' + (custom()?'Brute force ':'Expected ') + expected + (custom()?'   ·   Optimized ':'   ·   Actual ') + actual)
  }
  if (failures.length <= 8) return
  const page = document.createElement('div')
  page.className = 'page'
  for (const delta of [-8,8]) {
    const button = document.createElement('button')
    button.textContent = delta < 0 ? '← Previous' : 'Next →'
    button.disabled = offset + delta < 0 || offset + delta >= failures.length
    button.onclick = () => showCases(group, offset + delta)
    page.append(button)
  }
  el('body').append(page)
  el('modal').scrollTop = 0
}

function focusMode(active) {
  el('codePanel').className = active ? 'focus' : ''
  el('expand').title = active ? 'Exit focus mode (Esc)' : 'Toggle focus mode'
  el('expand').ariaPressed = String(active)
  editor?.layout()
}
el('expand').onclick = () => focusMode(!el('codePanel').className)
el('prev').onclick = () => { pause(); selectStep(position - 1) }
el('next').onclick = () => { pause(); selectStep(position + 1) }
el('steps').oninput = () => { pause(); selectStep(Number(el('steps').value)) }
el('animate').onclick = () => {
  if (playback) return pause()
  if (position === currentTrace.length - 1) selectStep(0)
  el('animate').textContent = 'Ⅱ Pause'
  playback = setInterval(() => selectStep(position + 1), 850)
}
function actions(...items) {
  const div = document.createElement('div')
  div.className = 'actions'
  for (const [title, fn] of items) {
    const button = document.createElement('button')
    button.textContent = title
    button.onclick = fn
    div.append(button)
  }
  el('body').append(div)
}
function historyView() {
  show('Run history','Keep up to 20 summaries, seeds and regression pairs. Source is never saved. Restore uses the current code, so paste both functions again after reloading a custom problem.')
  const label = document.createElement('label')
  const check = document.createElement('input')
  check.type = 'checkbox'
  check.checked = persist
  check.onchange = () => {
    persist = check.checked
    if (!writeHistory()) {
      check.checked = false
      entry('Browser storage unavailable. Changes could not be saved.')
    }
  }
  label.append(check,' Remember history on this device')
  el('body').append(label)
  if (!runs.length) entry('No completed C++ runs yet.')
  else actions(['Clear all',()=>{runs.length=0;writeHistory();historyView()}])
  for (const [i,item] of runs.entries()) {
    entry(item.summary)
    actions(['Restore cases',()=>{
      if (worker) return
      el('modal').close()
      setups.set(item.problem,{...item.setup,seed:item.seed})
      if (problem!==item.problem) changeProblem(item.problem)
      saved.set(keyFor(),item.saved)
      memories.set(keyFor(),{mode:item.mode,previous:[]})
      refreshConfig()
      status('Replay ready', 'Seed ' + item.seed + ' restored. Check the code and run to repeat the suite and saved inputs.')
    }],['Metrics',()=>benchmarks(item.metrics)],['Delete',()=>{runs.splice(i,1);writeHistory();historyView()}])
  }
}
el('history').onclick = historyView
function benchmarks(m) {
  show('Performance', 'Browser measurements for a completed run. Asset requests can overlap compiler initialization. Shrinking includes rechecks. Timings are not additive.')
  if (!m || !['assetMs','transfer','imports','compile','referenceCompile','execution','candidate','reference','shrink','rate'].every(k=>Number.isFinite(m[k]))) return entry('Run a solution to measure it, or choose Metrics in History.')
  const ms = x => x.toFixed(1)+' ms'
  entry('Toolchain requests    ' + ms(m.assetMs) + '\nTransferred           ' + (m.transfer/1048576).toFixed(2) + ' MiB\nModule imports        ' + ms(m.imports) +
    '\nSolution compile      ' + ms(m.compile) + '\nReference compile     ' + ms(m.referenceCompile))
  entry('Generate + test       ' + ms(m.execution) + '\nSolution batches      ' + ms(m.candidate) +
    '\nReference batches     ' + ms(m.reference) + '\nShrink + verify       ' + ms(m.shrink) +
    '\nReduction probes      ' + m.probes + '\nMain + fresh cases/s  ' + Math.round(m.rate))
  entry('Throughput includes replay and property checks in elapsed time. Transfer size depends on browser caching. Compare runs on the same device.')
}
el('bench').onclick = () => benchmarks(lastMetrics)
function showWitness(w) {
  pause()
  activeWitness = w
  currentTrace = w.rows.map(r=>r.input)
  outputs = w.rows.map(r=>r.actual)
  el('expectedLabel').textContent = w.mode==='property' ?
    ({reverse:'Reversed',sort:'Sorted',nonnegative:'Lower bound'})[currentResult.property.name] : custom() ? 'Brute force' : 'Expected'
  el('actualLabel').textContent = custom() ? 'Optimized' : 'Actual'
  el('witnessTabs').replaceChildren(...currentResult.witnesses.map(item=>{
    const button = document.createElement('button')
    button.textContent = item.label
    button.className = item===w ? 'active' : ''
    button.onclick = () => showWitness(item)
    return button
  }))
  selectStep(currentTrace.length-1)
}
function render(result, timing) {
  currentResult = result
  const {failures,total,replay,fresh,groups,property,previous,witnesses} = result
  const key = keyFor()
  const prior = saved.get(key)
  const failed = failures || fresh.failures || property.failures || previous.failures || previous.violations || replay.includes(false)
  const message = replay.map((pass,i)=>
    (i ? 'Reduced' : 'Original')+' ['+prior[i]+'] · '+(pass?'passed':'failed')).join('\n')
  const suffix = custom() ? ' mismatches' : ' failed'
  const verdict = failed ? (failures || fresh.failures || previous.failures ? (custom()?'Mismatch':'Wrong answer') :
    property.failures || previous.violations ? 'Property violation' : 'Regression failed') : 'All test cases passed ✓'
  status(failures+' of '+total.toLocaleString('en-US')+suffix,message,verdict,timing?'C++17 / WASM':'JS PREVIEW')
  el('badge').className = failed ? 'bad' : 'good'
  el('meter').hidden = false
  el('meter').style.setProperty('--pass',100*(total-failures)/total+'%')
  groupResults(groups)
  const more = []
  if (custom() && !failed) more.push('Both programs agree on the tested inputs.')
  if (previous.total) more.push('Prior cases · '+previous.failures+' of '+previous.total+' still differ')
  if (previous.checks) more.push('Prior properties · '+previous.violations+' of '+previous.checks+' still violated')
  if (property.total) more.push(labelsByRule[property.name]+' · '+property.failures+' of '+property.total+' violated')
  if (setup().bounds) more.push(result.unique+' distinct main inputs')
  el('properties').textContent = more.join('\n')
  if (witnesses.length) {
    saved.set(key, regressions(witnesses[0].rows.map(r=>r.input)))
    memories.set(key,{previous:result.failedInputs,previousProperties:result.failedProperties,mode:witnesses[0].mode})
    el('details').hidden = false
    showWitness(witnesses[0])
  }
  refreshConfig()
  if (timing) {
    const m = timing.measurements
    m.rate = (total+fresh.total)*1000/Math.max(.01,m.execution)
    lastMetrics = m
    const summary = [
      selected().title+' · '+new Date().toLocaleString(),
      (custom()?'Comparison':el('choice').selectedOptions[0].text)+' · '+verdict,
      failures+'/'+total+' main · '+fresh.failures+'/'+fresh.total+' fresh'+suffix,
      ...more, 'Seed '+fresh.seed+' · '+(timing.setupMs+timing.checkMs)+' ms',message
    ].filter(Boolean).join('\n')
    runs.unshift({problem,summary,setup:setup(),seed:fresh.seed,metrics:m,
      saved:saved.get(key)||[],mode:memories.get(key)?.mode||'compare'})
    runs.length = Math.min(20,runs.length)
    if (persist && !writeHistory()) el('properties').textContent += '\nHistory storage unavailable.'
  }
  el('fresh').textContent = 'Fresh cases · '+fresh.failures+' of '+fresh.total+suffix+' · Seed '+fresh.seed
  el('timing').textContent = timing ? 'Load + compile '+timing.setupMs+' ms · Run + compare '+timing.checkMs+' ms' :
    'Example simulation · Run tests to compile C++17.'
}
function lock(active) {
  for (const id of ['pasteCode','library','customMode','configure','solutionTab','referenceTab','rerun','choice','reset','fallback','expand','focusRun']) el(id).disabled = active
  el('compile').hidden = active
  el('cancel').hidden = !active
  editor?.updateOptions({readOnly:active})
}
function stop(message, detail = '') {
  clearTimeout(timer)
  worker?.terminate()
  worker = null
  lock(false)
  if (message) status(message, detail, 'Stopped')
}
function deadline(ms) {
  clearTimeout(timer)
  timer = setTimeout(() => stop('Time limit reached', 'Worker stopped after ' + ms/1000 + ' seconds.'), ms)
}
function run() {
  if (worker || el('importer').open || el('modal').open || el('settings').open) return
  focusMode(false)
  if (location.protocol === 'file:') return status('Open the hosted site', 'C++ compilation needs the built site served over HTTP or HTTPS.')
  try {
    const code = prepareCode(custom() ? pair[0] : source())
    const referenceSource = custom() ? prepareCode(pair[1],undefined,'reference.cpp') : undefined
    const url = URL.createObjectURL(new Blob([workerSource()], {type:'text/javascript'}))
    try { worker = new Worker(url) } finally { URL.revokeObjectURL(url) }
    const current = worker
    lock(true)
    status('Loading compiler…', 'The first run downloads the C++ toolchain. Keep this tab open.', 'Working')
    deadline(120000)
    current.onerror = e => {
      if (worker === current) stop('Worker failed', e.message)
    }
    current.onmessage = ({data}) => {
      if (worker !== current) return
      if (data.phase) {
        status(data.phase + '…', '', 'Working')
        if (data.phase === 'Executing') deadline(5000)
      } else if (data.error) stop('Run failed', data.error)
      else {
        stop()
        render(data.result, data)
      }
    }
    const key = keyFor()
    const memory = memories.get(key)
    current.postMessage({source:code, referenceSource,
      problem, saved:saved.get(key) || [], seed:setup().seed ?? seed(),
      options:{...setup(),previous:memory?.previous || [],previousProperties:memory?.previousProperties || [],replayMode:memory?.mode || 'compare'},
      assets:new URL('./vendor/',document.baseURI).href})
  } catch(error) { stop('Run failed', error.message) }
}

function show(title, ...paragraphs) {
  pause()
  el('heading').textContent = title
  el('body').replaceChildren(...paragraphs.map(text => {
    const p = document.createElement('p')
    p.textContent = text
    return p
  }))
  if (!el('modal').open) el('modal').showModal()
}
el('library').onclick = () => {
  show('Problem library')
  for (const [key, p] of Object.entries(problems)) {
    const button = document.createElement('button')
    button.textContent = p.title
    const tag = document.createElement('small')
    tag.textContent = p.tag
    button.append(tag)
    button.onclick = () => { el('modal').close(); changeProblem(key) }
    el('body').append(button)
  }
}
el('close').onclick = () => el('modal').close()
el('limits').onclick = () => show('Inputs & limits',
  'Write int solve(const vector<int>& nums). The driver supplies standard containers, algorithms, numeric utilities, climits and using namespace std. Return one integer. Avoid main, printing, exceptions and global state.',
  'Default built-in suite: all 3,905 arrays of length 1–5 over −2 to 2, plus 128 fresh arrays of length 6–10 over −10 to 10. Use Test settings for different bounds. Both suites support reduction.',
  'Experimental local runner · 32 KiB source, 64 MiB candidate memory, 64 KiB output per batch. Compilation gets 120 seconds and the full execution phase gets 5 seconds. The compiler itself can use more memory. Only run code you trust.')
el('help').onclick = () => show('How it works',
  '1. Choose a problem and click Paste code to import your solution. In Compare C++, load each tab separately. Your code stays in this tab. Switch back to My solution to recover edits.',
  '2. Run tests. A worker compiles to WebAssembly. A separate reference calculation checks each answer. The initial preview uses JavaScript.',
  '3. Drag the reduction slider to inspect a failure or select an array length in Case explorer. After edits, the original and reduced inputs run first. Passing the suite only covers the tested cases.')
el('reset').onclick = () => {
  if (custom()) {
    if (!window.confirm('Replace this function with the demo example?')) return
    pair[side] = side ? initialReference : starter(problems.max)
    switchSide(side)
    status('Example restored')
  } else { el('choice').value = 'zero'; loadExample() }
}
el('rerun').onclick = run
el('choice').onchange = loadExample
el('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(encodeCases([currentTrace[position]]))
    el('copy').lastChild.textContent = 'Copied'
  } catch { el('copy').lastChild.textContent = 'Copy unavailable' }
  setTimeout(() => el('copy').lastChild.textContent = 'Copy input',1500)
}
el('compile').onclick = run
el('focusRun').onclick = run
el('cancel').onclick = () => stop('Run cancelled')
el('fallback').oninput = dirty
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && el('codePanel').className) focusMode(false)
  if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') { event.preventDefault(); run() }
})
if (!navigator.platform.includes('Mac')) el('shortcut').textContent = 'Ctrl ↵'
changeProblem('max')
render(verify(0, [], 123))
if (window.require?.config) {
  // Monaco also resolves these URLs inside workers without a document base.
  const baseUrl = new URL('./vendor/monaco/', document.baseURI).href
  window.MonacoEnvironment = {baseUrl}
  window.require.config({paths:{vs:baseUrl + 'vs'}})
  window.require(['vs/editor/editor.main'], () => {
    monaco.editor.defineTheme('charcoal', {base:'vs-dark',inherit:true,
      rules:[{token:'keyword',foreground:'B6AAFF'},{token:'number',foreground:'FF958A'}],
      colors:{'editor.background':'#111418','editorLineNumber.foreground':'#737785','editor.lineHighlightBackground':'#1d1f24'}})
    editor = monaco.editor.create(el('monaco'), {value:source(), language:'cpp', theme:'charcoal',
      readOnly:!!worker, automaticLayout:true, minimap:{enabled:false}, fontSize:14, lineHeight:25,
      padding:{top:19}, scrollBeyondLastLine:false, lineNumbersMinChars:3, tabSize:4, wordWrap:'on',
      ariaLabel:'C++ solution'})
    el('fallback').hidden = true
    el('editorState').textContent = 'C++17 · Monaco'
    editor.onDidChangeModelContent(dirty)
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, run)
  })
}

})()
