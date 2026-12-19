// A witness specific to the frozen triangle soup. This says nothing about
// placement at nucleation time or about contact in a chemistry model.
import assert from 'node:assert/strict'
import {dot,sub,cross} from './geometry.mjs'

const inside=(tri,p)=>tri.v.every((a,i)=>
  dot(tri.n,cross(sub(tri.v[(i+1)%3],a),sub(p,a)))>1e-10)

function crosses(a,b){
  return a.v.some((p,i)=>{
    const q=a.v[(i+1)%3]
    const d=dot(b.n,sub(p,b.v[0])),e=dot(b.n,sub(q,b.v[0]))
    if(d*e>=-1e-12)return false
    return inside(b,p.map((x,k)=>x+(q[k]-x)*d/(d-e)))
  })
}
export function contact(input){
  const kind=f=>input.parts[f.part].kind
  const {faces}=input
  // The numbered faces refer to the independent reference, before node cuts.
  const guest=faces[311251],host=faces[72145]
  assert(guest.owner===86&&host.owner===5&&kind(guest)==='body'&&kind(host)==='body')
  const point=guest.v[2]
  const signed=p=>dot(host.n,sub(p,host.v[0]))
  const gap=signed(point)
  assert(gap>0)
  const projection=point.map((x,i)=>x-gap*host.n[i])
  assert(inside(host,projection),'the perpendicular must land inside the host triangle')
  // These half-spaces bound every point of both surfaces by convexity.
  // The vertex and its projection realize the bound, so it is tight.
  for(const f of faces){
    if(f.owner===5&&kind(f)==='body')assert(f.v.every(x=>signed(x)<1e-9))
    if(f.owner===86&&kind(f)==='body')assert(f.v.every(x=>signed(x)>gap-1e-9))
  }
  const hosts=faces.filter(f=>f.owner===5&&kind(f)==='body')
  for(const a of faces)if(a.owner===86&&kind(a)==='satellite'){
    for(const b of hosts)if(crosses(a,b)||crosses(b,a)){
      return {bodyGapMm:gap,guestFace:guest.face,hostFace:host.face,point,projection,
        crossingSatelliteFace:a.face,crossingHostFace:b.face}
    }
  }
  throw Error('expected satellite crossing missing')
}
