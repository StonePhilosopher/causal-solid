// Only the conversion feeding the input broth hash changes in the dense
// encoders. Include the original adaptive store and event store as anchors.
import assert from 'node:assert/strict'
import { performance } from 'node:perf_hooks'
import { program } from '../layouts/rules.mjs'
import { Store } from '../layouts/store.mjs'
import { EventStore } from './store.mjs'

const methods=['adaptive','flatDirect','gridDirect','adaptiveDirect','events']
const orders=['01423','12034','23140','34201','40312']
function trial(model,name) {
  const directBroth=name.endsWith('Direct')
  const layout=name==='flatDirect'?'flat':name==='gridDirect'?'shared':'hilbert'
  const mode=layout==='hilbert'?'adaptive':'dense'
  const options={directBroth}
  global.gc()
  const start=performance.now()
  const s=name==='events'?new EventStore(model):new Store(model,layout)
  for (let i=0;i<model.drive.length;i++) {
    if (name==='events') s.advance()
    else s.advance(false,mode,options)
  }
  return {ms:(performance.now()-start)/s.step,headers:s.headers}
}
function measure(profile) {
  const model=program(512,profile)
  const samples=Object.fromEntries(methods.map(name=>[name,[]]))
  let reference
  for (const name of methods) {
    const {headers}=trial(model,name)
    reference??=headers
    assert.deepEqual(headers,reference)
  }
  for (const order of orders) for (const i of order) {
    const name=methods[i],{ms,headers}=trial(model,name)
    assert.deepEqual(headers,reference)
    samples[name].push(ms)
  }
  const medianMs=Object.fromEntries(methods.map(name=>[name,[...samples[name]].sort((a,b)=>a-b)[2]]))
  console.error(profile,'verified')
  return {profile,side:model.side,trace:reference.map(m=>m.outputs_hash),samples,medianMs}
}

assert(global.gc,'run with node --expose-gc')
const results=['mixed','blocks','modular'].map(measure)
console.log(JSON.stringify({runtime:process.version,platform:process.platform,arch:process.arch,
  methods,orders,results},null,2))
