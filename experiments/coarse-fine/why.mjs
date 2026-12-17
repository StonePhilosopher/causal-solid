// Read authenticated evidence only. This small ledger uses one linked
// batch per step, so loss of a required batch invalidates the whole answer.
import assert from 'node:assert/strict'
import { hash } from '../four-node/plane.mjs'
import { grid } from '../interior-donor/fixture.mjs'
import { quadrant } from './faces.mjs'
import { check } from './plane.mjs'

function chain(state,pin) {
  check(state,pin)
  let head=state.head
  const events=[]
  for (let step=state.step;step>=0;step--) {
    const event=state.events[head]
    assert(event && event.step===step && hash(event)===head,'missing or damaged batch')
    events.push(event)
    head=event.prior
  }
  return events.reverse()
}

function supply({step,rows},row,prior) {
  const {edge,from,to,available,requested,granted,shortfall,total_requested,base,remainder}=row
  const result={event:step,from,to,donor_before:available,donor_after:available,
    donor_reaction:'none',donor_dA:0,donor_broth_parent:prior,requested,granted,shortfall}
  if (total_requested>available) {
    const competitors=rows.filter(r=>r!==row && r.from===from && r.requested>0)
      .map(({edge,requested,remainder,granted})=>({edge,requested,remainder,granted}))
    result.allocation={edge,total_requested,available,base,remainder,competitors}
  }
  return result
}

function read(events,site,at,locations) {
  let owner=quadrant.includes(site)?'Q@0':site+'@0'
  const history=[],influence=[],prior={}
  const material=Object.keys(locations).filter(p=>locations[p]===site).sort().map(packet=>({
    packet,origin:0,path:[{event:0,kind:'initial_broth',site:packet[0]}],
  }))
  for (let step=1;step<=at;step++) {
    const event=events[step],before=owner
    if (quadrant.includes(site) && event.change!=='keep') {
      owner=(event.change==='merge'?'Q':site)+'@'+step
    }
    const exchanges=[]
    for (const row of event.rows) {
      if (!row.requested) continue
      const {edge,from,to,requested,granted,shortfall,packet_ids}=row
      if (from===site || to===site) exchanges.push({edge,from,to,requested,granted,shortfall,packet_ids})
      const selected=material.filter(m=>packet_ids.includes(m.packet))
      for (const m of selected) {
        const last=m.path.at(-1)
        assert.equal(last.to ?? last.site,from,'broken packet path')
        m.path.push({event:step,kind:'transport',from,to,amount:granted})
        m.origin=step
      }
      if (selected.length || (to===site && !granted)) {
        influence.push(supply(event,row,prior[from] ?? 0))
      }
    }
    // All claims within a batch read the same prior broth events.
    for (const r of event.rows) if (r.granted) prior[r.from]=prior[r.to]=step
    history.push({step,before,after:owner,exchanges})
  }
  for (const m of material) {
    const last=m.path.at(-1)
    assert.equal(last.to ?? last.site,site,'wrong packet destination')
  }
  const last=history.at(-1)?.exchanges ?? []
  const activity=new Set(last.map(r=>r.granted?(r.to===site?'received':'sent'):'prevented_transfer'))
  if (!activity.size) activity.add('known_inactivity')
  return {site,owner,status:material.length?'present':'known_absence',material,
    influence,activity:[...activity],history}
}

export function inspect(state,pin,at=state.step,sites=grid) {
  assert(Number.isInteger(at) && at>=0 && at<=state.step,'unknown step')
  assert([...sites].every(s=>grid.includes(s)),'unknown address')
  try {
    const events=chain(state,pin),locations={...state.locations}
    // Undo only the moves later than the requested instant. An arrival
    // cannot move a second time in its own batch.
    for (let t=state.step;t>at;t--) for (const r of events[t].rows) {
      for (const id of r.packet_ids) locations[id]=r.from
    }
    return Object.fromEntries([...sites].map(s=>[s,read(events,s,at,locations)]))
  } catch {
    return Object.fromEntries([...sites].map(s=>[s,{status:'unavailable'}]))
  }
}

export function why(state,site,pin,at=state.step) {
  assert([...grid].includes(site),'unknown address')
  return inspect(state,pin,at,site)[site]
}
