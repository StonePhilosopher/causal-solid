import assert from 'node:assert/strict'
import {hash,immutable} from '../four-node/plane.mjs'
import {decide} from '../coupled/plane.mjs'
import {sub,dot} from '../hilbert-volume/geometry.mjs'
import {add,length,mul,overlaps,shape,inspect,surfaces} from './geometry.mjs'
import {tube,cutNewFaces} from './specimen.mjs'

// Abstract neutral PbS equivalents. Packet volume has no molar calibration.
const components=immutable({Pb:1,S:1,charge:0})
export const rules=immutable({
  rule:'surface-key/1',gate:'coupled-height/1',geometry:'direct-segment/1',shape,
  slot:'one per addressed face',species:'PbS',formula:components,stock:'closed pool',
  order:['inspect snapshot','evaluate','allocate by face ID','publish simultaneously']
})
export const stock=immutable({species:'PbS',height:0,drive:1,packets:['P1','P2','P3','P4']})
const order=(a,b)=>a.id<b.id?-1:a.id>b.id?1:0
function totals(ids){
  return Object.fromEntries(Object.entries(components).map(([k,n])=>[k,n*ids.length]))
}
function account(state){
  const packets=[...state.broth.packets,...state.solids.map(s=>s.packet)].sort()
  assert.deepEqual(packets,state.initialPackets)
  assert.equal(new Set(packets).size,packets.length)
  assert.deepEqual(totals(packets),state.initialComponents)
}
function seal({root,step,broth,solids,initialPackets,initialComponents,previous}){
  const state={root,step,broth,solids,initialPackets,initialComponents,previous}
  account(state)
  return immutable({...state,pin:hash(state)})
}
export function initial(world,key=stock){
  const broth=structuredClone(key)
  assert.equal(broth.species,rules.species)
  assert([0,1].includes(broth.drive)&&Number.isSafeInteger(broth.height))
  assert(broth.packets.every(p=>/^P[1-9]\d*$/.test(p)))
  broth.packets.sort()
  const root=hash({specimen:world.hash,seed:world.seed,rules,targets:world.targets.slice().sort(order)})
  return seal({root,step:0,broth,solids:[],initialPackets:broth.packets.slice(),
    initialComponents:totals(broth.packets),previous:null})
}
function disjoint(a,b){
  if(length(sub(a.p,b.p))>2*Math.hypot(shape.height,shape.radius))return true
  const center=c=>add(c.p,mul(c.n,c.height/2))
  const contains=(c,p)=>c.planes.every(({n,d})=>dot(n,sub(p,c.p))<d-2e-6)
  return !contains(a,center(b))&&!contains(b,center(a))&&
    !a.faces.some(v=>overlaps(b,v))&&!b.faces.some(v=>overlaps(a,v))
}

// All base probes and all newly published caps see a single immutable pre-state.
// A cap uses its parent's spatial search region but its own surface and normal.
export function plan(world,state,reverse=false){
  const {pin,...content}=state
  assert.equal(pin,hash(content),'changed pre-state')
  assert.equal(state.root,initial(world,state.broth).root,'different experiment')
  account(state)
  const {broth,solids}=state,added=cutNewFaces(world,solids.flatMap(surfaces))
  const targets=world.targets.map(t=>({...t,region:t.id}))
  for(const s of solids)targets.push({id:s.id+'/1',region:s.region,aim:s.crystal.top})
  if(reverse)targets.reverse()
  const key=hash(broth)
  const evaluated=targets.map(t=>{
    const host=world.targets.find(x=>x.id===t.region)
    assert(length(sub(t.aim,host.aim))+Math.hypot(shape.height,shape.radius)<tube,'outside checked region')
    const faces=[...world.buckets[t.region],...added]
    if(reverse)faces.reverse()
    const result=inspect(faces,t,world.seed)
    const {crystal,...geometry}=result
    const layer=Number(solids.some(s=>s.surface===t.id))
    const gate=decide({solid:layer,area:1,broth:broth.packets.length,volume:1},broth)
    const ready=result.reason==='ready'
    const requested=ready?gate.dA:0
    return {crystal,event:{
      id:t.id,region:t.region,key,geometry,predicate_aligned:gate.predicate_aligned,
      inventory_sufficient:gate.inventory_sufficient,drive_permitted:gate.drive_permitted,
      requested,reason:ready?gate.reason:result.reason
    }}
  })
  return evaluated.sort((a,b)=>order(a.event,b.event))
}
export function pulse(world,state,reverse=false){
  // Reopening a mutable JSON document must leave the caller's copy untouched.
  if(!Object.isFrozen(state))state=immutable(structuredClone(state))
  const proposals=plan(world,state,reverse)
  const events=[],deposits=[],packets=state.broth.packets.slice(),step=state.step+1
  for(const {event,crystal} of proposals){
    let {reason}=event
    let packet=null
    if(event.requested){
      assert.equal(event.requested,1)
      if(!packets.length)reason='stock_contested'
      else if(deposits.some(s=>!disjoint(s.crystal,crystal)))reason='space_contested'
      else packet=packets.shift()
    }
    const id=packet?'G'+packet.slice(1):null
    if(id)deposits.push({id,born:step,packet,surface:event.id,region:event.region,
      host:event.geometry.site.owner,crystal})
    events.push({...event,granted:Number(!!packet),shortfall:event.requested-Number(!!packet),
      inventory_sufficient:event.inventory_sufficient&&reason!=='stock_contested',
      packet,deposit:id,reason,reaction:packet?'growth':'none',key_fit:!!packet})
  }
  const next=seal({...state,step,broth:{...state.broth,packets},solids:[...state.solids,...deposits],
    previous:hash({pre:state.pin,events})})
  return immutable({step,pre:state.pin,post:next.pin,key:state.broth,events,next})
}

export function why(state,id){
  const solid=state.solids.find(s=>s.id===id)
  assert(solid,'unknown deposit')
  const support=[]
  let current=solid
  while(current){
    support.push({host:current.host,surface:current.surface})
    current=state.solids.find(s=>s.id===current.host)
  }
  return {deposit:id,material:{packet:solid.packet,source:'initial broth',step:solid.born},
    support,earlierHostHistory:'unavailable'}
}

// Only discrete information can be identical across lossy plane encodings.
// Coordinates, support area, fragments and contacts are checked separately.
export function outcome(receipt){
  return receipt.events.map(({geometry:g,...event})=>({...event,owner:g.site.owner,
    exposed:g.exposed,supported:g.footprint?.supported??null,
    blocker:g.blocker?.id??null,blockerOwner:g.blocker?.owner??null}))
}
