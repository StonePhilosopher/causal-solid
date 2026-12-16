// Independent, seekable encoding of an already verified fixed-address trace.
// One block holds eight event definitions or 192 one-byte map entries.
import { createHash } from 'node:crypto'

export const FORMAT='sparse-replay/v1'
export const EVENT=24,BLOCK=8*EVENT,HASH=32,GROUP=16
export const width=count=>count<=256?1:count<=65536?2:4

export function checksum(kind,index,bytes) {
  const id=Buffer.alloc(4)
  id.writeUInt32LE(index)
  return createHash('sha256').update(FORMAT).update(kind).update(id).update(bytes).digest()
}

// Same event slots and row templates as EventStore. Dictionary records
// precede the maps, so a uniform page needs no separate addressing bytes.
export function layout(side,counts) {
  let offset=0
  const pages=counts.map(([events,templates])=>{
    const start=offset
    offset+=EVENT*events
    return {start,events,templates}
  })
  for (const p of pages) {
    p.lines=offset
    if (p.templates>1) offset+=side*width(p.templates)
    p.ids=offset
    if (p.events>1) offset+=side*p.templates*width(p.events)
  }
  const blocks=Math.ceil(offset/BLOCK)
  return {pages,bytes:offset,blocks,groups:Math.ceil(blocks/GROUP)}
}
