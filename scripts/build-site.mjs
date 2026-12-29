import {access, cp, mkdir, mkdtemp, rename, rm} from 'node:fs/promises'
import {join, resolve} from 'node:path'
import {fileURLToPath, pathToFileURL} from 'node:url'

export async function buildSite(root) {
  const stage = await mkdtemp(join(root, '.site-'))
  try {
    for (const name of ['index.html', 'engine.js', 'app.js', 'compiler.js'])
      await cp(join(root, name), join(stage, name))
    for (const name of ['browsercc', '@bjorn3/browser_wasi_shim']) {
      const source = join(root, 'node_modules', name, 'dist')
      await access(join(source, 'index.js'))
      const target = join(stage, 'vendor', name)
      await mkdir(target, {recursive:true})
      await cp(source, target, {recursive:true})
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
