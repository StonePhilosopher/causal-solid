import assert from 'node:assert/strict'
import { components, hash, immutable } from '../four-node/plane.mjs'
import { grid } from '../interior-donor/fixture.mjs'
import { inventory } from '../layouts/rules.mjs'
import { sharedFaces } from '../coarse-fine/faces.mjs'
import { allocateFaces, movePackets } from '../coarse-fine/plane.mjs'
import { applyReactions, decide } from '../coupled/plane.mjs'
import { areas, owner, pack, prepare, validateCover } from './plan.mjs'

const rules=immutable({
  rule:'height-key/v1',order:'prepare-react-transport-publish/v1',
  planning:'height-range-and-drive/v1',partition:'both-phases/v1',
  root:'square-4x4/v1',address:'intrinsic-uv/v1',reactive:grid,formula:components,
  transport:'half-difference-limited/v1',allocation:'largest-remainder-intrinsic-edge/v1',
  ownership:'packet-id/v1',dissolve:'newest-then-highest-id/v1',boundary:'closed',
  phase:'M',species:'M',area:1,volume:1,dt:1,evidence:'invented',
})
const digest=({model,step,live,fluid,solid,head})=>hash({model,step,live,fluid,solid,head})
const ids=({fluid,solid})=>[...Object.keys(fluid),...Object.keys(solid)].sort()

export function amounts(live,s) {
  const n=live[owner(live,s)]
  return {solid:n.solid/n.area,broth:n.broth/n.volume}
}

export function totals({live,fluid,solid,step}) {
  validateCover(live)
  const counts=Object.fromEntries([...grid].map(s=>[s,{solid:0,broth:0}]))
  for (const s of Object.values(fluid)) counts[s].broth++
  for (const [id,p] of Object.entries(solid)) {
    assert(!Object.hasOwn(fluid,id) && Number.isInteger(p.born) && p.born>0 && p.born<=step)
    counts[p.site].solid++
  }
  let area=0,volume=0
  for (const [name,n] of Object.entries(live)) {
    assert.equal(n.area,areas[name].length)
    assert.equal(n.volume,n.area)
    area+=n.area
    volume+=n.volume
  }
  for (const s of grid) assert.deepEqual(amounts(live,s),counts[s],'packet membership at '+s)
  return {area,volume,...inventory(Object.keys(solid).length,Object.keys(fluid).length)}
}

export function check(state,pin) {
  assert.equal(state.tip,pin,'wrong specimen')
  assert.equal(digest(state),pin,'changed current state')
  assert.deepEqual(state.model.rules,rules)
  assert(Number.isSafeInteger(state.step) && state.step>=0)
  return totals(state)
}

function audit(before,after,baseline) {
  const now=totals(after)
  assert.deepEqual(ids(before),ids(after))
  for (const k of ['area','volume',...Object.keys(components)]) assert.equal(now[k],baseline[k],k)
  return now
}

function publish(front,event,archive) {
  const head=hash(event)
  const state={...front,head,events:{...archive,[head]:event}}
  return immutable({...state,tip:digest(state)})
}

// The initial state knows nothing about future keys.
export function initial({stock,transport},{layout=grid}={}) {
  assert.equal(typeof transport,'boolean')
  assert.equal([...layout].sort().join(''),grid)
  assert.deepEqual(Object.keys(stock).sort(),[...grid])
  const values={},fluid={}
  for (const s of layout) {
    assert(Number.isInteger(stock[s]) && stock[s]>=0 && stock[s]<=8)
    values[s]={solid:0,broth:stock[s]}
    for (let i=1;i<=stock[s];i++) fluid[s+'.'+i]=s
  }
  const live=pack({},0,values)
  const front={model:{rules,transport},step:0,live,fluid,solid:{}}
  totals(front)
  return publish(front,{step:0,stock:{...stock},cover:Object.keys(live).sort()},{})
}

function run(state,key,plan,options) {
  const baseline=check(state,state.tip),{work,step}=plan
  const order=options.order ?? grid
  assert.equal([...order].sort().join(''),grid,'invalid traversal')
  assert.deepEqual(totals({...state,live:work}),baseline,'split changed the material')
  const names=[...new Set([...order].map(s=>owner(work,s)))]
  const decisions={},live={}
  for (const name of names) {
    const n=work[name],{lo,minDrive}=n.range
    // At an excluded range every target fails the same predicate. Only
    // the common decision is shared. The exact targets stay in the key.
    const {target,...d}=decide(n,{height:lo,drive:minDrive})
    if (n.proof==='outside_range') assert(!d.predicate_aligned && d.dA===0)
    decisions[name]=d
    live[name]={area:n.area,volume:n.volume,solid:n.solid+n.area*d.dA,broth:n.broth+n.area*d.dB}
  }
  const {solid,fluid,applications}=applyReactions(state,order,s=>decisions[owner(work,s)].dA)
  const reacted=audit(state,{step,live,solid,fluid},baseline)
  const squares=names.map(name=>({name,first:areas[name][0],size:Math.sqrt(areas[name].length)}))
  const rows=state.model.transport?
    allocateFaces(sharedFaces(squares,s=>owner(work,s),options),s=>amounts(live,s).broth,fluid):[]
  const {locations,delta}=movePackets(fluid,rows)
  const values={}
  for (const s of order) {
    values[s]=amounts(live,s)
    values[s].broth+=delta[s] ?? 0
  }
  const next={model:state.model,step,solid,fluid:locations,live:pack(state.live,step,values)}
  const after=audit(state,next,baseline)
  assert.deepEqual(after,reacted,'transport changed phase totals')
  const event={step,prior:state.head,key:structuredClone(key),plan,decisions,applications,
    reacted,rows,after,cover:Object.keys(next.live).sort()}
  return publish(next,event,state.events)
}

// A separately prepared plan can be inspected, saved or rejected before
// reaction. Recompute its proof when accepting it across that boundary.
export function execute(state,key,plan,options={}) {
  const expected=prepare(state,key)
  assert.deepEqual(plan,expected,'stale or incompatible plan')
  return run(state,key,expected,options)
}

export function advance(state,key,options={}) {
  return run(state,key,prepare(state,key),options)
}

export function open(bytes,pin,options={}) {
  const saved=JSON.parse(bytes)
  check(saved,pin)
  const events=Object.values(saved.events).sort((a,b)=>a.step-b.step)
  assert.equal(events.length,saved.step+1,'incomplete history')
  let state=initial({stock:events[0].stock,transport:saved.model.transport},options)
  for (const e of events.slice(1)) state=execute(state,e.key,e.plan,options)
  assert.deepEqual(state,saved,'replay disagrees with specimen')
  return state
}
