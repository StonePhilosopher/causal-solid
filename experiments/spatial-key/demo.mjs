import assert from 'node:assert/strict'
import { grid, hilbert } from '../interior-donor/fixture.mjs'
import { cases } from './cases.mjs'
import { prepare } from './plan.mjs'
import { amounts, execute, initial, open } from './plane.mjs'
import { inspect } from './why.mjs'
import { advanceDense, compare, dense } from './reference.mjs'

export function experiment(input=cases.point,options={}) {
  const flat=dense(input),frames=[]
  let state=initial(input,options)
  for (let step=0;step<=input.keys.length;step++) {
    if (step) {
      const key=input.keys[step-1]
      const plan=prepare(state,key)
      state=execute(state,key,plan,options)
      advanceDense(flat,key,input.transport)
    }
    const answers=inspect(state,state.tip)
    compare(flat,state,answers)
    const event=state.events[state.head]
    const field=Object.fromEntries([...grid].map(s=>[s,amounts(state.live,s)]))
    frames.push({step,answers,event,field,tip:state.tip})
  }
  const saved=open(JSON.stringify(state),state.tip,{layout:hilbert,order:hilbert,pose:6,reverse:true})
  for (const f of frames) assert.deepEqual(inspect(saved,state.tip,f.step),f.answers)
  return {frames,state}
}

if (import.meta.main) {
  const [name,view]=process.argv.slice(2),summary=[]
  for (const id of name?[name]:Object.keys(cases)) {
    assert(Object.hasOwn(cases,id),'unknown case')
    const {frames,state}=experiment(cases[id])
    if (view==='--json') console.log(JSON.stringify(state,null,2))
    else if (view) {
      assert([...grid].includes(view),'expected a location or --json')
      console.log(JSON.stringify(frames.at(-1).answers[view],null,2))
    } else for (const f of frames.slice(1)) {
      const e=f.event
      summary.push({case:id,step:e.step,start:frames[e.step-1].event.cover.length,
        work:Object.keys(e.plan.work).length,finish:e.cover.length,
        splits:Object.keys(e.plan.splits).join(' '),reacted:Object.keys(e.applications).join(' '),
        solid:e.after.solid,tip:f.tip.slice(0,12)})
    }
  }
  if (summary.length) console.table(summary)
}
