import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {hash} from '../four-node/plane.mjs'
import {measure,sub,dot} from '../hilbert-volume/geometry.mjs'
import {input,scene,faceId} from './specimen.mjs'
import {inspect,shape,length} from './geometry.mjs'
import {initial,pulse,plan,stock,why} from './pulse.mjs'
import {study,run} from './study.mjs'
import {html} from './viewer.mjs'

const published=JSON.parse(readFileSync(new URL('evidence.json',import.meta.url)))
const data=input(),world=scene(data)
const [wall,galena]=world.targets
const event=(r,id)=>r.events.find(e=>e.id===id)
const deposits=r=>r.events.filter(e=>e.key_fit)
const first=pulse(world,initial(world))
const second=pulse(world,first.next)

test('one frozen key feeds both host types with no substrate dispatch or double spend',()=>{
  assert.equal(new Set(first.events.map(e=>e.key)).size,1)
  assert(first.events.every(e=>e.key===hash(stock)))
  assert.deepEqual(deposits(first).map(e=>[e.geometry.site.owner,e.packet]),[[-1,'P1'],[5,'P2']])
  assert.deepEqual(first.next.broth.packets,['P3','P4'])
  assert.deepEqual(stock.packets,['P1','P2','P3','P4'])
  for(const e of deposits(first)){
    const {site,footprint}=e.geometry
    assert(footprint.supported&&Math.abs(footprint.fraction-1)<1e-10)
    assert(footprint.gap<1e-10)
    const c=first.next.solids.find(x=>x.id===e.deposit).crystal
    assert.deepEqual(c.p,site.point)
    assert(Math.abs(length(sub(c.top,c.p))-shape.height)<1e-10)
  }
})
test('every new galena grain has six square faces, twelve equal edges and right angles',()=>{
  assert.equal(stock.species,'PbS')
  for(const {crystal:c} of second.next.solids){
    assert.equal(c.faces.length,6)
    const edges=new Set()
    for(const v of c.faces){
      assert.equal(v.length,4)
      for(let i=0;i<4;i++){
        const a=sub(v[(i+1)%4],v[i]),b=sub(v[(i+3)%4],v[i])
        assert(Math.abs(length(a)-.48)<1e-10)
        assert(Math.abs(dot(a,b))<1e-10)
        edges.add([v[i].join(','),v[(i+1)%4].join(',')].sort().join('|'))
      }
    }
    assert.equal(edges.size,12)
  }
})
test('a wall and a body with identical geometry have identical physical admission',()=>{
  const rows=world.buckets[wall.id]
  const changed=rows.map(p=>p.id===wall.id?{...p,kind:'body',owner:902}:p)
  const a=inspect(rows,wall,world.seed),b=inspect(changed,wall,world.seed)
  assert.equal(b.site.owner,902)
  assert.deepEqual(a.crystal,b.crystal)
  assert.deepEqual(a.footprint,b.footprint)
  assert.equal(a.reason,b.reason)
})
test('a buried face, coating, nearer face of the same crystal and a second crystal deny access',()=>{
  const blocked=first.events.filter(e=>!e.key_fit)
  assert.deepEqual(blocked.map(e=>[e.id,e.reason,e.geometry.blocker?.owner]),[
    [faceId(22567),'path_blocked',32],[faceId(48289),'path_blocked',2],
    [faceId(73355),'path_blocked',5],[faceId(74054),'behind_wall',undefined]
  ])
  for(const e of blocked){
    assert(e.predicate_aligned&&e.inventory_sufficient)
    assert.equal(e.requested,0)
    assert.equal(e.reaction,'none')
    assert.equal(e.packet,null)
  }
  const coated=world.targets.find(t=>t.id===faceId(22567))
  const removed=world.buckets[coated.id].filter(f=>f.kind!=='surface')
  assert.equal(inspect(removed,coated,world.seed).reason,'ready')
})
test('a clear centre cannot authorize a floating or intersecting cube',()=>{
  const sheet=(id,x1,x2,z)=>{
    const v=[[x1,-1,z],[x2,-1,z],[x2,1,z],[x1,1,z]]
    return {id,owner:42,kind:'body',buried:false,v,n:measure(v).n}
  }
  const t={id:'same',aim:[0,0,0]},seed=[0,0,2]
  const left=sheet('same',-1,0,0),right=sheet('same',0,1,0)
  const both=inspect([left,right],t,seed)
  assert.equal(both.reason,'ready')
  assert.equal(both.footprint.fragments.length,2)
  assert.equal(inspect([left],t,seed).reason,'insufficient_support')
  // A different surface owner cannot supply the missing half of the base.
  assert.equal(inspect([left,{...right,id:'other',owner:101}],t,seed).reason,'insufficient_support')
  assert.equal(inspect([left,right,sheet('obstacle',.1,.15,.35)],t,seed).reason,'occupied_volume')
  assert.equal(inspect([left,right,sheet('obstacle',-.1,.15,.35)],t,seed).reason,'path_blocked')
  assert.throws(()=>inspect([],t,seed),/missing target/)
})
test('publication covers both old sites and admits the new caps only on the next pulse',()=>{
  assert.equal(first.events.length,6)
  assert.equal(second.events.length,8)
  for(const e of deposits(first)){
    const repeat=event(second,e.id)
    assert.equal(repeat.reason,'path_blocked')
    assert.equal(repeat.geometry.blocker.owner,e.deposit)
    assert.equal(repeat.requested,0)
  }
  assert.deepEqual(deposits(second).map(e=>[e.id,e.geometry.site.owner,e.packet]),[
    ['G1/1','G1','P3'],['G2/1','G2','P4']
  ])
  const history=why(second.next,'G4')
  assert.deepEqual(history.material,{packet:'P4',source:'initial broth',step:2})
  assert.deepEqual(history.support,[{host:'G2',surface:'G2/1'},{host:5,surface:galena.id}])
  assert.equal(history.earlierHostHistory,'unavailable')
  assert.deepEqual(second.next.initialComponents,{Pb:4,S:4,charge:0})
  assert.equal(second.next.broth.packets.length,0)
  assert.deepEqual(plan(world,second.next).filter(x=>x.event.reason==='stock_exhausted').map(x=>x.event.id),['G3/1','G4/1'])
})
test('supply, predicate and drive are distinct gates, and low stock is apportioned once',()=>{
  for(const [change,reason] of [[{packets:[]},'stock_exhausted'],[{height:1},'predicate_mismatch'],[{drive:0},'drive_blocked']]){
    const before=initial(world,{...stock,...change})
    const r=pulse(world,before)
    assert.deepEqual(r.next.broth,before.broth)
    for(const {id} of [wall,galena]){
      const e=event(r,id)
      assert.equal(e.reason,reason)
      assert(!e.key_fit&&!e.requested&&!e.packet)
      if(reason==='stock_exhausted')assert(e.predicate_aligned&&!e.inventory_sufficient)
    }
  }
  const one=initial(world,{...stock,packets:['P1']})
  const r=pulse(world,one,true)
  assert.deepEqual(r,pulse(world,one))
  assert.equal(event(r,wall.id).packet,'P1')
  const miss=event(r,galena.id)
  assert.equal(miss.reason,'stock_contested')
  assert.equal(miss.shortfall,1)
  assert(!miss.inventory_sufficient&&!miss.key_fit)
  assert.throws(()=>initial(world,{...stock,packets:['P1','P1']}))
})
test('material membership, support and replay survive reversal and saved-state reopening',()=>{
  const before=initial(world,{...stock,packets:stock.packets.slice().reverse()})
  assert.deepEqual(pulse(world,before,true),first)
  const saved=JSON.parse(JSON.stringify(first.next))
  assert.deepEqual(pulse(world,saved),second)
  saved.solids[1].surface=wall.id
  assert.throws(()=>pulse(world,saved),/pre-state/)
  assert.deepEqual(run({...world,targets:world.targets.slice().reverse()}),run(world))
})
test('source, 16³ and refined meshes agree, including full-mesh intersection controls and published data',()=>{
  const report=study(data)
  assert.deepEqual(report.evidence,published)
  assert.deepEqual(report.evidence.layouts.refined.contacts.map(c=>c.fragments.length),[4,3,2,2])
  assert(report.evidence.layouts.fixed.maxDriftMm<3e-7)
  assert(report.evidence.layouts.refined.maxDriftMm<3e-7)
  assert(!html(report).includes('/*DATA*/null'))
})
