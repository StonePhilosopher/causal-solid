// Run with Node. The default view renders the two planes, --json gives the
// replay inputs, and a site name prints the evidence for that site.
import assert from 'node:assert/strict'
import { grid, stateHash, totals } from './plane.mjs'
import { replay, run, why } from './ledger.mjs'

const [query,control='normal'] = process.argv.slice(2)
const result = run({control})
if (query === '--json') {
  console.log(JSON.stringify(result,null,2))
} else if (query && query !== '--trace') {
  console.log(JSON.stringify(why(result,query),null,2))
} else {
  console.log('Invented fixture · '+control+' · top row C D, bottom row A B')
  for (let step=0; step<=result.events.length; step++) {
    const state = replay(result.initial,result.events.slice(0,step))
    const event = result.events[step-1]
    const title = event ? 'Step '+step : 'Initial'
    const row = (kind,sites) => [...sites].map(id =>
      Object.keys(state.sites[id][kind].packets).length).join(' ')
    console.log('\n'+title.padEnd(10)+'Solid    Broth    Ca C O charge')
    const {Ca,C,O,charge} = totals(state)
    console.log('C D       '+row('solid','CD')+'      '+row('broth','CD')+'      '+[Ca,C,O,charge].join(' '))
    console.log('A B       '+row('solid','AB')+'      '+row('broth','AB'))
    if (!event) continue
    for (const site of grid) {
      const c = event.checks[site]
      if (c.reason === 'predicate_mismatch') continue
      console.log(site,c.reason,'key_fit='+c.key_fit,c.reaction,'requested='+c.requested,'dA='+c.dA)
    }
    for (const f of event.transfers) console.log(f.from+' → '+f.to,f.packet_ids.join(', '))
    console.log('residual',event.balance.residual)
    if (step === result.events.length) assert.deepEqual(state,result.state)
  }
  console.log('\nReplayed SHA-256',stateHash(result.state))
}
