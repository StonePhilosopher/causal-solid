import assert from 'node:assert/strict'
import test from 'node:test'
import { apply, balance, check, grid, hilbert, initial, propose, stateHash, totals } from './plane.mjs'
import { replay, run, why } from './ledger.mjs'

// Independent hand calculation in intrinsic A B C D order, including t=0.
const expected = [
  ['0000','4000'], ['2000','0110'], ['2100','0010'],
  ['2110','0000'], ['2110','0000'], ['1110','1000'],
]
const base = run()
const amounts = state => ['solid','broth'].map(kind =>
  [...grid].map(id => Object.keys(state.sites[id][kind].packets).length).join(''))
const zero = {Ca:0,C:0,O:0,charge:0}

test('five batches reproduce all fields and conserve every component and packet', () => {
  for (let step=0; step<expected.length; step++) {
    const state = replay(base.initial,base.events.slice(0,step))
    assert.deepEqual(amounts(state),expected[step])
    assert.deepEqual(totals(state),{Ca:4,C:4,O:12,charge:0})
    if (step === 0) continue
    const event = base.events[step-1]
    assert.equal(event.id,step)
    assert.equal(event.step_order_id,'reaction-then-transport/v1')
    assert.equal(event.outputs_hash,stateHash(state))
    assert.deepEqual(event.balance.residual,zero)
    assert.deepEqual(event.E,zero)
    if (step<5) {
      assert.equal(event.outputs_hash,base.events[step].inputs_hash)
      assert.equal(event.output_broth_hash,base.events[step].input_broth_hash)
    }
  }
})

test('an exhausted broth is a failed key, even with zero predicate difference', () => {
  const d = why(base,'D')
  assert.equal(d.status,'known_absence')
  assert.equal(d.latest_encounter_event,4)
  assert.equal(d.material_origin_event,null)
  assert.equal(d.last_material_edit,0)
  assert.deepEqual(d.material,[])
  const failure = {
    difference:0, predicate_aligned:true, chemistry_compatible:true,
    inventory_sufficient:false, signed_drive:2, drive_permitted:'not_evaluated',
    key_fit:false, requested:0, reaction:'none', reason:'stock_exhausted', dA:0, dB:0,
  }
  for (const [key,value] of Object.entries(failure)) assert.equal(d.latest_encounter[key],value,key)
  assert.equal(d.history[4].reason,'predicate_mismatch')
  assert.equal(d.history[4].key_fit,false)
  assert.notEqual(base.events[3].inputs_hash,base.events[3].outputs_hash)
  assert.deepEqual(why({...base,events:base.events.slice(1)},'D'),{status:'unavailable'})
})

test('chemistry and drive independently constrain a stocked, aligned key', () => {
  const {sites,model} = structuredClone(base.initial)
  sites.A.broth.species = 'other'
  const incompatible = check(sites.A,0,model)
  assert.equal(incompatible.predicate_aligned,true)
  assert.equal(incompatible.inventory_sufficient,true)
  assert.equal(incompatible.reason,'chemistry_incompatible')
  assert.equal(incompatible.key_fit,false)
  model.signed_drive[0] = 0
  const blocked = check(base.initial.sites.A,0,model)
  assert.equal(blocked.drive_permitted,false)
  assert.equal(blocked.reason,'drive_blocked')
  assert.equal(blocked.key_fit,false)
  const noDeposit = check(base.initial.sites.A,4,model)
  assert.equal(noDeposit.reason,'stock_exhausted')
  assert.equal(noDeposit.key_fit,false)
})

test('why(B) traces the surviving packet and the separate constraint on its supply', () => {
  const b = why(base,'B')
  assert.equal(b.material_origin_event,2)
  assert.deepEqual(b.surface_to_substrate,[2,0])
  assert.equal(b.latest_encounter.broth_parent,1)
  assert.equal(b.latest_encounter.surface_parent,0)
  assert.equal(b.latest_encounter.input_broth_hash,base.events[0].output_broth_hash)
  for (const id of 'BC') {
    const encounter = why(base,id).latest_encounter
    assert.equal(encounter.inventory_sufficient,true)
    assert.equal(encounter.key_fit,true)
    assert.equal(encounter.requested,2)
    assert.equal(encounter.shortfall,1)
    assert.equal(encounter.dA,1)
    assert.equal(encounter.reason,'stock_limited')
  }
  assert.deepEqual(b.material,[{packet:'A.3', origin:2, path:[
    {event:0,kind:'initial_broth',site:'A'},
    {event:1,kind:'transport',from:'A',to:'B',amount:1},
    {event:2,kind:'growth',site:'B',delta:1},
  ]}])
  assert.deepEqual(b.influence,[{
    event:1,from:'A',to:'B',donor_before:4,donor_reaction:'growth',
    donor_dA:2,donor_after:2,donor_broth_parent:0,requested:1,granted:1,shortfall:0,
  }])
  assert.equal(why(base,'C').material[0].packet,'A.4')
  assert.deepEqual(base.events[0].checks.A.packet_ids,['A.1','A.2'])
})

test('missing packet history cannot stand in for a verified path', () => {
  const copy = structuredClone(base)
  copy.events[0].transfers.shift()
  assert.equal(why(copy,'B').status,'unavailable')
  assert.throws(()=>replay(copy.initial,copy.events))
  const missingDonor = structuredClone(base)
  delete missingDonor.events[0].checks.A
  assert.equal(why(missingDonor,'B').status,'unavailable')
})

test('dissolution edits the surface while preserving the surviving origin', () => {
  const a = why(base,'A')
  assert.equal(a.latest_encounter_event,5)
  assert.equal(a.material_origin_event,1)
  assert.equal(a.last_material_edit,5)
  assert.deepEqual(a.surface_to_substrate,[5,1,0])
  assert.equal(a.latest_encounter.previous_encounter,1)
  assert.equal(a.latest_encounter.dissolved_before,0)
  assert.equal(a.latest_encounter.reaction,'dissolution')
  assert.deepEqual(a.latest_encounter.packet_ids,['A.2'])
  assert.equal(a.material[0].packet,'A.1')
  assert.deepEqual(base.state.sites.A.broth.packets,{'A.2':5})
})

test('suppressing growth, blocking transport and bypassing the predicate isolate different causes', () => {
  for (const [control,expected] of [
    ['normal',[2,1,1]], ['suppress-first-A',[4,2,2]], ['no-transport',[2,0,0]],
  ]) {
    const [first,second] = run({control}).events
    const a = first.checks.A, b = second.checks.B
    const flux = first.transfers.find(f=>f.from==='A' && f.to==='B')?.amount ?? 0
    assert.deepEqual([a.dissolved_before+a.dB,flux,b.dA],expected)
    assert.equal(b.predicate_aligned,true)
    assert.equal(b.key_fit,control !== 'no-transport')
    if (!flux) assert.equal(b.reason,'stock_exhausted')
  }
  const [first,second] = run({control:'bypass-predicate'}).events
  assert.equal(first.checks.D.reason,'stock_exhausted')
  assert.deepEqual([...grid].map(id => second.checks[id].dA),[0,1,1,0])
  assert.equal(second.checks.C.predicate_aligned,false)
  assert.equal(second.checks.C.predicate_bypassed,true)
  assert.equal(second.checks.C.key_fit,false)
})

test('physical topology includes A–B even though they are opposite ends of the Hilbert walk', () => {
  const state = initial({layout:hilbert})
  assert.equal(Object.keys(state.sites).join(''),'ACDB')
  assert.deepEqual(state.edges.map(e=>e.join('')),['AB','AC','BD','CD'])
  const plan = propose(state,hilbert)
  assert.deepEqual(plan.transfers.map(f=>[f.from,f.to,f.amount]),[['A','B',1],['A','C',1]])
  const changed = structuredClone(state)
  changed.edges.shift()
  assert.throws(()=>propose(changed))
})

test('replay, both unit translations, different storage and every evaluation order agree', () => {
  function* orders(rest) {
    if (!rest) yield ''
    for (const id of rest) for (const suffix of orders(rest.replace(id,''))) yield id+suffix
  }
  for (const traversal of orders(grid)) {
    const result = run({layout:hilbert,traversal})
    assert.deepEqual(result.events,base.events)
    assert.deepEqual(result.state,base.state)
  }
  for (const world of [[1,0],[0,1]]) assert.deepEqual(run({world}),base)
  const inputs = JSON.parse(JSON.stringify(base))
  const state = replay(inputs.initial,inputs.events,'BDCA')
  for (const id of grid) assert.deepEqual(why({...inputs,state},id),why(base,id))
})

test('canonical state binds every causal input and ignores permutations of unordered data', () => {
  const original = stateHash(base.initial)
  const copy = structuredClone(base.initial)
  copy.edges.reverse().forEach(e => e.reverse())
  const packets = copy.sites.A.broth.packets
  copy.sites.A.broth.packets = Object.fromEntries(Object.entries(packets).reverse())
  assert.equal(stateHash(copy),original)
  assert.deepEqual(propose(copy,'DCBA'),propose(base.initial))
  for (const mutate of [
    s=>s.sites.A.solid.phase='changed', s=>s.sites.B.u++,
    s=>s.sites.C.transform='tilt', s=>s.sites.D.width++,
    s=>s.sites.A.broth.species='changed', s=>s.sites.A.broth.volume++,
    s=>delete s.sites.A.broth.packets['A.1'], s=>s.sites.B.latest_encounter_event=4,
    s=>s.sites.B.material_origin_event=2, s=>s.edges.pop(),
    s=>s.model.boundary_conditions='open', s=>s.model.rule_version++,
    s=>s.model.step_order_id='other', s=>s.model.address_version='other',
    s=>s.model.root_id='other', s=>s.model.transport='other', s=>s.model.mixing='other',
    s=>s.model.formula.O++, s=>s.model.signed_drive.reverse(), s=>s.t++,
  ]) {
    const changed = structuredClone(base.initial)
    mutate(changed)
    assert.notEqual(stateHash(changed),original,String(mutate))
  }
})

test('a mixed donor assigns labels deterministically in intrinsic destination order', () => {
  const state = structuredClone(initial({control:'suppress-first-A'}))
  state.sites.A.broth.packets = {'C.2':0,'A.1':0,'C.1':0,'A.2':0}
  state.edges.reverse()
  const plan = propose(state,'DCBA')
  assert.deepEqual(plan.transfers.map(f=>[f.to,f.packet_ids]),[
    ['B',['A.1','A.2']],['C',['C.1','C.2']],
  ])
  assert.deepEqual(amounts(apply(state,plan).state),['0000','0220'])
})

test('corrupt replay, unbalanced exchange and double-spending fail without a partial edit', () => {
  const saved = JSON.stringify(base)
  assert.throws(()=>{base.events[0].checks.A.dA=0},TypeError)
  for (const mutate of [
    e=>e[1].parent=0, e=>e[1].checks.B.broth_parent=0,
    e=>e[2].step_order_id='other', e=>e[0].transfers[0].to='D',
    e=>e[3].checks.D.key_fit=true, e=>e[2].inputs_hash='bad',
    e=>e[4].outputs_hash='bad', e=>e[4].output_broth_hash='bad',
    e=>e[2].balance.totals.O++, e=>e.splice(1,1),
  ]) {
    const events = structuredClone(base.events)
    mutate(events)
    assert.throws(()=>replay(base.initial,events),String(mutate))
  }
  for (const k of Object.keys(zero)) {
    assert.throws(()=>balance(base.initial,base.state,{...zero,[k]:1}),/imbalance/)
  }
  const plan = propose(base.initial)
  plan.transfers[1].packet_ids = plan.transfers[0].packet_ids
  assert.throws(()=>apply(base.initial,plan),/invalid packet/)
  assert.equal(JSON.stringify(base),saved)
})
