// One packet, no change of transport law. Event numbers are one-based.
import { pathToFileURL } from 'node:url'
import { grid, hash, immutable, initial, propose, stateHash } from '../four-node/plane.mjs'
import { finish, replay, why } from '../four-node/ledger.mjs'
import assert from 'node:assert/strict'

export function specimen(firstGrowth, traversal=grid) {
  const start = structuredClone(initial({control:firstGrowth ? 'normal' : 'suppress-first-A'}))
  start.sites.A.broth.packets = {'A.1':0}
  start.model.signed_drive = [1,0,0,0,-1,0,0,0,1]
  immutable(start)
  const events = []
  let state = start
  while (state.t < start.model.signed_drive.length) {
    const batch = finish(state,propose(state,traversal))
    events.push(batch.event)
    state = batch.state
  }
  return immutable({initial:start,events,state})
}

export function at(run,step) {
  assert(Number.isInteger(step) && step >= 0 && step <= run.events.length)
  const events = run.events.slice(0,step)
  return immutable({initial:run.initial,events,state:replay(run.initial,events)})
}

// This projection tests physical equality independently of the full replay
// commitment. It cannot serve as a merge key or an integrity check.
export function physicalHash({sites}) {
  return hash([...grid].map(id=>{
    const {u,v,length,width,transform,solid,broth} = sites[id]
    return {u,v,length,width,transform,phase:solid.phase,species:broth.species,volume:broth.volume,
      deposited:Object.keys(solid.packets).sort(),dissolved:Object.keys(broth.packets).sort()}
  }))
}

export function inspect(run) {
  const solid = why(run,'A'), fluid = why(run,'A','broth')
  if ([solid,fluid].some(q=>q.status==='unavailable')) return {status:'unavailable'}
  const edits = solid.surface_to_substrate
  const packet = (solid.material[0] ?? fluid.material[0])
  const path = packet.path.map(p=>p.kind)
  const status = solid.material.length
    ? (path.includes('dissolution') ? 'regrown' : 'first_growth')
    : (edits.length>1 ? 'erased' : 'never_grown')
  return {status,packet:packet.packet,path,edits,origin:solid.material_origin_event,
    physical:physicalHash(run.state),commitment:stateHash(run.state)}
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  for (const firstGrowth of [false,true]) {
    const run = specimen(firstGrowth)
    for (const step of [5,9]) console.log({step,...inspect(at(run,step))})
  }
}
