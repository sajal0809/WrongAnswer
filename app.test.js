const {test} = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')

test('standalone preview loads and a problem switch submits the edited function locally', async () => {
  const html = fs.readFileSync('index.html','utf8')
  class Element {
    style = {setProperty() {}}
    children = []
    constructor(text, value) { this.textContent = text; this.value = value }
    append(child) { this.children.push(child) }
    replaceChildren(...children) { this.children = children }
    querySelector() { return this.children.at(-1) }
    focus() {}
    showModal() { this.open = true }
    close() { this.open = false }
  }
  const nodes = Object.fromEntries([...html.matchAll(/id="([^"]+)"/g)].map(m => [m[1],new Element()]))
  assert.equal(Object.keys(nodes).length, Array.from(html.matchAll(/id="([^"]+)"/g)).length)
  let job, vs, tick, runner
  const loader = () => {}
  loader.config = options => { vs = options.paths.vs }
  const context = vm.createContext({
    document:{getElementById:id=>nodes[id], createElement:()=>new Element(),
      baseURI:'https://example.org/WrongAnswer/', addEventListener() {}},
    Option:Element, window:{require:loader}, navigator:{platform:'Mac'}, location:{protocol:'https:'},
    setInterval:fn=>{tick=fn;return 1}, clearInterval:()=>{tick=null},
    URL, Blob, TextEncoder, crypto, setTimeout:()=>1, clearTimeout(){},
    Worker:class {postMessage(data){job=data;runner=this} terminate(){}}
  })
  for (const file of ['engine.js','problems.js','compiler.js','app.js'])
    vm.runInContext(fs.readFileSync(file,'utf8'),context,{filename:file})
  assert.equal(vs, 'https://example.org/WrongAnswer/vendor/monaco/vs')
  assert.equal(nodes.result.textContent,'62 of 3,905 failed')
  assert.equal(nodes.version.textContent,'JS PREVIEW')
  assert.equal(nodes.badge.className,'bad')
  assert.doesNotMatch(nodes.badge.textContent,/✓/)
  assert.equal(nodes.expected.textContent,-1)
  nodes.animate.onclick()
  assert.equal(nodes.sample.children.length,5)
  tick()
  assert.equal(nodes.sample.children.length,4)
  nodes.next.onclick()
  assert.equal(tick,null)
  assert.equal(nodes.sample.children.length,3)
  nodes.prev.onclick()
  assert.equal(nodes.sample.children.length,4)
  nodes.steps.value = '5'
  nodes.steps.oninput()
  assert.equal(nodes.sample.children.length,1)
  assert.equal(nodes.actual.textContent,0)
  nodes.groups.children[4].onclick()
  assert.match(nodes.body.children[0].textContent,/32 of 3125/)
  nodes.body.children.at(-1).children[1].onclick()
  assert.match(nodes.body.children[1].textContent,/Expected/)
  nodes.close.onclick()
  nodes.expand.onclick()
  assert.equal(nodes.codePanel.className,'focus')
  nodes.expand.onclick()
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
  const original = nodes.fallback.value
  nodes.pasteCode.onclick()
  nodes.incoming.value = 'int main(){}'
  nodes.incoming.oninput()
  nodes.checkCode.onclick()
  assert.match(nodes.importError.textContent,/Remove main/)
  assert.equal(nodes.fallback.value,original)
  nodes.cppFile.files = [{size:32769}]
  await nodes.cppFile.onchange()
  assert.match(nodes.importError.textContent,/32 KiB/)
  nodes.cppFile.files = [{size:80,text:async()=> 'class Solution { public: int pairSum(vector<int>& a){return 0;} };'}]
  await nodes.cppFile.onchange()
  assert.equal(nodes.method.value,'pairSum')
  nodes.checkCode.onclick()
  assert.match(job.source,/Solution\{\}.pairSum/)
  nodes.cancel.onclick()
  nodes.pasteCode.onclick()
  nodes.incoming.value = job.source
  nodes.incoming.oninput()
  nodes.applyCode.onclick()
  assert.equal(nodes.fallback.value,job.source)
  const raw = 'class Solution { public: int maxSubArray(vector<int>& nums){return nums[0];} };'
  nodes.fallback.value = raw
  nodes.fallback.oninput()
  nodes.compile.onclick()
  assert.match(job.source,/return Solution\{\}.maxSubArray\(nums\)/)
  assert.equal(nodes.fallback.value,raw)
  nodes.cancel.onclick()
  nodes.customMode.onclick()
  nodes.pasteCode.onclick()
  nodes.incoming.value = original
  nodes.incoming.oninput()
  nodes.applyCode.onclick()
  nodes.referenceTab.onclick()
  nodes.pasteCode.onclick()
  nodes.incoming.value = 'int solve(vector<int> a){return 2;}'
  nodes.incoming.oninput()
  nodes.checkCode.onclick()
  assert.equal(job.source,original)
  assert.match(job.referenceSource,/return 2;/)
  nodes.cancel.onclick()
  nodes.fallback.value = raw
  nodes.fallback.oninput()
  nodes.compile.onclick()
  assert.match(job.referenceSource,/Solution\{\}.maxSubArray/)
  const result = require('./engine').verify(-Infinity,[],123)
  const finish = result => runner.onmessage({data:{result,measurements:{},setupMs:1,checkMs:1}})
  finish(result)
  assert.equal(nodes.badge.textContent,'All test cases passed ✓')
  assert.equal(nodes.badge.className,'good')
  nodes.compile.onclick()
  finish({...result,fresh:{...result.fresh,failures:1}})
  assert.equal(nodes.badge.className,'bad')
  assert.doesNotMatch(nodes.badge.textContent,/✓/)
  assert.equal(job.source,original)
})
