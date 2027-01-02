import {createHash} from 'node:crypto'
import {readFile, writeFile, access, cp, mkdir, mkdtemp, readdir, rename, rm} from 'node:fs/promises'
import {join, resolve} from 'node:path'
import {fileURLToPath, pathToFileURL} from 'node:url'

export async function buildSite(root) {
  const stage = await mkdtemp(join(root, '.site-'))
  try {
    for (const name of ['index.html', 'style.css', 'problems.js', 'engine.js', 'app.js', 'compiler.js'])
      await cp(join(root, name), join(stage, name))
    const index = join(stage, 'index.html')
    let html = await readFile(index, 'utf8')
    for (const file of ['style.css','problems.js','engine.js','app.js','compiler.js']) {
      const version = createHash('sha256').update(await readFile(join(stage,file))).digest('hex').slice(0,12)
      html = html.replace('="'+file+'"','="'+file+'?v='+version+'"')
    }
    await writeFile(index, html)
    for (const name of ['browsercc', '@bjorn3/browser_wasi_shim']) {
      const source = join(root, 'node_modules', name, 'dist')
      await access(join(source, 'index.js'))
      const target = join(stage, 'vendor', name)
      await mkdir(target, {recursive:true})
      await cp(source, target, {recursive:true})
    }
    const vs = join(root, 'node_modules/monaco-editor/min/vs')
    await access(join(vs, 'loader.js'))
    await cp(vs, join(stage, 'vendor/monaco/vs'), {recursive:true})
    for (const name of ['monaco-editor', 'browsercc', '@bjorn3/browser_wasi_shim']) {
      const dir = join(root, 'node_modules', name)
      for (const file of await readdir(dir)) {
        if (/^(LICENSE|NOTICE|ThirdPartyNotices)/i.test(file))
          await cp(join(dir, file), join(stage, 'vendor', name === 'monaco-editor' ? 'monaco' : name, file))
      }
    }
    const output = join(root, 'dist')
    await rm(output, {recursive:true, force:true})
    await rename(stage, output)
  } finally {
    await rm(stage, {recursive:true, force:true})
  }
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url)
  await buildSite(fileURLToPath(new URL('../', import.meta.url)))
