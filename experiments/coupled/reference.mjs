// Always-fine control. Use the original packet application, 24-edge
// transport and lineage reader. Decide by selecting explicit phase packets.
import assert from 'node:assert/strict'
import { apply } from '../four-node/plane.mjs'
import { why } from '../four-node/ledger.mjs'
import { grid } from '../interior-donor/fixture.mjs'
import { transport } from '../interior-donor/transport.mjs'
import { quadrant } from '../coarse-fine/faces.mjs'
import { permanent } from '../coarse-fine/reference.mjs'
import { height } from './plane.mjs'
import { concentration } from '../coarse-fine/plane.mjs'

export { permanent }

export function choose(cell,site,pulse,reactive=quadrant.includes(site)) {
  const solid=cell.solid.packets,fluid=cell.broth.packets
  const surface=Object.keys(solid).length,broth=Object.keys(fluid).length
  const {height:target,drive}=pulse
  const aligned=reactive && target===surface
  const source=drive<0?Object.keys(solid):Object.keys(fluid)
  if (drive<0) source.sort((a,b)=>solid[b]-solid[a] || (a<b?1:-1))
  else source.sort()
  const selected=aligned?source.slice(0,Math.abs(drive)):[]
  let reason='permitted'
  if (!aligned) reason='predicate_mismatch'
  else if (!source.length) reason='stock_exhausted'
  else if (!drive) reason='drive_blocked'
  else if (selected.length!==Math.abs(drive)) reason='stock_limited'
  const dA=selected.length && drive<0?-selected.length:selected.length
  const check={surface,broth,target,drive,predicate_aligned:aligned,
    inventory_sufficient:source.length>0,drive_permitted:aligned && source.length?!!drive:'not_evaluated',
    key_fit:!!selected.length,dA,dB:dA===0?0:-dA,reaction:dA<0?'dissolution':dA?'growth':'none',
    reason,packet_ids:selected,dissolved_before:broth,broth_parent:cell.broth_event,
    surface_parent:cell.last_material_edit}
  const reacted=Object.keys(fluid).filter(id=>!selected.includes(id))
  if (dA<0) reacted.push(...selected)
  return {check,reacted}
}

export function advanceFine(flat,input) {
  const {sites,t,edges}=flat.state
  const checks={},stock={}
  for (const s of grid) {
    const {check,reacted}=choose(sites[s],s,input.pulses[t])
    checks[s]=check
    stock[s]=reacted
  }
  const transfers=input.transport?transport(stock,edges):[]
  const event={id:t+1,checks,transfers,allocation:input.transport?'largest-remainder':null,
    E:{Ca:0,C:0,O:0,charge:0}}
  flat.state=apply(flat.state,event).state
  flat.events.push(event)
  const pairs=[...quadrant].map(s=>{
    const cell=flat.state.sites[s]
    return [cell.solid,cell.broth].map(p=>Object.keys(p.packets).length).join('/')
  })
  const coarse=new Set(pairs).size===1,prev=flat.regions.at(-1)
  flat.regions.push(prev.coarse===coarse?prev:{coarse,born:t+1})
}

const owner=(flat,s,t)=>{
  const {born,coarse}=flat.regions[t]
  return quadrant.includes(s)?(coarse?'Q':s)+'@'+born:s+'@0'
}

function expectedCheck(flat,s,i) {
  const {surface_parent,broth_parent,dissolved_before,...fields}=flat.events[i].checks[s]
  return {event:i+1,owner:owner(flat,s,i),...fields}
}

export function expectedSupply(flat,flow) {
  const c=flat.events[flow.event-1].checks[flow.to]
  return {...flow,receiver_before:c.dissolved_before,receiver_after:c.dissolved_before+c.dB,
    receiver_dA:c.dA,receiver_reaction:c.reaction,receiver_broth_parent:c.broth_parent}
}

export function compare(flat,state,answers) {
  assert.equal(flat.state.t,state.step)
  assert.equal(!!state.live.Q,flat.regions.at(-1).coarse)
  if (state.step) {
    const rows=flat.events.at(-1).transfers.filter(r=>{
      if (!flat.regions.at(-2).coarse || ![...r.edge].every(s=>quadrant.includes(s))) return true
      assert.equal(r.requested,0,'internal flux hidden by Q')
      return false
    })
    assert.deepEqual(state.events[state.head].rows,rows.map(r=>({...r,length:1})))
  }
  const fluid={},solid={}
  for (const s of grid) {
    const q=answers[s],cell=flat.state.sites[s]
    assert.equal(q.owner,owner(flat,s,state.step))
    assert.equal(q.transport_enabled,state.model.transport)
    assert.deepEqual(q.checks,quadrant.includes(s)?flat.events.map((_,i)=>expectedCheck(flat,s,i)):[])
    for (const phase of ['solid','broth']) {
      const a=why(flat,s,phase)
      assert.notEqual(a.status,'unavailable')
      const influence=a.influence.map(r=>expectedSupply(flat,r))
      assert.deepEqual(q[phase],{status:a.status,material:a.material,influence},s+' '+phase)
      for (const field of ['latest_encounter_event','material_origin_event','last_material_edit',
        'surface_to_substrate']) assert.deepEqual(q[field],a[field])
    }
    assert.equal(height(state.live,s),Object.keys(cell.solid.packets).length)
    assert.equal(concentration(state.live,s),Object.keys(cell.broth.packets).length)
    for (const [id,born] of Object.entries(cell.solid.packets)) solid[id]={site:s,born}
    for (const id of Object.keys(cell.broth.packets)) fluid[id]=s
  }
  assert.deepEqual(state.solid,solid)
  assert.deepEqual(state.fluid,fluid)
}
