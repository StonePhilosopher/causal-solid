// node --expose-gc experiments/sparse-replay/benchmark.mjs
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmdirSync, unlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { performance } from 'node:perf_hooks'
import { digest } from '../layouts/rules.mjs'
import { why } from '../layouts/why.mjs'
import { EventStore } from '../shared-events/store.mjs'
import { exportArchive } from './export.mjs'
import { record, specimen } from './fixture.mjs'
import { query } from './query.mjs'

const read=name=>JSON.parse(readFileSync(new URL('../shared-events/'+name,import.meta.url)))
const references=read('measurements.json').results.map(x=>x.reference).concat(read('million.json'))
const repeats=3
function summary(values) {
  const a=[...values].sort((a,b)=>a-b),k=a.length>>1
  return {min:a[0],median:(a[k]+a[a.length-1-k])/2,p95:a[Math.ceil(a.length*.95)-1],max:a.at(-1)}
}

function measure(profile,side,dir) {
  const model=specimen(profile,side),store=record(model),tip=store.tip,n=side**2
  const baseline=join(dir,'source.v8'),target=join(dir,'specimen.csr')
  const original=store.save()
  writeFileSync(baseline,original)
  const prior=references.find(r=>r.profile===profile && r.side===side)
  if (prior) assert.deepEqual(tip,prior.tip)
  global.gc()
  const begin=performance.now()
  const {archive,pin,sizes}=exportArchive(readFileSync(baseline),tip)
  writeFileSync(target,archive)
  const exportMs=performance.now()-begin
  const fullMs=[]
  let reference
  for (let k=0;k<repeats;k++) {
    global.gc()
    const start=performance.now()
    reference=EventStore.load(readFileSync(baseline),tip)
    const q=why(reference,0)
    fullMs.push(performance.now()-start)
    assert.deepEqual(q,why(store,0))
  }
  const probes=(profile==='denied'?[[1,'broth'],[10,'broth']]:
    profile==='four'?[[1,'solid']]:[[0,'solid'],[1,'solid'],[side/4-1,'broth']])
    .map(([site,phase])=>{
      const {answer,stats,activity}=query(target,pin,site,phase)
      assert.deepEqual(answer,why(reference,site,phase))
      return {site,phase,status:answer.status,edits:answer.surface_to_substrate,
        outcomes:activity.map(a=>a.outcomes),stats}
    })
  // Match the published deterministic sample. Every query starts with an
  // independently opened file and empty caches. No OS cache flush is assumed.
  const ids=Array.from({length:Math.min(n,128)},(_,i)=>(i*7321+17)%n)
  const stats=[],latency=[]
  const answers=ids.map(i=>['solid','broth'].map(phase=>{
    const start=performance.now()
    const q=query(target,pin,i,phase)
    latency.push(performance.now()-start)
    assert.deepEqual(q.tip,tip)
    assert.deepEqual(q.answer,why(reference,i,phase))
    assert(q.stats.bytes<=archive.length)
    assert.equal(q.stats.bytes,q.stats.dataBytes+q.stats.proofBytes+q.stats.manifestBytes)
    stats.push(q.stats)
    return q.answer
  }))
  const queryHash=digest(JSON.stringify(answers))
  if (prior) assert.equal(queryHash,prior.queryHash)
  const metrics=Object.fromEntries(Object.keys(stats[0]).map(key=>[key,summary(stats.map(x=>x[key]))]))
  return {profile,side,tip,pin,originalBytes:original.length,archiveBytes:archive.length,sizes,
    exportMs,fullMs,fullMedianMs:summary(fullMs).median,sparseMs:summary(latency),
    queries:stats.length,queryHash,matchedPublishedReference:!!prior,metrics,probes}
}

assert(global.gc,'run with node --expose-gc')
const dir=mkdtempSync(join(tmpdir(),'causal-open-')),results=[]
try {
  for (const [name,n] of [['four',2],['denied',4],['blocks',512],['modular',512],
    ['mixed',512],['mixed',1024]]) {
    results.push(measure(name,n,dir))
    console.error(name,n,'verified')
  }
} finally {
  for (const file of ['source.v8','specimen.csr']) {
    try { unlinkSync(join(dir,file)) } catch (e) { if (e.code!=='ENOENT') throw e }
  }
  rmdirSync(dir)
}
console.log(JSON.stringify({runtime:process.version,platform:process.platform,
  arch:process.arch,repeats,results},null,2))
