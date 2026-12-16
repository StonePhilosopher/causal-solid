// Invented unit-area plane. Dense scratch for a single step is shared by
// all three storage strategies. A resident field word pairs solid and broth.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { apportion } from '../interior-donor/transport.mjs'

export const WIDTH=10 // decision, dSolid, then four (signed request, signed grant)
export const reasons=['predicate_mismatch','stock_exhausted','drive_blocked',
  'suppressed','stock_limited','permitted']
export const solid=word=>word & 65535
export const broth=word=>word>>>16
export const pair=(a,b)=>(a | (b<<16))>>>0
export const digest=(...parts)=>{
  const h=createHash('sha256')
  for (const p of parts) h.update(p)
  return h.digest('hex')
}

const versions={
  rule:'keyed-square/v1',step_order_id:'reaction-then-transport/v1',
  transport:'half-difference-limited/v1',allocation:'largest-remainder-intrinsic-edge/v1',
  mixing:'packet-id/v1',root:'fixed-square/v1',address:'intrinsic-uv/v1',
  adjacency:'four-shared-edges/v1',boundary:'closed',formula:{Ca:1,C:1,O:3,charge:0},
  dt:1,rate:1,area:1,volume:1,transform:'flat',phase:'M',species:'M',rng:null,evidence:'invented',
}

// Extend only the one-packet regrowth control to a million-site stress test.
const maxSide=profile=>profile==='mixed'?1024:512

export function program(side,profile='modular') {
  assert(Number.isInteger(side) && side>=4 && side<=maxSide(profile) && !(side & (side-1)))
  assert(['modular','blocks','mixed'].includes(profile))
  const mixed=profile==='mixed'
  return {...versions,side,profile,control:'normal',stock:mixed?1:4,
    drive:mixed?[1,0,0,0,-1,0,0,0,1]:[2,2,2,2,-1,-1,-1,-1]}
}

// Adapter only reads the input of a published trace. No recorded outcome
// or query from the reference kernel is passed into the new solver.
export function fromFixture({sites,model}) {
  const ids=Object.keys(sites).sort()
  const stock=ids.map(id=>Object.keys(sites[id].broth.packets).length)
  return {...versions,side:Math.sqrt(ids.length),stock,profile:'reference',
    control:model.control,drive:[...model.signed_drive]}
}

export function initial(model) {
  for (const [k,v] of Object.entries(versions)) assert.deepEqual(model[k],v,k)
  const n=model.side
  assert(n>=2 && n<=maxSide(model.profile) && Number.isInteger(n) && !(n & (n-1)))
  // Bound the local integer range even if all stock within reach converges.
  assert(model.drive.length<=9 && model.drive.every(v=>Number.isInteger(v) && Math.abs(v)<=8))
  if (model.profile==='reference') {
    assert([2,4].includes(n) && model.stock.length===n*n)
    assert(model.stock.every(s=>Number.isInteger(s) && s>=0 && s<=8))
    assert(['normal','suppress-first-A','no-transport','bypass-predicate',
      'symmetric','asymmetric','denied','growth','unreacted','relay'].includes(model.control))
  } else assert.deepEqual(model,program(n,model.profile))
  const field=new Uint32Array(n*n)
  if (Array.isArray(model.stock)) model.stock.forEach((s,i)=>field[i]=pair(0,s))
  else field.fill(pair(0,model.stock))
  return field
}

export function surface(model,i) {
  const n=model.side,w=model.profile==='blocks'?n/4:1
  return (Math.floor((i%n)/w)+2*Math.floor(i/n/w))%4
}

// Neighbor slots are ordered by intrinsic destination address. That also
// orders undirected edge IDs at a donor. No world or Hilbert coordinate enters.
export function neighbor(i,d,n) {
  if (d===0) return i>=n ? i-n : -1
  if (d===1) return i%n ? i-1 : -1
  if (d===2) return (i+1)%n ? i+1 : -1
  return i+n<n*n ? i+n : -1
}

export function plan(model,t,field,reverse=false) {
  const N=field.length, n=model.side, drive=model.drive[t]
  assert(Number.isInteger(drive),'no drive scheduled')
  const rows=new Int16Array(N*WIDTH), reacted=new Int32Array(N)
  for (let k=0;k<N;k++) {
    const i=reverse?N-1-k:k, base=i*WIDTH, b=broth(field[i])
    const available=drive<0?solid(field[i]):b
    const matches=surface(model,i)===t%4
    const bypass=model.profile==='mixed' || model.control==='bypass-predicate'
    const suppressed=t===0 && ((model.control==='suppress-first-A' && !i) ||
      (model.profile==='mixed' && (i%2===1)))
    const reason=!matches && !bypass?0:!available?1:!drive?2:suppressed?3:
      available<Math.abs(drive)?4:5
    const delta=reason>=4 ? Math.sign(drive)*Math.min(available,Math.abs(drive)) : 0
    rows[base]=reason
    rows[base+1]=delta
    reacted[i]=b-delta
  }
  if (model.control==='no-transport') return rows
  for (let k=0;k<N;k++) {
    const i=reverse?N-1-k:k, stock=reacted[i]
    if (stock<2) continue
    const base=i*WIDTH+2
    let total=0
    for (let l=0;l<4;l++) {
      const d=reverse?3-l:l,j=neighbor(i,d,n)
      if (j<0 || stock-reacted[j]<2) continue
      const r=Math.floor((stock-reacted[j])/2)
      rows[base+2*d]=r
      total+=r
    }
    if (!total) continue
    let limited
    if (total>stock) {
      const requests=[]
      for (let d=0;d<4;d++) if (rows[base+2*d]>0) requests.push({edge:d,requested:rows[base+2*d]})
      limited=apportion(stock,requests)
    }
    for (let d=0;d<4;d++) {
      const r=rows[base+2*d]
      if (r<=0) continue
      const g=limited?limited.find(q=>q.edge===d).granted:r
      const other=neighbor(i,d,n)*WIDTH+2+2*(3-d)
      rows[base+2*d+1]=g
      rows[other]=-r
      rows[other+1]=-g
    }
  }
  return rows
}

export function totals(field) {
  let a=0,b=0
  for (const x of field) { a+=solid(x); b+=broth(x) }
  return inventory(a,b)
}

export function inventory(a,b) {
  return {solid:a,broth:b,Ca:a+b,C:a+b,O:3*(a+b),charge:0}
}

export function apply(model,field,rows) {
  const next=new Uint32Array(field.length)
  for (let i=0;i<field.length;i++) {
    const off=i*WIDTH,delta=rows[off+1],a=solid(field[i])+delta,b=broth(field[i])-delta
    let out=0,net=0
    for (let d=0;d<4;d++) {
      const r=rows[off+2+d*2],g=rows[off+3+d*2]
      if (!r && !g) continue
      const j=neighbor(i,d,model.side),p=j*WIDTH+2+2*(3-d)
      if (j<0 || rows[p]!==-r || rows[p+1]!==-g || r*g<0 || Math.abs(g)>Math.abs(r))
        throw Error('invalid edge receipt')
      if (g>0) out+=g
      net+=g
    }
    if (a<0 || a>65535 || out>b || b-net>65535) throw Error('stock out of bounds')
    next[i]=pair(a,b-net)
  }
  return {next,...balance(model,totals(field),totals(next))}
}

export function balance(model,before,after) {
  const residual={}
  for (const k of Object.keys(model.formula)) {
    residual[k]=after[k]-before[k]
    assert.equal(residual[k],0,'unbalanced '+k)
  }
  return {totals:after,residual}
}
