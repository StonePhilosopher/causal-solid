// node --expose-gc experiments/stress/benchmark.mjs suite
import assert from 'node:assert/strict'
import { performance } from 'node:perf_hooks'
import { cpus } from 'node:os'
import { readFileSync } from 'node:fs'
import { hash } from '../four-node/plane.mjs'
import { create, advance } from './plane.mjs'
import { ledger, record, audit, replay } from './history.mjs'
import { profiles, schedule } from './keys.mjs'

const sorted=values=>[...values].sort((a,b)=>a-b)
const median=values=>{
  const a=sorted(values),i=a.length>>1
  return (a[i]+a[a.length-1-i])/2
}
const p95=values=>sorted(values)[Math.ceil(0.95*values.length)-1]
const bytes=x=>ArrayBuffer.isView(x)?x.byteLength:
  x && typeof x==='object'?Object.values(x).reduce((s,v)=>s+bytes(v),0):0
const timings=['plan','react','transport','pack','solve','record','total']
const summarize=(fields,fn)=>Object.fromEntries(fields.map(k=>[k,fn(k)]))
const add=(a,b)=>a+b

export function validate({profile,side,steps,tile}) {
  const keys=schedule(profile,side,steps,tile)
  // Bound the largest typed allocations, including space for replay and
  // temporary indices. This guard is not an estimate of process RSS.
  if ((side**2)*(128+9*steps)>1024**3) throw RangeError('reduce side or steps for memory budget')
  return keys
}

// Results escape only as scalars and hashes. No grids from a previous
// trial are retained. Both lanes start from the same two packets per site.
function trial(side,keys,adaptive,verify=false) {
  const p=create(side,adaptive),book=ledger(side)
  const fixedBytes=bytes(p)+bytes(book)
  const entries=[],times=[],work=[]
  const startRss=process.memoryUsage.rss()
  let peakRss=startRss
  for (const key of keys) {
    const t0=performance.now()
    const r=advance(p,key,verify && adaptive)
    const t1=performance.now()
    const entry=record(book,p,key)
    entries.push(entry)
    const t2=performance.now()
    times.push({...r.ms,record:t2-t1,total:t2-t0})
    work.push(r.work)
    peakRss=Math.max(peakRss,process.memoryUsage.rss())
    if (verify) audit(book,p)
    if (verify && adaptive) {
      let perimeter=0,area=0
      for (let i=0;i<p.plan.count;i++) {
        const w=p.plan.width[i]
        area+=w*w
        perimeter+=4*w
      }
      assert.equal(area,side*side)
      assert.equal(r.work.contacts,(perimeter-4*side)/2)
    }
  }
  const result={times,work,tip:book.tip,trace:hash(entries.map(e=>e.tip)),
    fixedBytes,receiptBytes:bytes(entries),peakRss}
  if (verify) {
    const begin=performance.now()
    const restored=replay(side,entries,book.tip)
    result.replayMs=performance.now()-begin
    assert.deepEqual(restored.book,book)
    assert.deepEqual(restored.field.solid,p.solid)
    assert.deepEqual(restored.field.broth,p.broth)
  }
  return result
}

function workSummary(work) {
  const sums=summarize(['checks','decisions','contacts','aligned','changed','deposited',
    'released','requested','granted','shortfall','denied'],k=>work.map(w=>w[k]).reduce(add))
  return {...sums,firstDecisions:work[0].decisions,peakLive:Math.max(...work.map(w=>w.live)),
    finalLive:work.at(-1).live,workHash:hash(work)}
}

function reference(config,keys) {
  const {side,steps}=config
  const grid=trial(side,keys,false,true)
  global.gc()
  const tree=trial(side,keys,true,true)
  assert.equal(tree.trace,grid.trace,'per-pulse commitments diverged')
  assert.equal(grid.receiptBytes,tree.receiptBytes)
  for (const [i,w] of tree.work.entries()) {
    const r=grid.work[i]
    for (const k of ['changed','aligned','deposited','released','requested','granted','shortfall','denied']) {
      assert.equal(w[k],r[k],k+' at '+(i+1))
    }
    assert.equal(w.requested,w.granted+w.shortfall)
    assert(w.decisions<=r.decisions && w.contacts<=r.contacts)
    assert.equal(r.contacts,2*side*(side-1))
  }
  assert.equal(tree.receiptBytes,side*side*steps*9)
  return {proof:{tip:grid.tip,trace:grid.trace,receiptBytes:grid.receiptBytes,
    gridFixed:grid.fixedBytes,adaptiveFixed:tree.fixedBytes,grid:workSummary(grid.work),
    adaptive:workSummary(tree.work)},replayMs:[grid.replayMs,tree.replayMs]}
}

const round=x=>Number(x.toFixed(5))
function stats(runs) {
  const means=runs.map(r=>summarize(timings,k=>r.times.map(t=>t[k]).reduce(add)/r.times.length))
  const pulses=runs.flatMap(r=>r.times.map(t=>t.total))
  return {
    ms:summarize(timings,k=>round(median(means.map(a=>a[k])))),
    solveTrials:means.map(m=>round(m.solve)),totalTrials:means.map(m=>round(m.total)),
    pulseP95:round(p95(pulses)),pulseMax:round(Math.max(...pulses)),
    maxSampledRss:Math.max(...runs.map(r=>r.peakRss)),
  }
}

export function measure(config,repeats=4) {
  assert(global.gc,'use node --expose-gc')
  assert(Number.isInteger(repeats) && repeats>=2 && repeats<=20 && repeats%2===0,'use even repeats from 2 to 20')
  const keys=validate(config)
  global.gc()
  // Untimed verification warms both paths, including a reversed adaptive
  // traversal. All measured trials use forward order and fresh state.
  const {proof,replayMs}=reference(config,keys)
  const results={grid:[],adaptive:[]}
  for (let i=0;i<repeats;i++) {
    for (const lane of i%2?['adaptive','grid']:['grid','adaptive']) {
      global.gc()
      const r=trial(config.side,keys,lane==='adaptive')
      assert.equal(r.trace,proof.trace,'recorded state or history changed')
      assert.equal(hash(r.work),proof[lane].workHash,'work changed')
      results[lane].push(r)
    }
  }
  return {config,proof,replayMs:replayMs.map(round),grid:stats(results.grid),adaptive:stats(results.adaptive)}
}

export function suite() {
  const all=[]
  for (const side of [64,256,1024]) {
    for (const profile of profiles.slice(0,-1)) all.push({profile,side,steps:8})
  }
  for (const profile of ['band','blocks','checker']) all.push({profile,side:2048,steps:8})
  // The endpoints (1 and 128) already occur as checker and blocks at 256.
  for (const tile of [2,4,8,16,32,64]) all.push({profile:'blocks',side:256,steps:8,tile})
  all.push({profile:'soak',side:128,steps:256})
  return all
}

if (import.meta.main) {
  assert(global.gc,'use node --expose-gc')
  const [mode='smoke',size,length,count,tile]=process.argv.slice(2)
  if (mode==='verify') {
    const saved=JSON.parse(readFileSync(new URL('measurements.json',import.meta.url)))
    assert.deepEqual(saved.results.map(r=>r.config),suite())
    for (const {config,proof} of saved.results) {
      global.gc()
      assert.deepEqual(reference(config,validate(config)).proof,proof)
      console.log('verified',config.profile,config.side,config.tile ?? '',proof.tip.slice(0,12))
    }
  } else {
    const configs=mode==='suite'?suite():mode==='smoke'?profiles.map(profile=>({profile,side:64,steps:8})):
      [{profile:mode,side:Number(size),steps:Number(length),...(tile?{tile:Number(tile)}:{})}]
    const repeats=mode==='smoke'?2:Number(count ?? 4)
    const report={runtime:process.version,platform:process.platform,arch:process.arch,
      cpu:cpus()[0].model.trim(),repeats,results:[]}
    for (const config of configs) {
      const run=measure(config,repeats)
      report.results.push(run)
      console.error(config.profile,config.side,config.tile ?? '','grid',run.grid.ms.total,
        'adaptive',run.adaptive.ms.total,'ms per pulse',run.proof.tip.slice(0,12))
    }
    console.log(JSON.stringify(report,null,2))
  }
}
