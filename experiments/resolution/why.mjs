import assert from 'node:assert/strict'
import { grid, hash } from '../four-node/plane.mjs'
import { checkFrontier } from './plane.mjs'

// A live name and birth step identify a lifetime. A site identifies a
// location throughout the run. Cross each merge via that site's own edge.
function trace(state,site,at) {
  let name=state.live.P ? 'P' : site
  let {born,head}=state.live[name]
  let limit=state.step
  const route=[], encounters=[]
  for (;;) {
    const e=state.events[head]
    assert(e && hash(e)===head,'missing or changed record')
    assert(Number.isSafeInteger(e.step) && e.step<=limit && e.step>=born)
    const {kind}=e.command
    if (e.step<=at) {
      route.push({step:e.step,node:name+'@'+born,kind})
      if (e.receipts) {
        const {key_fit,reason,delta}=e.receipts[name]
        encounters.push({step:e.step,kind,key_fit,reason,delta:delta/(name==='P'?4:1)})
      }
    }
    if (kind==='initial') {
      assert(name==='P' && born===0 && e.step===0)
      break
    }
    if (kind==='merge') {
      assert(name==='P' && born===e.step)
      name=site
    } else if (kind==='split') {
      assert(name===site && born===e.step)
      name='P'
    } else {
      assert(e.receipts[name] && e.from[name].born===born)
    }
    const parent=e.from[name]
    born=parent.born
    head=parent.head
    limit=e.step-1
  }
  return {route,encounters}
}

function interpret(site,encounters) {
  const path=[{event:0,kind:'initial_broth'}]
  let solid=0, growths=0
  for (const r of encounters.toReversed()) {
    if (!r.key_fit) continue
    solid+=r.delta
    assert(solid===0 || solid===1)
    if (r.kind==='growth') growths++
    path.push({event:r.step,kind:r.kind})
  }
  const last=path.at(-1).event
  return {
    site, status:solid?'present':'known_absence',
    surface:solid ? (growths>1?'regrown':'first_growth') : (growths?'erased':'never_grown'),
    solid,broth:1-solid,latest_encounter_event:encounters[0]?.step ?? null,
    last_material_edit:last,material_origin_event:solid?last:null,
    surface_to_substrate:path.map(p=>p.event).reverse(),
    packet:{id:site+'.1',phase:solid?'solid':'broth',origin:last,path},
    encounters,
  }
}

// No schedule replay or whole-archive scan. A missing sibling's unrelated
// branch need not prevent an authenticated answer at this site.
export function why(state,site,pin,at=state.step) {
  assert([...grid].includes(site),'unknown location')
  assert(Number.isSafeInteger(at) && at>=0 && at<=state.step,'unknown time')
  try {
    checkFrontier(state,pin)
    const {route,encounters}=trace(state,site,at)
    const answer=interpret(site,encounters)
    if (at===state.step) {
      const current=state.live.P ?? state.live[site]
      assert.equal(answer.solid*current.area,current.solid)
      assert.equal(answer.broth*current.volume,current.broth)
    }
    return {...answer,owner:route[0].node,route}
  } catch {
    return {status:'unavailable'}
  }
}
