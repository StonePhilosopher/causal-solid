import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { deserialize } from 'node:v8'
import { pack } from '../layouts/hilbert.mjs'
import { digest, plan, program } from '../layouts/rules.mjs'
import { Store } from '../layouts/store.mjs'
import { why } from '../layouts/why.mjs'
import { canShare, computePatches, materialize } from './planner.mjs'
import { applyPatches } from './field.mjs'

const previous=JSON.parse(readFileSync(new URL('../layouts/measurements.json',import.meta.url)))
const trace=s=>s.headers.map(h=>h.outputs_hash)

export function verify(model) {
  const {side,profile}=model,n=side**2,steps=[]
  const grid=new Store(model,'shared'),tree=new Store(model,'hilbert')
  const adaptive=new Store(model,'hilbert')
  for (const t of model.drive.keys()) {
    const field=grid.field(),packed=pack(side,field)
    const step={step:t+1,fieldLeaves:packed.length/2}
    let native
    if (canShare(model,t,packed)) {
      const decisions=computePatches(model,t,packed)
      native=applyPatches(model,packed,decisions)
      assert.deepEqual(materialize(decisions),plan(model,t,field))
      Object.assign(step,{path:'patch',...decisions.work,changedSites:native.changedSites})
    } else Object.assign(step,{path:'dense',reactions:n})
    const meta=grid.advance()
    assert.deepEqual(tree.advance(),meta)
    assert.deepEqual(adaptive.advance(true,'adaptive'),meta)
    assert.deepEqual(adaptive.field(),grid.field())
    if (native) assert.deepEqual(native.next,pack(side,grid.field()))
    steps.push({...step,nextLeaves:adaptive.counts.fields,historyLeaves:adaptive.counts.heads})
  }
  assert.deepEqual(adaptive.replay(true),grid.field())
  // V8 serialization can select different number encodings for the same
  // integer. Compare the decoded pages, indexes, state and metadata.
  assert.deepEqual(deserialize(tree.save()),deserialize(adaptive.save()))
  const ids=Array.from({length:Math.min(n,128)},(_,i)=>(i*7321+17)%n)
  const queryHash=s=>digest(JSON.stringify(ids.map(i=>[why(s,i),why(s,i,'broth')])))
  const queries=queryHash(grid)
  assert.equal(queryHash(adaptive),queries)
  const prior=previous.results.find(r=>r.profile===profile && r.side===side && r.layout==='flat')
  if (prior) {
    assert.deepEqual(trace(grid),prior.trace,'previous flat-log trace changed')
    assert.equal(queries,prior.queryHash,'previous lineage answers changed')
  }
  if (import.meta.main) {
    console.table({grid:grid.bytes(),tree:tree.bytes(),adaptive:adaptive.bytes()})
  }
  const denseReactions=n*steps.length,reactions=steps.reduce((sum,s)=>sum+s.reactions,0)
  return {profile,side,steps,denseReactions,reactions,skipped:denseReactions-reactions,
    trace:trace(grid),fieldHash:digest(grid.field()),queryHash:queries,samples:ids.length,
    checkedPreviousFlatLog:!!prior}
}

if (import.meta.main) {
  const [profile='blocks',side='64']=process.argv.slice(2)
  const r=verify(program(Number(side),profile))
  const data=JSON.parse(readFileSync(new URL('./measurements.json',import.meta.url)))
  const recorded=data.results.find(row=>row.profile===profile && row.side===r.side)
  if (recorded) {
    for (const key of Object.keys(r)) assert.deepEqual(r[key],recorded[key],key)
    console.log('Work counts, commitments and sampled answers match the published run.')
  }
  console.table(r.steps)
  console.log(r.skipped,'of',r.denseReactions,'reaction evaluations skipped')
  console.log('Strict replay verified through',r.trace.at(-1))
}
