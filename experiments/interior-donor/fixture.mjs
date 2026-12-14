// One closed 4 x 4 step on the same dense packet model as the four-site trace.
import assert from 'node:assert/strict'
import { brothHash, components, immutable, patch, reaction, stateHash } from '../four-node/plane.mjs'
import { finish, replay as verify, why } from '../four-node/ledger.mjs'
import { transport } from './transport.mjs'
export { why }

export const grid = 'ABCDEFGHIJKLMNOP'
export const hilbert = 'ABFEIMNJKOPLHGCD'
const versions = {
  rule_id:'interior-donor', rule_version:1,
  step_order_id:'reaction-then-transport/v1', transport:'half-difference-limited/v1',
  allocation:'largest-remainder-intrinsic-edge/v1', mixing:'packet-id/v1',
  root_id:'square-4x4/v1', address_version:'intrinsic-uv/v1',
}

// G is (2,1), one of the four interior sites. Its surface class is zero.
// The one-unit background in asymmetric keeps every secondary gradient below 2.
const inputs = immutable({
  symmetric:  {stock:{G:4}},
  asymmetric: {stock:{G:5,C:0,F:0,H:0,K:2}, background:1},
  denied:     {stock:{G:3}},
  growth:     {stock:{G:8},drive:4},
  unreacted:  {stock:{G:8}},
  relay:      {stock:{G:8,H:4}},
})
export const cases = Object.freeze(Object.keys(inputs))
const sorted = xs => [...xs].sort().join('')

// Pose 0..3 rotates the specimen. Pose 4..7 also reflects it. Construct
// adjacency in that placement, keeping intrinsic labels attached to sites.
export function placement(sites,pose=0) {
  assert(Number.isInteger(pose) && pose>=0 && pose<8)
  const world = Array.from({length:4},()=>Array(4))
  for (const [id,{u,v}] of Object.entries(sites)) {
    let x = pose>=4 ? 3-u : u, y = v
    for (let i=0;i<pose%4;i++) [x,y] = [3-y,x]
    world[y][x] = id
  }
  return world
}

function edgesOf(world) {
  const edges = []
  for (const [y,row] of world.entries()) for (const [x,a] of row.entries()) {
    for (const b of [row[x+1],world[y+1]?.[x]]) if (b) edges.push([a,b])
  }
  return edges
}

export function initial({scenario='symmetric',layout=grid,pose=0}={}) {
  assert(cases.includes(scenario),'unknown scenario')
  assert.equal(sorted(layout),grid)
  const {stock,background=0,drive=0} = inputs[scenario]
  const sites = {}
  for (const id of layout) {
    const i = grid.indexOf(id)
    const n = stock[id] ?? background
    const packets = Object.fromEntries(Array.from({length:n},(_,j)=>[id+'.'+(j+1),0]))
    sites[id] = patch(i%4,Math.floor(i/4),packets)
  }
  const model = {
    ...versions, control:scenario, boundary_conditions:'closed', formula:components,
    signed_drive:[drive], dt:1, rate:1, rng_stream:null,
  }
  return immutable({model,t:0,sites,edges:edgesOf(placement(sites,pose))})
}

export function propose(state,traversal=grid) {
  const {sites,model,t} = state
  assert.equal(sorted(traversal),grid)
  const inputs_hash = stateHash(state)
  assert.equal(inputs_hash,stateHash(initial({scenario:model.control})),'unknown fixture input')
  const checks = {}, reacted = {}
  for (const id of traversal) {
    const c = reaction(sites[id],id,t,model)
    checks[id] = c
    const pool = Object.keys(sites[id].broth.packets)
    reacted[id] = c.dA<0 ? pool.concat(c.packet_ids) : pool.filter(p=>!c.packet_ids.includes(p))
  }
  const transfers = transport(reacted,state.edges)
  const affected = [...grid].filter(id=> checks[id].predicate_aligned ||
    transfers.some(f=>f.granted && (id===f.from || id===f.to)))
  return {
    id:1,parent:0,sim_time:t,dt:model.dt,...versions,affected,control:model.control,
    boundary_conditions:model.boundary_conditions,evidence_level:'invented',rng_stream:null,
    inputs_hash,input_broth_hash:brothHash(state),checks,transfers,
    E:{Ca:0,C:0,O:0,charge:0},
  }
}

export function run(options={}) {
  const start = initial(options)
  const {event,state} = finish(start,propose(start,options.traversal ?? options.layout))
  return immutable({initial:start,events:[event],state})
}

export function replay(start,events,traversal=grid) {
  assert.equal(events.length,1,'expected one transport batch')
  return verify(start,events,traversal,propose)
}
