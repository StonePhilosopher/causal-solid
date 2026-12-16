// node --expose-gc experiments/shared-events/benchmark.mjs [profile side]
import assert from 'node:assert/strict'
import { performance } from 'node:perf_hooks'
import { program } from '../layouts/rules.mjs'
import { Store } from '../layouts/store.mjs'
import { why } from '../layouts/why.mjs'
import { EventStore } from './store.mjs'
import { answers, sample, verify } from './verify.mjs'

const methods=['flat','shared','adaptive','events']
const orders=['0132','1203','2310','3021'] // each method once in each position
const sorted=xs=>[...xs].sort((a,b)=>a-b)
const median=xs=>{
  const a=sorted(xs),i=Math.floor(a.length/2)
  return (a[i]+a[a.length-1-i])/2
}

function record(model,name) {
  const store=name==='events'?new EventStore(model):new Store(model,name==='adaptive'?'hilbert':name)
  const mode=name==='adaptive'?'adaptive':'dense'
  for (let i=0;i<model.drive.length;i++) {
    if (name==='events') store.advance()
    else store.advance(false,mode)
  }
  return store
}

function measure(profile,side) {
  const model=program(side,profile),reference=verify(model),ids=sample(side**2)
  const loops=side===4?32:side===64?4:1
  const observations=Object.fromEntries(methods.map(name=>[name,{stepMs:[],replayMs:[],queries:[]}]))
  function trial(name,warm=false) {
    global.gc()
    let store,start=performance.now()
    for (let i=0;i<loops;i++) store=record(model,name)
    const stepMs=(performance.now()-start)/(loops*store.step)
    assert.deepEqual(store.headers.map(h=>h.outputs_hash),reference.trace)
    if (name==='events') assert.deepEqual(store.tip,reference.tip)
    start=performance.now()
    const field=store.replay(false)
    const replayMs=performance.now()-start
    assert.deepEqual(field,store.field())
    const queries=[]
    let seen=0
    for (const site of ids) {
      start=performance.now()
      const q=why(store,site,'solid')
      queries.push((performance.now()-start)*1000)
      seen+=q.material.length
    }
    assert(Number.isSafeInteger(seen))
    const row=observations[name]
    if (warm) {
      assert.equal(answers(store,ids),reference.queryHash)
      row.buffers=store.bytes()
      row.saved=store.save().byteLength
    } else {
      row.stepMs.push(stepMs)
      row.replayMs.push(replayMs)
      row.queries.push(...queries)
    }
  }
  for (const m of methods) trial(m,true)
  for (const order of orders) for (const i of order) trial(methods[i])
  for (const row of Object.values(observations)) {
    row.stepMedianMs=median(row.stepMs)
    row.replayMedianMs=median(row.replayMs)
    row.whyMedianUs=median(row.queries)
    row.whyP95Us=sorted(row.queries)[Math.ceil(row.queries.length*0.95)-1]
    row.queryCount=row.queries.length
    delete row.queries
  }
  return {profile,side,loops,reference,observations}
}

assert(global.gc,'run with node --expose-gc')
const [pattern,size]=process.argv.slice(2),results=[]
for (const profile of pattern?[pattern]:['mixed','blocks','modular']) {
  for (const side of size?[Number(size)]:[4,64,256,512]) {
    results.push(measure(profile,side))
    console.error(profile,side,'verified')
  }
}
console.log(JSON.stringify({runtime:process.version,platform:process.platform,arch:process.arch,
  methods,orders,results},null,2))
