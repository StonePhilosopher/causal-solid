// Run from the repository root: node experiments/layouts/benchmark.mjs
// Each row is a synchronous, isolated process. Only the final JSON goes to stdout.
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { performance } from 'node:perf_hooks'
import { layouts, run } from './store.mjs'
import { program, digest } from './rules.mjs'
import { why } from './why.mjs'

const repeats=5, sampleSize=128
function quantile(values,p) {
  const ordered=[...values].sort((a,b)=>a-b)
  return Number(ordered[Math.ceil(ordered.length*p)-1].toFixed(4))
}
function measure(profile,side,layout) {
  const model=program(side,profile), n=side*side
  // The stride is odd. In a power-of-two grid the sample has no repeats.
  const ids=Array.from({length:Math.min(n,sampleSize)},(_,i)=>(i*7321+17)%n)
  const initialRss=process.memoryUsage().rss
  const warm=()=>{
    const s=run(model,layout)
    s.replay(true)
    const trace=s.headers.map(h=>h.outputs_hash)
    const queries=ids.map(i=>[why(s,i),why(s,i,'broth')])
    return {trace,queryHash:digest(JSON.stringify(queries))}
  }
  const reference=warm()
  const update=[],replay=[],cold=[],latest=[]
  let resident,counts,transitions,serialized,peakRss=0,sink=0
  for (let i=0;i<repeats;i++) {
    global.gc()
    let start=performance.now()
    const store=run(model,layout)
    update.push((performance.now()-start)/store.step)
    assert.deepEqual(store.headers.map(h=>h.outputs_hash),reference.trace)
    start=performance.now()
    store.replay(false)
    replay.push(performance.now()-start)
    for (let pass=0;pass<4;pass++) for (const id of ids) {
      const t=performance.now()
      const q=why(store,id,'solid')
      cold.push((performance.now()-t)*1000)
      sink+=q.material.length
    }
    start=performance.now()
    for (let pass=0;pass<256;pass++) for (const id of ids) sink+=store.latest(id)
    latest.push((performance.now()-start)*1e6/(256*ids.length))
    resident=store.bytes()
    counts=store.counts
    transitions=store.transitions
    peakRss=Math.max(peakRss,process.resourceUsage().maxRSS*1024)
    if (i===repeats-1) serialized=store.save().byteLength
  }
  assert(Number.isSafeInteger(sink))
  return {profile,side,layout,...reference,samples:ids.length,resident,counts,
    transitions,serialized,initialRss,peakRss,
    update_ms_step:quantile(update,0.5),replay_ms:quantile(replay,0.5),
    why_us_p50:quantile(cold,0.5),why_us_p95:quantile(cold,0.95),
    latest_ns:quantile(latest,0.5),updateMsPerStep:update,replayMs:replay}
}

const [mode,profile,side,layout]=process.argv.slice(2)
if (mode==='--row') {
  console.log(JSON.stringify(measure(profile,Number(side),layout)))
} else {
  const results=[]
  for (const profile of ['modular','blocks']) for (const side of [4,64,256,512]) {
    let baseline
    for (const layout of layouts) {
      const encoded=execFileSync(process.execPath,[
        '--expose-gc',fileURLToPath(import.meta.url),'--row',profile,String(side),layout,
      ],{encoding:'utf8',windowsHide:true})
      const row=JSON.parse(encoded)
      baseline??=row
      assert.deepEqual(row.trace,baseline.trace,'state or decisions differ')
      assert.equal(row.queryHash,baseline.queryHash,'sampled lineage differs')
      results.push(row)
      console.error(profile,side,layout,'verified')
    }
  }
  console.log(JSON.stringify({runtime:process.version,platform:process.platform,
    arch:process.arch,repeats,sampleSize,results},null,2))
}
