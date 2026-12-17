import assert from 'node:assert/strict'
import { grid, immutable } from '../four-node/plane.mjs'
import { initial, advance, open, totals } from './plane.mjs'
import { compare, expose, permanentGrid } from './reference.mjs'
import { why } from './why.mjs'

export const schedule=immutable([
  {kind:'split'},
  {kind:'growth',sites:'A'},
  {kind:'dissolution',sites:'A'},
  {kind:'merge'},
  {kind:'growth',sites:grid},
  {kind:'split'},
])

export function inspect(state,pin,at=state.step) {
  return Object.fromEntries([...grid].map(s=>[s,why(state,s,pin,at)]))
}

// Check every prefix independently, then ask for the same past from the
// last saved specimen alone. Only this test harness keeps time slices.
export function experiment(commands=schedule,order=grid) {
  const flat=permanentGrid(), frames=[]
  let state=initial()
  for (let step=0;step<=commands.length;step++) {
    let fineEvaluations=0
    if (step) {
      const op=commands[step-1]
      state=advance(state,op,order)
      fineEvaluations=expose(flat,step,op)
    }
    const loaded=open(JSON.stringify(state),state.tip,[...order].reverse().join(''))
    const queries=inspect(loaded,state.tip)
    compare(flat,state,queries)
    const event=Object.values(loaded.events).find(e=>e.step===step)
    const evaluations=Object.keys(event.receipts ?? {}).length
    frames.push({step,command:event.command,tip:state.tip,active:Object.keys(state.live).length,
      totals:totals(state.live),evaluations,fineEvaluations,queries})
  }
  const restored=open(JSON.stringify(state),state.tip)
  for (const f of frames) assert.deepEqual(inspect(restored,state.tip,f.step),f.queries)
  return {frames,state}
}

if (import.meta.main) {
  const {frames,state}=experiment()
  if (process.argv[2]==='--json') {
    console.log(JSON.stringify(state,null,2))
  } else {
    console.table(frames.map(f=>({
      step:f.step,action:[f.command.kind,f.command.sites].filter(Boolean).join(' '),
      live:f.active,solid:f.totals.solid,broth:f.totals.broth,
      calls:f.evaluations,fine:f.fineEvaluations,
      A:f.queries.A.surface_to_substrate.join(' → '),
      B:f.queries.B.surface_to_substrate.join(' → '),
    })))
    console.log('Agreed with permanent grid and historical reread at',frames.length*4,'locations in time')
    console.log('Final tip',state.tip)
  }
}
