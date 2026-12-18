import test from 'node:test'
import assert from 'node:assert/strict'
import { grid } from '../interior-donor/fixture.mjs'
import { apportion, transport as referenceFlow } from '../interior-donor/transport.mjs'
import { initial, advance as smallStep } from '../spatial-key/plane.mjs'
import { inspect } from '../spatial-key/why.mjs'
import { field, specimen } from '../spatial-key/cases.mjs'
import { profiles, schedule, bounds, sample, integral, target } from './keys.mjs'
import { advance, create, growth, reason } from './plane.mjs'
import { limit, offsets, transport } from './transport.mjs'
import { ledger, record, audit, replay } from './history.mjs'
import { validate } from './benchmark.mjs'

const title=id=>grid[Math.floor((id-1)/2)]+'.'+(1+(id-1)%2)
test('each macro schedule reduces to the reviewed 4 by 4 model including packet ownership',()=>{
  for (const profile of profiles) {
    const p=create(4,true),book=ledger(4)
    let small=initial(specimen([]))
    for (const key of schedule(profile,4,8)) {
      const pixels=sample(key,4)
      const teeth=field((x,y)=>({height:target(key,x,y,y*4+x,pixels),drive:key.drive}))
      small=smallStep(small,teeth)
      const e=small.events[small.head],answers=inspect(small,small.tip)
      const {work}=advance(p,key,true)
      record(book,p,key)
      audit(book,p)
      assert.equal(work.decisions,Object.keys(e.plan.work).length)
      assert.equal(work.live,e.cover.length)
      assert.equal(work.contacts,e.rows.length)
      const receipts=new Uint16Array(64)
      for (const row of e.rows) if (row.requested) {
        const i=grid.indexOf(row.from),j=grid.indexOf(row.to)
        receipts[4*i+offsets(4).indexOf(j-i)]=(row.requested<<8)|row.granted
      }
      assert.deepEqual(p.rows,receipts)
      const fluid={},solid={}
      for (let i=0;i<16;i++) {
        const s=grid[i],answer=answers[s].checks.at(-1)
        assert.equal(reason(p.outcome[i]),answer.reason)
        assert.equal(growth(p.outcome[i]),answer.dA)
        for (let id=book.fluid[i];id;id=book.link[id]) fluid[title(id)]=s
        for (let id=book.solid[i];id;id=book.link[id]) solid[title(id)]={site:s,born:book.born[id]}
      }
      assert.deepEqual(small.fluid,fluid)
      assert.deepEqual(small.solid,solid)
    }
  }
})

test('a separate packet-array simulation agrees through 32 mixed pulses across a 32 by 32 plane',()=>{
  const side=32,p=create(side,true),book=ledger(side)
  const tag=i=>String(i).padStart(5,'0')
  const sites=Array.from({length:p.n},(_,i)=>tag(i))
  const solid=sites.map(()=>[]),edges=[]
  const fluid=Object.fromEntries(sites.map((s,i)=>[s,[tag(2*i+1),tag(2*i+2)]]))
  const ids=head=>{
    const result=[]
    for (let id=head;id;id=book.link[id]) result.push(tag(id))
    return result
  }
  for (let i=0;i<p.n;i++) {
    if (i%side) edges.push([sites[i-1],sites[i]])
    if (i>=side) edges.push([sites[i-side],sites[i]])
  }
  for (const key of schedule('soak',side,32)) {
    const pixels=sample(key,side)
    for (const [i,s] of sites.entries()) {
      if (target(key,i%side,Math.floor(i/side),i,pixels)!==solid[i].length) continue
      if (key.drive>0) solid[i].push(...fluid[s].splice(0,key.drive))
      if (key.drive<0) fluid[s].push(...solid[i].splice(Math.max(0,solid[i].length+key.drive)))
    }
    const moves=referenceFlow(fluid,edges),expected=new Uint16Array(4*p.n)
    for (const m of moves) if (m.requested) {
      const d=offsets(side).indexOf(Number(m.to)-Number(m.from))
      expected[4*Number(m.from)+d]=m.requested*256+m.granted
      for (const id of m.packet_ids) {
        const source=fluid[m.from]
        assert(source.includes(id))
        source.splice(source.indexOf(id),1)
        fluid[m.to].push(id)
      }
    }
    advance(p,key,true)
    record(book,p,key)
    assert.deepEqual(p.rows,expected)
    for (const [i,s] of sites.entries()) {
      assert.deepEqual(ids(book.fluid[i]),fluid[s].sort())
      assert.deepEqual(ids(book.solid[i]),solid[i].toReversed())
    }
  }
})

test('each bound is exact for every aligned square, including a changing sampled field',()=>{
  const side=32
  for (const profile of profiles) for (const key of schedule(profile,side,4)) {
    const pixels=sample(key,side),prefix=integral(pixels,side)
    for (let w=1;w<=side;w*=2) for (let y=0;y<side;y+=w) for (let x=0;x<side;x+=w) {
      const values=[]
      for (let v=y;v<y+w;v++) for (let u=x;u<x+w;u++) {
        values.push(target(key,u,v,v*side+u,pixels))
      }
      assert.deepEqual(bounds(key,x,y,w,side,prefix),{lo:Math.min(...values),hi:Math.max(...values)})
    }
  }
})

test('four-way bounded integer allocator agrees with the BigInt reference',()=>{
  const residue=[],rows=new Uint16Array(4)
  for (let stock=0;stock<=12;stock++) {
    const radix=Math.floor(stock/2)+1
    for (let word=0;word<radix**4;word++) {
      const requests=[...'0123'].map((edge,d)=>{
        const requested=Math.floor(word/radix**d)%radix
        rows[d]=requested*257
        return {edge,requested}
      })
      const expected=apportion(stock,requests)
      const shortfall=limit(rows,0,stock,residue)
      assert.deepEqual(Array.from(rows,x=>x&255),expected.map(r=>r.granted))
      assert.equal(shortfall,expected.reduce((a,r)=>a+r.shortfall,0))
    }
  }
  rows.fill(65535)
  assert.equal(limit(rows,0,511,residue),509)
  assert.deepEqual(Array.from(rows,x=>x&255),[128,128,128,127])
})

test('a point at the four-quadrant crossing draws from every side',()=>{
  const p=create(64,true),keys=schedule('point',64,2)
  const first=advance(p,keys[0]).work
  assert.equal(first.decisions,1+3*6)
  assert.equal(first.changed,1)
  assert.equal(first.granted,4)
  const k=32*64+32
  assert.equal(p.broth[k],4)
  for (const offset of offsets(64)) assert.equal(p.broth[k+offset],1)
  const second=advance(p,keys[1]).work
  assert.equal(second.granted,3)
  assert.equal(second.denied,1)
  assert.equal(p.rows[4*k+3],256)
})

test('same reacted area can demand four checks or every site',()=>{
  const side=128
  const pulse=profile=>advance(create(side,true),schedule(profile,side,1)[0]).work
  const blocks=pulse('blocks'),checker=pulse('checker')
  assert.equal(blocks.changed,side**2/2)
  assert.equal(blocks.changed,checker.changed)
  assert.equal(blocks.decisions,4)
  assert.equal(blocks.contacts,2*side)
  assert.equal(checker.decisions,side**2)
  assert.equal(checker.contacts,2*side*(side-1))
  assert(checker.denied>0)
})

test('a straddling range can force maximum work for a uniform unchanged field',()=>{
  const p=create(64,true),[a,b]=schedule('straddle',64,2)
  advance(p,a)
  const w=advance(p,b).work
  assert.deepEqual([w.decisions,w.aligned,w.changed,w.granted,w.live],[4096,0,0,0,1])
})

test('all receipts, packet memberships and commitments agree under reversal on a connected plane',()=>{
  const side=32
  for (const profile of profiles) {
    const x=create(side,false),y=create(side,true),a=ledger(side),b=ledger(side)
    const entries=[]
    for (const key of schedule(profile,side,profile==='soak'?64:8)) {
      advance(x,key)
      advance(y,key,true)
      for (const k of ['outcome','rows','solid','broth']) assert.deepEqual(x[k],y[k])
      entries.push(record(a,x,key))
      record(b,y,key)
      assert.equal(a.tip,b.tip)
      audit(b,y)
    }
    const restored=replay(side,entries,b.tip)
    assert.deepEqual(restored.book,b)
    assert.equal(entries.reduce((sum,e)=>sum+e.outcome.byteLength+e.rows.byteLength,0),
      entries.length*9*side*side)
  }
})

test('old receipts, key parameters and identity swaps remain detectable',()=>{
  const p=create(16,true),book=ledger(16),entries=[]
  for (const key of schedule('point',16,4)) {
    advance(p,key)
    entries.push(record(book,p,key))
  }
  const before=book.tip
  for (const edit of [e=>e.key.u++,e=>e.outcome[0]^=32,e=>e.rows[0]^=256]) {
    const altered=structuredClone(entries)
    edit(altered[0])
    assert.throws(()=>replay(16,altered,before),/mismatch/)
  }
  assert.throws(()=>replay(16,entries.slice(0,-1),before),/wrong history/)
  const swapped=structuredClone(book)
  ;[swapped.fluid[0],swapped.fluid[1]]=[swapped.fluid[1],swapped.fluid[0]]
  audit(swapped,p) // same quantities, sorted and balanced
  const key=schedule('uniform',16,1)[0]
  advance(p,key)
  assert.notEqual(record(swapped,p,key).tip,record(book,p,key).tip)
})

test('invalid roots, unbounded allocations and receipt overflow fail explicitly',()=>{
  assert.throws(()=>schedule('band',31,8),/side/)
  assert.throws(()=>schedule('blocks',64,8,3),/tile/)
  assert.throws(()=>validate({profile:'soak',side:2048,steps:256}),/budget/)
  const p=create(4,false)
  p.broth[0]=1024
  assert.throws(()=>transport(p,null,false),/width/)
})
