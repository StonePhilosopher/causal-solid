// Reconstruct from committed applications and receipts. No evaluation of
// the gate, transport equation or allocation policy during a query.
import assert from 'node:assert/strict'
import { grid } from '../interior-donor/fixture.mjs'
import { quadrant } from '../coarse-fine/faces.mjs'
import { hash } from '../four-node/plane.mjs'
import { check } from './plane.mjs'

export function chain(state,pin,verify=check) {
  verify(state,pin)
  const events=[]
  let head=state.head
  for (let t=state.step;t>=0;t--) {
    const e=state.events[head]
    assert(e && e.step===t && hash(e)===head,'unavailable event')
    events.push(e)
    head=e.prior
  }
  return events.reverse()
}

const decision=(event,s)=>quadrant.includes(s)?event.decisions.Q ?? event.decisions[s]:null

// Either end can have created the gradient. Preserve both, even when a
// claim lost its allocation and there is no material to trace.
function supply(e,r,broth,prior,decision) {
  const {edge,from,to,requested,granted,shortfall,available,total_requested,base,remainder}=r
  const donor=decision(e,from),receiver=decision(e,to)
  const result={event:e.step,from,to,requested,granted,shortfall,
    donor_before:broth[from],donor_after:available,donor_dA:donor?.dA ?? 0,
    donor_reaction:donor?.reaction ?? 'none',donor_broth_parent:prior[from],
    receiver_before:broth[to],receiver_after:broth[to]+(receiver?.dB ?? 0),
    receiver_dA:receiver?.dA ?? 0,receiver_reaction:receiver?.reaction ?? 'none',
    receiver_broth_parent:prior[to]}
  if (total_requested>available) {
    const competitors=e.rows.filter(a=>a!==r && a.from===from && a.requested)
      .map(({edge,requested,granted,remainder})=>({edge,requested,granted,remainder}))
    result.allocation={edge,total_requested,available,base,remainder,competitors}
  }
  return result
}

function read(state,pin,at) {
  const events=chain(state,pin)
  return histories(events,at,state.model.transport,{
    reactive:quadrant,decision,
    initialOwner:site=>(quadrant.includes(site)?'Q':site)+'@0',
    nextOwner:(e,site,current)=>e.change==='keep'?current:(e.change==='merge'?'Q':site)+'@'+e.step,
  })
}

// The ledger describes motion and phase changes. The spatial representation
// supplies the decision and owner at each permanent address.
export function histories(events,at,transport,{reactive,decision,initialOwner,nextOwner}) {
  const sites={},packets={},prior={},claims=[],broth={...events[0].stock}
  for (const site of grid) {
    sites[site]={site,owner:initialOwner(site),checks:[],latest_encounter_event:null,
      material_origin_event:null,last_material_edit:0,surface_to_substrate:[0],
      transport_enabled:transport}
    prior[site]=0
    for (let i=1;i<=broth[site];i++) {
      const packet=site+'.'+i
      packets[packet]={packet,site,phase:'broth',origin:0,path:[{event:0,kind:'initial_broth',site}]}
    }
  }
  for (let t=1;t<=at;t++) {
    const e=events[t]
    for (const r of e.rows) if (r.requested) claims.push({row:r,info:supply(e,r,broth,prior,decision)})
    for (const site of reactive) {
      const q=sites[site],d=decision(e,site),ids=e.applications[site] ?? []
      assert.equal(ids.length,Math.abs(d.dA))
      q.checks.push({event:t,owner:q.owner,...d,packet_ids:ids})
      if (d.predicate_aligned) q.latest_encounter_event=t
      if (ids.length) {
        q.last_material_edit=prior[site]=t
        q.surface_to_substrate.unshift(t)
        broth[site]+=d.dB
        for (const id of ids) {
          const p=packets[id]
          assert(p.site===site && p.phase===(d.dA>0?'broth':'solid'))
          p.phase=d.dA>0?'solid':'broth'
          p.origin=t
          p.path.push({event:t,kind:d.reaction,site,delta:d.dA})
        }
      }
      q.owner=nextOwner(e,site,q.owner)
    }
    for (const {from,to,packet_ids,granted} of e.rows) {
      assert.equal(packet_ids.length,granted)
      if (!granted) continue
      broth[from]-=granted
      broth[to]+=granted
      prior[from]=prior[to]=t
      for (const id of packet_ids) {
        const p=packets[id]
        assert(p.phase==='broth' && p.site===from)
        p.path.push({event:t,kind:'transport',from,to,amount:granted})
        p.site=to
        p.origin=t
      }
    }
  }
  const sorted=Object.keys(packets).sort()
  for (const s of grid) for (const phase of ['solid','broth']) {
    const selected=new Set(sorted.filter(k=>packets[k].site===s && packets[k].phase===phase))
    const material=[...selected].map(k=>{
      const {packet,origin,path}=packets[k]
      return {packet,origin,path}
    })
    const influence=claims.filter(({row:r})=>r.packet_ids.some(k=>selected.has(k)) ||
      (phase==='broth' && !r.granted && r.to===s)).map(c=>c.info)
    sites[s][phase]={status:material.length?'present':'known_absence',material,influence}
    if (phase==='solid' && material.length) {
      sites[s].material_origin_event=Math.max(...material.map(m=>m.origin))
    }
  }
  return sites
}

export function inspect(state,pin,at=state.step) {
  assert(Number.isInteger(at) && at>=0 && at<=state.step,'unknown time')
  try {
    return read(state,pin,at)
  } catch {
    return Object.fromEntries([...grid].map(s=>[s,{status:'unavailable'}]))
  }
}

export function why(state,site,pin,at=state.step) {
  assert([...grid].includes(site),'unknown location')
  return inspect(state,pin,at)[site]
}
