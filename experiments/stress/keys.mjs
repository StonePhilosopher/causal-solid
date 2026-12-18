// Invented workloads. Every pulse has one signed drive and a spatial target.
// The key is supplied one pulse at a time, independently of the physical field.
import assert from 'node:assert/strict'
import { squareDistance } from '../spatial-key/plan.mjs'

export const profiles=['uniform','point','band','blocks','checker','sampled','straddle','soak']
export function schedule(profile,side,steps,tile=side/2) {
  assert(profiles.includes(profile),'unknown profile')
  assert(Number.isInteger(side) && side>=4 && side<=2048 && (side&(side-1))===0,'invalid side')
  assert(Number.isInteger(steps) && steps>=1 && steps<=1024,'invalid steps')
  assert(Number.isInteger(tile) && tile>=1 && tile<=side/2 && (tile&(tile-1))===0,'invalid tile')
  const flat=(value,drive)=>({kind:'flat',value,drive})
  return Array.from({length:steps},(_,t)=>{
    const k=Math.floor(t/2)
    const point={kind:'distance',u:(side/2+17*k)%side,v:(side/2+7*k)%side,drive:2}
    const band={kind:'band',c:side-1-(k%(side/2)),drive:2}
    const noise={kind:'sampled',seed:(20261218+t*7321)>>>0,drive:2}
    if (profile==='straddle') return t?{kind:'tiles',tile:1,scale:2,drive:1}:flat(0,1)
    if (profile==='point') return t%2?flat(2,1):point
    if (profile==='soak') return [point,flat(2,1),band,flat(3,-2),noise,flat(2,-2),
      flat(1,-1),flat(0,0)][t%8]
    if (t%2) return flat(2,-2)
    if (profile==='uniform') return flat(0,2)
    if (profile==='band') return band
    if (profile==='sampled') return noise
    return {kind:'tiles',tile:profile==='checker'?1:tile,scale:1,drive:2}
  })
}

// The sampled input is materialized by both lanes. Only the adaptive
// lane builds its integral image. The timer includes both operations.
export function sample(key,side) {
  if (key.kind!=='sampled') return null
  let seed=key.seed
  const pixels=new Uint8Array(side*side)
  for (let i=0;i<pixels.length;i++) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    pixels[i]=seed>>>31
  }
  return pixels
}
export function integral(pixels,side) {
  if (!pixels) return null
  const stride=side+1,prefix=new Uint32Array(stride**2)
  for (let y=0;y<side;y++) {
    let count=0
    for (let x=0;x<side;x++) {
      count+=pixels[y*side+x]
      const j=y*stride+x+1
      prefix[j+stride]=prefix[j]+count
    }
  }
  return prefix
}

// The dense reference evaluates each exact tooth without using bounds.
export function target(key,x,y,i,pixels) {
  switch (key.kind) {
    case 'flat': return key.value
    case 'distance': return (x-key.u)**2+(y-key.v)**2
    case 'band': return Math.abs(x+y-key.c)
    case 'tiles': return ((Math.floor(x/key.tile)+Math.floor(y/key.tile))%2)*key.scale
    case 'sampled': return pixels[i]
    default: throw Error('unknown key')
  }
}

export function bounds(key,x,y,size,side,prefix) {
  switch (key.kind) {
    case 'flat': return {lo:key.value,hi:key.value}
    case 'distance': return squareDistance(key.u,key.v,x,y,size)
    case 'band': {
      const a=x+y-key.c,b=a+2*(size-1)
      return {lo:Math.max(0,a,-b),hi:Math.max(Math.abs(a),Math.abs(b))}
    }
    case 'tiles': {
      // All covers and tiles are aligned powers of two.
      if (size>key.tile) return {lo:0,hi:key.scale}
      const value=(((x/key.tile|0)^(y/key.tile|0))&1)*key.scale
      return {lo:value,hi:value}
    }
    case 'sampled': {
      const a=y*(side+1)+x,b=a+size*(side+1)
      const ones=prefix[b+size]-prefix[b]-prefix[a+size]+prefix[a]
      return {lo:Number(ones===size*size),hi:Number(ones!==0)}
    }
    default: throw Error('unknown key')
  }
}
