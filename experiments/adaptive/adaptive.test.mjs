import assert from 'node:assert/strict'
import test from 'node:test'
import { deserialize } from 'node:v8'
import { controls, initial as four } from '../four-node/plane.mjs'
import { cases, initial as donor } from '../interior-donor/fixture.mjs'
import { specimen } from '../regrowth/fixture.mjs'
import { pack } from '../layouts/hilbert.mjs'
import { WIDTH, apply, fromFixture, initial, plan, program } from '../layouts/rules.mjs'
import { Store } from '../layouts/store.mjs'
import { why } from '../layouts/why.mjs'
import { canShare, computePatches, materialize } from './planner.mjs'
import { applyPatches } from './field.mjs'

// Force even all-singleton cases through the patch code. Validate the
// partition independently, including implicit edges with zero demand.
function compare(model,t,field) {
  const n=model.side,tree=pack(n,field),expected=plan(model,t,field)
  const forward=computePatches(model,t,tree)
  const backward=computePatches(model,t,tree,true)
  assert.deepEqual(forward.work,backward.work)
  assert.deepEqual(materialize(forward),expected)
  assert.deepEqual(materialize(backward),expected)
  const dense=apply(model,field,expected),compact=applyPatches(model,tree,forward)
  assert.deepEqual(applyPatches(model,tree,backward),compact)
  assert.deepEqual(compact.next,pack(n,dense.next))
  assert.deepEqual(compact.totals,dense.totals)
  assert.deepEqual(compact.residual,dense.residual)
  const cover=new Uint8Array(n*n)
  let internal=0
  for (const {i,w} of forward.patches) {
    assert.equal((i%n)%w,0)
    assert.equal(Math.floor(i/n)%w,0)
    for (let y=0;y<w;y++) for (let x=0;x<w;x++) cover[i+y*n+x]++
    internal+=2*w*(w-1)
  }
  assert(cover.every(k=>k===1))
  if (model.control!=='no-transport') assert.equal(forward.work.unitEdges+internal,2*n*(n-1))
  assert.deepEqual(compact.residual,{Ca:0,C:0,O:0,charge:0})
  return forward
}

test('one starting amount permits 16 tile reactions or 4096 individual reactions depending on the lock',()=>{
  const blocks=program(64,'blocks'),fine=program(64,'modular'),field=initial(blocks)
  assert.deepEqual(initial(fine),field)
  assert.deepEqual(compare(blocks,0,field).work,{
    fieldLeaves:1,reactions:16,interfaces:24,unitEdges:384,requestedEdges:192,donors:192,limited:0,
  })
  assert.equal(compare(fine,0,field).work.reactions,4096)
  assert.equal(canShare(fine,0,pack(64,field)),false)
  assert.equal(canShare(blocks,0,pack(64,field)),true)
})

test('one changed site splits its ancestor path and a denied transfer survives the unequal faces',()=>{
  const n=16,model=program(n,'mixed'),field=new Uint32Array(n*n)
  const i=7*n+7
  assert.equal(compare(model,1,field).work.reactions,1)
  field[i]=3<<16
  const p=compare(model,1,field),rows=materialize(p)
  assert.equal(p.work.reactions,13) // one path of four splits, three extra leaves each
  assert.equal(p.work.limited,1)
  assert.equal(p.work.requestedEdges,4)
  assert.deepEqual([...rows.slice(i*WIDTH+2,(i+1)*WIDTH)],[1,1,1,1,1,1,1,0])
  assert.deepEqual([...rows.slice((i+n)*WIDTH+2,(i+n)*WIDTH+4)],[-1,0])
})

test('net-zero exchange preserves two directed receipts and arrivals cannot fund a grant',()=>{
  const m=program(8,'mixed'),field=Uint32Array.from({length:64},(_,i)=>[4,2,0][Math.min(2,i%8)]<<16)
  const p=compare(m,1,field),tree=pack(8,field)
  assert.equal(applyPatches(m,tree,p).changedSites,16)
  assert.deepEqual([...materialize(p).slice(WIDTH+4,WIDTH+8)],[-1,-1,1,1])
  Object.assign(p.donors.get(1).requests[0],{requested:3,granted:3})
  assert.throws(()=>applyPatches(m,tree,p),/overdraw/)
})

test('all four-node controls, regrowth paths and donor scenarios agree even with the fallback disabled',()=>{
  const models=[...controls.map(control=>four({control})),
    ...cases.map(scenario=>donor({scenario})),specimen(false).initial,specimen(true).initial]
  for (const input of models) {
    const m=fromFixture(input)
    let field=initial(m)
    for (const t of m.drive.keys()) {
      const p=compare(m,t,field)
      if (m.control==='no-transport') assert.equal(p.work.interfaces,0)
      field=apply(m,field,materialize(p)).next
    }
  }
})

test('irregular paired fields exercise corners, partial faces, local caps and simultaneous donations',()=>{
  let seed=5101
  const random=n=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return Math.floor(seed*n/2**32)
  }
  for (const n of [8,16,32]) for (const profile of ['blocks','mixed']) {
    const model=program(n,profile)
    for (const t of model.drive.keys()) {
      const field=initial(model)
      for (let k=0;k<n;k++) {
        const i=random(n*n),w=2**random(Math.log2(n))
        const origin=(i%n & -w)+(Math.floor(i/n) & -w)*n
        const word=(random(9)<<16)|random(5)
        for (let j=origin;j<origin+n*w;j+=n) field.fill(word,j,j+w)
      }
      compare(model,t,field)
    }
  }
})

test('all sites retain both histories after every step, save, strict replay and resume',()=>{
  for (const profile of ['blocks','mixed','modular']) {
    const model=program(8,profile),dense=new Store(model,'flat'),tree=new Store(model,'hilbert')
    let adaptive=new Store(model,'hilbert')
    for (const t of model.drive.keys()) {
      compare(model,t,dense.field())
      assert.deepEqual(adaptive.advance(t%2===0,'adaptive'),dense.advance())
      tree.advance()
      // V8 can encode an object differently after a load. Compare all
      // decoded typed arrays and metadata across the mid-trace restart.
      assert.deepEqual(deserialize(adaptive.save()),deserialize(tree.save()))
      assert.deepEqual(adaptive.field(),dense.field())
      if (t===4) adaptive=Store.load(adaptive.save())
      for (let i=0;i<64;i++) for (const phase of ['solid','broth']) {
        assert.deepEqual(why(adaptive,i,phase),why(dense,i,phase))
      }
    }
    assert.deepEqual(adaptive.replay(true),dense.field())
    assert.deepEqual(Store.load(adaptive.save()).replay(false),dense.field())
    const before=adaptive.save()
    assert.throws(()=>adaptive.advance(false,'adaptive'),/no drive/)
    assert.deepEqual(adaptive.save(),before)
    assert.throws(()=>dense.advance(false,'adaptive'),/Hilbert/)
  }
})

test('a whole plane shares one regrowth decision while each site keeps its own past',()=>{
  const model=program(16,'mixed'),s=new Store(model,'hilbert')
  for (const t of model.drive.keys()) {
    const tree=pack(16,s.field())
    assert.equal(canShare(model,t,tree),t>=5)
    if (t>=5) {
      const p=computePatches(model,t,tree)
      assert.equal(p.work.reactions,1)
      assert.equal(p.work.interfaces,0)
      if (t===8) assert.equal(p.patches[0].delta,1)
    }
    s.advance(true,'adaptive')
    if (t===4) assert.deepEqual([s.counts.fields,s.counts.heads],[1,256])
  }
  assert.deepEqual([why(s,0).surface,why(s,1).surface],['regrown','grown'])
  assert.deepEqual(why(s,0).surface_to_substrate,[9,5,1,0])
  assert.deepEqual(why(s,1).surface_to_substrate,[9,0])
  assert.deepEqual(s.replay(true),s.field())
})
