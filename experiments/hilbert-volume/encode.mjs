import {readHeader,xyz,children,dot,sub,measure} from './geometry.mjs'
import {gzipSync,gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
export const digest=data=>createHash('sha256').update(data).digest('hex')
export function source(gz){
  const raw=gunzipSync(gz),[meta,offset]=readHeader(raw)
  const {parts,origin,size}=meta
  if(meta.format!=='triangle-soup-mm-v1'||origin?.length!==3||!origin.every(Number.isFinite)||!(size>0)||!Number.isFinite(size)||!parts.length||parts.length>65535)throw Error('bad source')
  let i=offset
  const faces=[]
  for(const [part,p] of parts.entries()){
    if(!Number.isSafeInteger(p.triangles)||p.triangles<1||!Number.isSafeInteger(p.owner))throw Error('bad part')
    for(let n=0;n<p.triangles;n++){
      const v=Array.from({length:3},()=>origin.map(min=>{
        const x=raw.readDoubleLE(i);i+=8
        if(!(x>=min&&x<=min+size))throw Error('vertex outside root cube')
        return x
      }))
      const m=measure(v)
      if(!m.area)throw Error('degenerate input face')
      faces.push({face:faces.length,part,owner:p.owner,v,...m})
    }
  }
  if(i!==raw.length)throw Error('source trailing bytes')
  return {parts,origin,size,faces,sourceHash:digest(raw)}
}

// This is a feasibility test for one representative support plane, not a
// claim that the largest polygon is the optimal fit. Keep full boundaries.
export function complexity(q,limitMm) {
  if(q.length<2)return 0
  let ref=q[0]
  for(const p of q){
    if(p.owner!==ref.owner)return 1
    if(p.area>ref.area)ref=p
  }
  for(const p of q){
    if(dot(ref.n,p.n)<Math.cos(Math.PI/12))return 2
    for(const v of p.v)if(Math.abs(dot(ref.n,sub(v,ref.v[0])))>limitMm)return 2
  }
  return 0
}
function summary(){
  return {nodes:0,blank:0,wallOnly:0,crystalsOnly:0,both:0,multipleCrystals:0,ownerConflict:0,planeConflict:0,splits:0}
}
function census(row,q,reason){
  row.nodes++
  if(!q.length){row.blank++;return}
  const owners=new Set(q.map(p=>p.owner))
  const wall=owners.delete(-1)
  if(owners.size>1)row.multipleCrystals++
  if(wall&&owners.size)row.both++
  else if(wall)row.wallOnly++
  else row.crystalsOnly++
  if(reason===1)row.ownerConflict++
  if(reason===2)row.planeConflict++
}
export function encode(input,depth=0){
  if(![0,1,2].includes(depth))throw RangeError('depth')
  const {parts,origin,size,sourceHash}=input
  const index=[],records=[],levels=Array.from({length:depth+1},summary)
  let buf=Buffer.allocUnsafe(1048576),i=0,total=0,patches=0,wide=0,leaves=0,triangles=0
  const limitMm=.05
  const reserve=n=>{
    if(i+n>buf.length){
      records.push(buf.subarray(0,i));total+=i;i=0
      buf=Buffer.allocUnsafe(1048576)
    }
  }
  function patch(p,min,side) {
    const normal=p.n.map(Math.abs),k=normal.indexOf(Math.max(...normal)),u=(k+1)%3,v=(k+2)%3
    const A=-p.n[u]/p.n[k],B=-p.n[v]/p.n[k]
    const C=dot(p.n,sub(p.v[0],min))/(p.n[k]*side)
    const vals=[A,B,C]
    for(const x of p.v)vals.push((x[u]-min[u])/side,(x[v]-min[v])/side)
    // A slender patch can vanish when rounded. Test its projected
    // area vector before selecting binary32 and keep binary64 if needed.
    const small=vals.map(Math.fround)
    const q=[]
    for(let j=3;j<small.length;j+=2)q.push([small[j],small[j+1],small[0]*small[j]+small[1]*small[j+1]+small[2]])
    const projected=measure(q)
    const full=Math.abs(projected.area*side*side-p.area)>1e-4*p.area ||
        projected.n[2]*p.n[k]<=0
    reserve(260)
    buf.writeUInt16LE(p.part,i);i+=2
    buf.writeUInt32LE(p.face,i);i+=4
    buf[i++]=k+4*p.v.length+(full?128:0)
    for(const x of vals){
      if(full)buf.writeDoubleLE(x,i)
      else buf.writeFloatLE(x,i)
      i+=full?8:4
    }
    if(full)wide++
    patches++
    triangles+=p.v.length-2
  }
  function visit(q,h,bits,min,side){
    const level=bits-4
    let why=0
    if(level>=0){
      if(level===0)index.push(total+i)
      why=complexity(q,limitMm)
      census(levels[level],q,why)
      if(level===depth||!why){
        reserve(9)
        buf[i++]=level
        buf.writeUInt32LE(h,i);i+=4
        buf.writeUInt32LE(q.length,i);i+=4
        leaves++
        for(const p of q)patch(p,min,side)
        return
      }
      levels[level].splits++
    }
    const bins=children(q,min,side)
    for(let child=8*h;child<8*h+8;child++){
      const g=xyz(child,bits+1)
      const id=(g[0]&1)+2*(g[1]&1)+4*(g[2]&1)
      visit(bins[id],child,bits+1,g.map((x,k)=>origin[k]+x*(side/2)),side/2)
    }
  }
  visit(input.faces,0,0,origin,size)
  index.push(total+i)
  records.push(buf.subarray(0,i))
  const stats={levels,leaves,patches,triangles,wide}
  const header={format:'hilbert-patches-v1',sourceHash,base:16,depth,origin,size,parts,index,limitMm,...stats}
  const raw=Buffer.concat([Buffer.from(JSON.stringify(header)+'\n'),...records])
  return {stats,raw,gz:gzipSync(raw,{level:5})}
}
