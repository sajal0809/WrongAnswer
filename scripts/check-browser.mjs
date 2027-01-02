// Contributor-only smoke test. The application itself has no Node dependency.
import {chromium} from 'playwright'
import {createServer} from 'node:http'
import {readFile, readdir} from 'node:fs/promises'
import {join, extname} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'

const root = fileURLToPath(new URL('../dist/', import.meta.url))
const files = new Set(await readdir(root, {recursive:true}))
const types = {'.css':'text/css', '.ttf':'font/ttf', '.js':'text/javascript', '.mjs':'text/javascript', '.html':'text/html', '.wasm':'application/wasm'}
const missingMonaco = new Set()
const server = createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname
  const name = path.slice('/WrongAnswer/'.length)
  if (!path.startsWith('/WrongAnswer/') || !files.has(name)) {
    if (path.includes('/vendor/monaco/')) missingMonaco.add(path)
    console.error('Missing asset', path)
    return res.writeHead(404).end()
  }
  try {
    const data = await readFile(join(root, name))
    res.setHeader('Content-Type', types[extname(name)] || 'application/octet-stream')
    res.end(data)
  } catch {
    res.writeHead(404).end()
  }
})
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
let browser
try {
  browser = await chromium.launch({channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome'})
  const page = await browser.newPage()
  page.on('pageerror', error => console.error(error.message))
  const origin = 'http://127.0.0.1:' + server.address().port
  await page.context().route(/^https?:/, route =>
    new URL(route.request().url()).origin === origin ? route.continue() : route.abort())
  await page.goto(origin + '/WrongAnswer/index.html')
  const text = id => page.locator('#' + id).innerText()
  assert.equal(await text('result'), '62 of 3,905 failed')
  await page.locator('#monaco .monaco-editor').first().waitFor()
  await page.click('#prev')
  assert.equal(await text('expected'), '-2')
  await page.click('#next')
  assert.equal(await text('expected'), '-1')
  await page.click('#groups button:last-child')
  assert.match(await text('body'), /32 of 3125/)
  await page.click('#close')
  await page.click('#expand')
  await page.click('#focusRun')
  await page.click('#cancel')
  assert.equal(await text('result'), 'Run cancelled')
  for (const [id, expected] of [
    ['zero', '62 of 3,905 failed'], ['partial', '5 of 3,905 failed'],
    ['syntax', 'Run failed'], ['loop', 'Time limit reached'], ['fixed', '0 of 3,905 failed']
  ]) {
    await page.selectOption('#choice', id)
    await page.click('#compile')
    await page.locator('#cancel').waitFor({state:'hidden', timeout:135000})
    console.log(id, await text('result'), await text('replay'), await text('timing'))
    assert.equal(await text('result'), expected)
    if (id === 'syntax') assert.match(await text('replay'), /solution\.cpp.*error/i)
    else if (id === 'loop') assert.match(await text('replay'), /after 5 seconds/)
    else {
      assert.match(await text('version'), /WASM/)
      if (id === 'partial') assert.match(await text('replay'), /Original .*failed\nReduced .*passed/)
      if (id === 'fixed') assert.match(await text('replay'), /Original .*passed\nReduced .*passed/)
    }
  }
  await page.click('#history')
  assert.match(await text('body'), /Corrected example/)
  await page.click('#close')
  await page.setViewportSize({width:390, height:844})
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
  await page.setViewportSize({width:1280, height:800})
  // Enter new source via Monaco, including a memory-growth probe.
  await page.click('#library')
  await page.getByRole('button', {name:/Zero Sum Pair/}).click()
  assert.equal(await text('title'), 'Zero Sum Pair')
  async function custom(source, expected) {
    await page.evaluate(code => window.monaco.editor.getModels()[0].setValue(code), source)
    await page.click('#compile')
    await page.locator('#cancel').waitFor({state:'hidden', timeout:135000})
    console.log(await text('result'), await text('replay'))
    assert.equal(await text('result'), expected)
  }
  await custom(`int solve(const vector<int>& nums) {
    static auto growth = __builtin_wasm_memory_grow(0, 1024);
    if (growth != (size_t)-1) return 2;
    for (int i = 0; i < (int)nums.size(); ++i)
      for (int j = 0; j < i; ++j)
        if (nums[i] + nums[j] == 0) return 1;
    return 0;
  }`, '0 of 3,905 failed')
  await custom(`int solve(const vector<int>&) { cout << string(70000, 'x'); return 0; }`, 'Run failed')
  assert.match(await text('replay'), /Output exceeded/)
  assert.deepEqual([...missingMonaco], [], 'Monaco assets must resolve under /WrongAnswer/')
} finally {
  await browser?.close()
  server.close()
}
