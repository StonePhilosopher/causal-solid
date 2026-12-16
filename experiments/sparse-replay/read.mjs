import fs from 'node:fs'
import { inflateRawSync } from 'node:zlib'
import { BLOCK, EVENT, FORMAT, GROUP, HASH, checksum, layout, width } from './format.mjs'

export class MissingEvidence extends Error {}
export function requireEvidence(ok,reason) {
  if (!ok) throw new MissingEvidence(reason)
}

// Each query opens a file with empty caches. Count actual bytes returned
// by positioned reads, including the directory and all verification data.
export function withReader(path,pin,stats,query) {
  requireEvidence(typeof pin==='string' && /^[0-9a-f]{64}$/.test(pin),'missing trusted digest')
  const fd=fs.openSync(path,'r')
  try {
    stats.fileBytes=fs.fstatSync(fd).size
    function read(offset,length,kind) {
      const data=Buffer.alloc(length)
      let pos=0
      while (pos<length) {
        const got=fs.readSync(fd,data,pos,length-pos,offset+pos)
        stats.reads++
        requireEvidence(got>0,'short read')
        stats.bytes+=got
        stats[kind]+=got
        pos+=got
      }
      return data
    }
    const size=read(0,4,'manifestBytes').readUInt32LE()
    requireEvidence(size>0 && size<=1024*1024 && size+4<=stats.fileBytes,'invalid manifest size')
    const manifest=read(4,size,'manifestBytes')
    requireEvidence(checksum('manifest',size,manifest).toString('hex')===pin,'wrong manifest')
    // The supplied pin must be from the trusted exporter, independent of
    // this file. Authenticate before decompressing or trusting any offsets.
    const info=JSON.parse(inflateRawSync(manifest,{maxOutputLength:2*1024*1024}))
    requireEvidence(info.format===FORMAT,'format mismatch')
    const {model,tip,headers,counts}=info,n=model.side
    requireEvidence(tip.step===headers.length && tip.step===counts.length,'missing page')
    const spec=layout(n,counts),roots=Buffer.from(info.roots,'base64')
    const base=4+size,start=base+spec.blocks*HASH
    requireEvidence(start+spec.bytes===stats.fileBytes && roots.length===spec.groups*HASH,
      'incomplete archive')
    const groups=new Map(),blocks=new Map(),events=new Map()

    function block(id) {
      if (blocks.has(id)) return blocks.get(id)
      const group=Math.floor(id/GROUP)
      if (!groups.has(group)) {
        const first=group*GROUP
        const bytes=read(base+first*HASH,Math.min(GROUP,spec.blocks-first)*HASH,'proofBytes')
        requireEvidence(checksum('directory',group,bytes).equals(roots.subarray(group*HASH,(group+1)*HASH)),
          'directory mismatch')
        groups.set(group,bytes)
      }
      const data=read(start+id*BLOCK,Math.min(BLOCK,spec.bytes-id*BLOCK),'dataBytes')
      const p=(id%GROUP)*HASH
      requireEvidence(checksum('data',id,data).equals(groups.get(group).subarray(p,p+HASH)),
        'data mismatch')
      blocks.set(id,data)
      stats.blocks++
      return data
    }

    // EVENT, all index widths and BLOCK are multiples of the alignments
    // they need. An entry never straddles a block boundary.
    function index(offset,k,count) {
      if (count===1) return 0
      const w=width(count),pos=offset+k*w
      const id=block(Math.floor(pos/BLOCK)).readUIntLE(pos%BLOCK,w)
      requireEvidence(id<count,'unknown application')
      return id
    }
    function entry(i,t) {
      const p=spec.pages[t]
      requireEvidence(p && i>=0 && i<n*n,'missing application')
      const y=index(p.lines,Math.floor(i/n),p.templates)
      const slot=index(p.ids,y*n+i%n,p.events)
      const pos=p.start+slot*EVENT
      if (!events.has(pos)) {
        const b=block(Math.floor(pos/BLOCK)),off=pos%BLOCK
        const row=new Int16Array(10)
        for (let k=0;k<row.length;k++) row[k]=b.readInt16LE(off+4+k*2)
        events.set(pos,{before:b.readUInt32LE(off),row})
        stats.events++
      }
      return events.get(pos)
    }
    return query({model,tip,headers,entry})
  } finally {
    fs.closeSync(fd)
  }
}
