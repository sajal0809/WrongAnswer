const el = id => document.getElementById(id)
const values = {zero: 0, partial: -1, fixed: -2147483648}
const nextSeed = () => crypto.getRandomValues(new Uint32Array(1))[0]
let saved = [], worker, timer

function preview() {
  const id = el('choice').value
  const source = fixture(id)
  el('source').textContent = id === 'loop' ? source.slice(source.indexOf('int main')) :
    source.slice(source.indexOf('    int best'), source.indexOf('\n}')).replace(/^    /gm, '')
  el('run').disabled = !!worker || !Object.hasOwn(values, id)
}

function showStatus(title, detail = '') {
  el('version').textContent = '02  /  C++17 · WEBASSEMBLY'
  el('result').textContent = title
  el('result').style.color = '#bcbaff'
  el('replay').textContent = detail
  for (const id of ['fresh','steps','diff','hint','caption','timing']) el(id).replaceChildren()
}

function render({fresh, total, failures, trace, replay, actual}, timing) {
  showStatus(failures + ' of ' + total.toLocaleString('en-US') + ' failed')
  el('version').textContent = (timing ? 'C++17 / WASM' : 'JS SIMULATION') + ' · ' + el('choice').selectedOptions[0].text
  el('result').style.color = failures ? '#ff9487' : '#78edbb'
  el('replay').textContent = saved.length ? replay.map((pass, i) =>
    (i ? 'Reduced' : 'Original') + ' [' + saved[i] + '] · ' + (pass ? 'passed' : 'failed')).join('\n') :
    'Compared against every possible nonempty segment.'
  el('fresh').textContent = 'Fresh cases · ' + fresh.failures + ' of ' + fresh.total +
    ' failed · Seed ' + fresh.seed + (fresh.first ? ' · First failure [' + fresh.first + ']' : '')
  el('caption').textContent = failures ? 'REDUCTION TRACE' : 'BOUNDED CHECK COMPLETE'
  trace.forEach((a, i) => {
    const item = document.createElement('code')
    item.textContent = '[' + a + ']'
    item.style.animationDelay = i * 110 + 'ms'
    el('steps').append(item)
  })
  if (failures) {
    saved = regressions(trace)
    el('diff').innerHTML = '<div>Expected<b>'+oracle(saved[1])+'</b></div><div>Actual<b>'+actual+'</b></div>'
  }
  el('hint').textContent = !failures ? 'The bounded suite passed. Fresh cases are reported separately.' :
    replay[1] ? 'The reduced case passed, but another negative array still breaks the fix.' :
    'The starting value can beat every valid sum. Try a smaller initial value.'
  if (timing) el('timing').textContent = 'Load + compile ' + timing.setupMs + ' ms · Run + compare ' + timing.checkMs + ' ms'
}

function stop(message, detail) {
  clearTimeout(timer)
  worker?.terminate()
  worker = null
  el('choice').disabled = el('compile').disabled = false
  el('cancel').hidden = true
  preview()
  if (message) showStatus(message, detail)
}

function deadline(ms) {
  clearTimeout(timer)
  timer = setTimeout(() => stop('Time limit reached', 'Worker stopped after ' + ms / 1000 + ' seconds.'), ms)
}

el('compile').onclick = () => {
  showStatus('Loading compiler…')
  const url = URL.createObjectURL(new Blob([workerSource()], {type:'text/javascript'}))
  try {
    const current = worker = new Worker(url)
    el('choice').disabled = el('compile').disabled = true
    el('cancel').hidden = false
    preview()
    deadline(120000)
    current.onerror = e => {
      if (current === worker) stop('Worker failed', e.message)
    }
    current.onmessage = ({data}) => {
      if (current !== worker) return
      if (data.phase) {
        showStatus(data.phase + '…')
        if (data.phase === 'Executing') deadline(5000)
      } else if (data.error) stop('Run failed', data.error)
      else {
        stop()
        render(data.result, data)
      }
    }
    current.postMessage({assets: new URL('./vendor/', document.baseURI).href, id: el('choice').value, saved, seed: nextSeed()})
  } catch (error) {
    stop('Worker unavailable', error.message)
  } finally {
    URL.revokeObjectURL(url)
  }
}
el('cancel').onclick = () => stop('Run cancelled')
el('choice').onchange = preview
el('run').onclick = () => render(verify(values[el('choice').value], saved, nextSeed()))
preview()
el('run').click()
