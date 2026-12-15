// The dense planner stays the oracle. This planner reads only the paired
// field tree. It never consults a history head or uses a Hilbert neighbor.
import assert from 'node:assert/strict'
import { apportion } from '../interior-donor/transport.mjs'
import { WIDTH, broth, solid, surface, neighbor } from '../layouts/rules.mjs'

// A field leaf proves equal amounts at every site. Also require a proof
// that the local rule has equal inputs. These bounds are specific to v1.
// Aligned squares of side <= n/4 cannot cross a blocks tile boundary.
function ruleSpan(model,t) {
  if (model.profile==='mixed') return t===0 ? 1 : model.side
  if (model.control==='bypass-predicate') return model.side
  return model.profile==='blocks' ? model.side/4 : 1
}

export function canShare(model,t,tree) {
  return ruleSpan(model,t)>1 && tree.length<2*model.side**2
}

// A compact decision plan consists of uniform reactions and a sparse set
// of outgoing receipts. A missing receipt is exactly zero on a closed plane.
export function computePatches(model,t,tree,reverse=false) {
  const n=model.side,drive=model.drive[t],limit=ruleSpan(model,t)
  assert(Number.isInteger(drive),'no drive scheduled')
  const bypass=model.profile==='mixed' || model.control==='bypass-predicate'
  const patches=[],donors=new Map()
  const work={fieldLeaves:tree.length/2,reactions:0,interfaces:0,unitEdges:0,
    requestedEdges:0,donors:0,limited:0}
  let cursor=reverse?tree.length-2:0

  function reaction(start,i,w,word) {
    const b=broth(word),supply=drive<0?solid(word):b
    const suppressed=t===0 && ((model.control==='suppress-first-A' && i===0) ||
      (model.profile==='mixed' && i%2===1))
    let code=5
    if (!bypass && surface(model,i)!==t%4) code=0
    else if (!supply) code=1
    else if (!drive) code=2
    else if (suppressed) code=3
    else if (supply<Math.abs(drive)) code=4
    const delta=code>=4 ? Math.sign(drive)*Math.min(supply,Math.abs(drive)) : 0
    patches.push({start,i,w,word,code,delta})
    work.reactions++
    return b-delta
  }

  // Compare two touching faces. Either side can be coarser. A number
  // denotes uniform reacted broth, an array its four physical quadrants.
  // i is the first site on the low side, d points across the interface.
  function face(a,b,i,d,w) {
    const across=d===2?1:n,along=d===2?n:1
    const splitA=Array.isArray(a),splitB=Array.isArray(b)
    if (splitA || splitB) {
      const h=w/2,axis=d-1
      face(splitA?a[axis]:a,splitB?b[0]:b,i,d,h)
      face(splitA?a[3]:a,splitB?b[3-axis]:b,i+along*h,d,h)
      return
    }
    work.interfaces++
    work.unitEdges+=w
    const requested=Math.floor(Math.abs(a-b)/2)
    if (!requested) return
    // The gradient is constant across this run. Each boundary site still
    // has its own budget and may compete on another face at a corner.
    const direction=a>b?d:3-d,stock=Math.max(a,b)
    work.requestedEdges+=w
    for (let j=0;j<w;j++) {
      const from=i+(a>b?0:across)+(reverse?w-1-j:j)*along
      let donor=donors.get(from)
      if (!donor) {
        donor={stock,total:0,requests:[]}
        donors.set(from,donor)
      }
      donor.total+=requested
      donor.requests.push({edge:direction,requested,granted:requested})
    }
  }

  // Visit a Hilbert interval with its oriented entry and axes. Intersect
  // the field leaves with the rule partition, without expanding the grid.
  function visit(start,w,entry,dx,dy) {
    const end=start+w*w,stop=tree[cursor+2]??n*n
    const i=entry+(w-1)*(Math.min(0,dx)+Math.min(0,dy))
    if (w<=limit && tree[cursor]<=start && end<=stop) {
      const value=reaction(start,i,w,tree[cursor+1])
      if (reverse?start===tree[cursor]:end===stop) cursor+=reverse?-2:2
      return value
    }
    if (w===1) throw Error('invalid field interval')
    const h=w/2,area=h*h,q=Array(4)
    for (let j=0;j<4;j++) {
      const k=reverse?3-j:j
      let first=entry,x=dx,y=dy
      if (k===0) { x=dy; y=dx }
      if (k===1) first+=h*dy
      if (k===2) first+=h*(dx+dy)
      if (k===3) { first+=(w-1)*dx+(h-1)*dy; x=-dy; y=-dx }
      // Row stride n is a power of two. These bits select the high
      // halves of local u and v regardless of the Hilbert orientation.
      const slot=(first & h ? 1 : 0)+(first & (h*n) ? 2 : 0)
      q[slot]=visit(start+k*area,h,first,x,y)
    }
    if (model.control!=='no-transport') {
      const right=i+h-1,down=i+(h-1)*n
      // Every inter-patch edge belongs to exactly one separating split.
      for (let j=0;j<4;j++) {
        switch (reverse?3-j:j) {
          case 0: face(q[0],q[1],right,2,h); break
          case 1: face(q[2],q[3],right+h*n,2,h); break
          case 2: face(q[0],q[2],down,3,h); break
          case 3: face(q[1],q[3],down+h,3,h); break
        }
      }
    }
    return q
  }
  visit(0,n,0,1,n)
  assert.equal(cursor,reverse?-2:tree.length,'incomplete field traversal')
  // No arriving packet can be spent here. Use the original intrinsic
  // tie rule even when requests reached a donor in the opposite order.
  work.donors=donors.size
  for (const donor of donors.values()) if (donor.total>donor.stock) {
    donor.requests=apportion(donor.stock,donor.requests)
    work.limited++
  }
  return {side:n,patches,donors,work,reverse}
}

// Only this adapter expands the result for the existing canonical ledger.
// The queried site and its own parent still determine packet ancestry.
export function materialize({side,patches,donors}) {
  const rows=new Int16Array(side*side*WIDTH)
  for (const {i,w,code,delta} of patches) {
    if (code===0) continue
    for (let y=0;y<w;y++) {
      let base=(i+y*side)*WIDTH
      for (let x=0;x<w;x++,base+=WIDTH) {
        rows[base]=code
        rows[base+1]=delta
      }
    }
  }
  for (const [i,{requests}] of donors) for (const {edge,requested,granted} of requests) {
    const out=i*WIDTH+2+2*edge
    const incoming=neighbor(i,edge,side)*WIDTH+2+2*(3-edge)
    if (rows[out] || rows[incoming]) throw Error('duplicate edge receipt')
    rows[out]=requested
    rows[out+1]=granted
    rows[incoming]=-requested
    rows[incoming+1]=-granted
  }
  return rows
}
