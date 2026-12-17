// Invented coupled control. A per-area decision belongs to a live patch.
// Phase changes name the individual packets at each covered location.
import assert from 'node:assert/strict'
import { components, hash, immutable } from '../four-node/plane.mjs'
import { grid } from '../interior-donor/fixture.mjs'
import { inventory } from '../layouts/rules.mjs'
import { coverage, patchAt, quadrant } from '../coarse-fine/faces.mjs'
import { concentration, movePackets, planTransport } from '../coarse-fine/plane.mjs'
import { cases } from './cases.mjs'

const rules=immutable({
  rule:'height-key/v1',step_order_id:'reaction-then-transport/v1',
  transport_rule:'half-difference-limited/v1',allocation:'largest-remainder-intrinsic-edge/v1',
  ownership:'packet-id/v1',dissolve:'newest-then-highest-id/v1',partition:'both-phases/v1',
  root:'square-4x4/v1',address:'intrinsic-uv/v1',reactive:quadrant,formula:components,
  phase:'M',species:'M',boundary:'closed',area:1,volume:1,dt:1,evidence:'invented',
})
const node=(born,solid,broth,n=1)=>({born,area:n,volume:n,solid:solid*n,broth:broth*n})
const ids=({fluid,solid})=>[...Object.keys(fluid),...Object.keys(solid)].sort()
const digest=({model,step,live,fluid,solid,head})=>hash({model,step,live,fluid,solid,head})
export function height(live,s) {
  const n=live[patchAt(live,s)]
  return n.solid/n.area
}

export function totals({live,fluid,solid,step}) {
  assert.equal(Object.keys(live).sort().join(''),coverage(!!live.Q),'bad cover')
  const amounts=Object.fromEntries([...grid].map(s=>[s,{solid:0,broth:0}]))
  for (const s of Object.values(fluid)) amounts[s].broth++
  for (const [id,p] of Object.entries(solid)) {
    assert(!Object.hasOwn(fluid,id) && quadrant.includes(p.site),'bad phase membership')
    assert(Number.isInteger(p.born) && p.born>0 && p.born<=step,'bad layer age')
    amounts[p.site].solid++
  }
  for (const s of grid) {
    assert.equal(amounts[s].solid,height(live,s),'solid at '+s)
    assert.equal(amounts[s].broth,concentration(live,s),'broth at '+s)
  }
  let area=0,volume=0
  for (const [k,n] of Object.entries(live)) {
    assert.equal(n.area,k==='Q'?4:1)
    assert.equal(n.area,n.volume)
    area+=n.area
    volume+=n.volume
  }
  return {area,volume,...inventory(Object.keys(solid).length,Object.keys(fluid).length)}
}

function audit(before,after,baseline) {
  const now=totals(after)
  assert.deepEqual(ids(before),ids(after),'packet loss or substitution')
  for (const key of ['area','volume',...Object.keys(components)]) {
    assert.equal(now[key],baseline[key],'unbalanced '+key)
  }
  return now
}

function publish(front,event,archive) {
  const head=hash(event)
  const state={...front,head,events:{...archive,[head]:event}}
  return immutable({...state,tip:digest(state)})
}

export function check(state,pin) {
  assert.equal(state.tip,pin,'wrong specimen')
  assert.equal(digest(state),pin,'changed current state')
  assert.deepEqual(state.model.rules,rules)
  assert(Number.isInteger(state.step) && state.step>=0 && state.step<=state.model.pulses.length)
  return totals(state)
}

export function initial(input=cases.coupled,{layout=grid}={}) {
  const {stock,pulses,transport}=structuredClone(input)
  assert.deepEqual(input,{stock,pulses,transport})
  assert.equal(typeof transport,'boolean')
  assert.equal([...layout].sort().join(''),grid)
  assert.equal(Object.keys(stock).sort().join(''),grid)
  assert(Array.isArray(pulses) && pulses.length>0)
  for (const pulse of pulses) {
    const {height,drive}=pulse
    assert.deepEqual(pulse,{height,drive})
    assert(Number.isSafeInteger(height) && height>=0)
    assert(Number.isInteger(drive) && Math.abs(drive)<=8)
  }
  const live={},fluid={}
  for (const s of layout) {
    assert(Number.isInteger(stock[s]) && stock[s]>=0 && stock[s]<=8)
    if (quadrant.includes(s)) {
      assert.equal(stock[s],stock.K,'nonuniform starting Q')
      live.Q ??= node(0,0,stock.K,4)
    } else live[s]=node(0,0,stock[s])
    for (let j=1;j<=stock[s];j++) fluid[s+'.'+j]=s
  }
  const front={model:{rules,pulses,transport},step:0,live,fluid,solid:{}}
  totals(front)
  return publish(front,{step:0,stock},{})
}

// Evaluate once per live reactive node. A pulse is uniform across Q.
export function decide(n,{height:target,drive}) {
  const surface=n.solid/n.area,broth=n.broth/n.volume
  const aligned=surface===target
  const available=drive<0?surface:broth
  const fit=aligned && available>0 && drive!==0
  const dA=fit?Math.sign(drive)*Math.min(available,Math.abs(drive)):0
  return {surface,broth,target,drive,predicate_aligned:aligned,inventory_sufficient:available>0,
    drive_permitted:aligned && available>0?drive!==0:'not_evaluated',key_fit:fit,
    dA,dB:dA?-dA:0,reaction:dA>0?'growth':dA<0?'dissolution':'none',
    reason:!aligned?'predicate_mismatch':!available?'stock_exhausted':!drive?'drive_blocked':
      Math.abs(dA)<Math.abs(drive)?'stock_limited':'permitted'}
}

function react(state,order) {
  const {model}=state,step=state.step+1
  const live={...state.live},decisions={}
  const sites=[...order].filter(s=>quadrant.includes(s))
  for (const name of live.Q?['Q']:sites) {
    const n=state.live[name]
    const d=decide(n,model.pulses[step-1])
    decisions[name]=d
    live[name]=node(n.born,d.surface+d.dA,d.broth+d.dB,n.area)
  }
  const {solid,fluid,applications}=applyReactions(state,sites,s=>decisions[patchAt(state.live,s)].dA)
  return {post:{model,step,live,solid,fluid},decisions,applications}
}

export function applyReactions(state,sites,amount) {
  const step=state.step+1,fluid={...state.fluid},solid={...state.solid},applications={}
  // Choose every packet from the unchanged phase maps. Layer birth is
  // current state because later dissolution needs it even with no archive.
  for (const s of sites) {
    const dA=amount(s)
    if (!dA) continue
    const pool=dA>0?Object.keys(state.fluid).filter(id=>state.fluid[id]===s).sort():
      Object.keys(state.solid).filter(id=>state.solid[id].site===s).sort().reverse()
        .sort((a,b)=>state.solid[b].born-state.solid[a].born)
    const chosen=pool.slice(0,Math.abs(dA))
    assert.equal(chosen.length,Math.abs(dA))
    applications[s]=chosen
    for (const id of chosen) {
      if (dA>0) { delete fluid[id]; solid[id]={site:s,born:step} }
      else { delete solid[id]; fluid[id]=s }
    }
  }
  return {solid,fluid,applications}
}

function partition({live,step},delta) {
  const broth=s=>concentration(live,s)+(delta[s] ?? 0)
  const uniform=[...quadrant].every(s=>height(live,s)===height(live,'K') && broth(s)===broth('K'))
  const result={}
  for (const name of coverage(uniform)) {
    const s=name==='Q'?'K':name
    result[name]=node(live[name]?.born ?? step,height(live,s),broth(s),name==='Q'?4:1)
  }
  return result
}

export function advance(state,options={}) {
  const baseline=check(state,state.tip)
  assert(state.step<state.model.pulses.length,'no pulse scheduled')
  const order=options.order ?? grid
  assert.equal([...order].sort().join(''),grid,'invalid traversal')
  const {post,decisions,applications}=react(state,order)
  const reacted=audit(state,post,baseline)
  const rows=post.model.transport?planTransport({live:post.live,locations:post.fluid},options):[]
  const {locations,delta}=movePackets(post.fluid,rows)
  const live=partition(post,delta)
  const next={...post,live,fluid:locations}
  const after=audit(state,next,baseline)
  assert.deepEqual(reacted,after,'transport changed a phase total')
  const change=Boolean(live.Q)===Boolean(state.live.Q)?'keep':live.Q?'merge':'split'
  return publish(next,{step:post.step,prior:state.head,pre:state.tip,decisions,applications,
    reacted,rows,change,after},state.events)
}

export function open(bytes,pin,options={}) {
  const saved=JSON.parse(bytes)
  check(saved,pin)
  const events=Object.values(saved.events)
  assert.equal(events.length,saved.step+1,'incomplete ledger')
  const {pulses,transport}=saved.model
  const {stock}=events.find(e=>e.step===0)
  let state=initial({stock,pulses,transport},options)
  while (state.step<saved.step) state=advance(state,options)
  assert.deepEqual(saved,state,'replay disagrees with specimen')
  return state
}
