// Contributor-only smoke test. The application itself has no Node dependency.
import {chromium} from 'playwright'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

const files = new Set(['/index.html', '/app.js', '/engine.js', '/compiler.js'])
const server = createServer(async (req, res) => {
  if (!files.has(req.url)) return res.writeHead(404).end()
  res.setHeader('Content-Type', req.url.endsWith('.js') ? 'text/javascript' : 'text/html')
  res.end(await readFile(new URL('..' + req.url, import.meta.url)))
})
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
let browser
try {
  browser = await chromium.launch({channel: process.env.PLAYWRIGHT_CHANNEL})
  const page = await browser.newPage()
  page.on('pageerror', error => console.error(error.message))
  await page.goto('http://127.0.0.1:' + server.address().port + '/index.html')
  const text = id => page.locator('#' + id).innerText()
  assert.equal(await text('result'), '62 of 3,905 failed')
  await page.click('#compile')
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
    if (id === 'syntax') assert.match(await text('replay'), /main.cpp.*error/i)
    else if (id === 'loop') assert.match(await text('replay'), /after 5 seconds/)
    else {
      assert.match(await text('version'), /WASM/)
      if (id === 'partial') assert.match(await text('replay'), /Original .*failed\nReduced .*passed/)
      if (id === 'fixed') assert.match(await text('replay'), /Original .*passed\nReduced .*passed/)
    }
  }
} finally {
  await browser?.close()
  server.close()
}
