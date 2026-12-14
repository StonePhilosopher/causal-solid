import assert from 'node:assert/strict'
import test from 'node:test'
import { stateHash } from '../four-node/plane.mjs'
import { run as four } from '../four-node/ledger.mjs'
import { cases, grid, hilbert, placement, propose, replay, run, why } from './fixture.mjs'
import { apportion, transport } from './transport.mjs'

const active = result => result.events[0].transfers.filter(f=>f.requested>0)
const pool = (state,id) => Object.keys(state.sites[id].broth.packets).sort()
const order = ['CG','FG','GH','GK']
const reverse = text => [...text].reverse().join('')
function* permutations(list) {
  if (!list.length) yield []
  for (const x of list) for (const tail of permutations(list.filter(y=>x!==y))) yield [x,...tail]
}

test('symmetric donor grants one and records one unmet unit on every active edge',()=>{
  const r = run()
  const flows = active(r)
  assert.deepEqual(flows.map(f=>f.edge),order)
  assert.deepEqual(pool(r.state,'G'),[])
  for (const [i,f] of flows.entries()) {
    assert.deepEqual([f.requested,f.granted,f.shortfall],[2,1,1])
    assert.deepEqual(f.packet_ids,['G.'+(i+1)])
    assert.deepEqual(pool(r.state,f.to),f.packet_ids)
    assert.equal(f.available,4)
    assert.equal(f.total_requested,8)
  }
})

test('largest remainder wins before the intrinsic tie-break, labels come last',()=>{
  const r = run({scenario:'asymmetric'})
  const flows = active(r)
  assert.deepEqual(flows.map(f=>f.edge),order)
  assert.deepEqual(flows.map(f=>f.requested),[2,2,2,1])
  assert.deepEqual(flows.map(f=>f.base),[1,1,1,0])
  assert.deepEqual(flows.map(f=>f.remainder),[3,3,3,5])
  assert.deepEqual(flows.map(f=>f.granted),[2,1,1,1])
  assert.deepEqual(flows.map(f=>f.shortfall),[0,1,1,0])
  assert.deepEqual(flows.map(f=>f.packet_ids),[['G.1','G.2'],['G.3'],['G.4'],['G.5']])
  assert.deepEqual(pool(r.state,'K'),['G.5','K.1','K.2'])
})

test('a denied edge has influence evidence even when material ancestry is empty',()=>{
  const r = run({scenario:'denied'})
  const k = why(r,'K','broth')
  assert.equal(k.status,'known_absence')
  assert.deepEqual(k.material,[])
  const [influence] = k.influence
  assert.deepEqual([influence.requested,influence.granted,influence.shortfall],[1,0,1])
  assert.deepEqual(influence.allocation.competitors.map(c=>c.edge),['CG','FG','GH'])
  const incomplete = structuredClone(r)
  incomplete.events[0].transfers = incomplete.events[0].transfers.filter(f=>f.edge!=='GK')
  assert.equal(why(incomplete,'K','broth').status,'unavailable')
  assert.throws(()=>replay(incomplete.initial,incomplete.events))
})

test('donor growth constrains supply without entering a different packet’s lineage',()=>{
  const original = four()
  assert.equal(stateHash(original.state),'8912a85881e3941787c7df09c2e4c5c64c4b9a166aac08a7e6ab1759c4f3e8c5')
  const b = why(original,'B')
  assert.deepEqual(b.material.map(m=>m.packet),['A.3'])
  assert.deepEqual(b.material[0].path.filter(p=>p.kind==='growth').map(p=>p.site),['B'])
  assert.equal(b.influence[0].donor_dA,2)
  const r = run({scenario:'growth'})
  const c = why(r,'C','broth')
  assert.deepEqual(c.material,[{packet:'G.5',origin:1,path:[
    {event:0,kind:'initial_broth',site:'G'},
    {event:1,kind:'transport',from:'G',to:'C',amount:1},
  ]}])
  assert.deepEqual(why(r,'G').material.map(p=>p.packet),['G.1','G.2','G.3','G.4'])
  const [s] = c.influence
  assert.deepEqual([s.donor_before,s.donor_dA,s.donor_after,s.requested,s.granted],[8,4,4,2,1])
  const other = why(run({scenario:'unreacted'}),'C','broth')
  assert.equal(other.material.length,2)
  assert.equal(other.influence[0].donor_dA,0)
  assert.equal(other.influence[0].granted,2)
})

test('a simultaneous receiver and donor cannot re-spend incoming stock',()=>{
  const r = run({scenario:'relay'})
  const fromH = active(r).filter(f=>f.from==='H')
  assert.deepEqual(fromH.map(f=>[f.to,f.requested,f.granted]),[['D',2,2],['L',2,2]])
  assert.deepEqual(fromH.flatMap(f=>f.packet_ids),['H.1','H.2','H.3','H.4'])
  assert.deepEqual(pool(r.state,'H'),['G.6'])
})

test('all 24 edges are accountable, no overdraw, all packets and components conserved',()=>{
  for (const scenario of cases) {
    const r = run({scenario}), [e] = r.events
    assert.equal(e.transfers.length,24)
    assert.equal(new Set(e.transfers.map(f=>f.edge)).size,24)
    const available = id => pool(r.initial,id).length + e.checks[id].dB
    for (const f of e.transfers) {
      const [a,b] = f.edge
      const d = Math.abs(grid.indexOf(a)-grid.indexOf(b))
      assert(d===4 || (d===1 && grid.indexOf(b)%4!==0))
      assert.equal(f.requested,Math.floor(Math.abs(available(a)-available(b))/2))
      assert.equal(f.granted+f.shortfall,f.requested)
      assert(f.shortfall>=0)
      assert.equal(f.packet_ids.length,f.granted)
      if (f.granted) assert(available(f.from)>available(f.to))
    }
    for (const id of grid) {
      const outgoing = e.transfers.filter(f=>f.from===id)
      const total = key => outgoing.reduce((n,f)=>n+f[key],0)
      assert.equal(total('granted'),Math.min(total('requested'),available(id)))
      for (const phase of ['solid','broth']) assert.notEqual(why(r,id,phase).status,'unavailable')
    }
    const all = Object.values(r.state.sites).flatMap(s=>[...Object.keys(s.solid.packets),...Object.keys(s.broth.packets)])
    assert.deepEqual(all.sort(),[...grid].flatMap(id=>pool(r.initial,id)).sort())
    const n = all.length
    assert.deepEqual(e.balance.totals,{Ca:n,C:n,O:n*3,charge:0})
    assert.deepEqual(e.balance.residual,{Ca:0,C:0,O:0,charge:0})
    assert.deepEqual(e.E,e.balance.residual)
    assert.deepEqual(replay(r.initial,JSON.parse(JSON.stringify(r.events))),r.state)
  }
})

test('the eight square symmetries carry edge IDs, fields and shortfalls with the specimen',()=>{
  const layouts = [grid,reverse(grid),hilbert,reverse(hilbert)]
  // Independent world-to-specimen maps, read from low to high world y.
  const expected = [
    'ABCDEFGHIJKLMNOP','MIEANJFBOKGCPLHD','PONMLKJIHGFEDCBA','DHLPCGKOBFJNAEIM',
    'DCBAHGFELKJIPONM','PLHDOKGCNJFBMIEA','MNOPIJKLEFGHABCD','AEIMBFJNCGKODHLP',
  ]
  for (const scenario of cases) {
    const baseline = run({scenario})
    for (let pose=0;pose<8;pose++) {
      const fields = [...expected[pose]].map(id=>pool(baseline.state,id))
      for (const layout of layouts) for (const traversal of layouts) {
        const r = run({scenario,pose,layout,traversal})
        assert.deepEqual(r.events,baseline.events)
        assert.deepEqual(r.state.sites,baseline.state.sites)
        assert.equal(stateHash(r.state),stateHash(baseline.state))
        const world = placement(r.state.sites,pose).flat()
        assert.equal(world.join(''),expected[pose])
        assert.deepEqual(world.map(id=>pool(r.state,id)),fields)
        assert.deepEqual(why(r,'K','broth'),why(baseline,'K','broth'))
      }
    }
  }
})

test('every ordering of the four donor edges and of the four labels gives identical receipts',()=>{
  const edges = order.map(e=>[...e])
  const initial = {C:[],F:[],H:[],K:[],G:['G.1','G.2','G.3','G.4']}
  const expected = transport(initial,edges)
  for (const sequence of permutations(edges)) {
    for (const labels of permutations(initial.G)) {
      assert.deepEqual(transport({...initial,G:labels},sequence),expected)
    }
  }
  // Vary endpoints, interleave unrelated edges and exercise tied cutoffs too.
  for (const scenario of cases) {
    const {initial:start,events} = run({scenario})
    const stock = Object.fromEntries([...grid].map(id=>[id,pool(start,id)
      .filter(p=>!events[0].checks[id].packet_ids.includes(p)).reverse()]))
    for (const sequence of permutations(order)) {
      const rest = start.edges.filter(e=>!order.includes(e.join(''))).reverse()
      sequence.forEach((edge,i)=>rest.splice(5*i,0,[...edge]))
      assert.deepEqual(transport(stock,rest.map(([a,b])=>[b,a])),events[0].transfers)
    }
  }
})

test('small integer quotas meet the budget and exact largest-remainder ranking',()=>{
  // Independent residual test. No extra unit may go to a smaller remainder,
  // or to a later edge while an equal, earlier edge loses.
  for (let stock=0;stock<=10;stock++) for (let code=0;code<625;code++) {
    const requests = order.map((edge,i)=>({edge,requested:Math.floor(code/5**i)%5}))
    const total = requests.reduce((n,r)=>n+r.requested,0)
    const rows = apportion(stock,requests.reverse())
    assert.equal(rows.reduce((n,r)=>n+r.granted,0),Math.min(total,stock))
    if (total<=stock) {
      assert(rows.every(r=>r.granted===r.requested))
      continue
    }
    const residual = r=>stock*r.requested-total*r.granted
    for (const r of rows) {
      assert(Math.abs(residual(r))<total)
      if (residual(r)>=0) continue
      for (const s of rows) if (residual(s)>=0) {
        const diff = residual(r)+total-residual(s)
        assert(diff>0 || (diff===0 && r.edge<s.edge))
      }
    }
  }
  assert.throws(()=>apportion(3,[{edge:'CG',requested:1.5}]))
  assert.throws(()=>apportion(2,[{edge:'CG',requested:1},{edge:'CG',requested:2}]))
})

test('replay rejects tampered demand, labels, parents, versions and balances atomically',()=>{
  const r = run({scenario:'asymmetric'})
  const digest = stateHash(r.state)
  for (const change of [
    e=>e.transfers.find(f=>f.edge==='GK').shortfall++,
    e=>e.transfers.find(f=>f.edge==='FG').requested++,
    e=>e.transfers.find(f=>f.edge==='GH').granted++,
    e=>e.transfers.find(f=>f.edge==='CG').packet_ids.reverse(),
    e=>e.checks.G.broth_parent++, e=>e.allocation='other',
    e=>e.balance.totals.Ca++, e=>e.E.charge++, e=>e.outputs_hash='altered',
  ]) {
    const copy = structuredClone(r.events)
    change(copy[0])
    assert.throws(()=>replay(r.initial,copy))
  }
  const start = structuredClone(r.initial)
  start.edges.pop()
  assert.throws(()=>propose(start))
  assert.equal(stateHash(r.state),digest)
})
