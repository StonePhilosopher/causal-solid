import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {xyz,openVolume,readHeader,measure,sub,children} from './geometry.mjs'
import {source,encode,complexity,digest} from './encode.mjs'
import {verify} from './verify.mjs'
import {contact} from './contact.mjs'
import {model} from './model.mjs'
import {refinement} from './viewer.mjs'

const read=name=>readFileSync(new URL(name,import.meta.url))
const published=JSON.parse(read('measurements.json'))
function example(faces){
  const parts=faces.map(([owner])=>({owner,label:owner===-1?'wall':'mineral',kind:owner===-1?'wall':'body',buried:false,triangles:1}))
  const header={format:'triangle-soup-mm-v1',origin:[0,0,0],size:16,parts}
  const vals=faces.flatMap(([,v])=>v.flat())
  const raw=Buffer.alloc(vals.length*8)
  vals.forEach((x,i)=>raw.writeDoubleLE(x,i*8))
  return source(gzipSync(Buffer.concat([Buffer.from(JSON.stringify(header)+'\n'),raw])))
}
const a=[[1,0,0],[1,2,0],[1,0,2]],b=[[1,0,0],[1,2,0],[0,0,2]]
test('every Hilbert rank is unique, contiguous across a face and nested in the right parent',()=>{
  for(const bits of [4,5,6]){
    const n=1<<bits,seen=new Uint8Array(n**3)
    let last
    for(let h=0;h<n**3;h++){
      const p=xyz(h,bits)
      const k=p[0]+n*(p[1]+n*p[2])
      assert(!seen[k]&&p.every(x=>x>=0&&x<n))
      seen[k]=1
      if(last)assert.equal(sub(p,last).reduce((s,x)=>s+Math.abs(x),0),1)
      const parent=xyz(h>>3,bits-1)
      assert(p.every((x,i)=>(x>>1)===parent[i]))
      last=p
    }
    assert(seen.every(Boolean))
  }
  // Every interior base cell has six physical face neighbors and only two path neighbors.
  const p=xyz(1999)
  assert.deepEqual(p,[4,10,1])
  assert.equal(Array.from({length:4096},(_,i)=>xyz(i)).filter(q=>Math.hypot(...sub(p,q))===1).length,6)
  for(const bad of [-1,4096,.25,NaN])assert.throws(()=>xyz(bad),RangeError)
})
test('a median face belongs to one side only, even at a cube corner',()=>{
  const parts=children([{v:a,owner:1,...measure(a)}],[0,0,0],2)
  const pieces=parts.flat()
  assert(parts.every((bin,i)=>i%2||bin.length===0))
  assert.equal(pieces.reduce((s,p)=>s+measure(p.v).area,0),2)
  const input=example([[-1,a],[1,b]])
  for(const depth of [0,1,2]){
    const {gz,raw}=encode(input,depth)
    verify(input,gz)
    openVolume(raw,({cell,face})=>{
      if(face===0)assert.equal(cell.origin[0],1)
    })
  }
})
test('a different owner, a fold or two parallel sheets can trigger independent splits',()=>{
  const p={owner:1,v:a,...measure(a)}
  assert.equal(complexity([p,p],.05),0)
  assert.equal(complexity([p,{...p,owner:2}],.05),1)
  assert.equal(complexity([p,{owner:1,v:b,...measure(b)}],.05),2)
  const shift=dx=>a.map(([x,y,z])=>[x+dx,y,z])
  assert.equal(complexity([p,{...p,v:shift(.04)}],.05),0)
  assert.equal(complexity([p,{...p,v:shift(.06)}],.05),2)
  const {raw,stats}=encode(example([[1,a],[2,a]]),2)
  assert(stats.levels[0].splits>0)
  assert(stats.leaves<64**3)
  openVolume(raw,({cell})=>assert.equal(cell.level,2))
})
test('bad input, missing leaves, misaddressing and silent face substitution are detected',()=>{
  assert.throws(()=>example([[1,[[0,0,0],[0,1,0],[0,0,0]]]]),/degenerate/)
  assert.throws(()=>example([[1,[[17,0,0],[0,1,0],[0,0,0]]]]),/outside/)
  const input=example([[1,a],[2,b]])
  const {raw}=encode(input)
  const [meta,head]=readHeader(raw)
  assert.throws(()=>openVolume(raw.subarray(0,-2)))
  const x=Buffer.from(raw)
  x.writeUInt32LE(1,head+1)
  assert.throws(()=>openVolume(x),/address/)
  const y=Buffer.from(raw),start=meta.index.find(offset=>raw.readUInt32LE(head+offset+5)>0)
  const part=y.readUInt16LE(head+start+9)
  y.writeUInt16LE(1-part,head+start+9)
  assert.throws(()=>verify(input,gzipSync(y)),/identity/)
})
test('the two display bodies are separated while a satellite intersects the host',()=>{
  const actual=contact(source(read('specimen.soup.gz')))
  assert(Math.abs(actual.bodyGapMm-.480971378)<1e-8)
  assert.deepEqual(actual,published.displayContact)
})
test('fixed and refined archives recover all surfaces, preserve owner sets and rebuild the GLB',()=>{
  const input=source(read('specimen.soup.gz'))
  assert.equal(input.sourceHash,published.sourceSha256)
  assert.equal(input.faces.length,314209)
  const ids=new Set(input.parts.filter(p=>!p.buried&&p.owner!==-1).map(p=>p.owner))
  assert.equal(ids.size,45)
  let previous
  for(const [depth,row] of [[0,published.fixed],[2,published.refined]]){
    const {stats,raw,gz}=encode(input,depth)
    assert.equal(digest(raw),row.rawSha256)
    assert.deepEqual(stats.levels,row.levels)
    const {figures,owners}=verify(input,gz)
    assert.equal(figures.verifiedFaces,input.faces.length)
    assert.equal(figures.mostOwners.h,1999)
    assert.equal(figures.mostOwners.ids.length,39)
    assert(figures.planeMm<5e-7&&figures.outsideMm<5e-7)
    if(depth){
      assert.deepEqual(owners,previous)
      const guide=refinement(raw,input.sourceHash)
      assert.equal(guide.filter(x=>x>0).length,1005)
      assert.equal(guide.reduce((n,g)=>n+1+7*(g.toString(2).match(/1/g)||[]).length,0),stats.leaves)
    }
    else{
      previous=owners
      assert.equal(owners.filter(s=>s.size).length,1076)
      const glb=model(raw),size=glb.readUInt32LE(12)
      assert.equal(glb.toString('utf8',0,4),'glTF')
      assert.equal(glb.readUInt32LE(8),glb.length)
      const doc=JSON.parse(glb.subarray(20,20+size))
      assert.equal(doc.scenes[0].nodes.length,87)
      assert.equal(doc.buffers[0].byteLength,glb.length-28-size)
      assert.equal(doc.accessors.reduce((s,a)=>s+a.count,0),stats.triangles*3)
      assert(doc.accessors.every(a=>a.min.every((x,i)=>x>=input.origin[i]/1000-1e-7&&a.max[i]<=(input.origin[i]+64)/1000+1e-7)))
      const streams=new Map()
      const key=({owner,kind,buried})=>[owner,kind,buried].join('/')
      for(const n of doc.nodes.filter(n=>n.mesh!==undefined)){
        const prim=doc.meshes[n.mesh].primitives[0]
        const access=doc.accessors[prim.attributes.POSITION]
        const {byteOffset,byteLength}=doc.bufferViews[access.bufferView]
        const start=28+size+byteOffset
        assert.equal(byteLength,access.count*12)
        streams.set(key(n.extras),{at:start,end:start+byteLength})
      }
      const byPart=input.parts.map(p=>streams.get(key(p)))
      openVolume(raw,({part,v})=>{
        const stream=byPart[part]
        for(let i=2;i<v.length;i++)for(const p of [v[0],v[i-1],v[i]])for(const x of p){
          if(glb.readFloatLE(stream.at)!==Math.fround(x*.001)){
            throw Error('GLB position mismatch')
          }
          stream.at+=4
        }
      })
      for(const s of streams.values())assert.equal(s.at,s.end)
    }
  }
})
