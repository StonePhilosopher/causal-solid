import assert from 'node:assert/strict'
import { apply, brothHash, grid, immutable, initial, propose, stateHash } from './plane.mjs'

export function finish(state,plan) {
  const candidate = apply(state,plan)
  const event = immutable({
    ...plan, balance:candidate.balance,
    outputs_hash:stateHash(candidate.state), output_broth_hash:brothHash(candidate.state),
  })
  return {state:candidate.state,event}
}

export function run({traversal, ...options}={}) {
  const start = initial(options)
  const events = []
  let state = start
  while (state.t < start.model.signed_drive.length) {
    const batch = finish(state,propose(state,traversal ?? options.layout))
    events.push(batch.event)
    state = batch.state
  }
  return immutable({initial:start,events,state})
}

// Replay the recorded moves, checking the decisions against the rules and each
// reconstructed state against its commitment. A bad batch never reaches the caller.
export function replay(start,events,traversal=grid,planner=propose) {
  let state = start
  for (const recorded of events) {
    assert.equal(recorded.inputs_hash,stateHash(state),'pre-state hash')
    const {balance,outputs_hash,output_broth_hash,...plan} = recorded
    assert.deepEqual(plan,planner(state,traversal),'invalid decision, transfer, parent or version')
    const batch = finish(state,plan)
    assert.deepEqual(batch.event.balance,balance)
    assert.equal(batch.event.outputs_hash,outputs_hash,'post-state hash')
    assert.equal(batch.event.output_broth_hash,output_broth_hash,'broth hash')
    state = batch.state
  }
  return state
}

// Only moves and reactions of this specific packet belong in its material path.
function tracePacket(start,events,packet) {
  let site = Object.keys(start.sites).find(id => Object.hasOwn(start.sites[id].broth.packets,packet))
  if (!site) return null
  const path = [{event:0,kind:'initial_broth',site}]
  for (const event of events) {
    const local = event.checks[site]
    if (!local?.packet_ids) return null
    if (local.packet_ids.includes(packet)) {
      path.push({event:event.id,kind:local.reaction,site,delta:local.dA})
    }
    for (const flow of event.transfers) {
      if (!flow.packet_ids) return null
      if (!flow.packet_ids.includes(packet)) continue
      if (flow.from !== site) return null
      path.push({
        event:event.id,kind:'transport',from:flow.from,to:flow.to,amount:flow.granted ?? flow.amount,
      })
      site = flow.to
    }
  }
  return path
}

// Supply constraints are shared by all packets on an edge. Keep evidence of a
// refused delivery even when there is no incoming packet to trace.
function supply(event,flow) {
  const donor = event.checks[flow.from]
  const granted = flow.granted ?? flow.amount
  const result = {
    event:event.id, from:flow.from, to:flow.to,
    donor_before:donor.dissolved_before, donor_reaction:donor.reaction,
    donor_dA:donor.dA, donor_after:donor.dissolved_before+donor.dB,
    donor_broth_parent:donor.broth_parent,
    requested:flow.requested ?? granted, granted, shortfall:flow.shortfall ?? 0,
  }
  if (flow.total_requested > flow.available) {
    result.allocation = {
      edge:flow.edge, total_requested:flow.total_requested, available:flow.available,
      base:flow.base, remainder:flow.remainder,
      competitors:event.transfers.filter(f=>f.from===flow.from && f!==flow && f.requested>0)
        .map(({edge,requested,remainder,granted})=>({edge,requested,remainder,granted})),
    }
  }
  return result
}

// Query a run or a verified replay. Never synthesize a negative answer from a gap.
export function why({initial:start,events,state},id,phase='solid') {
  assert(phase==='solid' || phase==='broth','unknown phase')
  if (!start || !events || !state || events.length !== state.t) return {status:'unavailable'}
  assert(Object.hasOwn(state.sites,id),'unknown site')
  const site = state.sites[id]
  const history = []
  for (let i=0; i<state.t; i++) {
    const event = events[i]
    if (event?.id !== i+1 || !event.checks?.[id] || !event.transfers) return {status:'unavailable'}
    // An omitted zero-grant row cannot be detected by tracing received packets.
    if (event.allocation) {
      const covered = new Set(event.transfers.map(f=>f.edge))
      if (covered.size !== start.edges.length ||
          start.edges.some(([a,b])=>!covered.has([a,b].sort().join('')))) return {status:'unavailable'}
    }
    const {checks,transfers,balance,...header} = event
    history.push({...header, ...checks[id]})
  }
  const surface = []
  let edit = site.last_material_edit
  while (edit > 0) {
    surface.push(edit)
    const parent = history[edit-1]?.surface_parent
    if (!Number.isInteger(parent) || parent < 0 || parent >= edit) return {status:'unavailable'}
    edit = parent
  }
  surface.push(0)
  const material = Object.keys(site[phase].packets).sort().map(packet => ({
    packet, origin:site[phase].packets[packet], path:tracePacket(start,events,packet),
  }))
  for (const {path,origin} of material) {
    const last = path?.at(-1)
    if (!last || (last.kind==='growth') !== (phase==='solid') ||
        (last.site ?? last.to) !== id || last.event !== origin) {
      return {status:'unavailable'}
    }
  }
  const selected = new Set(material.map(m=>m.packet))
  const influence = []
  for (const event of events) for (const flow of event.transfers) {
    const denied = phase==='broth' && flow.to===id && flow.requested>0 && flow.granted===0
    if (!flow.packet_ids?.some(p=>selected.has(p)) && !denied) continue
    if (!event.checks[flow.from]) return {status:'unavailable'}
    influence.push(supply(event,flow))
  }
  return {
    site:id, phase, status:material.length ? 'present' : 'known_absence',
    latest_encounter_event:site.latest_encounter_event,
    material_origin_event:site.material_origin_event,
    last_material_edit:site.last_material_edit,
    latest_encounter:site.latest_encounter_event === null ? null : history[site.latest_encounter_event-1],
    surface_to_substrate:surface, material, influence, history,
  }
}
