import assert from 'node:assert/strict'
import { apply, brothHash, grid, immutable, initial, propose, stateHash } from './plane.mjs'

function finish(state,plan) {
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
export function replay(start,events,traversal=grid) {
  let state = start
  for (const recorded of events) {
    assert.equal(recorded.inputs_hash,stateHash(state),'pre-state hash')
    const {balance,outputs_hash,output_broth_hash,...plan} = recorded
    assert.deepEqual(plan,propose(state,traversal),'invalid decision, transfer, parent or version')
    const batch = finish(state,plan)
    assert.deepEqual(batch.event.balance,balance)
    assert.equal(batch.event.outputs_hash,outputs_hash,'post-state hash')
    assert.equal(batch.event.output_broth_hash,output_broth_hash,'broth hash')
    state = batch.state
  }
  return state
}

// A transport record links two different causes: where this packet came from
// and what the donor did to the surrounding stock before the transfer.
function tracePacket(start,events,packet) {
  let site = [...grid].find(id => Object.hasOwn(start.sites[id].broth.packets,packet))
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
      const donor = event.checks[flow.from]
      path.push({
        event:event.id,kind:'transport',from:flow.from,to:flow.to,amount:flow.amount,
        donor_before:donor.dissolved_before, donor_reaction:donor.reaction,
        donor_dA:donor.dA, donor_after:donor.dissolved_before+donor.dB,
        donor_broth_parent:donor.broth_parent,
      })
      site = flow.to
    }
  }
  return path
}

// Query a run or a verified replay. Never synthesize a negative answer from a gap.
export function why({initial:start,events,state},id) {
  assert(grid.includes(id) && id.length === 1,'unknown site')
  if (!start || !events || !state || events.length !== state.t) return {status:'unavailable'}
  const site = state.sites[id]
  const history = []
  for (let i=0; i<state.t; i++) {
    const event = events[i]
    if (event?.id !== i+1 || !event.checks?.[id] || !event.transfers) return {status:'unavailable'}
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
  const material = Object.keys(site.solid.packets).sort().map(packet => ({
    packet, origin:site.solid.packets[packet], path:tracePacket(start,events,packet),
  }))
  for (const {path,origin} of material) {
    const growth = path?.at(-1)
    if (growth?.kind !== 'growth' || growth.site !== id || growth.event !== origin) {
      return {status:'unavailable'}
    }
  }
  return {
    site:id, status:material.length ? 'present' : 'known_absence',
    latest_encounter_event:site.latest_encounter_event,
    material_origin_event:site.material_origin_event,
    last_material_edit:site.last_material_edit,
    latest_encounter:site.latest_encounter_event === null ? null : history[site.latest_encounter_event-1],
    surface_to_substrate:surface, material, history,
  }
}
