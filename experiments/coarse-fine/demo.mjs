import assert from 'node:assert/strict'
import { grid, hilbert } from '../interior-donor/fixture.mjs'
import { cases } from './cases.mjs'
import { advance, concentration, initial, open } from './plane.mjs'
import { advanceFine, compare, permanent } from './reference.mjs'
import { inspect } from './why.mjs'
import { quadrant } from './faces.mjs'

export function experiment(stock,steps=1,options={}) {
  const flat=permanent(stock),frames=[]
  let state=initial(stock,options)
  for (let t=0;t<=steps;t++) {
    if (t) {
      state=advance(state,options)
      advanceFine(flat)
    }
    const answers=inspect(state,state.tip)
    compare(flat,state,answers)
    const {rows=[],change}=state.events[state.head]
    const counts=Object.fromEntries([...grid].map(s=>[s,concentration(state.live,s)]))
    frames.push({step:t,coarse:!!state.live.Q,counts,rows,change,answers,tip:state.tip})
  }
  const saved=open(JSON.stringify(state),state.tip,{layout:hilbert,order:hilbert,pose:5,reverse:true})
  for (const f of frames) assert.deepEqual(inspect(saved,state.tip,f.step),f.answers)
  return {frames,state}
}

export const duration=name=>['relay','reunion'].includes(name)?2:1

if (import.meta.main) {
  const [name,view]=process.argv.slice(2)
  const summary=[]
  for (const key of name?[name]:Object.keys(cases)) {
    assert(Object.hasOwn(cases,key),'unknown case')
    const {frames,state}=experiment(cases[key],duration(key))
    if (view==='--json') console.log(JSON.stringify(state,null,2))
    else if (view) {
      assert([...grid].includes(view),'expected a site or --json')
      console.log(JSON.stringify(frames.at(-1).answers[view],null,2))
    } else {
      for (const f of frames.slice(1)) {
        const show=edge=>{
          const r=f.rows.find(r=>r.edge===edge)
          return r.requested?r.from+'→'+r.to+' '+r.granted+'/'+r.requested:'quiet'
        }
        summary.push({case:key,step:f.step,faces:f.rows.length,GK:show('GK'),HL:show('HL'),
          KLOP:[...quadrant].map(s=>f.counts[s]).join(' '),change:f.change,tip:f.tip.slice(0,12)})
      }
    }
  }
  if (summary.length) console.table(summary)
}
