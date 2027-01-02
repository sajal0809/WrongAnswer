import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp, mkdir, writeFile, readFile, rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join, dirname} from 'node:path'
import {buildSite} from './scripts/build-site.mjs'

test('static build preserves toolchain paths and rejects missing package entries', async t => {
  const root = await mkdtemp(join(tmpdir(), 'wronganswer-site-'))
  t.after(() => rm(root, {recursive:true, force:true}))
  const put = async name => {
    const path = join(root, name)
    await mkdir(dirname(path), {recursive:true})
    await writeFile(path, name)
  }
  for (const file of ['index.html', 'style.css', 'problems.js', 'engine.js', 'app.js', 'compiler.js']) await put(file)
  await writeFile(join(root,'index.html'), '<script src="app.js"></script><link href="style.css">')
  const compiler = 'node_modules/browsercc/dist/'
  const wasi = 'node_modules/@bjorn3/browser_wasi_shim/dist/'
  await put('node_modules/monaco-editor/min/vs/loader.js')
  await put(compiler + 'index.js')
  await put(compiler + 'clang.wasm')
  await assert.rejects(buildSite(root), {code:'ENOENT'})
  await put(wasi + 'index.js')
  await buildSite(root)
  const index = () => readFile(join(root,'dist/index.html'),'utf8')
  const before = await index()
  assert.match(before,/app.js[?]v=[0-9a-f]{12}/)
  assert.match(before,/style.css[?]v=[0-9a-f]{12}/)
  await writeFile(join(root,'app.js'),'updated')
  await buildSite(root)
  assert.notEqual(await index(), before)
  const get = name => readFile(join(root, 'dist/vendor', name), 'utf8')
  assert.equal(await get('monaco/vs/loader.js'), 'node_modules/monaco-editor/min/vs/loader.js')
  assert.equal(await get('browsercc/clang.wasm'), compiler + 'clang.wasm')
  assert.equal(await get('@bjorn3/browser_wasi_shim/index.js'), wasi + 'index.js')
})
