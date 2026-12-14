// node show.mjs [scenario] [site | --json]
import assert from 'node:assert/strict'
import { stateHash } from '../four-node/plane.mjs'
import { placement, replay, run, why } from './fixture.mjs'

const [scenario='symmetric',query] = process.argv.slice(2)
const result = run({scenario})
const {initial,events,state} = result
const [event] = events
assert.deepEqual(replay(initial,events),state)

if (query === '--json') {
  console.log(JSON.stringify(result,null,2))
} else if (query) {
  console.log(JSON.stringify(why(result,query,'broth'),null,2))
} else {
  console.log('Invented 4 × 4 fixture · '+scenario)
  console.log('Sites      Broth in   Solid out  Broth out')
  for (const row of placement(state.sites).reverse()) {
    const field = (s,phase)=>row.map(id=>Object.keys(s.sites[id][phase].packets).length).join(' ')
    console.log([row.join(' '),field(initial,'broth'),field(state,'solid'),field(state,'broth')].join('    '))
  }
  console.log('\nEdge  Flow   Requested  Granted  Shortfall  Packets')
  for (const f of event.transfers) {
    const flow = f.requested ? f.from+'→'+f.to : ' — '
    const values = [f.requested,f.granted,f.shortfall].map(n=>String(n).padEnd(9)).join('')
    console.log(f.edge+'    '+flow+'        '+values+'  '+f.packet_ids.join(' '))
  }
  console.log('\nTotals',event.balance.totals)
  console.log('Residuals',event.balance.residual)
  console.log('Replayed SHA-256',stateHash(state))
}
