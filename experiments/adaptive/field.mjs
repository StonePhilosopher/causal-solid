import assert from 'node:assert/strict'
import { address, appendLeaf } from '../layouts/hilbert.mjs'
import { balance, broth, inventory, neighbor, pair, solid } from '../layouts/rules.mjs'

// Count the amounts actually stored in the two partitions, weighted by area.
function count(tree,area) {
  let a=0,b=0
  for (let p=0;p<tree.length;p+=2) {
    const span=(tree[p+2]??area)-tree[p]
    a+=span*solid(tree[p+1])
    b+=span*broth(tree[p+1])
  }
  return inventory(a,b)
}

// Collect both ends of each grant. A net-zero exchange can disappear from
// this numerical correction list, but both receipts remain in the plan.
function corrections({side,donors}) {
  const net=new Map()
  for (const [i,{requests,stock}] of donors) {
    let total=0
    for (const {edge,requested,granted} of requests) {
      const j=neighbor(i,edge,side)
      if (j<0 || granted<0 || granted>requested) throw Error('invalid edge receipt')
      if (granted===0) continue
      total+=granted
      net.set(j,(net.get(j)??0)+granted)
    }
    if (total>stock) throw Error('donor overdraw')
    net.set(i,(net.get(i)??0)-total)
  }
  const edits=[]
  for (const [site,delta] of net) if (delta) edits.push({index:address(side,site),delta})
  return edits.sort((a,b)=>a.index-b.index)
}

// A patch owns one post-reaction pair. Descend only into intervals with
// nonzero boundary corrections. Equal siblings immediately merge on output.
export function applyPatches(model,tree,decisions) {
  const {patches,reverse}=decisions,edits=corrections(decisions)
  // Keep appendLeaf on the same Uint32Array representation as pack().
  // Feeding it JS arrays too can slow subsequent dense packing in V8.
  let stack=new Uint32Array(patches.length*2),used=0,cursor=0
  function emit(start,span,a,b) {
    if (cursor<edits.length && edits[cursor].index<start+span) {
      if (span>1) {
        const child=span/4
        for (let k=0;k<4;k++) emit(start+k*child,child,a,b)
        return
      }
      assert.equal(edits[cursor].index,start)
      b+=edits[cursor++].delta
    }
    if (a<0 || a>65535 || b<0 || b>65535) throw Error('stock out of bounds')
    if (used===stack.length) {
      const bigger=new Uint32Array(Math.min(2*stack.length,2*model.side**2))
      bigger.set(stack)
      stack=bigger
    }
    used=appendLeaf(stack,used,start,span,pair(a,b))
  }
  for (let k=0;k<patches.length;k++) {
    const {start,w,word,delta}=patches[reverse?patches.length-1-k:k]
    emit(start,w*w,solid(word)+delta,broth(word)-delta)
  }
  assert.equal(cursor,edits.length)
  const next=used===stack.length ? stack : stack.slice(0,used),area=model.side**2
  return {next,changedSites:edits.length,...balance(model,count(tree,area),count(next,area))}
}
