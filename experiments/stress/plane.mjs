// A hybrid solver on one connected plane. Squares share reaction decisions
// and skip internal zero-flux faces. Amounts and receipts stay site-addressed.
import { performance } from 'node:perf_hooks'
import { decide } from '../coupled/plane.mjs'
import { canShare } from '../spatial-key/plan.mjs'
import { bounds, integral, sample, target } from './keys.mjs'
import { transport } from './transport.mjs'

const reasons=['predicate_mismatch','stock_exhausted','drive_blocked','stock_limited','permitted']
const codes=Object.fromEntries(reasons.map((r,i)=>[r,i*32]))
export const reason=byte=>reasons[byte>>>5]
export const growth=byte=>(byte&31)-8

export function create(side,adaptive) {
  const n=side*side
  const p={side,n,solid:new Uint32Array(n),broth:new Uint32Array(n).fill(2),
    outcome:new Uint8Array(n),rows:new Uint16Array(4*n),donors:new Uint8Array(n)}
  if (adaptive) {
    p.plan={count:0,index:new Uint32Array(n),width:new Uint16Array(n),levels:[null]}
    // A zero flag means uniform. Initially the entire field is uniform.
    for (let w=side/2;w>=1;w/=2) p.plan.levels.push(new Uint8Array(w*w))
  }
  return p
}

// Bottom-up maximal squares. Every mixed square has four children,
// so the number of physical leaves is one plus three per mixed square.
export function pack({side,solid,broth,plan}) {
  let mixed=0
  for (let l=1,w=side/2;w>=1;w/=2,l++) {
    const below=plan.levels[l-1],out=plan.levels[l]
    const half=2**(l-1)
    for (let y=0;y<w;y++) for (let x=0;x<w;x++) {
      const a=(y*2)*(w*2)+2*x,b=a+2*w
      let split=below && (below[a]||below[a+1]||below[b]||below[b+1])
      if (!split) {
        const i=(y*side+x)*2*half,j=i+side*half
        const h=solid[i],v=broth[i]
        split=h!==solid[i+half] || h!==solid[j] || h!==solid[j+half] ||
          v!==broth[i+half] || v!==broth[j] || v!==broth[j+half]
      }
      out[y*w+x]=Number(split)
      if (split) mixed++
    }
  }
  return 1+3*mixed
}

// Produce the complete plan before applying any reaction. Mixed physical
// regions are never replaced by a single representative.
function prepare({side,solid,plan},key,pixels,reverse) {
  const {index,width,levels}=plan,prefix=integral(pixels,side)
  let count=0,checks=0
  function visit(x,y,size,level) {
    const i=y*side+x
    if (!level || !levels[level][(y/size)*(side/size)+x/size]) {
      const {lo,hi}=bounds(key,x,y,size,side,prefix)
      checks++
      if (canShare(solid[i],lo,hi,key.drive,key.drive)) {
        index[count]=i
        width[count++]=size
        return
      }
    }
    const h=size/2,l=level-1
    for (let a=0;a<4;a++) {
      const q=reverse?3-a:a
      visit(x+(q&1)*h,y+(q>>1)*h,h,l)
    }
  }
  visit(0,0,side,levels.length-1)
  plan.count=count
  return checks
}

function react({side,n,solid,broth,outcome,plan},key,pixels,reverse) {
  const count=plan?plan.count:n
  let changed=0,aligned=0,deposited=0,released=0
  for (let a=0;a<count;a++) {
    const i=plan?plan.index[a]:reverse?n-1-a:a
    const size=plan?plan.width[a]:1,area=size*size
    const h=solid[i],v=broth[i]
    const height=target(key,i%side,Math.floor(i/side),i,pixels)
    const d=decide({area:1,volume:1,solid:h,broth:v},{height,drive:key.drive})
    const delta=d.dA,code=codes[d.reason]+delta+8
    if (d.predicate_aligned) aligned+=area
    if (delta) {
      changed+=area
      if (delta>0) deposited+=area*delta
      else released-=area*delta
    }
    if (size===1) {
      outcome[i]=code
      solid[i]=h+delta
      broth[i]=v-delta
    } else {
      for (let j=i;j<i+side*size;j+=side) {
        outcome.fill(code,j,j+size)
        if (delta) {
          solid.fill(h+delta,j,j+size)
          broth.fill(v-delta,j,j+size)
        }
      }
    }
  }
  return {aligned,changed,deposited,released}
}

export function advance(p,key,reverse=false) {
  const t0=performance.now()
  const pixels=sample(key,p.side)
  const checks=p.plan?prepare(p,key,pixels,reverse):0
  const t1=performance.now()
  const reaction=react(p,key,pixels,reverse)
  const t2=performance.now()
  const flux=transport(p,p.plan,reverse)
  const t3=performance.now()
  const live=p.plan?pack(p):p.n
  const t4=performance.now()
  return {
    work:{checks,decisions:p.plan?.count ?? p.n,live,...reaction,...flux},
    ms:{plan:t1-t0,react:t2-t1,transport:t3-t2,pack:t4-t3,solve:t4-t0},
  }
}
