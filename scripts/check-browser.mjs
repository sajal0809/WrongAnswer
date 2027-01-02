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
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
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
  await page.click('#customMode')
  await page.click('#referenceTab')
  const editor = () => page.evaluate(() => window.monaco.editor.getModels()[0].getValue())
  assert.match(await editor(), /INT_MIN/)
  await page.click('#solutionTab')
  assert.match(await editor(), /best = 0/)
  await page.click('#configure')
  await page.fill('#seed','123')
  await page.selectOption('#property','reverse')
  await page.click('#settingsForm button[type=submit]')
  await page.click('#history')
  await page.check('#body input[type=checkbox]')
  await page.click('#close')
  async function compare(button,expected) {
    await page.click(button)
    await page.locator('#cancel').waitFor({state:'hidden', timeout:135000})
    console.log(await text('result'), await text('properties'), await text('timing'))
    assert.equal(await text('result'),expected)
  }
  await compare('#compile','607 of 5,000 mismatches')
  assert.equal((await text('badge')).toLowerCase(),'mismatch')
  await page.getByRole('button',{name:'Fresh',exact:true}).click()
  assert.equal(await text('expected'),'-1')
  assert.equal(await text('actual'),'0')
  await page.click('#bench')
  assert.match(await text('body'), /Reference compile/)
  console.log(await text('body'))
  await page.click('#close')
  await page.evaluate(() => {
    const model = window.monaco.editor.getModels()[0]
    model.setValue(model.getValue().replace('best = 0','best = INT_MIN'))
  })
  await compare('#rerun','0 of 5,000 mismatches')
  assert.match(await text('properties'), /Prior cases · 0 of [1-9]/)
  assert.match(await text('replay'), /Original .*passed\nReduced .*passed/)
  assert.ok(!await page.evaluate(()=>JSON.stringify(localStorage).includes('int solve')))
  await page.reload()
  await page.click('#history')
  assert.match(await text('body'), /607\/5000/)
  await page.getByRole('button',{name:'Restore cases'}).first().click()
  assert.match(await text('configSummary'), /Seed 123/)
  assert.equal(await text('result'),'Replay ready')
  await page.click('#history')
  await page.getByRole('button',{name:'Clear all'}).click()
  assert.match(await text('body'),/No completed/)
  await page.click('#close')
  await page.click('#customMode')
  await page.click('#pasteCode')
  await page.setInputFiles('#cppFile', {name:'example.cpp',mimeType:'text/plain',
    buffer:Buffer.from('class Solution { public: int maxSubArray(vector<int>& a){int s=0,b=INT_MIN;for(int x:a){s=max(s,0)+x;b=max(s,b);}return b;} };')})
  await page.waitForFunction(()=>document.getElementById('method').value==='maxSubArray')
  await compare('#checkCode','0 of 3,905 failed')
  assert.equal(await page.inputValue('#choice'),'custom')
  assert.equal(await text('badge'),'All test cases passed ✓')
  await custom('class Solution { public: int maxSubArray(vector<int>& nums) { int sum=0, maxi=INT_MIN; for(int x:nums){sum+=x; maxi=max(maxi,sum); if(sum<0) sum=0;} return maxi;} };','0 of 3,905 failed')
  assert.doesNotMatch(await editor(),/int solve/)
  assert.deepEqual(errors,[])
  assert.deepEqual([...missingMonaco], [], 'Monaco assets must resolve under /WrongAnswer/')
} finally {
  await browser?.close()
  server.close()
}
