// Fixed-width shared recorder for both solvers. Packet IDs are 1-based,
// ordered by original row-major address and then by local ordinal.
import { createHash } from 'node:crypto'
import { endianness } from 'node:os'
import { hash } from '../four-node/plane.mjs'
import { growth } from './plane.mjs'
import { offsets } from './transport.mjs'

const schema={
  version:'stress/v1',operator:'height-key/v1',order:'prepare-react-transport-publish/v1',
  geometry:'closed-square-unit-faces',species:'neutral-CaCO3',area:1,volume:1,dt:1,
  transport:'half-difference-limited/v1',remainders:'intrinsic-edge/v1',
  address:'row-major/v1',initial:'two-packets-per-site/v1',dissolve:'newest-highest/v1',
  codec:'outcome-NWES-u16le/v1',sample:'lcg32-high-bit/v1',evidence:'invented',
}
export function ledger(side) {
  if (endianness()!=='LE') throw Error('little endian required by this benchmark')
  const n=side*side,fluid=new Uint32Array(n),link=new Uint32Array(2*n+1)
  for (let i=0;i<n;i++) {
    fluid[i]=2*i+1
    link[2*i+1]=2*i+2
  }
  return {side,n,fluid,link,solid:new Uint32Array(n),born:new Uint16Array(2*n+1),
    pending:new Uint32Array(n),tip:hash({schema,side}),step:0}
}

function insert({fluid,link},site,id) {
  let prev=0,p=fluid[site]
  while (p && p<id) { prev=p; p=link[p] }
  link[id]=p
  if (prev) link[prev]=id
  else fluid[site]=id
}

// The newest layer sits at the head. Pushing sorted IDs leaves the
// highest ID first within one birth step.
function assign(book,{outcome,rows}) {
  const {n,side,solid,fluid,link,born,pending}=book
  const stride=offsets(side),step=++book.step
  for (let i=0;i<n;i++) {
    const d=growth(outcome[i])
    for (let j=0;j<d;j++) {
      const id=fluid[i]
      if (!id) throw Error('growth overdraw')
      fluid[i]=link[id]
      link[id]=solid[i]
      solid[i]=id
      born[id]=step
    }
    for (let j=0;j>d;j--) {
      const id=solid[i]
      if (!id) throw Error('dissolution overdraw')
      solid[i]=link[id]
      born[id]=0
      insert(book,i,id)
    }
  }
  for (let i=0;i<n;i++) {
    for (let d=0;d<4;d++) {
      const count=rows[4*i+d]&255
      for (let j=0;j<count;j++) {
        const id=fluid[i],to=i+stride[d]
        if (!id) throw Error('donor overdraw')
        fluid[i]=link[id]
        link[id]=pending[to]
        pending[to]=id
      }
    }
  }
  // Finish every withdrawal before making any arrival available.
  for (let i=0;i<n;i++) while (pending[i]) {
    const id=pending[i]
    pending[i]=link[id]
    insert(book,i,id)
  }
}

function commit(book,field,key,entry) {
  const sha=createHash('sha256').update(hash({prior:book.tip,step:book.step,key}))
  for (const a of [entry.outcome,entry.rows,field.solid,field.broth,
    book.fluid,book.solid,book.link,book.born]) sha.update(a)
  book.tip=sha.digest('hex')
}

// Keep the input and every decision, request and grant. Identity can be
// recovered by replaying the deterministic assignments from initial stock.
export function record(book,p,key) {
  const entry={key:{...key},outcome:p.outcome.slice(),rows:p.rows.slice()}
  assign(book,entry)
  commit(book,p,key,entry)
  entry.tip=book.tip
  return entry
}

// A receipt reader, independent of reaction, face enumeration and allocation.
export function replay(side,entries,pin) {
  const book=ledger(side),n=side*side,stride=offsets(side)
  const field={solid:new Uint32Array(n),broth:new Uint32Array(n).fill(2)}
  for (const e of entries) {
    if (e.outcome.length!==n || e.rows.length!==4*n) throw Error('incomplete receipt')
    for (let i=0;i<n;i++) {
      const d=growth(e.outcome[i])
      field.solid[i]+=d
      field.broth[i]-=d
      for (let j=0;j<4;j++) {
        const r=e.rows[4*i+j],g=r&255
        if (g) {
          if (g>(r>>>8)) throw Error('grant above request')
          field.broth[i]-=g
          field.broth[i+stride[j]]+=g
        }
      }
    }
    assign(book,e)
    commit(book,field,e.key,e)
    if (book.tip!==e.tip) throw Error('receipt mismatch')
  }
  if (book.tip!==pin) throw Error('wrong history')
  return {book,field}
}

// Expensive independent membership audit, outside the timed sections.
// Each ID denotes exactly one Ca, one C, three O and zero net charge.
export function audit(book,field) {
  const {n,link,fluid,solid,born}=book,seen=new Uint8Array(2*n+1)
  let count=0
  for (let i=0;i<n;i++) {
    let a=0,b=0,prev=0
    for (let id=fluid[i];id;id=link[id]) {
      if (seen[id] || born[id] || id<=prev || id>2*n) throw Error('bad fluid membership')
      seen[id]=1
      prev=id
      b++
    }
    prev=0
    for (let id=solid[i];id;id=link[id]) {
      if (seen[id] || !born[id] || born[id]>book.step || (prev &&
        (born[prev]<born[id] || (born[prev]===born[id] && prev<=id)))) throw Error('bad layer')
      seen[id]=1
      prev=id
      a++
    }
    if (a!==field.solid[i] || b!==field.broth[i]) throw Error('wrong site inventory')
    count+=a+b
  }
  if (count!==2*n) throw Error('packet conservation failed')
}
