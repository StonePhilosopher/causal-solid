import assert from 'node:assert/strict'
import test from 'node:test'
import { deserialize, serialize } from 'node:v8'
import { controls, initial as four } from '../four-node/plane.mjs'
import { cases, initial as donor } from '../interior-donor/fixture.mjs'
import { specimen } from '../regrowth/fixture.mjs'
import { apply, digest, fromFixture, plan, program } from '../layouts/rules.mjs'
import { Store, header } from '../layouts/store.mjs'
import { why } from '../layouts/why.mjs'
import { pack } from '../layouts/hilbert.mjs'
import { computePatches } from '../adaptive/planner.mjs'
import { decode, denseLines, patchLines, publish, sealPage } from './page.mjs'
import { EventStore } from './store.mjs'

function run(m) {
  const s=new EventStore(m)
  for (const t of m.drive.keys()) s.advance(t%2===0)
  return s
}

test('step 9 has one definition with distinct application parents and material paths',()=>{
  const m=program(16,'mixed'),s=run(m)
  const a=s.application(9,0),b=s.application(9,1)
  assert.deepEqual(a.event,b.event)
  assert.deepEqual(s.counts[8],{applications:256,events:1,templates:1,payloadBytes:24,mapBytes:0})
  assert.deepEqual(a.predecessor,{step:8,site:0})
  assert.deepEqual(b.predecessor,{step:8,site:1})
  assert.deepEqual(s.payload(a.event),{step:9,slot:0,rule:m.rule,dt:1,drive:1,
    before:1<<16,after:1,reason:'permitted',delta:1,receipts:Array(8).fill(0)})
  assert.equal(why(s,0).history[8].predicate_aligned,true)
  assert.equal(why(s,1).history[8].predicate_aligned,false)
  assert.equal(why(s,1).history[8].predicate_bypassed,true)
  for (let i=0;i<256;i++) {
    const q=why(s,i)
    assert.deepEqual(q.surface_to_substrate,i%2?[9,0]:[9,5,1,0])
    assert.equal(q.material[0].packet,i+'.1')
    assert.equal(q.material_origin_event,9)
    assert.equal(q.history[8].surface_parent,i%2?0:5)
    let link={step:s.step,site:i}
    while (link.step) link=s.application(link.step,link.site).predecessor
    assert.deepEqual(link,{step:0,site:i})
  }
})

function compare(m) {
  const dense=new Store(m,'flat'),s=new EventStore(m)
  let reversed=new EventStore(m)
  for (const t of m.drive.keys()) {
    assert.deepEqual(s.advance(),dense.advance())
    assert.deepEqual(reversed.advance(true),dense.headers[t])
    assert.deepEqual(reversed.tip,s.tip)
    if (t===4) reversed=EventStore.load(reversed.save(),s.tip)
    assert.deepEqual(reversed.field(),dense.field())
    for (let i=0;i<m.side**2;i++) {
      assert.deepEqual(reversed.timeline(i),dense.timeline(i))
      for (const phase of ['solid','broth']) assert.deepEqual(why(s,i,phase),why(dense,i,phase))
    }
  }
  assert.deepEqual(s.replay(false),dense.field())
  assert.deepEqual(s.replay(),dense.field())
  assert.deepEqual(EventStore.load(s.save(),s.tip).tip,s.tip)
}

test('all sites, phases, decisions and commitments agree at every step and after restart',()=>{
  for (const profile of ['blocks','mixed','modular']) compare(program(8,profile))
  for (const control of controls) compare(fromFixture(four({control})))
  for (const scenario of cases) compare(fromFixture(donor({scenario})))
  for (const grew of [false,true]) compare(fromFixture(specimen(grew).initial))
})

test('a failed key and an unfilled request retain different evidence',()=>{
  const x=run(fromFixture(four({control:'normal'})))
  const failure=why(x,3).history.find(h=>h.reason==='stock_exhausted')
  assert(failure.predicate_aligned && !failure.inventory_sufficient && !failure.key_fit)
  const q=why(run(fromFixture(donor({scenario:'denied'}))),10,'broth')
  assert.equal(q.status,'known_absence')
  assert.deepEqual(q.material,[])
  assert.deepEqual(q.influence.map(e=>[e.from,e.to,e.requested,e.granted]),[['G','K',1,0]])
  assert.equal(why(null,10,'broth').status,'unavailable')
})

test('an altered site assignment cannot hide behind a uniform final field',()=>{
  const s=run(program(8,'mixed')),raw=deserialize(s.save())
  assert.equal(raw.field.length,2)
  // Swap the complete early paths of two columns. All resulting fields
  // are identical from step 5 on. Recompute the separate index seals too.
  let previous=raw.pages[0].meta.inputs_hash
  for (const [t,page] of raw.pages.entries()) {
    if (t<5) {
      const ids=page.ids,first=ids[0]
      ids[0]=ids[1]
      ids[1]=first
    }
    page.seal=sealPage(page,8,previous)
    previous=page.seal
  }
  raw.tip.mapping=previous
  assert.notEqual(previous,s.mappingCommitment)
  assert.throws(()=>EventStore.load(serialize(raw)),/incorrect rule decision/)
})

test('strict loading detects broken maps, definitions, history, fields and metadata',()=>{
  const s=run(program(16,'blocks')),saved=s.save()
  for (const change of [
    x=>x.format='other',
    x=>x.pages.splice(3,1),
    x=>x.pages[2].data[3]++,
    x=>x.pages[2].words[0]++,
    x=>x.pages[2].lines[0]++,
    x=>x.pages[2].ids[0]++,
    x=>x.pages[2].ids=x.pages[2].ids.slice(1),
    x=>x.pages[2].meta.input_broth_hash='bad',
    x=>x.pages[2].seal='bad',
    x=>x.pages[2].meta.residual.charge++,
    x=>x.field[1]++,
  ]) {
    const raw=deserialize(Buffer.from(saved))
    change(raw)
    assert.throws(()=>EventStore.load(serialize(raw)))
  }
  const short=new EventStore(s.model)
  short.advance()
  assert.throws(()=>EventStore.load(short.save(),s.tip))
  const restored=EventStore.load(saved,s.tip)
  saved.fill(0)
  const before=s.tip,snapshot=deserialize(s.save())
  s.payload(s.application(1,0).event).receipts.fill(55)
  s.timeline(0).fill(66)
  assert.throws(()=>s.application(0,0))
  assert.throws(()=>s.application(1,256))
  assert.throws(()=>s.advance(),/no drive/)
  assert.deepEqual(s.tip,before)
  assert.deepEqual(deserialize(s.save()),snapshot)
  assert.deepEqual(why(s,0),why(restored,0))
  assert.deepEqual(s.replay(),restored.replay())
})

// Isolated codec inputs. These deliberately lie outside the growth traces.
function probe(m,t,field) {
  const rows=plan(m,t,field),result=apply(m,field,rows),prior=digest('probe',field)
  const page=publish(m,t,prior,prior,denseLines(m.side,field,rows),result)
  assert.deepEqual(page.meta,header(m,t,prior,field,rows,result))
  assert.deepEqual(decode(page,m.side,field),rows)
  return page
}

test('irregular patch publication agrees with dense encoding in both directions',()=>{
  let seed=271828
  function random() {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed>>>24
  }
  for (let pass=0;pass<120;pass++) {
    const n=2**(2+pass%4),m=program(n,pass%3?'blocks':'mixed'),t=random()%m.drive.length
    const field=new Uint32Array(n*n).fill((random()%7)<<16)
    for (let k=0;k<2*n;k++) field[random()*n*n>>>8]=(random()%9<<16)|(random()%5)
    const expected=probe(m,t,field),prior=expected.meta.inputs_hash
    for (const reverse of [false,true]) {
      const p=computePatches(m,t,pack(n,field),reverse)
      assert.deepEqual(publish(m,t,prior,prior,patchLines(p),expected.meta),expected)
    }
  }
})

test('transposing alternating stripes changes mapping size and preserves every local decision',()=>{
  const n=512,m=program(n,'mixed')
  const sample=i=>i%2?1<<16:1
  const vertical=Uint32Array.from({length:n*n},(_,i)=>sample(i))
  const horizontal=Uint32Array.from({length:n*n},(_,i)=>sample(Math.floor(i/n)))
  const columns=probe(m,1,vertical),rows=probe(m,1,horizontal)
  assert.deepEqual(columns.words,rows.words)
  assert.deepEqual(columns.data,rows.data)
  assert.equal(columns.ids.byteLength+columns.lines.byteLength,n)
  assert.equal(rows.ids.byteLength+rows.lines.byteLength,3*n)
})

test('high diversity widens both lookup tables without truncating an ID',()=>{
  for (const [side,ID,Line] of [[16,Uint8Array,Uint8Array],[32,Uint16Array,Uint8Array],
    [256,Uint16Array,Uint8Array],[512,Uint32Array,Uint16Array]]) {
    const m=program(side,'mixed')
    const field=Uint32Array.from({length:side**2},(_,i)=>i)
    const page=probe(m,1,field)
    assert.equal(page.words.length,field.length)
    assert(page.ids instanceof ID)
    assert(page.lines instanceof Line)
    assert.equal(page.ids.at(-1),field.length-1)
    assert.equal(page.lines.at(-1),side-1)
  }
})

test('only the mixed control extends to 1024 sites per side',()=>{
  assert.throws(()=>program(1024,'blocks'))
  assert.throws(()=>program(1024,'modular'))
  assert.throws(()=>program(2048,'mixed'))
  assert.equal(program(1024,'mixed').side,1024)
})
