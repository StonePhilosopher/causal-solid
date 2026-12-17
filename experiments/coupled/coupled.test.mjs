import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { hash } from '../four-node/plane.mjs'
import { grid, hilbert } from '../interior-donor/fixture.mjs'
import { planTransport } from '../coarse-fine/plane.mjs'
import { quadrant } from '../coarse-fine/faces.mjs'
import { cases } from './cases.mjs'
import { initial, advance, open, totals } from './plane.mjs'
import { inspect, why } from './why.mjs'
import { experiment } from './demo.mjs'

const unavailable={status:'unavailable'}
const event=s=>s.events[s.head]
const vector=(f,key)=>[...quadrant].map(s=>f.field[s][key])
const rehash=({model,step,live,fluid,solid,head})=>hash({model,step,live,fluid,solid,head})

test('one uniform pulse creates two requests that did not exist before reaction',()=>{
  const start=initial()
  const early=planTransport({live:start.live,locations:start.fluid})
  assert(early.every(r=>!r.requested))
  const first=advance(start),e=event(first)
  assert.deepEqual(Object.keys(e.decisions),['Q'])
  assert.equal(e.decisions.Q.dA,2)
  assert.equal(e.reacted.solid,8)
  assert.equal(e.rows.length,20)
  assert.deepEqual(e.rows.filter(r=>r.requested).map(r=>[r.from,r.to,r.packet_ids]),
    [['G','K',['G.1']],['H','L',['H.1']]])
  assert.equal(first.fluid['G.1'],'K')
  assert.equal(first.solid['G.1'],undefined)
  assert.equal(e.change,'split')
  assert.equal(event(advance(first)).rows.length,24)
})

test('both phases constrain coarsening, and exhaustion is a failed key',()=>{
  const {frames}=experiment()
  assert.deepEqual(frames.map(f=>vector(f,'solid')),[[0,0,0,0],[2,2,2,2],[3,3,2,2]])
  assert.deepEqual(frames.map(f=>vector(f,'broth')),[[2,2,2,2],[1,1,0,0],[0,0,0,0]])
  assert.deepEqual(frames.map(f=>f.coarse),[true,false,false])
  for (const [t,f] of frames.entries()) {
    const solid=[0,8,10][t]
    assert.deepEqual(f.totals,{area:16,volume:16,solid,broth:22-solid,Ca:22,C:22,O:66,charge:0})
    if (t) assert.deepEqual(f.event.reacted,f.totals)
  }
  for (const site of 'OP') {
    const q=frames[2].answers[site],last=q.checks.at(-1)
    assert.equal(last.predicate_aligned,true)
    assert.equal(last.inventory_sufficient,false)
    assert.equal(last.drive_permitted,'not_evaluated')
    assert.equal(last.key_fit,false)
    assert.equal(last.reason,'stock_exhausted')
    assert.equal(last.reaction,'none')
    assert.equal(q.latest_encounter_event,2)
    assert.equal(q.material_origin_event,1)
    assert.equal(q.last_material_edit,1)
    assert.deepEqual(q.surface_to_substrate,[1,0])
  }
})

test('the saved specimen distinguishes receiver influence from packet descent',()=>{
  const pin='b3f2840366d2baccd76b0a226c5df6783e3c16a88195f2b0ded37caade2b72e2'
  const bytes=readFileSync(new URL('specimen.json',import.meta.url)),s=JSON.parse(bytes)
  const {state,frames}=experiment()
  assert.deepEqual(open(bytes,pin,{pose:2,reverse:true}),state)
  for (const f of frames) assert.deepEqual(inspect(s,pin,f.step),f.answers)
  for (const [from,to] of ['GK','HL']) {
    const q=why(s,to,pin),id=from+'.1'
    assert.deepEqual(q.surface_to_substrate,[2,1,0])
    assert.equal(q.material_origin_event,2)
    assert.deepEqual(q.solid.material.find(m=>m.packet===id).path,[
      {event:0,kind:'initial_broth',site:from},
      {event:1,kind:'transport',from,to,amount:1},
      {event:2,kind:'growth',site:to,delta:1},
    ])
    const [r]=q.solid.influence
    assert.deepEqual([r.donor_before,r.donor_after,r.receiver_before,r.receiver_after],[2,2,2,0])
    assert.equal(r.receiver_reaction,'growth')
    assert.deepEqual(q.checks[0].packet_ids,[to+'.1',to+'.2'])
    assert.deepEqual(q.checks[1].packet_ids,[id])
  }
})

test('remove either prerequisite and the second pulse fails for different reasons',()=>{
  const blocked=experiment(cases.noFirst).frames
  assert(blocked.every(f=>f.coarse))
  assert(blocked[1].event.rows.every(r=>!r.requested))
  assert.equal(blocked[1].event.decisions.Q.reason,'drive_blocked')
  assert.equal(blocked[2].event.decisions.Q.reason,'predicate_mismatch')
  assert.equal(blocked[2].totals.solid,0)
  const isolated=experiment(cases.noTransport).frames
  assert.deepEqual(isolated[1].event.rows,[])
  assert.equal(isolated[2].event.decisions.Q.reason,'stock_exhausted')
  assert.equal(isolated[2].totals.solid,8)
  assert(isolated.every(f=>f.coarse && !f.answers.K.transport_enabled))
  const single=experiment(cases.oneDonor).frames.at(-1)
  assert.deepEqual(vector(single,'solid'),[3,2,2,2])
  assert.deepEqual(single.event.applications,{K:['G.1']})
})

test('dissolve the newest layer, expose the old one, regrow the same packet',()=>{
  const {frames}=experiment(cases.cycle)
  const k=frames[3].answers.K
  assert.equal(k.material_origin_event,1)
  assert.equal(k.last_material_edit,3)
  assert.equal(k.broth.material[0].packet,'G.1')
  assert.deepEqual(frames[2].field,frames[4].field)
  assert.notEqual(frames[2].tip,frames[4].tip)
  assert.deepEqual(frames[4].answers.K.solid.material.find(p=>p.packet==='G.1').path.map(p=>p.kind),
    ['initial_broth','transport','growth','dissolution','growth'])
})

test('reunited Q dissolves once, then released material can cross in that same step',()=>{
  const {frames}=experiment(cases.reunion)
  assert.deepEqual(frames.map(f=>f.answers.K.owner),['Q@0','K@1','Q@2','K@3'])
  assert.deepEqual(frames.slice(1).map(f=>f.event.change),['split','merge','split'])
  assert.deepEqual(Object.keys(frames[3].event.decisions),['Q'])
  assert.deepEqual(frames[3].event.applications.L,['L.2','L.1'])
  const p=frames[3].answers.H.broth.material.find(m=>m.packet==='L.1')
  assert.deepEqual(p.path.map(m=>[m.event,m.kind]),
    [[0,'initial_broth'],[1,'growth'],[3,'dissolution'],[3,'transport']])
})

test('all six controls can advance without old events, then recover both phase histories',()=>{
  for (const input of Object.values(cases)) {
    let s=initial(input)
    for (const pulse of input.pulses) {
      const complete=advance(s)
      const detached=advance({...s,events:{}},{order:hilbert,pose:6})
      assert.equal(complete.tip,detached.tip)
      assert.deepEqual(complete.live,detached.live)
      assert.deepEqual(complete.solid,detached.solid)
      assert.deepEqual(complete.fluid,detached.fluid)
      assert.deepEqual(why(detached,'K',complete.tip),unavailable)
      assert.throws(()=>open(JSON.stringify(detached),complete.tip),/incomplete/)
      const joined={...detached,events:{...s.events,...detached.events}}
      assert.deepEqual(inspect(joined,complete.tip),inspect(complete,complete.tip))
      s=complete
    }
  }
})

test('layer age can change the next packet even when membership and counts agree',()=>{
  const s=advance(advance(initial(cases.cycle))),wrong=structuredClone(s)
  wrong.solid['G.1'].born=1
  wrong.solid['K.2'].born=2
  wrong.tip=rehash(wrong)
  assert.deepEqual(totals(wrong),totals(s))
  assert.notEqual(wrong.tip,s.tip)
  assert.deepEqual(why(wrong,'K',s.tip),unavailable)
  assert.throws(()=>open(JSON.stringify(wrong),wrong.tip),/replay disagrees/)
  // Deliberately skip verification to expose the incorrect prediction.
  const good=advance(s),bad=advance(wrong)
  assert.deepEqual(good.live,bad.live)
  assert.deepEqual(event(good).applications.K,['G.1'])
  assert.deepEqual(event(bad).applications.K,['K.2'])
})

test('different evaluation, storage, contact orders and square symmetries preserve every step',()=>{
  const orders=[grid,hilbert,...[grid,hilbert].map(s=>[...s].reverse().join(''))]
  for (const input of Object.values(cases)) {
    const {state,frames}=experiment(input)
    for (let pose=0;pose<8;pose++) for (const order of orders) for (const layout of orders) {
      for (const reverse of [false,true]) {
        let other=initial(input,{layout})
        assert.equal(other.tip,frames[0].tip)
        for (const frame of frames.slice(1)) {
          other=advance(other,{order,pose,reverse})
          assert.equal(other.tip,frame.tip)
        }
        assert.deepEqual(other,state)
      }
    }
  }
})

test('missing or altered gates, applications and face receipts never imply inactivity',()=>{
  const saved=advance(advance(initial()))
  for (const corrupt of [
    e=>{delete e.decisions.O},
    e=>{e.applications.K=['K.1']},
    e=>{e.rows.pop()},
    e=>{e.decisions.P.key_fit=true},
    e=>{e.reacted.broth++},
    e=>{e.change='merge'},
    e=>{e.pre='wrong input'},
  ]) {
    const s=structuredClone(saved),e=event(s)
    corrupt(e)
    assert.deepEqual(why(s,'O',saved.tip),unavailable)
    delete s.events[s.head]
    s.head=hash(e)
    s.events[s.head]=e
    s.tip=rehash(s)
    assert.deepEqual(why(s,'K',saved.tip),unavailable)
    assert.throws(()=>open(JSON.stringify(s),s.tip),/replay disagrees/)
  }
  const altered=structuredClone(saved)
  altered.events[event(altered).prior].rows.find(r=>r.edge==='GK').packet_ids=['G.2']
  assert.deepEqual(why(altered,'K',saved.tip),unavailable)
  assert.throws(()=>open(JSON.stringify(altered),saved.tip))
  assert.deepEqual(why(saved,'K',undefined),unavailable)
  assert.throws(()=>why(saved,'Q',saved.tip),/unknown location/)
  assert.throws(()=>why(saved,'K',saved.tip,3),/unknown time/)
})

test('boundaries of the fixture, stock-limited pulses and reaction order are explicit',()=>{
  const {stock}=cases.coupled
  assert.throws(()=>initial({...cases.coupled,stock:{...stock,O:0}}),/uniform/)
  assert.throws(()=>advance(initial(),{order:'KLOP'}),/invalid traversal/)
  const partial=experiment({stock,transport:true,pulses:[{height:0,drive:5}]})
  assert.equal(event(partial.state).decisions.Q.reason,'stock_limited')
  assert.equal(event(partial.state).decisions.Q.dA,2)
  assert.throws(()=>advance(partial.state),/no pulse scheduled/)
  assert.equal(partial.state.model.rules.step_order_id,'reaction-then-transport/v1')
  const wrong=structuredClone(partial.state)
  wrong.model.rules.step_order_id='transport-first'
  assert.throws(()=>open(JSON.stringify(wrong),wrong.tip))
})

test('128 seeded fields with signed pulses match 16 permanent cells in both phases',()=>{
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
    const q=pick(9),drive=1+pick(8)
    const stock=Object.fromEntries([...grid].map(s=>[s,quadrant.includes(s)?q:pick(9)]))
    const layer=Math.min(q,drive)
    const pulses=[{height:0,drive},{height:layer,drive:1+pick(4)},
      {height:layer+pick(3),drive:-1-pick(5)},{height:pick(6),drive:pick(9)-4}]
    experiment({stock,pulses,transport:i%8!==0},
      {layout:shuffle(),order:shuffle(),pose:pick(8),reverse:!!pick(2)})
  }
})
