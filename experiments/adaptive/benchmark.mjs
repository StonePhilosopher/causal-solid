// Run with node --expose-gc experiments/adaptive/benchmark.mjs
import assert from 'node:assert/strict'
import { performance } from 'node:perf_hooks'
import { expand, pack } from '../layouts/hilbert.mjs'
import { apply, digest, initial, plan, program } from '../layouts/rules.mjs'
import { Store } from '../layouts/store.mjs'
import { canShare, computePatches } from './planner.mjs'
import { applyPatches } from './field.mjs'
import { verify } from './verify.mjs'

const methods=['grid','tree','adaptive']
// Each method goes first, second and last twice in a six-round block.
const orders=['012','210','120','021','201','102']
const median=values=>{
  const sorted=[...values].sort((a,b)=>a-b),k=Math.floor(sorted.length/2)
  return (sorted[k]+sorted[sorted.length-1-k])/2
}

// Each step consumes the previous step's real output. No cached plans,
// input sequence, ledger, canonical hashing or dense history publication.
function numerical(model,method,field,tree) {
  const compact=method!=='grid'
  for (const t of model.drive.keys()) {
    if (method==='adaptive' && canShare(model,t,tree)) {
      const decisions=computePatches(model,t,tree)
      tree=applyPatches(model,tree,decisions).next
    } else {
      if (compact) field=expand(model.side,tree)
      field=apply(model,field,plan(model,t,field)).next
      if (compact) tree=pack(model.side,field)
    }
  }
  return compact?tree:field
}

function recorded(model,method) {
  const store=new Store(model,method==='grid'?'shared':'hilbert')
  const mode=method==='adaptive'?'adaptive':'dense'
  for (const _ of model.drive) store.advance(false,mode)
  return store
}

function measure(profile,side) {
  const model=program(side,profile),report=verify(model)
  const field=initial(model),tree=pack(side,field)
  const data=Object.fromEntries(['numerical','recorded'].map(phase=>[phase,
    Object.fromEntries(methods.map(name=>[name,{msPerStep:[]}]))]))
  // Repeat whole short traces within each timing window.
  const loops=side===4?32:side===64?4:1
  function time(phase,method,warm=false) {
    const kernel=phase==='numerical'
    const run=kernel?()=>numerical(model,method,field,tree):()=>recorded(model,method)
    global.gc()
    const start=performance.now()
    let last
    for (let k=0;k<loops;k++) last=run()
    const elapsed=performance.now()-start
    if (kernel) {
      const out=method==='grid'?last:expand(side,last)
      assert.equal(digest(out),report.fieldHash)
    } else assert.deepEqual(last.headers.map(h=>h.outputs_hash),report.trace)
    if (!warm) data[phase][method].msPerStep.push(elapsed/(loops*model.drive.length))
  }
  const phases=Object.keys(data)
  for (const phase of phases) for (const m of methods) time(phase,m,true)
  for (const [round,order] of orders.entries()) {
    for (const phase of round%2?[...phases].reverse():phases) {
      for (const id of order) time(phase,methods[id])
    }
  }
  for (const group of Object.values(data)) for (const row of Object.values(group)) {
    row.medianMsPerStep=median(row.msPerStep)
  }
  return {...report,loops,...data}
}

assert(global.gc,'run with node --expose-gc')
const [selectedProfile,selectedSide]=process.argv.slice(2)
const results=[]
for (const profile of selectedProfile?[selectedProfile]:['blocks','modular','mixed']) {
  for (const side of selectedSide?[Number(selectedSide)]:[4,64,256,512]) {
    const result=measure(profile,side)
    results.push(result)
    console.error(profile,side,'verified')
  }
}
console.log(JSON.stringify({runtime:process.version,platform:process.platform,arch:process.arch,
  methods,orders,results},null,2))
