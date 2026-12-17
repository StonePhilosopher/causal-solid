// One flat 2x2 root, two legal resolutions. An invented closed-system control.
import assert from 'node:assert/strict'
import { components, grid, hash, immutable } from '../four-node/plane.mjs'
import { inventory } from '../layouts/rules.mjs'

const model = immutable({
  rule:'home-packet/v1', step_order_id:'one-operation/v1', root:'square-2x2/v1',
  address:'intrinsic-uv/v1', lineage:'spatial-predecessor/v1', boundary:'closed',
  transform:'flat', phase:'M', species:'M', formula:components, transport:'off',
  area_per_site:1, volume_per_site:1, rate:1, dt:1, evidence:'invented',
})

// Bit i is packet <grid[i]>.1 at its permanent row-major home. With no
// transport and uniform phase inside a live patch, one set suffices.
const bit = site => 1 << grid.indexOf(site)
const mask = sites => [...sites].reduce((m,s) => m | bit(s),0)
const all = mask(grid)
const footprint = name => name==='P' ? all : bit(name)
const owners = live => Object.hasOwn(live,'P') ? 'P' : grid

export function totals(live) {
  const names = owners(live)
  assert.equal(Object.keys(live).sort().join(''),names,'incomplete or overlapping cover')
  let area=0, volume=0, solid=0, broth=0, packets=0
  for (const name of names) {
    const n=live[name]
    assert.equal(n.area,name==='P' ? 4 : 1)
    assert.equal(n.volume,n.area)
    assert(n.solid===0 || n.solid===n.area,'nonuniform phase')
    assert.equal(n.broth,n.area-n.solid)
    assert.equal(n.packets,footprint(name),'misplaced packet')
    assert.equal(packets & n.packets,0,'duplicate packet')
    packets |= n.packets
    area += n.area
    volume += n.volume
    solid += n.solid
    broth += n.broth
  }
  assert.equal(packets,all)
  assert.equal(area,4)
  assert.equal(volume,4)
  return {area,volume,packets,...inventory(solid,broth)}
}

const commitment = ({model,step,live}) => hash({model,step,live})

// Each live head commits recursively to the records it depends on. A local
// read can check that frontier without opening any old event bodies.
export function checkFrontier(state,pin) {
  assert.deepEqual(state.model,model)
  assert(Number.isSafeInteger(state.step) && state.step>=0)
  assert.equal(state.tip,pin,'wrong specimen')
  assert.equal(commitment(state),pin,'changed frontier')
  totals(state.live)
}

function publish(previous,live,event) {
  const head=hash(event)
  // Only participants acquire this head. Unexposed sites keep their link.
  for (const n of Object.values(live)) if (!n.head) n.head=head
  const next={model,step:event.step,live,events:{...previous?.events,[head]:event}}
  return immutable({...next,tip:commitment(next)})
}

export function initial() {
  const P={born:0,area:4,volume:4,solid:0,broth:4,packets:all}
  return publish(null,{P},{step:0,pre:null,command:{kind:'initial'},from:{}})
}

function normalize(command) {
  const {kind,sites}=command
  if (kind==='split' || kind==='merge') {
    assert.deepEqual(command,{kind})
    return {kind}
  }
  assert(kind==='growth' || kind==='dissolution','unknown operation')
  assert.deepEqual(command,{kind,sites})
  assert(typeof sites==='string' && /^[ABCD]+$/.test(sites) &&
    new Set(sites).size===sites.length,'expected unique intrinsic sites')
  return {kind,sites:[...sites].sort().join('')}
}

// One call per exposed LIVE node. All intensive properties are constants
// of this model. No reaction reads a packet history or a former child.
function react(node,kind) {
  const grow=kind==='growth'
  const stock=grow ? node.broth : node.solid
  const demand=node.area*model.rate*model.dt
  const fit=stock>=demand
  return {key_fit:fit,reason:fit?'permitted':'stock_exhausted',
    delta:fit ? (grow?demand:-demand) : 0}
}

export function advance(state,input,order=grid) {
  checkFrontier(state,state.tip)
  assert.equal([...order].sort().join(''),grid,'invalid traversal')
  const command=normalize(input)
  const {kind}=command, step=state.step+1, old=state.live
  const live={}, from={}
  const event={step,pre:state.tip,command,from}
  function use(name) {
    const {born,head}=old[name]
    from[name]={born,head}
    return old[name]
  }

  if (kind==='split') {
    assert(old.P,'split needs a parent')
    const p=use('P')
    for (const site of order) live[site]={born:step,area:p.area/4,volume:p.volume/4,
      solid:p.solid/4,broth:p.broth/4,packets:p.packets & bit(site)}
  } else if (kind==='merge') {
    assert(!old.P,'merge needs four children')
    const p={born:step,area:0,volume:0,solid:0,broth:0,packets:0}
    for (const site of order) {
      const n=use(site)
      assert(n.solid*old.A.area===old.A.solid*n.area &&
        n.broth*old.A.volume===old.A.broth*n.volume,'incompatible siblings')
      for (const k of ['area','volume','solid','broth']) p[k]+=n[k]
      p.packets |= n.packets
    }
    live.P=p
  } else {
    const selected=mask(command.sites)
    event.receipts={}
    for (const name of old.P?'P':order) {
      const n=old[name]
      const region=footprint(name)
      if (!(region & selected)) {
        live[name]=n
        continue
      }
      assert.equal(region & selected,region,'split before partial exposure')
      const receipt=react(use(name),kind)
      event.receipts[name]=receipt
      live[name]={...n,solid:n.solid+receipt.delta,broth:n.broth-receipt.delta,head:null}
    }
  }
  const before=totals(old), after=totals(live)
  for (const k of ['area','volume','packets',...Object.keys(components)]) {
    assert.equal(after[k],before[k],'unbalanced '+k)
  }
  return publish(state,live,event)
}

// The caller supplies the trusted tip separately. Full opening verifies the
// entire graph, including unqueried siblings, by recomputing every transition.
export function open(bytes,pin,order=grid) {
  const saved=JSON.parse(bytes)
  checkFrontier(saved,pin)
  const events=Object.values(saved.events).sort((a,b)=>a.step-b.step)
  assert.equal(events.length,saved.step+1,'incomplete ledger')
  let state=initial()
  for (const e of events.slice(1)) state=advance(state,e.command,order)
  assert.deepEqual(saved,state,'replay disagrees with saved specimen')
  return state
}
