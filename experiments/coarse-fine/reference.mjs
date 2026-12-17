// Dense oracle. Keep all 16 patches and 24 unit edges. The original
// allocator is shared, but geometry, requests, packet application and the
// ancestry reader here are independent of the adaptive implementation.
import assert from 'node:assert/strict'
import { apply, components, patch } from '../four-node/plane.mjs'
import { why } from '../four-node/ledger.mjs'
import { grid } from '../interior-donor/fixture.mjs'
import { transport } from '../interior-donor/transport.mjs'
import { quadrant } from './faces.mjs'

export function permanent(stock) {
  const sites={},edges=[]
  for (const [i,id] of [...grid].entries()) {
    const packets={}
    for (let j=1;j<=stock[id];j++) packets[id+'.'+j]=0
    sites[id]=patch(i%4,Math.floor(i/4),packets)
    if (i%4) edges.push([grid[i-1],id])
    if (i>=4) edges.push([grid[i-4],id])
  }
  const initial={t:0,sites,edges,model:{formula:components}}
  return {initial,state:initial,events:[],regions:[{coarse:true,born:0}]}
}

export function advanceFine(flat) {
  const {sites,edges,t}=flat.state
  const checks={},stocks={}
  for (const id of grid) {
    const s=sites[id]
    stocks[id]=Object.keys(s.broth.packets)
    checks[id]={reaction:'none',packet_ids:[],dA:0,dB:0,dissolved_before:stocks[id].length,
      broth_parent:s.broth_event}
  }
  const event={id:t+1,checks,transfers:transport(stocks,edges),
    allocation:'largest-remainder-intrinsic-edge/v1',E:{Ca:0,C:0,O:0,charge:0}}
  flat.state=apply(flat.state,event).state
  flat.events.push(event)
  const counts=[...quadrant].map(s=>Object.keys(flat.state.sites[s].broth.packets).length)
  const was=flat.regions.at(-1),coarse=new Set(counts).size===1
  flat.regions.push(coarse===was.coarse?was:{coarse,born:t+1})
}

// Track when the fine counts first permit a merge or require a split.
// The dense solver never reads this annotation.
function ownerAt(flat,s,t) {
  if (!quadrant.includes(s)) return s+'@0'
  const {coarse,born}=flat.regions[t]
  return (coarse?'Q':s)+'@'+born
}

export function compare(flat,state,answers) {
  assert.equal(flat.state.t,state.step)
  if (state.step) {
    const batch=state.events[state.head],rows=batch.rows
    const expected=flat.events.at(-1).transfers.filter(r=>{
      if (!flat.regions.at(-2).coarse || ![...r.edge].every(s=>quadrant.includes(s))) return true
      assert.equal(r.requested,0,'hidden internal demand')
      return false
    })
    assert.deepEqual(rows,expected.map(r=>({...r,length:1})),'different unit-face receipts')
  }
  const locations={}
  assert.equal(!!state.live.Q,flat.regions.at(-1).coarse,'wrong coarsening decision')
  for (const s of grid) {
    const {status,material,influence}=why(flat,s,'broth')
    const {owner,history,...answer}=answers[s]
    assert.deepEqual(answer.material,material,'material at '+s)
    assert.deepEqual(answer.influence,influence,'influence at '+s)
    assert.equal(answer.status,status)
    const name=quadrant.includes(s) && state.live.Q?'Q':s
    const n=state.live[name]
    assert.equal(owner,name+'@'+n.born)
    assert.equal(owner,ownerAt(flat,s,state.step))
    assert.equal(n.broth,material.length*n.volume)
    for (const p of material) locations[p.packet]=s
    assert.equal(history.length,state.step)
    const activity=new Set()
    for (const {step,before,after,exchanges} of history) {
      assert.equal(before,ownerAt(flat,s,step-1))
      assert.equal(after,ownerAt(flat,s,step))
      const expected=flat.events[step-1].transfers.filter(r=>r.edge.includes(s) && r.requested)
        .map(({edge,from,to,requested,granted,shortfall,packet_ids})=>
          ({edge,from,to,requested,granted,shortfall,packet_ids}))
      assert.deepEqual(exchanges,expected)
      if (step===state.step) for (const r of expected) {
        if (r.granted===0) activity.add('prevented_transfer')
        else activity.add(r.from===s?'sent':'received')
      }
    }
    assert.deepEqual(answer.activity,activity.size?[...activity]:['known_inactivity'])
  }
  assert.deepEqual(state.locations,locations,'different packet owners')
}
