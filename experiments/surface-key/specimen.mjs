import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {source,digest} from '../hilbert-volume/encode.mjs'
import {openVolume,measure,sub,dot,children,xyz} from '../hilbert-volume/geometry.mjs'
import {incenter} from './geometry.mjs'

const read=name=>readFileSync(new URL('../hilbert-volume/'+name,import.meta.url))
const pin=JSON.parse(read('measurements.json'))
export const seed=Object.freeze([0,0,0])
// Deliberately selected after inspecting the MVT scene. They are probes,
// not a frequency sample. IDs are zero-based source triangle numbers.
export const probes=Object.freeze([22050,70483,22567,73355,74054,48289])

export function input(){
  const data=source(read('specimen.soup.gz'))
  assert.equal(data.sourceHash,pin.sourceSha256)
  return data
}

// Keep whole polygons in a generous tube around each probe. The sphere
// about the polygon's first vertex encloses its convex hull. This broad
// phase does not decide contact. All growth and rays stay inside the tube.
export const tube=3
function corridor(aim){
  const d=sub(aim,seed),den=dot(d,d)
  return (a,r)=>{
    const t=Math.max(0,Math.min(1,((a[0]-seed[0])*d[0]+(a[1]-seed[1])*d[1]+(a[2]-seed[2])*d[2])/den))
    return (a[0]-seed[0]-t*d[0])**2+(a[1]-seed[1]-t*d[1])**2+(a[2]-seed[2]-t*d[2])**2<=(r+tube)**2
  }
}
export const faceId=i=>'F'+String(i).padStart(6,'0')
export function scene(data,raw=null,selection=probes){
  const targets=selection.map(i=>({id:faceId(i),aim:incenter(data.faces[i].v)}))
  const near=targets.map(x=>corridor(x.aim))
  const buckets=Object.fromEntries(targets.map(x=>[x.id,[]]))
  const gather=({face,v,part,cell})=>{
    const a=v[0]
    let r2=0,row
    for(let k=1;k<v.length;k++){
      const b=v[k]
      r2=Math.max(r2,(a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2)
    }
    const radius=Math.sqrt(r2)
    for(let j=0;j<targets.length;j++)if(near[j](a,radius)){
      if(!row){
        const {owner,kind,buried,label}=data.parts[part]
        row={id:faceId(face),v,n:measure(v).n,owner,kind,buried,label,
          cell:cell?cell.level+':'+cell.h:null}
      }
      buckets[targets[j].id].push(row)
    }
  }
  let layout='reference'
  const leaves=new Set()
  if(raw){
    const {meta}=openVolume(raw,gather,c=>leaves.add(c.level+':'+c.h))
    layout=meta.depth===0?'fixed':'refined'
    assert.equal(meta.sourceHash,data.sourceHash)
    assert.equal(digest(raw),pin[layout].rawSha256)
  }else for(const f of data.faces)gather(f)
  return {hash:data.sourceHash,layout,targets,buckets,seed,origin:data.origin,size:data.size,leaves}
}

// Carry each newly made face into the same live cover as its substrate.
// The cut polygons share a single face ID. We do not retune the tree mid-pulse.
export function cutNewFaces(world,faces){
  if(world.layout==='reference'||!faces.length)return faces
  const out=[]
  function visit(q,bits,h,min,side){
    if(!q.length)return
    const cell=(bits-4)+':'+h
    if(bits>=4&&world.leaves.has(cell)){
      for(const f of q)out.push({...f,cell})
      return
    }
    assert(bits<6,'incomplete destination cover')
    const bins=children(q,min,side)
    for(let child=h*8;child<h*8+8;child++){
      const g=xyz(child,bits+1)
      const bin=(g[0]&1)+2*(g[1]&1)+4*(g[2]&1)
      visit(bins[bin],bits+1,child,g.map((x,i)=>world.origin[i]+x*side/2),side/2)
    }
  }
  visit(faces,0,0,world.origin,world.size)
  for(const f of faces){
    const area=out.filter(x=>x.id===f.id).reduce((a,b)=>a+measure(b.v).area,0)
    assert(Math.abs(area-measure(f.v).area)<1e-10,'new surface lost at cut')
  }
  return out
}
