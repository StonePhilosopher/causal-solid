import assert from 'node:assert/strict'
import { grid } from '../interior-donor/fixture.mjs'
import { chain, histories } from '../coupled/why.mjs'
import { areas, owner, targetAt } from './plan.mjs'
import { check } from './plane.mjs'

// The key was supplied at this step. Keep its exact local height even
// when the rejection for an entire range was evaluated just once.
function decision(e,s) {
  const region=owner(e.plan.work,s)
  return {...e.decisions[region],target:targetAt(e.key,s),
    region,proof:e.plan.work[region].proof}
}

function nextOwner(e,s,current) {
  const name=e.cover.find(n=>areas[n].includes(s))
  assert(name,'missing physical owner')
  return current?.startsWith(name+'@')?current:name+'@'+e.step
}

export function inspect(state,pin,at=state.step) {
  assert(Number.isInteger(at) && at>=0 && at<=state.step,'unknown time')
  try {
    const events=chain(state,pin,check)
    return histories(events,at,state.model.transport,{
      reactive:grid,decision,initialOwner:s=>nextOwner(events[0],s),nextOwner,
    })
  } catch {
    return Object.fromEntries([...grid].map(s=>[s,{status:'unavailable'}]))
  }
}

export function why(state,site,pin,at=state.step) {
  assert([...grid].includes(site),'unknown address')
  return inspect(state,pin,at)[site]
}
