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
  const compiler = 'node_modules/browsercc/dist/'
  const wasi = 'node_modules/@bjorn3/browser_wasi_shim/dist/'
  await put('node_modules/monaco-editor/min/vs/loader.js')
  await put(compiler + 'index.js')
  await put(compiler + 'clang.wasm')
  await assert.rejects(buildSite(root), {code:'ENOENT'})
  await put(wasi + 'index.js')
  await buildSite(root)
  const get = name => readFile(join(root, 'dist/vendor', name), 'utf8')
  assert.equal(await get('monaco/vs/loader.js'), 'node_modules/monaco-editor/min/vs/loader.js')
  assert.equal(await get('browsercc/clang.wasm'), compiler + 'clang.wasm')
  assert.equal(await get('@bjorn3/browser_wasi_shim/index.js'), wasi + 'index.js')
})
