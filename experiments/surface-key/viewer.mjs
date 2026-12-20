import {readFileSync} from 'node:fs'
import {cross,sub,dot} from '../hilbert-volume/geometry.mjs'
import {unit,length,surfaces} from './geometry.mjs'
import {cutNewFaces} from './specimen.mjs'

// Make a true-scale crop in the local tangent frame of each successful
// first encounter. Keep the actual polygon edges, including Hilbert cuts.
export function crop(world,result,solid){
  const {p,n}=solid.crystal
  const u=unit(sub(solid.crystal.base[1],solid.crystal.base[0])),w=cross(u,n)
  const scale=1e6
  const local=x=>[u,n,w].map(axis=>Math.round(dot(axis,sub(x,p))*scale)/scale)
  const add=result.trace[1].next.solids.filter(s=>s.region===solid.region)
  const faces=cutNewFaces(world,add.flatMap(surfaces))
  const patches=[]
  for(const f of world.buckets[solid.region]){
    if(f.buried)continue
    const r=Math.max(...f.v.map(x=>length(sub(x,f.v[0]))))
    if(length(sub(f.v[0],p))>2.25+r)continue
    patches.push([f.id===solid.surface?1:f.owner===solid.host?0:2,f.v.map(local)])
  }
  for(const f of faces)patches.push([add.findIndex(s=>s.id===f.owner)+3,f.v.map(local)])
  const event=result.trace[0].events.find(e=>e.deposit===solid.id)
  return {surface:solid.surface,cap:solid.id+'/1',host:solid.host,
    fragments:event.geometry.footprint.fragments.length,base:solid.crystal.base.map(local),patches}
}
export function html({detail:{world,result},control,evidence}){
  const read=file=>readFileSync(new URL(file,import.meta.url),'utf8')
  const crops=result.trace[0].next.solids.map(s=>crop(world,result,s))
  const blocked=evidence.pulses[0].events.filter(e=>!e.key_fit)
  const payload={crops,control,blocked}
  return read('template.html').replace('/*DATA*/null',()=>JSON.stringify(payload))
    .replace('/*SCRIPT*/',()=>read('display.mjs'))
}
