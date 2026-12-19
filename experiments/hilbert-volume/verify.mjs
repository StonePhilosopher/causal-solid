import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {openVolume,measure,sub,dot,cross} from './geometry.mjs'

// Check against the source triangle, not a matching global surface area.
// Every reconstructed corner must lie in that triangle's plane and within
// its three edge half-spaces, up to local binary32 rounding.
export function verify(input,gz){
  const areas=new Float64Array(input.faces.length)
  const owners=Array.from({length:4096},()=>new Set())
  let planeMm=0,outsideMm=0,triangles=0,wide=0
  const {meta,leaves}=openVolume(gunzipSync(gz),({v,cell,part,face,wide:w})=>{
    const a=input.faces[face]
    if(!a||part!==a.part)throw Error('incorrect source identity')
    const m=measure(v)
    if(m.area>1e-12&&dot(m.n,a.n)<.99999)throw Error('winding changed')
    areas[face]+=m.area
    for(const p of v)planeMm=Math.max(planeMm,Math.abs(dot(sub(p,a.v[0]),a.n)))
    for(let i=0;i<3;i++){
      const b=a.v[i],e=sub(a.v[(i+1)%3],b),outward=cross(e,a.n)
      const l=Math.hypot(...e)
      for(const p of v)outsideMm=Math.max(outsideMm,dot(outward,sub(p,b))/l)
    }
    owners[cell.base].add(a.owner)
    if(w)wide++
    triangles+=v.length-2
  })
  assert.deepEqual(meta.parts,input.parts)
  assert.equal(meta.sourceHash,input.sourceHash)
  assert.deepEqual(meta.origin,input.origin)
  assert.equal(meta.size,input.size)
  assert.equal(leaves,meta.leaves)
  assert.equal(triangles,meta.triangles)
  assert.equal(wide,meta.wide)
  let total=0,absolute=0,maxAreaErrorMm2=0
  for(const f of input.faces){
    const error=Math.abs(areas[f.face]-f.area)
    assert(areas[f.face]>0,'missing source triangle '+f.face)
    maxAreaErrorMm2=Math.max(error,maxAreaErrorMm2)
    total+=f.area;absolute+=error
  }
  assert(planeMm<2e-6&&outsideMm<2e-6,'corner drift')
  assert(maxAreaErrorMm2<2e-5&&absolute/total<1e-5,'area drift')
  const most=Math.max(...owners.map(s=>s.size))
  const h=owners.findIndex(s=>s.size===most)
  const ids=[...owners[h]].sort((a,b)=>a-b)
  const figures={verifiedFaces:areas.length,planeMm,outsideMm,maxAreaErrorMm2,
    sumAbsoluteAreaErrorFraction:absolute/total,mostOwners:{h,ids}}
  return {figures,owners}
}
