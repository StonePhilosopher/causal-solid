import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { hash } from '../four-node/plane.mjs'
import { grid, hilbert, run as dense } from '../interior-donor/fixture.mjs'
import { cases } from './cases.mjs'
import { contacts, quadrant } from './faces.mjs'
import { advance, concentration, initial, open, totals } from './plane.mjs'
import { inspect, why } from './why.mjs'
import { duration, experiment } from './demo.mjs'

const row=(s,key)=>s.events[s.head].rows.find(r=>r.edge===key)
const amounts=state=>[...quadrant].map(s=>concentration(state.live,s))
const unavailable={status:'unavailable'}

test('one length-two face becomes two distinct unit requests with the correct donors',()=>{
  const start=initial(cases.pair),s=advance(start)
  assert.equal(Object.keys(start.live).length,13)
  assert.equal(start.live.Q.broth,8)
  assert.equal(start.live.K,undefined)
  const rows=s.events[s.head].rows
  assert.equal(rows.length,20)
  const face=rows.filter(r=>['GK','HL'].includes(r.edge))
  assert.equal(face.reduce((n,r)=>n+r.length,0),2)
  assert.deepEqual(rows.filter(r=>r.requested),face)
  assert.deepEqual(face.map(r=>[r.from,r.to,r.requested,r.granted,r.shortfall,r.packet_ids]),
    [['K','G',1,1,0,['K.1']],['L','H',1,1,0,['L.1']]])
  assert.deepEqual(amounts(s),[1,1,2,2])
  assert.equal(Object.keys(s.live).length,16)
  assert.deepEqual(totals(s),{area:16,volume:16,solid:0,broth:18,Ca:18,C:18,O:54,charge:0})
})

test('equal concentration across unequal volumes is quiet, even with different totals',()=>{
  const start=initial(cases.level),s=advance(start)
  assert.equal(start.live.G.broth,2)
  assert.equal(start.live.Q.broth,8)
  assert(s.events[s.head].rows.every(r=>r.requested===0))
  assert.deepEqual(s.live,start.live)
  assert.deepEqual(s.locations,start.locations)
  assert.notEqual(s.tip,start.tip)
})

test('opposing flows cancel in the parent total and still force a split',()=>{
  const {state}=experiment(cases.opposed)
  assert.equal(state.locations['K.1'],'G')
  assert.equal(state.locations['H.4'],'L')
  assert.deepEqual(amounts(state),[1,3,2,2])
  assert.equal(amounts(state).reduce((a,b)=>a+b),8)
  assert.equal(state.events[state.head].change,'split')
})

test('denial at K and inactivity at L share one live node with no material at either',()=>{
  const {state}=experiment(cases.denied)
  const {K,L}=inspect(state,state.tip)
  for (const q of [K,L]) {
    assert.equal(q.owner,'Q@0')
    assert.deepEqual(q.material,[])
    assert.equal(q.status,'known_absence')
  }
  assert.deepEqual(K.activity,['prevented_transfer'])
  assert.deepEqual(L.activity,['known_inactivity'])
  assert.deepEqual(L.influence,[])
  const [claim]=K.influence
  assert.deepEqual([claim.requested,claim.granted,claim.shortfall],[1,0,1])
  assert.deepEqual(claim.allocation.competitors.map(r=>r.edge),['CG','FG','GH'])
  const previous=dense({scenario:'denied'}).events[0].transfers
  assert.deepEqual(previous.find(r=>r.edge==='GK'),withoutLength(row(state,'GK')))
})

function withoutLength({length,...r}) {
  assert.equal(length,1)
  return r
}

function rehash({model,step,head,live,locations}) {
  return hash({model,step,head,live,locations})
}

test('one address can send and receive, stay coarse and spend the arrivals only next step',()=>{
  const start=initial(cases.relay),one=advance(start),two=advance(one)
  assert.deepEqual(one.live.Q,start.live.Q)
  assert.deepEqual(row(one,'GK').packet_ids,['G.7','G.8'])
  assert.deepEqual(row(one,'JK').packet_ids,['K.1','K.2'])
  assert.deepEqual(row(two,'GK').packet_ids,['G.7','G.8'])
  const k=why(two,'K',two.tip,1)
  assert.equal(k.owner,'Q@0')
  assert.deepEqual(k.material.map(m=>m.packet),['G.7','G.8','K.3','K.4'])
  const g=why(two,'G',two.tip).material.find(m=>m.packet==='G.7')
  assert.deepEqual(g.path.map(p=>p.site ?? p.to),['G','K','G'])
})

test('an ownership swap preserves every quantity but changes the next packet selection',()=>{
  const one=advance(initial(cases.relay))
  const forged=structuredClone(one)
  assert.equal(one.locations['G.7'],'K')
  assert.equal(one.locations['L.1'],'L')
  forged.locations['G.7']='L'
  forged.locations['L.1']='K'
  forged.tip=rehash(forged)
  assert.deepEqual(totals(one),totals(forged))
  assert.notEqual(one.tip,forged.tip)
  assert.deepEqual(why(forged,'K',one.tip),unavailable)
  assert.throws(()=>open(JSON.stringify(forged),forged.tip),/replay disagrees/)

  // Deliberately bypass archive verification to measure the wrong prediction.
  const correct=advance(one),wrong=advance(forged)
  const numerical=s=>s.events[s.head].rows.map(({packet_ids,...r})=>r)
  assert.deepEqual(correct.live,wrong.live)
  assert.deepEqual(numerical(correct),numerical(wrong))
  assert.deepEqual(row(correct,'GK').packet_ids,['G.7','G.8'])
  assert.deepEqual(row(wrong,'GK').packet_ids,['G.8','K.3'])
})

test('a saved split and reunion preserves both hops, old ownership and a denied claim',()=>{
  const pin='cac5a20a23877c5ca0432bd9650b19bd8a4c37c9681f3e605efadf9ccc4ff6bb'
  const bytes=readFileSync(new URL('specimen.json',import.meta.url))
  const saved=JSON.parse(bytes)
  const {frames,state}=experiment(cases.reunion,2)
  assert.deepEqual(open(bytes,pin,{pose:6,order:hilbert}),state)
  assert.deepEqual(frames.map(f=>f.answers.K.owner),['Q@0','K@1','Q@2'])
  assert.deepEqual(frames.map(f=>f.rows.length),[0,20,24])
  const j=why(saved,'J',pin)
  assert.deepEqual(j.material.map(m=>m.packet),['G.8'])
  assert.deepEqual(j.material[0].path.map(p=>p.site ?? p.to),['G','K','J'])
  assert.deepEqual(j.influence.map(r=>[r.from,r.to,r.granted]),[['G','K',2],['F','J',0],['K','J',1]])
  assert.deepEqual(why(saved,'J',pin,1).material,[])
  assert.deepEqual(why(saved,'K',pin,1).material.map(p=>p.packet),['G.7','G.8'])
  assert.equal(why(saved,'K',pin).status,'known_absence')
  assert.equal(why(saved,'L',pin).activity.includes('prevented_transfer'),true)
})

test('two perpendicular faces draw on K once, without borrowing from its siblings',()=>{
  const stock={...cases.relay,G:0}
  const {state}=experiment(stock)
  assert.deepEqual(row(state,'GK').packet_ids,['K.1','K.2'])
  assert.deepEqual(row(state,'JK').packet_ids,['K.3','K.4'])
  assert.deepEqual(amounts(state),[0,4,4,4])
})

test('rotations, reflections, leaf layouts and traversal orders preserve every batch',()=>{
  const orders=[grid,hilbert,...[grid,hilbert].map(s=>[...s].reverse().join(''))]
  for (const [name,stock] of Object.entries(cases)) {
    const {frames,state}=experiment(stock,duration(name))
    for (let pose=0;pose<8;pose++) for (const layout of orders) for (const order of orders) {
      for (const reverse of [false,true]) {
        let s=initial(stock,{layout})
        assert.equal(s.tip,frames[0].tip)
        for (const f of frames.slice(1)) {
          s=advance(s,{pose,order,reverse})
          assert.equal(s.tip,f.tip)
        }
        assert.deepEqual(s,state)
      }
    }
  }
})

test('mixed-resolution and dense contacts agree except the four internal zeroes',()=>{
  const start=initial(cases.pair),end=advance(start)
  const edges=s=>contacts(s.live).map(r=>r.edge).sort()
  const inside=edges(end).filter(e=>!edges(start).includes(e))
  assert.deepEqual(inside,['KL','KO','LP','OP'])
  for (const s of [start,end]) {
    const list=edges(s)
    assert.equal(new Set(list).size,list.length)
    for (const [a,b] of list) {
      const i=grid.indexOf(a),j=grid.indexOf(b)
      assert.equal(Math.abs(i%4-j%4)+Math.abs(Math.floor(i/4)-Math.floor(j/4)),1)
    }
  }
  assert.throws(()=>initial({...cases.pair,O:0}),/uniform/)
  assert.throws(()=>contacts({...start.live,K:end.live.K}),/cover/)
  assert.throws(()=>contacts(start.live,{order:'BAD'}),/traversal/)
  assert.throws(()=>contacts(start.live,{pose:8}))
  const wrong=structuredClone(start)
  wrong.locations['K.1']='L'
  assert.throws(()=>totals(wrong),/packet count/)
})

test('detaching old batches permits transport, while history waits for the archive',()=>{
  const one=advance(initial(cases.reunion)),full=advance(one)
  const partial=advance({...one,events:{}})
  assert.equal(full.tip,partial.tip)
  assert.deepEqual(full.locations,partial.locations)
  assert.deepEqual(why(partial,'J',full.tip),unavailable)
  assert.throws(()=>open(JSON.stringify(partial),full.tip),/incomplete/)
  const restored={...partial,events:{...one.events,...partial.events}}
  assert.deepEqual(inspect(restored,full.tip),inspect(full,full.tip))
})

test('omitted refusal, double face, stale tip and forged packet evidence fail closed',()=>{
  const saved=advance(initial(cases.denied))
  for (const damage of [
    e=>{e.rows=e.rows.filter(r=>r.edge!=='GK')},
    e=>e.rows.push(e.rows[0]),
    e=>{e.rows.find(r=>r.edge==='GK').shortfall=0},
    e=>{e.rows.find(r=>r.edge==='GK').granted=1},
    e=>{e.rows.find(r=>r.edge==='CG').packet_ids=['G.2']},
    e=>{e.rows[0].length=2},
    e=>{e.change='split'},
  ]) {
    const s=structuredClone(saved),e=s.events[s.head]
    damage(e)
    assert.deepEqual(why(s,'K',saved.tip),unavailable)
    delete s.events[s.head]
    s.head=hash(e)
    s.events[s.head]=e
    s.tip=rehash(s)
    assert.notEqual(s.tip,saved.tip)
    assert.deepEqual(why(s,'K',saved.tip),unavailable)
    assert.throws(()=>open(JSON.stringify(s),s.tip),/replay disagrees/)
  }
  assert.deepEqual(why(saved,'K',undefined),unavailable)
  assert.throws(()=>why(saved,'Q',saved.tip),/unknown address/)
})

test('128 seeded four-step fields match all 16 permanently fine histories at every step',()=>{
  let seed=20261216
  const pick=n=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return Math.floor(seed*n/2**32)
  }
  function shuffle() {
    const a=[...grid]
    for (let i=a.length-1;i>0;i--) {
      const j=pick(i+1)
      ;[a[i],a[j]]=[a[j],a[i]]
    }
    return a.join('')
  }
  for (let i=0;i<128;i++) {
    const q=pick(9)
    const stock=Object.fromEntries([...grid].map(s=>[s,quadrant.includes(s)?q:pick(9)]))
    experiment(stock,4,{layout:shuffle(),order:shuffle(),pose:pick(8),reverse:!!pick(2)})
  }
})
