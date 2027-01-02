(() => {
'use strict'
const el = id => document.getElementById(id)
const drafts = new Map(), saved = new Map()
const source = () => editor ? editor.getValue() : el('fallback').value
const seed = () => crypto.getRandomValues(new Uint32Array(1))[0]
const runs = []
let playback, position = 0, outputs = []
let editor, worker, timer, problem = 'max', currentTrace = [], updating = false
const selected = () => problems[problem]
const list = ['zero','partial','fixed','syntax','loop']
const labels = ['Buggy example','Partial fix','Corrected example','Syntax error','Infinite loop']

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
  el('choice').value = 'custom'
  drafts.set(problem, source())
  el('choice').querySelector('[value=custom]').disabled = false
  status('Ready to test', 'Run your solution against the reference implementation.')
}
function changeProblem(key) {
  problem = key
  el('title').textContent = selected().title
  el('description').textContent = selected().description
  el('number').textContent = 'Array ' + String(Object.keys(problems).indexOf(key)+1).padStart(2,'0')
  el('category').textContent = selected().tag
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
  el('expected').textContent = selected().oracle(input)
  el('actual').textContent = outputs[position]
  const previous = currentTrace[position-1]
  let note = 'Original failing input'
  if (!last) note = 'No smaller failing input found.'
  else if (previous) {
    if (previous.length > input.length) note = 'Removed one element'
    else {
      const i = input.findIndex((x,j) => x !== previous[j])
      note = 'Changed ' + previous[i] + ' to ' + input[i]
    }
    note += ' · Still fails'
  }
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
  show('Arrays of length ' + length, failures.length + ' of ' + total + ' failed · ' + el('version').textContent)
  if (!failures.length) entry('Every input of this length passed.')
  for (const {input, actual} of failures.slice(offset, offset + 8)) {
    entry('[' + input.join(', ') + ']\nExpected ' + selected().oracle(input) + '   ·   Actual ' + actual)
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
el('history').onclick = () => {
  show('Run history', runs.length ? 'Last 20 completed C++ runs in this tab. No source is saved.' :
    'Run a C++ solution to start your history. The JavaScript preview is excluded.')
  for (const run of runs) entry(run)
  if (runs.length) {
    const clear = document.createElement('button')
    clear.textContent = 'Clear history'
    clear.onclick = () => { runs.length = 0; el('history').onclick() }
    el('body').append(clear)
  }
}
function render(result, timing) {
  const {failures,total,replay,fresh,groups,traceOutputs} = result
  const prior = saved.get(problem)
  const failed = failures || fresh.failures || replay.includes(false)
  const message = replay.map((pass,i) =>
    (i ? 'Reduced' : 'Original') + ' [' + prior[i] + '] · ' + (pass ? 'passed' : 'failed')).join('\n')
  status(failures + ' of ' + total.toLocaleString('en-US') + ' failed', message,
    failed ? 'Wrong answer' : 'Tested cases passed', timing ? 'C++17 / WASM' : 'JS PREVIEW')
  el('badge').className = failed ? 'bad' : 'good'
  el('meter').hidden = false
  el('meter').style.setProperty('--pass', 100 * (total-failures)/total + '%')
  currentTrace = result.trace
  outputs = traceOutputs
  groupResults(groups)
  if (failures) {
    saved.set(problem, regressions(currentTrace))
    el('details').hidden = false
    selectStep(currentTrace.length - 1)
  }
  if (timing) {
    runs.unshift([
      selected().title + ' · ' + new Date().toLocaleTimeString(),
      el('choice').selectedOptions[0].text + ' · ' + el('badge').textContent,
      failures + '/' + total + ' exhaustive failures · ' + fresh.failures + '/' + fresh.total + ' fresh failures',
      'Seed ' + fresh.seed + ' · ' + (timing.setupMs + timing.checkMs) + ' ms',
      message
    ].filter(Boolean).join('\n'))
    runs.length = Math.min(20, runs.length)
  }
  el('fresh').textContent = 'Fresh cases · ' + fresh.failures + ' of ' + fresh.total + ' failed · Seed ' + fresh.seed +
    (fresh.first ? ' · First failure [' + fresh.first + ']' : '')
  el('timing').textContent = timing ? 'Load + compile ' + timing.setupMs + ' ms · Run + compare ' + timing.checkMs + ' ms' :
    'Example simulation · Run tests to compile C++17.'
}
function lock(active) {
  for (const id of ['library','choice','reset','fallback','expand','focusRun']) el(id).disabled = active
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
  if (worker || el('modal').open) return
  focusMode(false)
  if (location.protocol === 'file:') return status('Open the hosted site', 'C++ compilation needs the built site served over HTTP or HTTPS.')
  const code = source()
  try {
    submission(code)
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
    current.postMessage({source:code, problem, saved:saved.get(problem) || [], seed:seed(),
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
  'All 3,905 arrays of length 1–5 over −2 to 2, plus 128 fresh arrays of length 6–10 over −10 to 10. Fresh failures are listed separately.',
  'Experimental local runner · 32 KiB source, 64 MiB candidate memory, 64 KiB output per batch. Compilation gets 120 seconds and the full execution phase gets 5 seconds. The compiler itself can use more memory. Only run code you trust.')
el('help').onclick = () => show('How it works',
  '1. Choose a problem, edit the C++ function or select an example. Your code stays in this tab. Switch back to My solution to recover edits.',
  '2. Run tests. A worker compiles to WebAssembly. A separate reference calculation checks each answer. The initial preview uses JavaScript.',
  '3. Drag the reduction slider to inspect a failure or select an array length in Case explorer. After edits, the original and reduced inputs run first. Passing the suite only covers the tested cases.')
el('reset').onclick = () => { el('choice').value = 'zero'; loadExample() }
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
