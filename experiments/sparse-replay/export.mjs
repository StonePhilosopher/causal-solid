import assert from 'node:assert/strict'
import { deserialize } from 'node:v8'
import { deflateRawSync } from 'node:zlib'
import { EventStore } from '../shared-events/store.mjs'
import { BLOCK, EVENT, FORMAT, GROUP, HASH, checksum, layout } from './format.mjs'

const view=array=>Buffer.from(array.buffer,array.byteOffset,array.byteLength)

// One-time conversion of trusted local V8 snapshots. The independent tip
// rules out substituting another trace, including a well-formed prefix.
export function exportArchive(snapshot,expectedTip) {
  assert(expectedTip,'expected original tip required')
  const source=EventStore.load(snapshot,expectedTip)
  const {model,tip,headers}=source
  const {pages}=deserialize(source.save())
  const counts=source.counts.map(c=>[c.events,c.templates])
  const spec=layout(model.side,counts)
  const body=Buffer.alloc(spec.bytes)
  for (const [t,{words,data,ids,lines}] of pages.entries()) {
    const p=spec.pages[t],rows=view(data)
    for (let i=0;i<words.length;i++) {
      const offset=p.start+EVENT*i
      body.writeUInt32LE(words[i],offset)
      rows.copy(body,offset+4,i*20,i*20+20)
    }
    view(lines).copy(body,p.lines)
    view(ids).copy(body,p.ids)
  }
  const hashes=Buffer.alloc(HASH*spec.blocks)
  for (let i=0;i<spec.blocks;i++) {
    checksum('data',i,body.subarray(i*BLOCK,(i+1)*BLOCK)).copy(hashes,i*HASH)
  }
  const roots=Buffer.alloc(HASH*spec.groups)
  for (let g=0;g<spec.groups;g++) {
    const group=hashes.subarray(g*GROUP*HASH,(g+1)*GROUP*HASH)
    checksum('directory',g,group).copy(roots,g*HASH)
  }
  const manifest=deflateRawSync(JSON.stringify({format:FORMAT,model,tip,headers,counts,
    roots:roots.toString('base64')}))
  const prefix=Buffer.alloc(4)
  prefix.writeUInt32LE(manifest.length)
  const pin=checksum('manifest',manifest.length,manifest).toString('hex')
  return {pin,archive:Buffer.concat([prefix,manifest,hashes,body]),
    sizes:{manifest:4+manifest.length,directory:hashes.length,data:body.length}}
}
