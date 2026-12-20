import assert from 'node:assert/strict'
import {hash,immutable} from '../four-node/plane.mjs'
import {sub} from '../hilbert-volume/geometry.mjs'
import {encode} from '../hilbert-volume/encode.mjs'
import {scene} from './specimen.mjs'
import {stock,initial,pulse,plan,why,outcome} from './pulse.mjs'
import {certify} from './reference.mjs'
import {length} from './geometry.mjs'

export function run(world,key=stock,reverse=false){
  const before=initial(world,key)
  const one=pulse(world,before,reverse)
  const two=pulse(world,one.next,reverse)
  const trace=[one,two]
  return immutable({before,trace,commitment:hash(trace.map(outcome)),
    ancestry:two.next.solids.map(s=>why(two.next,s.id))})
}
export function controls(world){
  const cases={}
  for(const drive of [0,1])for(let count=0;count<=4;count++){
    const key={...stock,drive,packets:stock.packets.slice(0,count)}
    const result=run(world,key)
    assert.equal(result.trace[1].next.solids.length,drive?count:0)
    cases[drive+'-'+count]=result.trace.map(r=>({
      events:r.events.map(e=>[e.id,e.reason,e.packet,e.deposit]),
      remaining:r.next.broth.packets
    }))
  }
  const missed=run(world,{...stock,height:1})
  assert(!missed.trace[1].next.solids.length)
  cases.mismatch=missed.trace[0].events.map(e=>[e.id,e.reason])
  return cases
}
function compare(a,b){
  assert.equal(a.commitment,b.commitment)
  assert.deepEqual(a.ancestry,b.ancestry)
  let maxDriftMm=0,maxNormalDelta=0
  const comparePoint=(x,y)=>{maxDriftMm=Math.max(maxDriftMm,length(sub(x,y)))}
  for(const [step,r] of a.trace.entries()){
    const other=b.trace[step]
    for(const [i,e] of r.events.entries()){
      const g=other.events[i].geometry
      comparePoint(e.geometry.site.point,g.site.point)
      maxNormalDelta=Math.max(maxNormalDelta,length(sub(e.geometry.site.normal,g.site.normal)))
      if(e.geometry.blocker?.point)comparePoint(e.geometry.blocker.point,g.blocker.point)
    }
    for(const [i,s] of r.next.solids.entries()){
      const c=other.next.solids[i].crystal
      for(let j=0;j<s.crystal.base.length;j++){
        comparePoint(s.crystal.base[j],c.base[j])
        comparePoint(s.crystal.cap[j],c.cap[j])
      }
    }
  }
  assert(maxDriftMm<2e-6&&maxNormalDelta<2e-6,'different contacts')
  return {maxDriftMm,maxNormalDelta}
}

// Each lane independently resolves intersection points, planes, exposure,
// clipping, deposits and history from the same six physical probe requests.
export function study(data,archive=depth=>encode(data,depth).raw){
  let baseline,control,detail
  const layouts={}
  for(const depth of [null,0,2]){
    const world=scene(data,depth===null?null:archive(depth))
    const result=run(world)
    baseline??=result
    assert.deepEqual(run(world,stock,true),result)
    const suite=controls(world)
    control??=suite
    assert.deepEqual(suite,control)
    const [one,two]=result.trace
    const proof=certify(data,one,two.next)
    const third=plan(world,two.next).map(x=>x.event).filter(e=>e.id==='G3/1'||e.id==='G4/1')
    assert.equal(third.length,2)
    assert(third.every(e=>e.reason==='stock_exhausted'&&!e.requested))
    layouts[world.layout]={...compare(baseline,result),proof,contacts:result.trace.flatMap(r=>
      r.events.filter(e=>e.packet).map(e=>({site:e.id,packet:e.packet,deposit:e.deposit,
        point:e.geometry.site.point,...e.geometry.footprint})))}
    if(depth===2)detail={world,result}
  }
  const evidence={source:data.sourceHash,seed:detail.world.seed,addresses:detail.world.targets,
    initialKey:stock,commitment:baseline.commitment,controlHash:hash(control),
    pulses:baseline.trace.map(r=>({number:r.step,stock:r.next.broth.packets,events:r.events.map(e=>({
      site:e.id,host:e.geometry.site.owner,key_fit:e.key_fit,reason:e.reason,
      blocker:e.geometry.blocker?.id??null,packet:e.packet,deposit:e.deposit
    }))})),ancestry:baseline.ancestry,layouts}
  return {evidence,control,detail}
}
