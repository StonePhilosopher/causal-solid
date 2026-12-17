import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { grid, hash, hilbert } from '../four-node/plane.mjs'
import { advance, initial, open, totals } from './plane.mjs'
import { compare, expose, permanentGrid } from './reference.mjs'
import { why } from './why.mjs'
import { experiment, inspect, schedule } from './demo.mjs'

const at=step=>schedule.slice(0,step).reduce((s,op)=>advance(s,op),initial())
const eventAt=(s,step)=>Object.values(s.events).find(e=>e.step===step)
const unavailable={status:'unavailable'}

test('the published specimen alone answers before, during and after the merge',()=>{
  const pin='7931cfb4ce20c3ff10a8cba69544737c59ee62dbcca8ed6c1fa74afe48ed95c4'
  const bytes=readFileSync(new URL('specimen.json',import.meta.url))
  const saved=JSON.parse(bytes)
  const {frames,state}=experiment()
  assert.deepEqual(open(bytes,pin,hilbert),state)
  assert.deepEqual(saved,state)
  for (const f of frames) assert.deepEqual(inspect(saved,pin,f.step),f.queries)
})

test('all seven prefixes match four permanent cells and conserve each measure',()=>{
  const {frames,state}=experiment()
  assert.deepEqual(frames.map(f=>f.active),[1,4,4,4,1,1,4])
  assert.deepEqual(frames.map(f=>f.evaluations),[0,0,1,1,0,1,0])
  assert.deepEqual(frames.map(f=>f.fineEvaluations),[0,0,1,1,0,4,0])
  for (const f of frames) {
    const solid=[0,0,1,0,0,4,4][f.step]
    assert.deepEqual(f.totals,{area:4,volume:4,packets:15,solid,broth:4-solid,
      Ca:4,C:4,O:12,charge:0})
    if (f.step) assert.equal(eventAt(state,f.step).pre,frames[f.step-1].tip)
  }
  assert.equal(new Set(frames.map(f=>f.tip)).size,7)
})

test('one live parent remembers erasure and unbroken absence before any regrowth',()=>{
  const state=at(4)
  const {A,B,C,D}=inspect(state,state.tip)
  assert.deepEqual(Object.keys(state.live),['P'])
  assert.equal(A.owner,'P@4')
  assert.equal(A.status,'known_absence')
  assert.equal(A.surface,'erased')
  assert.deepEqual(A.surface_to_substrate,[3,2,0])
  assert.equal(A.material_origin_event,null)
  assert.equal(A.packet.phase,'broth')
  assert.equal(A.packet.origin,3)
  for (const q of [B,C,D]) {
    assert.equal(q.owner,A.owner)
    assert.equal(q.surface,'never_grown')
    assert.equal(q.latest_encounter_event,null)
    assert.deepEqual(q.surface_to_substrate,[0])
  }
  const merge=state.events[state.live.P.head]
  assert.equal(new Set(Object.values(merge.from).map(r=>r.head)).size,2)
  assert.equal(merge.from.A.head,hash(eventAt(state,3)))
  for (const s of 'BCD') assert.equal(merge.from[s].head,hash(eventAt(state,1)))
})

test('one shared growth, four packet paths, fresh lifetimes at the same addresses',()=>{
  const state=at(6)
  assert.deepEqual(eventAt(state,5).receipts,{P:{delta:4,key_fit:true,reason:'permitted'}})
  for (const site of grid) {
    const coarse=why(state,site,state.tip,5), fine=why(state,site,state.tip)
    assert.equal(coarse.owner,'P@4')
    assert.equal(fine.owner,site+'@6')
    assert.deepEqual(fine.route.slice(1),coarse.route)
    assert.equal(fine.route.at(-2).node,site+'@1')
    assert.equal(fine.route.at(-1).node,'P@0')
    assert.equal(fine.packet.id,site+'.1')
    assert.equal(fine.material_origin_event,5)
    assert.equal(fine.latest_encounter_event,5)
    assert.equal(fine.surface,site==='A'?'regrown':'first_growth')
    assert.deepEqual(fine.surface_to_substrate,site==='A'?[5,3,2,0]:[5,0])
    assert.deepEqual(fine.packet,coarse.packet)
    assert.deepEqual(fine.packet.path.map(p=>p.kind),site==='A'?
      ['initial_broth','growth','dissolution','growth']:['initial_broth','growth'])
  }
})

test('no averaging a mixed patch or applying a local drive to a whole parent',()=>{
  const mixed=at(2), merged=at(4), prior=JSON.stringify(mixed)
  assert.throws(()=>advance(mixed,{kind:'merge'}),/incompatible/)
  assert.equal(JSON.stringify(mixed),prior)
  assert.throws(()=>advance(merged,{kind:'growth',sites:'A'}),/split before/)
  assert.throws(()=>advance(merged,{kind:'merge'}),/four children/)
  assert.throws(()=>advance(mixed,{kind:'split'}),/needs a parent/)
  assert.throws(()=>advance(mixed,{kind:'growth',sites:'AA'}),/unique/)
  const broken=structuredClone(mixed.live)
  broken.C.packets=broken.B.packets
  assert.throws(()=>totals(broken),/misplaced/)
  delete broken.C
  assert.throws(()=>totals(broken),/cover/)
  assert.throws(()=>totals({...mixed.live,...merged.live}),/cover/)
})

test('grow with every old record detached, then reconnect without recalculation',()=>{
  const merged=at(4), full=at(5)
  const partial=advance({...merged,events:{}},schedule[4])
  assert.deepEqual(partial.live,full.live)
  assert.equal(partial.tip,full.tip)
  assert.equal(Object.keys(partial.events).length,1)
  for (const site of grid) assert.deepEqual(why(partial,site,full.tip),unavailable)
  assert.throws(()=>open(JSON.stringify(partial),full.tip),/incomplete/)
  const joined={...partial,events:{...partial.events,...merged.events}}
  assert.deepEqual(inspect(joined,full.tip),inspect(full,full.tip))
  assert.deepEqual(open(JSON.stringify(joined),full.tip,hilbert),full)
})

test('a missing or corrupted A record does not invent inactivity or erase B',()=>{
  for (const step of [4,5,6]) {
    const saved=at(step)
    for (const remove of [true,false]) {
      const s=structuredClone(saved)
      const growth=eventAt(s,2)
      if (remove) delete s.events[hash(growth)]
      else growth.receipts.A.delta=0
      assert.deepEqual(why(s,'A',saved.tip),unavailable)
      assert.deepEqual(why(s,'B',saved.tip),why(saved,'B',saved.tip))
      assert.throws(()=>open(JSON.stringify(s),saved.tip))
    }
    const shared=structuredClone(saved)
    delete shared.events[hash(eventAt(shared,4))]
    for (const site of grid) assert.deepEqual(why(shared,site,saved.tip),unavailable)
  }
})

test('rerouting a merge fails the pin and even a rehashed forgery fails full replay',()=>{
  const saved=at(4), s=structuredClone(saved)
  const merge=eventAt(s,4)
  const a=merge.from.A
  merge.from.A=merge.from.B
  merge.from.B=a
  assert.deepEqual(why(s,'A',saved.tip),unavailable)
  delete s.events[s.live.P.head]
  s.live.P.head=hash(merge)
  s.events[s.live.P.head]=merge
  s.tip=hash({model:s.model,step:s.step,live:s.live})
  assert.notEqual(s.tip,saved.tip)
  assert.deepEqual(why(s,'A',saved.tip),unavailable)
  assert.throws(()=>open(JSON.stringify(s),s.tip),/replay disagrees/)
  assert.deepEqual(why(saved,'A',undefined),unavailable)
})

test('same present, different child history, different commitment',()=>{
  const a=at(5)
  const b=experiment(schedule.slice(0,5).map(op=>op.sites==='A'?{...op,sites:'B'}:op)).state
  const {head:ha,...pa}=a.live.P, {head:hb,...pb}=b.live.P
  assert.deepEqual(pa,pb)
  assert.notEqual(ha,hb)
  assert.notEqual(a.tip,b.tip)
  assert.equal(why(b,'B',b.tip).surface,'regrown')
  assert.equal(why(b,'A',b.tip).surface,'first_growth')
})

test('solid merge, rejected encounter, coarse dissolution, then a second cycle',()=>{
  const {frames}=experiment([...schedule,{kind:'merge'},{kind:'growth',sites:grid},
    {kind:'dissolution',sites:grid},{kind:'split'},{kind:'growth',sites:'B'},
    {kind:'dissolution',sites:'B'},{kind:'merge'},{kind:'growth',sites:grid},{kind:'split'}])
  const blocked=frames[8].queries.B
  assert.equal(blocked.encounters[0].key_fit,false)
  assert.equal(blocked.latest_encounter_event,8)
  assert.equal(blocked.last_material_edit,5)
  assert.equal(blocked.material_origin_event,5)
  assert.equal(frames[9].evaluations,1)
  assert.equal(frames[9].totals.broth,4)
  const {A,B,C}=frames.at(-1).queries
  assert.deepEqual(A.surface_to_substrate,[14,9,5,3,2,0])
  assert.deepEqual(B.surface_to_substrate,[14,12,11,9,5,0])
  assert.deepEqual(C.surface_to_substrate,[14,9,5,0])
})

function permutations(s) {
  if (!s) return ['']
  return [...s].flatMap(c=>permutations(s.replace(c,'')).map(t=>c+t))
}

test('all 16 prior growth subsets across all 24 traversal and storage orders',()=>{
  const orders=permutations(grid)
  assert.equal(orders.length,24)
  for (let mask=0;mask<16;mask++) {
    const sites=[...grid].filter((_,i)=>mask & (1<<i)).join('')
    const ops=[{kind:'split'}]
    if (sites) ops.push({kind:'growth',sites},{kind:'dissolution',sites})
    ops.push(...schedule.slice(3))
    const {frames,state}=experiment(ops)
    for (const order of orders) {
      let other=initial()
      for (const op of ops) {
        const command=op.sites ? {...op,sites:[...order].filter(c=>op.sites.includes(c)).join('')} : op
        other=advance(other,command,order)
        assert.equal(other.tip,frames[other.step].tip)
        if (other.step===2 && mask>0 && mask<15)
          assert.throws(()=>advance(other,{kind:'merge'},order),/incompatible/)
      }
      assert.deepEqual(other,state)
      const queries=inspect(other,state.tip)
      assert.deepEqual(queries,frames.at(-1).queries)
      for (const s of grid) assert.equal(queries[s].surface,sites.includes(s)?'regrown':'first_growth')
    }
  }
})

test('varied 24-step histories stay readable through repeated changes of resolution',()=>{
  let seed=20261216
  const pick=n=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return Math.floor(seed*n/2**32)
  }
  const orders=permutations(grid)
  for (let run=0;run<64;run++) {
    const flat=permanentGrid(), history=[]
    let state=initial()
    for (let step=1;step<=24;step++) {
      const uniform=flat.every(c=>c.solid===flat[0].solid)
      const change=pick(3)===0
      let op
      if (change && state.live.P) op={kind:'split'}
      else if (change && uniform) op={kind:'merge'}
      else op={kind:pick(2)?'growth':'dissolution',
        sites:state.live.P || change ? grid : orders[pick(orders.length)].slice(0,pick(4)+1)}
      state=advance(state,op,orders[pick(orders.length)])
      expose(flat,step,op)
      const answers=inspect(state,state.tip)
      compare(flat,state,answers)
      history.push(answers)
    }
    const restored=open(JSON.stringify(state),state.tip)
    history.forEach((expected,i)=>assert.deepEqual(inspect(restored,state.tip,i+1),expected))
  }
})
