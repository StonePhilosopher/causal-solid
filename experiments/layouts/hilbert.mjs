// Linear quadtree. Each aligned Hilbert interval stores one value per unit
// patch. Its exclusive end is the next start (or the end of the fixed root).
import assert from 'node:assert/strict'

export function address(side,site) {
  assert(Number.isInteger(site) && site>=0 && site<side*side,'site outside specimen')
  let x = site%side, y = Math.floor(site/side), index = 0
  for (let half=side/2;half>=1;half/=2) {
    const east = (x & half) !== 0, north = (y & half) !== 0
    index += half*half*((3*Number(east)) ^ Number(north))
    if (!north) {
      if (east) { x=side-1-x; y=side-1-y }
      const tmp=x; x=y; y=tmp
    }
  }
  return index
}

// Rotate the child axes at entry and exit. The walk visits exactly one
// contiguous range for every quadrant, at every resolution.
function walk(n,base,dx,dy,visit) {
  if (n===1) return visit(base)
  const h=n/2
  walk(h,base,dy,dx,visit)
  walk(h,base+h*dy,dx,dy,visit)
  walk(h,base+h*(dx+dy),dx,dy,visit)
  walk(h,base+(n-1)*dx+(h-1)*dy,-dy,-dx,visit)
}

// Append an aligned interval in increasing order. Only four full siblings
// of equal span and equal value can coalesce. Return the live stack length.
export function appendLeaf(stack,used,start,span,value) {
  const end=start+span
  stack[used++]=start
  stack[used++]=value
  for (;used>=8 && end%(4*span)===0;span*=4) {
    if (stack[used-8]!==end-4*span || stack[used-6]!==end-3*span ||
        stack[used-4]!==end-2*span || stack[used-2]!==end-span ||
        stack[used-7]!==value || stack[used-5]!==value || stack[used-3]!==value) break
    used-=6
  }
  return used
}

export function pack(side,values) {
  assert(Number.isInteger(side) && side>0 && !(side & (side-1)))
  assert.equal(values.length,side*side)
  const stack = new Uint32Array(2*values.length)
  let used=0, end=0
  walk(side,0,1,side,site=>{
    used=appendLeaf(stack,used,end++,1,values[site])
  })
  return stack.slice(0,used)
}

export function lookup(tree,index) {
  let begin=0,end=tree.length/2
  while (end-begin>1) {
    const mid=(begin+end)>>>1
    if (tree[2*mid]<=index) begin=mid
    else end=mid
  }
  return tree[2*begin+1]
}

export function expand(side,tree) {
  let p=0,i=0
  const values=new Uint32Array(side*side)
  walk(side,0,1,side,site=>{
    if (tree[p+2]===i) p+=2
    values[site]=tree[p+1]
    i++
  })
  return values
}

// Compare successive partitions. Every four-way split adds three leaves.
// A region can refine while a separate region coarsens in the same step.
export function changes(length,oldTree,newTree) {
  let i=0,j=0,splits=0,merges=0,singletons=0
  while (i<oldTree.length && j<newTree.length) {
    const a=oldTree[i+2] ?? length,b=newTree[j+2] ?? length
    if (a>b) splits++
    if (a<b) merges++
    if (a<=b) i+=2
    if (b<=a) {
      if (b-newTree[j]===1) singletons++
      j+=2
    }
  }
  return {leaves:j/2,singletons,splits:splits/3,merges:merges/3}
}
