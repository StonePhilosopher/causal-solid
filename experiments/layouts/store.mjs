import assert from 'node:assert/strict'
import { endianness } from 'node:os'
import { serialize, deserialize } from 'node:v8'
import { hash, immutable } from '../four-node/plane.mjs'
import { address, changes, expand, lookup, pack } from './hilbert.mjs'
import { WIDTH, apply, broth, digest, initial, plan } from './rules.mjs'
import { canShare, computePatches, materialize } from '../adaptive/planner.mjs'
import { applyPatches } from '../adaptive/field.mjs'

export const layouts=['flat','shared','hilbert']

// Intern only exact (parent, local decision, signed reaction, four edge pairs)
// tuples. Hash collisions probe until a full comparison succeeds. Group IDs
// are local to a batch. Site identity and neighbors stay coordinate based.
function group(rows,parents) {
  const N=parents.length,slots=new Uint32Array(2*N),heads=new Uint32Array(N)
  let count=0
  for (let i=0;i<N;i++) {
    let h=parents[i]+1
    for (let k=0;k<WIDTH;k++) h=Math.imul(h^rows[i*WIDTH+k],16777619)
    let p=(h^(h>>>16)) & (slots.length-1)
    while (slots[p]) {
      const j=slots[p]-1
      if (parents[i]===parents[j]) {
        let k=0
        while (k<WIDTH && rows[i*WIDTH+k]===rows[j*WIDTH+k]) k++
        if (k===WIDTH) break
      }
      p=(p+1) & (slots.length-1)
    }
    if (slots[p]) heads[i]=heads[slots[p]-1]
    else { slots[p]=i+1; heads[i]=count++ }
  }
  const links=new Uint32Array(count),data=new Int16Array(count*WIDTH)
  let next=0
  for (let i=0;i<N;i++) if (heads[i]===next) {
    links[next]=parents[i]
    for (let k=0;k<WIDTH;k++) data[next*WIDTH+k]=rows[i*WIDTH+k]
    next++
  }
  return {heads,page:{data,links}}
}

export function header(model,t,prior,field,rows,applied,directBroth=false) {
  // The chain commits to all information required to reconstruct packet IDs.
  // Local group numbering, physical layout and world placement never enter it.
  // Benchmark control only. Keep the original conversion as the default.
  const pool=directBroth?new Uint16Array(field.length):Uint16Array.from(field,broth)
  if (directBroth) for (let i=0;i<field.length;i++) pool[i]=broth(field[i])
  const input_broth_hash=digest('broth/v1',prior,pool)
  const outputs_hash=digest('batch/v1',prior,rows,applied.next)
  return batchMetadata(model,t,prior,input_broth_hash,outputs_hash,applied)
}

export function batchMetadata(model,t,prior,input_broth_hash,outputs_hash,applied) {
  return immutable({id:t+1,parent:t,inputs_hash:prior,input_broth_hash,outputs_hash,
    rule:model.rule,step_order_id:model.step_order_id,dt:model.dt,
    totals:applied.totals,residual:applied.residual,E:{Ca:0,C:0,O:0,charge:0}})
}

export class Store {
  #field
  #heads
  #pages=[]
  #root
  #tree
  #stats=[]
  constructor(model,layout) {
    assert(layouts.includes(layout))
    assert.equal(endianness(),'LE','canonical records require little-endian words')
    this.model=immutable(structuredClone(model))
    this.layout=layout
    this.#tree=layout==='hilbert'
    const field=initial(this.model)
    this.#root=digest('plane/v1',hash(this.model),field)
    this.#field=this.#encode(field)
    this.#heads=layout==='flat'?null:this.#encode(new Uint32Array(field.length))
    Object.freeze(this)
  }
  #encode(array) { return this.#tree ? pack(this.model.side,array) : array }
  #dense(v) { return this.#tree ? expand(this.model.side,v) : v }
  get step() { return this.#pages.length }
  get commitment() { return this.#pages.at(-1)?.meta.outputs_hash ?? this.#root }
  get headers() { return this.#pages.map(p=>p.meta) }
  get transitions() { return this.#stats.slice() }
  get counts() {
    return {fields:this.#field.length/(this.#tree?2:1),
      heads:(this.#heads?.length ?? 0)/(this.#tree?2:1),
      records:this.#pages.reduce((n,p)=>n+p.data.length/WIDTH,0)}
  }
  field() { return this.#tree ? this.#dense(this.#field) : this.#field.slice() }
  #get(v,i) {
    return this.#tree ? lookup(v,address(this.model.side,i)) : v[i]
  }
  latest(i) {
    assert(Number.isInteger(i) && i>=0 && i<this.model.side**2,'site outside specimen')
    return this.#get(this.#field,i)
  }
  // An indexed query follows the exact predecessor at this site in each
  // immutable page. Earlier batches carry no copies of the current plane.
  timeline(i) {
    this.latest(i)
    const rows=new Int16Array(this.step*WIDTH)
    let id=this.#heads?this.#get(this.#heads,i):i
    for (let t=this.step-1;t>=0;t--) {
      const {data,links}=this.#pages[t]
      for (let k=0;k<WIDTH;k++) rows[t*WIDTH+k]=data[id*WIDTH+k]
      if (links) id=links[id]
    }
    return rows
  }
  advance(reverse=false,mode='dense',{directBroth=false}={}) {
    assert(mode==='dense' || (this.#tree && mode==='adaptive'),'adaptive planning requires the Hilbert field')
    const model=this.model
    let rows,applied,newField,field
    if (mode==='adaptive' && canShare(model,this.step,this.#field)) {
      const decisions=computePatches(model,this.step,this.#field,reverse)
      const result=applyPatches(model,this.#field,decisions)
      newField=result.next
      // The current ledger still commits dense rows and both fields.
      rows=materialize(decisions)
      field=this.#dense(this.#field)
      applied={...result,next:this.#dense(newField)}
    } else {
      field=this.#dense(this.#field)
      rows=plan(model,this.step,field,reverse)
      applied=apply(model,field,rows)
      newField=this.#encode(applied.next)
    }
    const meta=header(model,this.step,this.commitment,field,rows,applied,directBroth)
    const {heads,page}=this.#heads?group(rows,this.#dense(this.#heads)):{heads:null,page:{data:rows}}
    const newHeads=heads?this.#encode(heads):null
    if (this.#tree) this.#stats.push(immutable({
      fields:changes(field.length,this.#field,newField),
      heads:changes(field.length,this.#heads,newHeads),
    }))
    this.#pages.push({...page,meta})
    this.#field=newField
    this.#heads=newHeads
    return meta
  }
  #decode() {
    if (!this.#heads) return this.#pages.map(p=>p.data)
    let ids=this.#dense(this.#heads)
    const result=[]
    for (let t=this.step-1;t>=0;t--) {
      const {data,links}=this.#pages[t]
      const rows=new Int16Array(ids.length*WIDTH)
      const parents=new Uint32Array(ids.length)
      for (let i=0;i<ids.length;i++) {
        const id=ids[i]
        if (id>=links.length) throw Error('unknown parent')
        for (let k=0;k<WIDTH;k++) rows[i*WIDTH+k]=data[id*WIDTH+k]
        parents[i]=links[id]
      }
      result[t]=rows
      ids=parents
    }
    assert(ids.every(v=>v===0),'broken root')
    return result
  }
  // Delta replay reads the ledger. Strict mode also regenerates the plan
  // independently at each step. Both check every committed input and output.
  replay(strict=true) {
    let field=initial(this.model),prior=this.#root
    const batches=this.#decode()
    for (const [t,rows] of batches.entries()) {
      if (strict) assert(plan(this.model,t,field).every((v,i)=>v===rows[i]),'incorrect rule decision')
      const applied=apply(this.model,field,rows)
      const meta=header(this.model,t,prior,field,rows,applied)
      assert.deepEqual(meta,this.#pages[t].meta)
      field=applied.next
      prior=meta.outputs_hash
    }
    assert.deepEqual(field,this.#dense(this.#field))
    return field
  }
  bytes() {
    const fields=this.#field.byteLength,heads=this.#heads?.byteLength ?? 0
    const pages=this.#pages.reduce((n,p)=>n+p.data.byteLength+(p.links?.byteLength ?? 0),0)
    return {fields,heads,pages,buffers:fields+heads+pages}
  }
  // Local benchmark encoding. Use only for trusted runs on the same runtime.
  save() {
    return serialize({model:this.model,layout:this.layout,field:this.#field,
      heads:this.#heads,pages:this.#pages,root:this.#root})
  }
  static load(bytes) {
    // V8 typed views can alias the input Buffer. Own a private copy so a
    // caller cannot modify an already verified history after this returns.
    const {model,layout,field,heads,pages,root}=deserialize(Buffer.from(bytes))
    const store=new Store(model,layout)
    assert.equal(root,store.#root)
    assert.equal(heads===null,layout==='flat')
    const n=model.side**2
    for (const view of heads?[field,heads]:[field]) {
      assert(view instanceof Uint32Array)
      if (store.#tree) assert.deepEqual(pack(model.side,expand(model.side,view)),view)
      else assert.equal(view.length,n)
    }
    for (const page of pages) {
      assert(page.data instanceof Int16Array)
      if (heads) assert(page.links instanceof Uint32Array)
      else assert.equal(page.links,undefined)
      assert.equal(page.data.length,WIDTH*(heads?page.links.length:n))
    }
    store.#field=field
    store.#heads=heads
    store.#pages=pages
    for (const p of pages) immutable(p.meta)
    store.replay()
    return store
  }
}

export function run(model,layout,reverse=false) {
  const store=new Store(model,layout)
  for (const _ of model.drive) store.advance(reverse)
  return store
}
