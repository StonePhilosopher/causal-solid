// Invented four-site correctness fixture. Addresses are intrinsic to the specimen.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'

export const grid = 'ABCD'
export const hilbert = 'ACDB'
export const controls = ['normal', 'suppress-first-A', 'no-transport', 'bypass-predicate']
const versions = {
  rule_id: 'four-node-keyed-plane', rule_version: 1,
  step_order_id: 'reaction-then-transport/v1',
  transport: 'half-difference/v1', mixing: 'packet-id/v1',
  root_id: 'square-2x2/v1', address_version: 'intrinsic-uv/v1',
}
export const components = Object.freeze({ Ca:1, C:1, O:3, charge:0 })
const records = (ids, fn) => Object.fromEntries([...ids].map(id => [id, fn(id)]))
const packets = pool => Object.keys(pool.packets).sort()
const count = pool => packets(pool).length
const ids = site => [site.solid,site.broth].flatMap(packets)
const inventory = state => Object.values(state.sites).flatMap(ids).sort()

export function immutable(object) {
  if (object && typeof object === 'object' && !Object.isFrozen(object)) {
    for (const item of Object.values(object)) immutable(item)
    Object.freeze(object)
  }
  return object
}

// All maps, including packet sets, use stable keys. Only the edge list is unordered.
// Arrays such as the signed forcing schedule must keep their original sequence.
function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical)
  if (value && typeof value === 'object') {
    return records(Object.keys(value).sort(), k => canonical(value[k]))
  }
  return value
}
export const hash = value => createHash('sha256').update(JSON.stringify(canonical(value))).digest('hex')
const edgeKey = edge => [...edge].sort().join('')
const normalizedEdges = edges => edges.map(edgeKey).sort()
export const stateHash = state => hash({...state, edges:normalizedEdges(state.edges)})
export const brothHash = ({t, model, sites}) => hash({
  t, model, broth:records(Object.keys(sites), id => sites[id].broth)
})

function neighbors(sites) {
  const edges = []
  for (const a of grid) for (const b of grid) {
    const p = sites[a], q = sites[b]
    if (a < b && Math.abs(p.u-q.u)+Math.abs(p.v-q.v) === 1) edges.push([a,b])
  }
  return edges
}

export function patch(u,v,dissolved={}) {
  return {
    u, v, length:1, width:1, transform:'flat',
    solid:{phase:'M', packets:{}},
    broth:{species:'M', volume:1, packets:dissolved},
    latest_encounter_event:null, material_origin_event:null,
    last_material_edit:0, broth_event:0,
  }
}

export function initial({control='normal', layout=grid, world=[0,0]}={}) {
  assert(controls.includes(control))
  assert.equal([...layout].sort().join(''),grid)
  const model = {
    ...versions, control, boundary_conditions:'closed', formula:components,
    signed_drive:[2,2,2,2,-1], dt:1, rate:1, rng_stream:null,
  }
  const sites = records(layout,id => {
    const index = grid.indexOf(id)
    const x = world[0] + index%2, y = world[1] + Math.floor(index/2)
    return patch(x-world[0],y-world[1],id==='A'?{'A.1':0,'A.2':0,'A.3':0,'A.4':0}:{})
  })
  return immutable({model, t:0, sites, edges:neighbors(sites)})
}

// One transferable unit is enough to begin. Direction selects the donor.
// A skipped permission test is different from a refused drive.
export function check(site, t, model) {
  const surface_class = (site.u + 2*site.v)%4
  const key_class = t%4
  const difference = key_class - surface_class
  const predicate_aligned = difference === 0
  const predicate_bypassed = !predicate_aligned && model.control === 'bypass-predicate'
  const chemistry_compatible = site.solid.phase === site.broth.species
  const signed_drive = model.signed_drive[t]
  const donor = signed_drive < 0 ? site.solid : site.broth
  const available = count(donor)
  const inventory_sufficient = available > 0
  let drive_permitted = 'not_evaluated'
  let reason
  if (!predicate_aligned && !predicate_bypassed) reason = 'predicate_mismatch'
  else if (!chemistry_compatible) reason = 'chemistry_incompatible'
  else if (!inventory_sufficient) reason = 'stock_exhausted'
  else {
    drive_permitted = signed_drive !== 0
    if (!drive_permitted) reason = 'drive_blocked'
  }
  return {
    surface_class, key_class, difference, predicate_aligned, predicate_bypassed,
    chemistry_compatible, available, inventory_sufficient, signed_drive,
    drive_permitted, reason,
    key_fit:predicate_aligned && chemistry_compatible && inventory_sufficient && drive_permitted === true,
  }
}

export function reaction(site, id, t, model) {
  const result = check(site,t,model)
  const suppressed = model.control === 'suppress-first-A' && t === 0 && id === 'A'
  const override = result.predicate_bypassed && result.drive_permitted === true
  const requested = (result.key_fit || override) && !suppressed ? result.signed_drive : 0
  const dA = Math.sign(requested)*Math.min(Math.abs(requested),result.available)
  const shortfall = Math.abs(requested)-Math.abs(dA)
  const pool = dA < 0 ? site.solid : site.broth
  const candidates = packets(pool)
  // Newest layer first. A tie releases the highest packet ID first.
  if (dA < 0) candidates.reverse().sort((a,b) => pool.packets[b]-pool.packets[a])
  return {
    ...result, requested, dA, dB:dA === 0 ? 0 : -dA, shortfall,
    dissolved_before:count(site.broth),
    packet_ids:candidates.slice(0,Math.abs(dA)),
    reaction:dA > 0 ? 'growth' : dA < 0 ? 'dissolution' : 'none',
    reason:result.reason ?? (suppressed ? 'suppressed' : shortfall ? 'stock_limited' : 'permitted'),
    surface_parent:site.last_material_edit, broth_parent:site.broth_event,
    previous_encounter:site.latest_encounter_event,
  }
}

// Use the reacted broth for every edge. Allocate labels only after every flux
// is known. On this square each donor has at most two half-stock outflows.
function transport(state, checks) {
  if (state.model.control === 'no-transport') return []
  const after = records(grid,id => {
    const {dA,packet_ids} = checks[id]
    const stock = packets(state.sites[id].broth)
    return dA < 0 ? stock.concat(packet_ids).sort() : stock.filter(p => !packet_ids.includes(p))
  })
  const flows = []
  for (const [a,b] of state.edges) {
    const gap = after[a].length-after[b].length
    const amount = Math.floor(Math.abs(gap)/2)
    if (amount) flows.push({from:gap > 0 ? a : b, to:gap > 0 ? b : a, amount})
  }
  // ABCD is intrinsic row-major order, regardless of the storage walk.
  const rank = flow => grid.indexOf(flow.from)*4+grid.indexOf(flow.to)
  flows.sort((a,b) => rank(a)-rank(b))
  return flows.map(flow => ({...flow,packet_ids:after[flow.from].splice(0,flow.amount)}))
}

export function propose(state, traversal=grid) {
  const {model,t,sites} = state
  assert.equal([...traversal].sort().join(''),grid)
  for (const [name,version] of Object.entries(versions)) assert.equal(model[name],version,name)
  assert.equal(model.boundary_conditions,'closed')
  assert.equal(model.dt,1)
  assert.equal(model.rate,1)
  assert.equal(model.rng_stream,null)
  assert(controls.includes(model.control))
  assert.deepEqual(model.formula,components)
  assert(Number.isSafeInteger(model.signed_drive[t]),'no drive scheduled')
  assert.deepEqual(normalizedEdges(state.edges),normalizedEdges(neighbors(sites)))
  const checks = records(traversal,id => reaction(sites[id],id,t,model))
  const transfers = transport(state,checks)
  const affected = [...grid].filter(id => checks[id].predicate_aligned ||
    checks[id].predicate_bypassed || transfers.some(f => f.from === id || f.to === id))
  return {
    id:t+1, parent:t, sim_time:t, dt:model.dt, ...versions,
    affected, control:model.control,
    boundary_conditions:model.boundary_conditions, evidence_level:'invented', rng_stream:null,
    inputs_hash:stateHash(state), input_broth_hash:brothHash(state),
    checks, transfers, E:records(Object.keys(components),() => 0),
  }
}

export function totals(state) {
  const n = inventory(state).length
  return records(Object.keys(components),k => n*state.model.formula[k])
}
export function balance(before,after,E) {
  const a = totals(before), b = totals(after)
  const residual = records(Object.keys(components),k => b[k]-a[k]+E[k])
  for (const [element,value] of Object.entries(residual)) assert.equal(value,0,'imbalance in '+element)
  return {totals:b,residual}
}

// Apply recorded movements independently of the gate and flux equations.
// The caller publishes nothing until the whole candidate has been verified.
function move(id,from,to,list) {
  for (const p of list) {
    assert(Object.hasOwn(from.packets,p) && !Object.hasOwn(to.packets,p),'invalid packet transfer')
    delete from.packets[p]
    to.packets[p] = id
  }
}

export function apply(state,event) {
  const next = structuredClone(state)
  const {sites} = next
  for (const id of Object.keys(sites)) {
    const site = sites[id], c = event.checks[id]
    if (c.predicate_aligned || c.predicate_bypassed) site.latest_encounter_event = event.id
    assert.equal(c.packet_ids.length,Math.abs(c.dA))
    assert.equal(c.dA+c.dB,0)
    if (!c.dA) continue
    const {solid,broth} = site
    if (c.dA > 0) move(event.id,broth,solid,c.packet_ids)
    else move(event.id,solid,broth,c.packet_ids)
    site.broth_event = site.last_material_edit = event.id
    site.material_origin_event = count(solid) ? Math.max(...Object.values(solid.packets)) : null
  }
  for (const {from,to,granted,amount=granted,packet_ids} of event.transfers) {
    assert.equal(packet_ids.length,amount)
    if (!amount) continue
    move(event.id,sites[from].broth,sites[to].broth,packet_ids)
    sites[from].broth_event = sites[to].broth_event = event.id
  }
  next.t++
  const prior = inventory(state)
  assert.equal(new Set(prior).size,prior.length,'duplicate packet')
  assert.deepEqual(inventory(next),prior,'lost or invented packet')
  const report = balance(state,next,event.E)
  return {state:immutable(next),balance:report}
}
