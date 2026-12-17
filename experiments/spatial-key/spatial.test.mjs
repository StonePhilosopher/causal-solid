import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { hash } from '../four-node/plane.mjs'
import { grid, hilbert } from '../interior-donor/fixture.mjs'
import { areas, owner, prepare } from './plan.mjs'
import { advance, execute, initial, open, totals } from './plane.mjs'
import { inspect, why } from './why.mjs'
import { activity, cases, distance, field, focus, specimen, uniform } from './cases.mjs'
import { experiment } from './demo.mjs'

const head=s=>s.events[s.head]
const unavailable={status:'unavailable'}

test('the pre-reaction plan needs only the cover, time, commitment and incoming key',()=>{
  const input=initial(cases.point),key=distance()
  const {live,step,tip}=input
  const plan=prepare({live,step,tip},key)
  assert.deepEqual(plan,prepare(input,key))
  assert(Object.isFrozen(plan.work.K))
  assert.deepEqual(Object.keys(plan.splits),['R','SE'])
  assert.deepEqual(Object.keys(plan.work),['NW','NE','SW','K','L','O','P'])
  for (const name of ['NW','NE','SW']) {
    const n=plan.work[name]
    assert.equal(n.proof,'outside_range')
    assert(n.range.lo>0)
    assert.equal(n.broth,8)
  }
  assert.deepEqual([plan.work.K.range.lo,plan.work.K.range.hi],[0,0])
  assert.equal(plan.pre,tip)
  assert.equal(plan.key_hash,hash(key))
  assert.equal(plan.digest,'6f835fe8e356caaa0f977958d98c8c0ac321fe5f26458dd57288ce9a6a4cafe6')
  assert.deepEqual(totals({...input,live:plan.work}),totals(input))
  assert.deepEqual(Object.keys(input.live),['R'])
  assert.deepEqual(input.solid,{})
  const saved=JSON.parse(JSON.stringify(plan))
  assert.deepEqual(execute(input,key,saved),advance(input,key))
})

test('moving the focus to each intrinsic address moves exactly one fine quadrant',()=>{
  for (const s of grid) {
    const input=specimen([distance(s)])
    const {frames}=experiment(input)
    const e=frames[1].event
    const q=['NW','NE','SW','SE'].find(q=>areas[q].includes(s))
    assert.deepEqual(Object.keys(e.plan.splits),['R',q])
    assert.equal(Object.keys(e.decisions).length,7)
    assert.deepEqual(Object.keys(e.applications),[s])
    assert.deepEqual(e.applications[s],[s+'.1',s+'.2'])
    const samples=focus(s)
    for (const id of grid) assert.equal(frames[1].answers[id].checks[0].target,samples[id].height)
  }
})

test('on-demand equation bounds match direct samples without a stored 16-tooth field',()=>{
  const root=initial(cases.point)
  for (const s of grid) for (const offset of [0,1,3]) for (const drive of [-2,0,3]) {
    const equation=distance(s,offset,drive),samples=focus(s,offset,drive)
    const a=prepare(root,equation),b=prepare(root,samples)
    assert.deepEqual(a.splits,b.splits)
    assert.deepEqual(a.work,b.work)
    assert.notEqual(a.key_hash,b.key_hash)
    const singletons=Object.keys(a.work).filter(name=>areas[name].length===1)
    assert.equal(singletons.length,offset===0?4:0)
    const solved=advance(root,equation),sampled=advance(root,samples)
    assert.deepEqual(solved.live,sampled.live)
    assert.deepEqual(inspect(solved,solved.tip),inspect(sampled,sampled.tip))
  }
})

test('the original signed overlay and its flat zero test both select D G J M',()=>{
  const {event}=experiment(cases.diagonal).frames[1]
  assert.deepEqual(Object.keys(event.plan.splits),['R','NE','SW'])
  assert.equal(Object.keys(event.plan.work).length,10)
  assert.deepEqual(Object.keys(event.applications),[...'DGJM'])
  assert.equal(event.after.solid,8)

  // Subtract three from both operands to fit within the stock limit.
  // Build the actual row heights first, then apply the column heights.
  const rows=field((x,y)=>({height:0,drive:[9,7,5,3][y]-3}))
  const columns=field(x=>({height:[3,5,7,9][x]-3,drive:2}))
  const {answers,event:layered}=experiment(specimen([rows,columns],true,field(()=>8))).frames[2]
  for (const s of grid) {
    const check=answers[s].checks[1]
    assert.equal(check.target-check.surface,activity[s])
    assert.equal(check.key_fit,activity[s]===0)
  }
  assert.deepEqual(Object.keys(layered.applications),[...'DGJM'])
})

test('key refinement and later transport refinement answer different questions',()=>{
  const {frames}=experiment()
  const [start,a,b]=frames
  assert.deepEqual([start.event.cover.length,Object.keys(a.event.plan.work).length,a.event.cover.length],
    [1,7,13])
  assert.deepEqual(a.field.K,{solid:2,broth:4})
  assert.deepEqual(a.event.rows.filter(r=>r.granted).map(r=>[r.from,r.to,r.packet_ids]),
    [...'GJLO'].map(s=>[s,'K',[s+'.1']]))
  assert.deepEqual(a.event.after,{solid:2,broth:30,area:16,volume:16,Ca:32,C:32,O:96,charge:0})
  assert.deepEqual(b.event.plan.splits,{})
  assert.equal(Object.keys(b.event.plan.work).length,13)
  assert.equal(b.event.cover.length,7)
  assert.deepEqual(b.event.applications,{K:['G.1']})
  assert.deepEqual(b.answers.K.solid.material.find(m=>m.packet==='G.1').path.map(p=>p.kind),
    ['initial_broth','transport','growth'])
  assert.equal(b.answers.K.solid.influence[0].receiver_dA,2)
  assert(b.answers.O.broth.influence.some(r=>r.from==='K' && r.granted===0 && r.shortfall===1))
  const isolated=experiment({...cases.point,transport:false}).frames
  assert.deepEqual(isolated[1].event.plan.work,a.event.plan.work)
  assert.equal(isolated[1].event.cover.length,7)
  assert.equal(isolated[2].answers.K.checks[1].reason,'stock_exhausted')
})

test('the next key may request new detail but cannot erase an existing physical distinction',()=>{
  const {frames}=experiment(cases.moving)
  const end=frames.at(-1).event
  assert.deepEqual(Object.keys(end.plan.splits),['NW'])
  assert.equal(Object.keys(end.plan.work).length,16)
  assert.equal(end.plan.work.A.source,'NW')
  assert.equal(end.plan.work.K.source,'K')
  assert.deepEqual(end.applications,{A:['A.1']})
})

test('a uniform pulse, a quadrant pulse and a certified miss require 1, 4 and 1 regions',()=>{
  for (const [name,n,solid] of [['uniform',1,32],['quadrant',4,8],['miss',1,0]]) {
    const {state}=experiment(cases[name])
    assert.equal(Object.keys(head(state).decisions).length,n)
    assert.equal(totals(state).solid,solid)
  }
  const miss=experiment(cases.miss).frames[1]
  assert.equal(miss.event.plan.work.R.proof,'outside_range')
  assert.equal(miss.answers.K.checks[0].target,1)
  assert.equal(miss.answers.A.checks[0].target,9)
  assert.equal(miss.answers.K.checks[0].predicate_aligned,false)
})

test('a range containing the surface can still miss at every address',()=>{
  const alternate=field((x,y)=>({height:2*((x+y)%2),drive:1}))
  const {frames}=experiment(specimen([uniform(0,1),alternate]))
  const [pre,post]=frames.slice(1)
  assert.equal(pre.event.cover.length,1)
  assert.equal(post.event.plan.splits.R.surface,1)
  assert.equal(Object.keys(post.event.plan.work).length,16)
  assert.deepEqual(post.event.applications,{})
  assert.deepEqual(post.field,pre.field)
  for (const q of Object.values(post.answers)) {
    assert.equal(q.owner,'R@0')
    assert.equal(q.checks[1].reason,'predicate_mismatch')
  }
})

test('temporary checks with distinct outcomes leave the uniform surface whole',()=>{
  const {state,frames}=experiment(cases.quiet)
  assert.equal(Object.keys(head(state).decisions).length,7)
  assert.deepEqual(state.live,initial(cases.quiet).live)
  assert.deepEqual(head(state).applications,{})
  const {K,L}=frames[1].answers
  assert.equal(K.owner,'R@0')
  assert.equal(K.checks[0].region,'K')
  assert.equal(K.checks[0].reason,'drive_blocked')
  assert.equal(K.latest_encounter_event,1)
  assert.equal(L.checks[0].reason,'predicate_mismatch')
  assert.equal(L.latest_encounter_event,null)
  assert.equal(K.last_material_edit,0)
  assert.notEqual(state.tip,experiment(cases.miss).state.tip)
})

test('a drive difference can matter even when every packet ends up in the same phase',()=>{
  const clipped=experiment(cases.clipped).state,uniformRun=experiment(cases.uniform).state
  assert.deepEqual(clipped.live,uniformRun.live)
  assert.deepEqual(clipped.solid,uniformRun.solid)
  assert.notEqual(clipped.tip,uniformRun.tip)
  assert.equal(head(clipped).plan.splits.R.reason,'varying_drive')
  assert.equal(why(clipped,'K',clipped.tip).checks[0].reason,'stock_limited')
  assert.equal(why(clipped,'O',clipped.tip).checks[0].reason,'permitted')
})

test('the mean of the target field loses the one exact match',()=>{
  const key=focus()
  const mean=Object.values(key).reduce((sum,p)=>sum+p.height,0)/16
  assert.equal(mean,3)
  assert.deepEqual(cases.mean.keys[0],uniform(mean,2))
  assert.deepEqual(initial(cases.point),initial(cases.mean))
  assert.equal(experiment(cases.mean).frames[1].event.after.solid,0)
  assert.equal(experiment(cases.point).frames[1].event.after.solid,2)
})

test('a rehashed stale plan, wrong key or cover gap cannot authorize an update',()=>{
  const s=initial(cases.point),key=focus(),plan=prepare(s,key)
  assert.throws(()=>execute(s,focus('A'),plan),/incompatible plan/)
  assert.throws(()=>execute(advance(s,key),key,plan),/stale/)
  for (const mutate of [
    p=>{delete p.work.O},p=>{delete p.splits.R},p=>{p.work.K.broth++},
    p=>{p.work.NW.range.lo=0},p=>{p.work.K.source='SE'},
  ]) {
    const bad=structuredClone(plan)
    mutate(bad)
    delete bad.digest
    bad.digest=hash(bad)
    assert.throws(()=>execute(s,key,bad),/incompatible plan/)
  }
  const missing=focus()
  delete missing.K
  assert.throws(()=>prepare(s,missing),/cover/)
  assert.throws(()=>prepare(s,{[grid]:{height:0,drive:2}}),/cover/)
  assert.throws(()=>prepare(s,uniform(0,0.5)),/drive/)
  assert.throws(()=>prepare(s,uniform(-1,1)),/target/)
  assert.throws(()=>prepare(s,distance('Q')),/focus/)
  assert.throws(()=>prepare(s,distance('A',Number.MAX_SAFE_INTEGER)),/offset/)
  assert.throws(()=>prepare(s,{...distance(),kind:'squared-distance/v2'}),/equation/)
  assert.throws(()=>prepare(s,{...distance(),A:{height:0,drive:2}}),/equation/)
  assert.throws(()=>prepare({...s,live:{...s.live,K:s.live.R}},key),/overlap/)
})

test('original key, plan, decisions and prior links must all survive archival',()=>{
  const pin='9dadc302a6f1a8f832585a6cf00c5fe4dfd34274d7225ae3ffc93ef5cd2f3ef6'
  const bytes=readFileSync(new URL('specimen.json',import.meta.url)),saved=JSON.parse(bytes)
  const {state,frames}=experiment()
  assert.deepEqual(open(bytes,pin,{pose:5,order:hilbert}),state)
  for (const f of frames) assert.deepEqual(inspect(saved,pin,f.step),f.answers)
  for (const mutate of [
    e=>{e.key.focus='A'},e=>{delete e.plan.work.NW},e=>{e.decisions.K.dA=0},
    e=>{delete e.applications.K},e=>{e.rows.pop()},e=>{e.cover.pop()},
  ]) {
    const altered=structuredClone(saved)
    mutate(altered.events[head(altered).prior])
    assert.deepEqual(why(altered,'K',pin),unavailable)
    assert.throws(()=>open(JSON.stringify(altered),pin))
  }
  const prev=advance(initial(cases.point),distance())
  const partial=advance({...prev,events:{}},cases.point.keys[1])
  assert.equal(partial.tip,pin)
  assert.deepEqual(partial.live,state.live)
  assert.deepEqual(why(partial,'K',pin),unavailable)
  assert.throws(()=>open(JSON.stringify(partial),pin),/incomplete/)
  const restored={...partial,events:{...prev.events,...partial.events}}
  assert.deepEqual(inspect(restored,pin),frames.at(-1).answers)
})

test('pose, storage, traversal, key insertion order and contact reversal leave all plans intact',()=>{
  const orders=[grid,hilbert,...[grid,hilbert].map(s=>[...s].reverse().join(''))]
  for (const input of Object.values(cases)) {
    const {frames,state}=experiment(input)
    for (let pose=0;pose<8;pose++) for (const layout of orders) for (const order of orders) {
      for (const reverse of [false,true]) {
        let other=initial(input,{layout})
        assert.equal(other.tip,frames[0].tip)
        for (const [i,key] of input.keys.entries()) {
          const reordered=Object.hasOwn(key,'kind')?Object.fromEntries(Object.entries(key).reverse()):
            Object.fromEntries([...order].map(s=>[s,key[s]]))
          other=advance(other,reordered,{pose,order,reverse})
          assert.equal(other.tip,frames[i+1].tip)
        }
        assert.deepEqual(other,state)
      }
    }
  }
})

test('128 seeded four-pulse histories match independent decisions at every address',()=>{
  let seed=20261216
  const pick=n=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return Math.floor(seed*n/2**32)
  }
  for (let i=0;i<128;i++) {
    const stock=i%2?field(()=>pick(6)):field(()=>2)
    const key=distance(grid[pick(16)],0,1+pick(4))
    const drives=field(()=>({height:0,drive:pick(5)}))
    const reverse=field(()=>({height:pick(5),drive:-1-pick(4)}))
    const keys=[key,drives,uniform(2,-2),reverse]
    experiment(specimen(keys,i%8!==0,stock),{pose:pick(8),layout:hilbert,reverse:!!pick(2)})
  }
})
