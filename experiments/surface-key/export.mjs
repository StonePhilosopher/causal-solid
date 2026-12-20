import {readFileSync} from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'
import {readHeader} from '../hilbert-volume/geometry.mjs'
import {source,encode} from '../hilbert-volume/encode.mjs'
import {verify} from '../hilbert-volume/verify.mjs'
import {model} from '../hilbert-volume/model.mjs'
import assert from 'node:assert/strict'

// Publish the four synthetic solids separately under scene IDs 87..90.
// A shared interface retains both owners, with coincident contact polygons.
export function exportScene(state){
  const original=gunzipSync(readFileSync(new URL('../hilbert-volume/specimen.soup.gz',import.meta.url)))
  const [header,offset]=readHeader(original)
  const values=[]
  const lastOwner=Math.max(...header.parts.map(p=>p.owner))
  let piece=Math.max(...header.parts.map(p=>p.piece)),owner=lastOwner
  for(const s of state.solids){
    const start=values.length
    for(const v of s.crystal.faces)for(let i=2;i<v.length;i++)values.push(...v[0],...v[i-1],...v[i])
    header.parts.push({owner:++owner,kind:'body',label:'galena '+s.id+' on '+s.surface,
      buried:false,piece:++piece,triangles:(values.length-start)/9})
  }
  const buffer=Buffer.alloc(values.length*8)
  values.forEach((x,k)=>buffer.writeDoubleLE(x,8*k))
  const mesh=source(gzipSync(Buffer.concat([Buffer.from(JSON.stringify(header)+'\n'),original.subarray(offset),buffer])))
  const {gz,raw,stats}=encode(mesh)
  const {figures}=verify(mesh,gz)
  const glb=model(raw),size=glb.readUInt32LE(12)
  const doc=JSON.parse(glb.subarray(20,20+size))
  assert.equal(doc.scenes[0].nodes.length,owner+1)
  assert.equal(doc.accessors.reduce((s,a)=>s+a.count,0),3*stats.triangles)
  assert.equal(glb.readUInt32LE(8),glb.length)
  return {gz,glb,verifiedFaces:figures.verifiedFaces}
}
