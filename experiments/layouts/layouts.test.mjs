import assert from 'node:assert/strict'
import test from 'node:test'
import { deserialize, serialize } from 'node:v8'
import { controls } from '../four-node/plane.mjs'
import { run as four, why as original } from '../four-node/ledger.mjs'
import { specimen, at } from '../regrowth/fixture.mjs'
import { cases, run as donor } from '../interior-donor/fixture.mjs'
import { address, changes, expand, lookup, pack } from './hilbert.mjs'
import { broth, fromFixture, program, solid, WIDTH } from './rules.mjs'
import { layouts, run, Store } from './store.mjs'
import { why } from './why.mjs'

test('Hilbert addresses cover each dyadic patch in one aligned interval and preserve edge adjacency',()=>{
  for (const side of [2,4,8,16,32,64]) {
    const ids=Uint32Array.from({length:side**2},(_,i)=>i)
    const tree=pack(side,ids)
    assert.deepEqual(expand(side,tree),ids)
    let walk=''
    for (const i of ids) {
      const h=address(side,i),cell=lookup(tree,i)
      assert.equal(lookup(tree,h),i)
      if (side<=4) walk+=String.fromCharCode(65+cell)
      if (i) {
        const prev=lookup(tree,i-1)
        assert.equal(Math.abs(prev%side-cell%side)+Math.abs(Math.floor(prev/side)-Math.floor(cell/side)),1)
      }
      for (let w=2;w<=side;w*=2) {
        const first=Math.floor(i%side/w)*w+Math.floor(i/side/w)*w*side
        assert.equal(Math.floor(h/(w*w)),Math.floor(address(side,first)/(w*w)))
      }
    }
    if (side<=4) assert.equal(walk,side===2?'ACDB':'ABFEIMNJKOPLHGCD')
  }
})

test('arbitrary refinement and coarsening preserve area, extensive amounts and coordinates',()=>{
  const N=16**2, uniform=new Uint32Array(N).fill(3<<16|2)
  let tree=pack(16,uniform)
  assert.deepEqual([...tree],[0,3<<16|2])
  for (const seed of [1,3,8,0]) {
    const cells=uniform.map((v,i)=>seed && (i*17%31)<seed ? (2<<16|3) : v)
    const next=pack(16,cells),delta=changes(N,tree,next)
    assert.equal(delta.leaves,tree.length/2+3*(delta.splits-delta.merges))
    assert.deepEqual(expand(16,next),cells)
    let units=0
    for (let i=0;i<next.length;i+=2) {
      const area=(next[i+2]??N)-next[i]
      assert(Number.isInteger(Math.log2(area)/2))
      assert.equal(next[i]%area,0)
      units+=area*(solid(next[i+1])+broth(next[i+1]))
    }
    assert.equal(units,5*N)
    tree=next
  }
  assert.equal(tree.length,2)
})

test('coalesced fields preserve different histories at erasure and same-date regrowth',()=>{
  const s=new Store(program(16,'mixed'),'hilbert')
  for (let t=0;t<9;t++) {
    s.advance()
    if (t===0) assert.equal(s.counts.fields,256)
    if (t!==4 && t!==8) continue
    assert.equal(s.counts.fields,1)
    assert.equal(s.counts.heads,256)
    const a=why(s,0), b=why(s,1)
    assert.equal(s.latest(0),s.latest(1))
    assert.equal(a.material_origin_event,b.material_origin_event)
    assert.deepEqual([a.surface,b.surface],t===4?['erased','never_grown']:['regrown','grown'])
    assert.deepEqual(a.surface_to_substrate,t===4?[5,1,0]:[9,5,1,0])
    assert.deepEqual(b.surface_to_substrate,t===4?[0]:[9,0])
  }
  assert.equal(s.transitions[0].fields.splits,85)
  assert.equal(s.transitions[4].fields.merges,85)
  assert.equal(s.transitions[4].heads.merges,0)
})

// Check every site, both phases, after every step against the earlier packet
// solver, which explicitly transports labels rather than deriving them on demand.
function compareReference(ref) {
  const stores=layouts.map(l=>new Store(fromFixture(ref.initial),l))
  for (let t=1;t<=ref.events.length;t++) {
    const partial=t===ref.events.length?ref:at(ref,t)
    for (const s of stores) {
      s.advance()
      for (const [i,id] of Object.keys(ref.initial.sites).sort().entries()) {
        for (const phase of ['solid','broth']) {
          const expected=original(partial,id,phase), q=why(s,i,phase)
          for (const k of ['status','material','surface_to_substrate','last_material_edit',
            'latest_encounter_event','material_origin_event']) assert.deepEqual(q[k],expected[k],k)
          const core=({event,from,to,donor_before,donor_after,donor_dA,donor_broth_parent,requested,granted,shortfall})=>
            ({event,from,to,donor_before,donor_after,donor_dA,donor_broth_parent,requested,granted,shortfall})
          assert.deepEqual(q.influence.map(core),expected.influence.map(core))
          for (const k of ['reason','dA','key_fit','inventory_sufficient','drive_permitted',
            'requested','shortfall','surface_parent','broth_parent','dissolved_before'])
            assert.equal(q.history[t-1][k],expected.history[t-1][k],k)
        }
      }
    }
  }
}

test('all original four-node controls, both regrowth paths and all six donor cases agree',()=>{
  for (const control of controls) compareReference(four({control}))
  for (const first of [true,false]) compareReference(specimen(first))
  for (const scenario of cases) compareReference(donor({scenario}))
})

test('every field, timeline, packet and parent agrees on both spatial patterns and mixed ancestry',()=>{
  for (const name of ['modular','blocks','mixed']) {
    const model=program(8,name)
    const stores=layouts.map(l=>new Store(model,l))
    for (let t=0;t<model.drive.length;t++) {
      for (const s of stores) s.advance(s.layout!=='flat')
      const [baseline,...others]=stores
      const seen=[]
      for (const s of others) {
        assert.deepEqual(s.headers,baseline.headers)
        assert.deepEqual(s.field(),baseline.field())
      }
      for (let i=0;i<64;i++) for (const phase of ['solid','broth']) {
        const q=why(baseline,i,phase)
        seen.push(...q.material.map(p=>p.packet))
        for (const s of others) assert.deepEqual(why(s,i,phase),q)
      }
      assert.equal(new Set(seen).size,64*model.stock)
      assert.equal(seen.length,64*model.stock)
    }
    for (const s of stores) {
      assert.deepEqual(s.replay(false),s.replay())
      assert.deepEqual(Store.load(s.save()).field(),s.field())
    }
  }
})

test('model and formula key permutations cannot change the canonical commitments',()=>{
  const reverse=object=>Object.fromEntries(Object.entries(object).reverse())
  const a=program(8)
  const b=reverse({...a,formula:reverse(a.formula)})
  assert.deepEqual(run(a,'flat').headers,run(b,'hilbert',true).headers)
})

test('invalid history and invalid versions fail before a query can report a false absence',()=>{
  assert.equal(why(null,0).status,'unavailable')
  for (const layout of layouts) {
    const s=run(program(8),layout),bytes=s.save()
    for (const change of [
      r=>r.model.step_order_id='other',r=>r.pages[2].data[1]++,
      r=>r.pages.shift(),r=>r.pages[0].meta.outputs_hash='wrong',r=>r.field[1]++,
      r=>r.pages[1].meta.residual.charge++,
      r=>r.pages[0].data[WIDTH+3]++,
    ]) {
      const r=deserialize(Buffer.from(bytes))
      change(r)
      assert.throws(()=>Store.load(serialize(r)))
    }
    if (layout!=='flat') {
      const r=deserialize(Buffer.from(bytes))
      r.pages[2].links.fill(99999)
      assert.throws(()=>Store.load(serialize(r)))
    }
    assert.throws(()=>s.advance(),/no drive/)
    assert.deepEqual(s.save(),bytes)
    const restored=Store.load(bytes)
    bytes.fill(0)
    assert.deepEqual(why(restored,5),why(s,5))
    assert.deepEqual(restored.replay(),s.field())
  }
})
