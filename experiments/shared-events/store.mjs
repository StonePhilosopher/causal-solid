import assert from 'node:assert/strict'
import { endianness } from 'node:os'
import { deserialize, serialize } from 'node:v8'
import { hash, immutable } from '../four-node/plane.mjs'
import { address, expand, lookup, pack } from '../layouts/hilbert.mjs'
import { apply, digest, initial, plan, reasons, WIDTH } from '../layouts/rules.mjs'
import { header } from '../layouts/store.mjs'
import { canShare, computePatches } from '../adaptive/planner.mjs'
import { applyPatches } from '../adaptive/field.mjs'
import { FORMAT, decode, denseLines, eventAt, patchLines, publish, resultWord, sealPage } from './page.mjs'

const checkSite=(n,i)=>assert(Number.isInteger(i) && i>=0 && i<n*n,'site outside specimen')

export class EventStore {
  #root
  #field
  #pages=[]
  constructor(model) {
    assert.equal(endianness(),'LE','canonical records require little-endian words')
    this.model=immutable(structuredClone(model))
    const field=initial(this.model)
    this.#root=digest('plane/v1',hash(this.model),field)
    this.#field=pack(model.side,field)
    Object.freeze(this)
  }
  get step() { return this.#pages.length }
  get headers() { return this.#pages.map(p=>p.meta) }
  get commitment() { return this.#pages.at(-1)?.meta.outputs_hash??this.#root }
  get mappingCommitment() { return this.#pages.at(-1)?.seal??this.#root }
  get tip() { return {step:this.step,commitment:this.commitment,mapping:this.mappingCommitment} }
  get counts() {
    return this.#pages.map(({words,data,lines,ids})=>({
      applications:this.model.side**2,events:words.length,templates:lines.length?ids.length/this.model.side:1,
      payloadBytes:words.byteLength+data.byteLength,mapBytes:lines.byteLength+ids.byteLength,
    }))
  }
  bytes() {
    const fields=this.#field.byteLength
    let events=0,mapping=0
    for (const c of this.counts) { events+=c.payloadBytes; mapping+=c.mapBytes }
    return {fields,events,mapping,buffers:fields+events+mapping}
  }
  field() { return expand(this.model.side,this.#field) }
  latest(i) { return lookup(this.#field,address(this.model.side,i)) }

  // An event is page-local. An application is (step, intrinsic site).
  // The predecessor is an application, even when two consecutive pages
  // use a single payload each. Step zero names the site's substrate.
  application(step,site) {
    checkSite(this.model.side,site)
    assert(Number.isInteger(step) && step>=1 && step<=this.step,'unknown step')
    const slot=eventAt(this.#pages[step-1],this.model.side,site)
    return {step,site,event:{step,slot},predecessor:{step:step-1,site}}
  }
  payload({step,slot}) {
    assert(Number.isInteger(step) && step>=1 && step<=this.step,'unknown step')
    const {meta,words,data}=this.#pages[step-1]
    assert(Number.isInteger(slot) && slot>=0 && slot<words.length,'unknown event')
    const k=slot*WIDTH
    return {step,slot,rule:meta.rule,dt:meta.dt,drive:this.model.drive[step-1],
      before:words[slot],after:resultWord(words[slot],data,k),reason:reasons[data[k]],
      delta:data[k+1],receipts:Array.from(data.subarray(k+2,k+WIDTH))}
  }
  timeline(i) {
    const n=this.model.side
    checkSite(n,i)
    const rows=new Int16Array(this.step*WIDTH)
    for (const [t,page] of this.#pages.entries()) {
      const pos=eventAt(page,n,i)*WIDTH
      for (let k=0;k<WIDTH;k++) rows[t*WIDTH+k]=page.data[pos+k]
    }
    return rows
  }

  advance(reverse=false) {
    const m=this.model,t=this.step,n=m.side
    let lines,applied,tree
    if (canShare(m,t,this.#field)) {
      const decisions=computePatches(m,t,this.#field,reverse)
      applied=applyPatches(m,this.#field,decisions)
      tree=applied.next
      lines=patchLines(decisions)
    } else {
      const field=this.field(),rows=plan(m,t,field,reverse)
      applied=apply(m,field,rows)
      tree=pack(n,applied.next)
      lines=denseLines(n,field,rows)
    }
    const page=publish(m,t,this.commitment,this.mappingCommitment,lines,applied)
    this.#pages.push(page)
    this.#field=tree
    return page.meta
  }

  replay(strict=true) {
    const m=this.model,n=m.side
    let prior=this.#root,previous=this.#root,field=initial(m)
    for (const [t,page] of this.#pages.entries()) {
      assert.equal(page.seal,sealPage(page,n,previous),'incorrect application commitment')
      const rows=decode(page,n,field)
      if (strict) assert.deepEqual(rows,plan(m,t,field),'incorrect rule decision')
      const applied=apply(m,field,rows)
      const meta=header(m,t,prior,field,rows,applied)
      assert.deepEqual(page.meta,meta)
      // Reject extra definitions, alternate numbering or unused templates,
      // even if a rewritten seal describes the same physical plane.
      if (strict) assert.deepEqual(page,publish(m,t,prior,previous,denseLines(n,field,rows),applied))
      previous=page.seal
      prior=meta.outputs_hash
      field=applied.next
    }
    assert.deepEqual(this.#field,pack(n,field))
    return field
  }

  // Trusted local V8 files only. Supplying an independent tip also pins
  // the expected trace length and rules out a valid but shorter prefix.
  save() {
    return serialize({format:FORMAT,model:this.model,tip:this.tip,field:this.#field,pages:this.#pages})
  }
  static load(bytes,expectedTip) {
    const {format,model,tip,field,pages}=deserialize(Buffer.from(bytes))
    assert.equal(format,FORMAT)
    assert(Array.isArray(pages) && pages.length<=model.drive.length)
    const s=new EventStore(model)
    s.#field=field
    s.#pages=pages
    for (const p of pages) immutable(p.meta)
    assert.deepEqual(s.tip,tip)
    if (expectedTip) assert.deepEqual(s.tip,expectedTip)
    s.replay(true)
    return s
  }
}
