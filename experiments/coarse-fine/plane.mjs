// Closed transport-only control. A live node stores extensive amounts.
// Current packet locations are explicit and survive a change in resolution.
import assert from 'node:assert/strict'
import { components, hash, immutable } from '../four-node/plane.mjs'
import { grid } from '../interior-donor/fixture.mjs'
import { apportion } from '../interior-donor/transport.mjs'
import { inventory } from '../layouts/rules.mjs'
import { contacts, coverage, patchAt, quadrant } from './faces.mjs'

const model=immutable({
  rule:'coarse-fine-face/v1',order:'request-allocate-move-repartition/v1',
  root:'square-4x4/v1',address:'intrinsic-uv/v1',coarsenable:quadrant,
  transport:'half-difference-limited/v1',allocation:'largest-remainder-intrinsic-edge/v1',
  mixing:'packet-id/v1',boundary:'closed',formula:components,dt:1,
  unit_area:1,unit_volume:1,unit_length:1,phase:'M',reaction:'off',evidence:'invented',
})
const records=(keys,fn)=>Object.fromEntries([...keys].map(s=>[s,fn(s)]))
const byEdge=(a,b)=>a.edge<b.edge?-1:a.edge>b.edge?1:0
const node=(born,broth,span=1)=>({born,broth,solid:0,area:span,volume:span})

export function concentration(live,site) {
  const n=live[patchAt(live,site)]
  return n.broth/n.volume
}

export function totals({live,locations}) {
  assert.equal(Object.keys(live).sort().join(''),coverage(!!live.Q),'invalid cover')
  const counts=records(grid,()=>0)
  for (const s of Object.values(locations)) {
    assert(Object.hasOwn(counts,s),'unknown packet location')
    counts[s]++
  }
  for (const s of grid) assert.equal(counts[s],concentration(live,s),'packet count at '+s)
  let area=0,volume=0,broth=0
  for (const [name,n] of Object.entries(live)) {
    assert.equal(n.area,name==='Q'?4:1)
    assert.equal(n.volume,n.area)
    assert.equal(n.solid,0)
    area+=n.area
    volume+=n.volume
    broth+=n.broth
  }
  assert.equal(area,16)
  assert.equal(volume,16)
  assert.equal(broth,Object.keys(locations).length)
  return {area,volume,...inventory(0,broth)}
}

const digest=({model,step,head,live,locations})=>hash({model,step,head,live,locations})
export function check(state,pin) {
  assert.deepEqual(state.model,model)
  assert(Number.isSafeInteger(state.step) && state.step>=0)
  assert.equal(state.tip,pin,'wrong specimen')
  assert.equal(digest(state),pin,'changed state')
  return totals(state)
}

function publish(previous,live,locations,event) {
  const head=hash(event)
  const state={model,step:event.step,live,locations,head,events:{...previous?.events,[head]:event}}
  return immutable({...state,tip:digest(state)})
}

export function initial(stock,{layout=grid}={}) {
  assert.equal([...layout].sort().join(''),grid,'invalid storage order')
  assert.equal(Object.keys(stock).sort().join(''),grid,'expected all 16 stocks')
  const live={},locations={}
  for (const s of layout) {
    assert(Number.isInteger(stock[s]) && stock[s]>=0 && stock[s]<=8,'invalid stock')
    if (quadrant.includes(s)) {
      assert.equal(stock[s],stock.K,'Q must start uniform')
      live.Q ??= node(0,4*stock.K,4)
    } else live[s]=node(0,stock[s])
    for (let i=1;i<=stock[s];i++) locations[s+'.'+i]=s
  }
  totals({live,locations})
  return publish(null,live,locations,{step:0,stock:{...stock}})
}

// A coarse face has as many independent unit requests as its overlap length.
// Budget and label each request at its actual donor location.
export function planTransport({live,locations},options) {
  return allocateFaces(contacts(live,options),s=>concentration(live,s),locations)
}

export function allocateFaces(rows,read,locations) {
  const outgoing=new Map()
  for (const r of rows) {
    const [a,b]=r.edge, left=read(a), right=read(b)
    const gap=left-right
    const from=gap===0?null:gap>0?a:b, to=gap===0?null:gap>0?b:a
    const requested=r.length*Math.floor(Math.abs(gap)/2)
    Object.assign(r,{from,to,requested,granted:0,shortfall:0,packet_ids:[]})
    if (!requested) continue
    if (!outgoing.has(from)) outgoing.set(from,[])
    outgoing.get(from).push(r)
  }
  for (const [s,requests] of outgoing) {
    const available=read(s)
    const total_requested=requests.reduce((n,r)=>n+r.requested,0)
    for (const grant of apportion(available,requests)) {
      const r=requests.find(r=>r.edge===grant.edge)
      Object.assign(r,grant,{available,total_requested})
    }
  }

  // Assign IDs only after all grants are fixed. Arrivals are ineligible.
  const stock=new Map([...outgoing.keys()].map(s=>[s,[]]))
  for (const id of Object.keys(locations).sort()) stock.get(locations[id])?.push(id)
  rows.sort(byEdge)
  for (const r of rows) if (r.granted) {
    r.packet_ids=stock.get(r.from).splice(0,r.granted)
    assert.equal(r.packet_ids.length,r.granted,'overdraw')
  }
  return rows
}

// The patch total alone cannot tell whether its four results still agree.
function repartition(live,delta,step) {
  const amount=s=>concentration(live,s)+(delta[s] ?? 0)
  const uniform=[...quadrant].every(s=>amount(s)===amount('K'))
  const next={}
  for (const name of coverage(uniform)) {
    const born=live[name]?.born ?? step
    next[name]=name==='Q' ? node(born,4*amount('K'),4) : node(born,amount(name))
  }
  return next
}

export function movePackets(previous,rows) {
  const locations={...previous},delta={},spent=new Set()
  for (const r of rows) {
    assert.equal(r.packet_ids.length,r.granted)
    for (const id of r.packet_ids) {
      assert(!spent.has(id) && previous[id]===r.from,'double spend or wrong owner')
      spent.add(id)
      locations[id]=r.to
      delta[r.from]=(delta[r.from] ?? 0)-1
      delta[r.to]=(delta[r.to] ?? 0)+1
    }
  }
  return {locations,delta}
}

export function advance(state,options={}) {
  const before=check(state,state.tip)
  const rows=planTransport(state,options),step=state.step+1
  const {locations,delta}=movePackets(state.locations,rows)
  const live=repartition(state.live,delta,step)
  const after=totals({live,locations})
  assert.deepEqual(Object.keys(locations).sort(),Object.keys(state.locations).sort())
  assert.deepEqual(after,before,'nonzero closed-system residual')
  const change=Boolean(state.live.Q)===Boolean(live.Q)?'keep':live.Q?'merge':'split'
  const event={step,prior:state.head,pre:state.tip,rows,change,totals:after}
  return publish(state,live,locations,event)
}

export function open(bytes,pin,options={}) {
  const saved=JSON.parse(bytes)
  check(saved,pin)
  assert.equal(Object.keys(saved.events).length,saved.step+1,'incomplete history')
  const start=Object.values(saved.events).find(e=>e.step===0)
  let state=initial(start.stock,options)
  while (state.step<saved.step) state=advance(state,options)
  assert.deepEqual(saved,state,'replay disagrees with specimen')
  return state
}
