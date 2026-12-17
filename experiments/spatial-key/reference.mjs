// All 16 cells always execute their own exact key. No bounds, patch
// decisions or adaptive geometry participate in the reference update.
import assert from 'node:assert/strict'
import { apply } from '../four-node/plane.mjs'
import { why } from '../four-node/ledger.mjs'
import { grid } from '../interior-donor/fixture.mjs'
import { transport } from '../interior-donor/transport.mjs'
import { choose, expectedSupply, permanent } from '../coupled/reference.mjs'
import { focus } from './cases.mjs'
import { amounts } from './plane.mjs'
import { areas, owner } from './plan.mjs'

const map=fn=>Object.fromEntries([...grid].map(s=>[s,fn(s)]))
const stock=cell=>Object.keys(cell.broth.packets).length
const height=cell=>Object.keys(cell.solid.packets).length

// Infer the largest legal published squares independently from the dense
// counts. No information from this annotation feeds back into transport.
function annotate(state,previous={}) {
  const signature=map(s=>[height(state.sites[s]),stock(state.sites[s])].join('/'))
  const uniform=sites=>new Set([...sites].map(s=>signature[s])).size===1
  return map(s=>{
    const q=['NW','NE','SW','SE'].find(q=>areas[q].includes(s))
    const name=uniform(grid)?'R':uniform(areas[q])?q:s
    return previous[s]?.startsWith(name+'@')?previous[s]:name+'@'+state.t
  })
}

export function dense(input) {
  const flat=permanent(input.stock)
  flat.owners=annotate(flat.state)
  return flat
}

export function advanceDense(flat,key,enabled) {
  const {sites,t,edges}=flat.state
  const samples=Object.hasOwn(key,'kind')?focus(key.focus,key.offset,key.drive):key
  const choices=map(s=>choose(sites[s],s,samples[s],true))
  const checks=map(s=>choices[s].check)
  const transfers=enabled?transport(map(s=>choices[s].reacted),edges):[]
  const e={id:t+1,checks,transfers,allocation:enabled?'largest-remainder':null,
    E:{Ca:0,C:0,O:0,charge:0},owners:flat.owners}
  flat.state=apply(flat.state,e).state
  flat.events.push(e)
  flat.owners=annotate(flat.state,flat.owners)
}

function verifyBatch(flat,state) {
  const e=state.events[state.head],reference=flat.events.at(-1)
  const {work}=e.plan
  const rows=reference.transfers.filter(r=>{
    if (owner(work,r.edge[0])!==owner(work,r.edge[1])) return true
    assert.equal(r.requested,0,'hidden internal demand')
    return false
  })
  assert.deepEqual(e.rows,rows.map(r=>({...r,length:1})))
  for (const [name,w] of Object.entries(work)) for (const s of areas[name]) {
    const c=reference.checks[s]
    assert.equal(w.source,reference.owners[s].split('@')[0])
    assert.equal(w.solid,w.area*c.surface)
    assert.equal(w.broth,w.volume*c.broth)
    if (w.proof==='outside_range') assert(!c.predicate_aligned)
    assert.equal(e.decisions[name].dA,c.dA)
    assert.deepEqual(e.applications[s] ?? [],c.packet_ids)
  }
}

export function compare(flat,state,answers) {
  const fluid={},solid={}
  assert.equal(flat.state.t,state.step)
  if (state.step) verifyBatch(flat,state)
  for (const s of grid) {
    const cell=flat.state.sites[s],q=answers[s]
    assert.equal(q.owner,flat.owners[s])
    assert.equal(q.transport_enabled,state.model.transport)
    assert.deepEqual(amounts(state.live,s),{solid:height(cell),broth:stock(cell)})
    assert.equal(q.checks.length,state.step)
    for (const [i,e] of flat.events.entries()) {
      const {region,proof,...check}=q.checks[i]
      assert(areas[region].includes(s))
      assert(['uniform_key','outside_range'].includes(proof))
      if (proof==='outside_range') assert(!e.checks[s].predicate_aligned)
      const {surface_parent,broth_parent,dissolved_before,...fields}=e.checks[s]
      assert.deepEqual(check,{event:i+1,owner:e.owners[s],...fields})
    }
    for (const phase of ['solid','broth']) {
      const a=why(flat,s,phase)
      assert.notEqual(a.status,'unavailable')
      const influence=a.influence.map(r=>expectedSupply(flat,r))
      assert.deepEqual(q[phase],{status:a.status,material:a.material,influence},s+' '+phase)
      for (const k of ['latest_encounter_event','material_origin_event','last_material_edit',
        'surface_to_substrate']) assert.deepEqual(q[k],a[k])
    }
    for (const [id,born] of Object.entries(cell.solid.packets)) solid[id]={site:s,born}
    for (const id of Object.keys(cell.broth.packets)) fluid[id]=s
  }
  assert.deepEqual(state.solid,solid)
  assert.deepEqual(state.fluid,fluid)
}
