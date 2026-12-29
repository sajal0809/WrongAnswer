const {test} = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')

test('standalone preview loads and a problem switch submits the edited function locally', () => {
  const html = fs.readFileSync('index.html','utf8')
  class Element {
    style = {setProperty() {}}
    children = []
    constructor(text, value) { this.textContent = text; this.value = value }
    append(child) { this.children.push(child) }
    replaceChildren(...children) { this.children = children }
    querySelector() { return this.children.at(-1) }
    showModal() { this.open = true }
    close() { this.open = false }
  }
  const nodes = Object.fromEntries([...html.matchAll(/id="([^"]+)"/g)].map(m => [m[1],new Element()]))
  let job, vs
  const loader = () => {}
  loader.config = options => { vs = options.paths.vs }
  const context = vm.createContext({
    document:{getElementById:id=>nodes[id], createElement:()=>new Element(),
      baseURI:'https://example.org/WrongAnswer/', addEventListener() {}},
    Option:Element, window:{require:loader}, navigator:{platform:'Mac'}, location:{protocol:'https:'},
    URL, Blob, TextEncoder, crypto, setTimeout:()=>1, clearTimeout(){},
    Worker:class {postMessage(data){job=data} terminate(){}}
  })
  for (const file of ['engine.js','problems.js','compiler.js','app.js'])
    vm.runInContext(fs.readFileSync(file,'utf8'),context,{filename:file})
  assert.equal(vs, 'https://example.org/WrongAnswer/vendor/monaco/vs')
  assert.equal(nodes.result.textContent,'62 of 3,905 failed')
  assert.equal(nodes.version.textContent,'JS PREVIEW')
  nodes.library.onclick()
  nodes.body.children[1].onclick()
  assert.equal(nodes.title.textContent,'Zero Sum Pair')
  nodes.fallback.value = 'int solve(const vector<int>& nums) {return 1;}'
  nodes.fallback.oninput()
  nodes.compile.onclick()
  assert.equal(job.problem,'pair')
  assert.equal(job.source,nodes.fallback.value)
  assert.equal(job.assets,'https://example.org/WrongAnswer/vendor/')
  assert.equal(job.saved.length,0)
  nodes.cancel.onclick()
  assert.equal(nodes.result.textContent,'Run cancelled')
})
