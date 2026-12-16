import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { program, digest } from '../layouts/rules.mjs'
import { Store } from '../layouts/store.mjs'
import { why } from '../layouts/why.mjs'
import { EventStore } from './store.mjs'

const old=JSON.parse(readFileSync(new URL('../adaptive/measurements.json',import.meta.url))).results
export const sample=n=>Array.from({length:Math.min(128,n)},(_,i)=>(i*7321+17)%n)
export const answers=(store,ids)=>digest(JSON.stringify(ids.map(i=>[why(store,i),why(store,i,'broth')])))

// This control starts with exactly one packet per site. Its signed drives,
// suppression pattern and zero demands give independent per-address answers.
function verifyRegrowth(s,flat) {
  const n=s.model.side**2,common=s.application(9,0).event
  assert.equal(s.counts[8].events,1)
  assert.equal(s.counts[8].mapBytes,0)
  let first=0,regrown=0
  for (let i=0;i<n;i++) {
    const {event,predecessor}=s.application(9,i)
    assert(event.step===common.step && event.slot===common.slot)
    assert(predecessor.step===8 && predecessor.site===i)
    assert.deepEqual(s.timeline(i),flat.timeline(i))
    const q=why(s,i),fluid=why(s,i,'broth')
    assert(q.material.length===1 && q.material[0].packet===i+'.1')
    assert(q.material_origin_event===9 && q.last_material_edit===9)
    assert(fluid.status==='known_absence' && !fluid.material.length)
    assert(!q.influence.length && !fluid.influence.length)
    const edits=q.surface_to_substrate.join(','),path=q.material[0].path.map(e=>e.event).join(',')
    if (i%2) {
      assert(q.surface==='grown' && edits==='9,0' && path==='0,9')
      first++
    } else {
      assert(q.surface==='regrown' && edits==='9,5,1,0' && path==='0,1,5,9')
      regrown++
    }
  }
  assert.equal(first,n/2)
  assert.equal(regrown,n/2)
  return {sites:n,first,regrown,event:s.payload(common)}
}

export function verify(model,exhaustive=false) {
  const {profile,side}=model,ids=sample(side**2)
  const flat=new Store(model,'flat'),s=new EventStore(model),other=new EventStore(model)
  for (const t of model.drive.keys()) {
    const expected=flat.advance()
    assert.deepEqual(s.advance(),expected)
    assert.deepEqual(other.advance(true),expected)
    assert.deepEqual(s.tip,other.tip)
    assert.deepEqual(s.field(),flat.field())
    assert.deepEqual(other.field(),flat.field())
  }
  assert.deepEqual(s.replay(false),flat.field())
  const saved=s.save(),restored=EventStore.load(saved,s.tip)
  assert.deepEqual(restored.field(),flat.field())
  const trace=flat.headers.map(h=>h.outputs_hash),queryHash=answers(flat,ids)
  assert.equal(answers(restored,ids),queryHash)
  const previous=old.find(x=>x.side===side && x.profile===profile)
  if (previous) {
    assert.deepEqual(trace,previous.trace)
    assert.equal(queryHash,previous.queryHash)
  }
  const result={profile,side,trace,queryHash,samples:ids.length,priorRun:!!previous,tip:s.tip,
    batches:s.counts,finalBuffers:s.bytes(),serializedBytes:saved.length}
  if (exhaustive) {
    assert.equal(profile,'mixed')
    result.regrowth=verifyRegrowth(restored,flat)
  }
  return result
}

if (import.meta.main) {
  const [profile='mixed',side='16',option]=process.argv.slice(2)
  assert(!option || option==='--exhaustive')
  console.log(JSON.stringify(verify(program(Number(side),profile),!!option),null,2))
}
