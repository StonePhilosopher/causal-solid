import assert from 'node:assert/strict'
import { grid, hilbert } from '../interior-donor/fixture.mjs'
import { quadrant } from '../coarse-fine/faces.mjs'
import { concentration } from '../coarse-fine/plane.mjs'
import { advance, height, initial, open, totals } from './plane.mjs'
import { cases } from './cases.mjs'
import { advanceFine, compare, permanent } from './reference.mjs'
import { inspect } from './why.mjs'

export function experiment(input=cases.coupled,options={}) {
  const flat=permanent(input.stock),frames=[]
  let state=initial(input,options)
  for (let t=0;t<=input.pulses.length;t++) {
    if (t) {
      state=advance(state,options)
      advanceFine(flat,input)
    }
    const answers=inspect(state,state.tip)
    compare(flat,state,answers)
    const event=state.events[state.head]
    const field=Object.fromEntries([...grid].map(s=>[s,{
      solid:height(state.live,s),broth:concentration(state.live,s),
    }]))
    frames.push({step:t,field,coarse:!!state.live.Q,answers,event,
      totals:totals(state),tip:state.tip})
  }
  const saved=open(JSON.stringify(state),state.tip,{pose:7,order:hilbert,layout:hilbert,reverse:true})
  for (const f of frames) assert.deepEqual(inspect(saved,state.tip,f.step),f.answers)
  return {state,frames}
}

if (import.meta.main) {
  const [name='coupled',view]=process.argv.slice(2)
  assert(Object.hasOwn(cases,name),'unknown case')
  const {frames,state}=experiment(cases[name])
  if (view==='--json') console.log(JSON.stringify(state,null,2))
  else if (view) {
    assert([...grid].includes(view),'expected a location or --json')
    console.log(JSON.stringify(frames.at(-1).answers[view],null,2))
  } else {
    console.table(frames.map(f=>({
      step:f.step,patch:f.coarse?'Q':'K L O P',
      decisions:Object.keys(f.event.decisions ?? {}).length,
      solid:[...quadrant].map(s=>f.field[s].solid).join(' '),
      broth:[...quadrant].map(s=>f.field[s].broth).join(' '),
      transfers:f.event.rows?.filter(r=>r.granted).map(r=>r.from+'→'+r.to+' '+r.granted).join(', ') ?? '',
      total:f.totals.broth+f.totals.solid,
    })))
    console.log('Final tip',state.tip)
  }
}
