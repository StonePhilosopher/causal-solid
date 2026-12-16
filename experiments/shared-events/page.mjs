// Each page covers every intrinsic address, including rejected encounters.
// Page t at i always follows page t-1 at i. Never put a parent on a payload.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { crc32 } from 'node:zlib'
import { WIDTH, broth, digest, neighbor, pair, solid } from '../layouts/rules.mjs'
import { batchMetadata } from '../layouts/store.mjs'

export const FORMAT='total-site-applications/v1'
const bytes=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength)
const indexType=count=>count<=256?Uint8Array:count<=65536?Uint16Array:Uint32Array

// A dense step already has one row per site. Pass views without copying.
export function* denseLines(side,field,rows) {
  for (let start=0;start<field.length;start+=side) {
    yield {words:field.subarray(start,start+side),
      data:rows.subarray(start*WIDTH,(start+side)*WIDTH)}
  }
}

// Place a square's constant decision when its first scanline begins. The
// next square below it will overwrite exactly the columns that change.
// Add the two signed receipts of every active edge, even with zero grant.
export function* patchLines({side,patches,donors}) {
  const starts=Array.from({length:side},()=>[])
  const edges=Array.from({length:side},()=>[])
  for (const p of patches) starts[Math.floor(p.i/side)].push(p)
  function receipt(i,d,r,g) {
    edges[Math.floor(i/side)].push({offset:(i%side)*WIDTH+2+2*d,r,g})
  }
  for (const [i,{requests}] of donors) for (const {edge,requested,granted} of requests) {
    receipt(i,edge,requested,granted)
    receipt(neighbor(i,edge,side),3-edge,-requested,-granted)
  }
  const words=new Uint32Array(side),data=new Int16Array(side*WIDTH)
  for (let y=0;y<side;y++) {
    if (y && !starts[y].length && !edges[y].length && !edges[y-1].length) {
      yield null // exact repeat of the preceding line
      continue
    }
    for (const {i,w,word,code,delta} of starts[y]) {
      const x=i%side
      words.fill(word,x,x+w)
      for (let k=x;k<x+w;k++) {
        data[k*WIDTH]=code
        data[k*WIDTH+1]=delta
      }
    }
    for (const {offset,r,g} of edges[y]) {
      if (data[offset]) throw Error('duplicate edge')
      data[offset]=r
      data[offset+1]=g
    }
    yield {words,data}
    for (const {offset} of edges[y]) data[offset]=data[offset+1]=0
  }
}

// Transfers are signed outwards. The local result is a function of the
// paired input and the complete event row, so it needs no second copy.
export function resultWord(word,data,k) {
  const delta=data[k+1]
  const sent=data[k+3]+data[k+5]+data[k+7]+data[k+9]
  const a=solid(word)+delta,b=broth(word)-delta-sent
  if (a<0 || b<0 || a>65535 || b>65535) throw Error('invalid event result')
  return pair(a,b)
}

export function eventAt(page,side,site) {
  if (page.words.length===1) return 0
  const line=page.lines.length?page.lines[Math.floor(site/side)]:0
  return page.ids[line*side+site%side]
}

// Bind the exact encoding separately. FORMAT fixes total coverage, the
// implicit predecessor function and the row, column and payload ID widths.
export function sealPage(page,side,previous) {
  const {meta,words,data,ids,lines}=page
  return digest(FORMAT,previous,meta.inputs_hash,meta.outputs_hash,
    Uint32Array.of(side,meta.id,words.length,data.length,ids.length,lines.length),
    words,data,ids,lines)
}

// Canonical first occurrence is row-major, independent of patch traversal.
// Keep temporary expanded lines only for distinct templates. Hash them in
// exactly the v1 order, including all repeated bytes in the logical plane.
export function publish(model,t,prior,previous,source,applied) {
  const n=model.side,templates=[],buckets=new Map(),events=new Map()
  const words=[],data=[],ids=[],lines=[]
  const input=createHash('sha256').update('broth/v1').update(prior)
  const output=createHash('sha256').update('batch/v1').update(prior)
  function intern(line) {
    const w=bytes(line.words),d=bytes(line.data)
    const key=crc32(w,crc32(d))
    const candidates=buckets.get(key)??[]
    // A checksum only narrows the search. Compare every byte for equality.
    for (const slot of candidates) {
      const a=templates[slot]
      if (a.w.equals(w) && a.d.equals(d)) return slot
    }
    const slot=templates.length
    const pool=new Uint16Array(n),next=new Uint32Array(n)
    for (let x=0;x<n;x++) {
      const k=x*WIDTH,word=line.words[x]
      // Latin-1 gives one code unit per byte. The record suffix has fixed length.
      const token=word+'|'+d.toString('latin1',2*k,2*(k+WIDTH))
      let id=events.get(token)
      if (id===undefined) {
        id=words.length
        events.set(token,id)
        words.push(word)
        for (let j=0;j<WIDTH;j++) data.push(line.data[k+j])
      }
      ids.push(id)
      pool[x]=broth(word)
      next[x]=resultWord(word,line.data,k)
    }
    candidates.push(slot)
    buckets.set(key,candidates)
    templates.push({w:Buffer.from(w),d:Buffer.from(d),pool,next})
    return slot
  }
  for (const line of source) {
    const id=line===null?lines.at(-1):intern(line)
    lines.push(id)
    input.update(templates[id].pool)
    output.update(templates[id].d)
  }
  assert.equal(lines.length,n)
  for (const id of lines) output.update(templates[id].next)
  const meta=batchMetadata(model,t,prior,input.digest('hex'),output.digest('hex'),applied)
  const ID=indexType(words.length),Line=indexType(templates.length)
  const page={meta,words:Uint32Array.from(words),data:Int16Array.from(data),
    ids:words.length===1?new ID(0):ID.from(ids),
    lines:templates.length===1?new Line(0):Line.from(lines)}
  return {...page,seal:sealPage(page,n,previous)}
}

// Replay deliberately uses a full grid and checks the input of every event.
export function decode(page,side,field) {
  const {words,data,ids,lines}=page
  const n=side**2,templates=lines.length?ids.length/side:1
  assert(words instanceof Uint32Array && words.length>0 && words.length<=n)
  assert(data instanceof Int16Array && data.length===WIDTH*words.length)
  assert(ids instanceof indexType(words.length))
  assert(Number.isInteger(templates) && templates>=1 && templates<=side)
  assert(lines instanceof indexType(templates))
  assert.equal(lines.length,templates===1?0:side)
  assert.equal(ids.length,words.length===1?0:templates*side)
  const rows=new Int16Array(n*WIDTH)
  for (let i=0;i<n;i++) {
    const id=eventAt(page,side,i)
    if (words[id]!==field[i]) throw Error('application input differs')
    for (let k=0;k<WIDTH;k++) rows[i*WIDTH+k]=data[id*WIDTH+k]
  }
  return rows
}
