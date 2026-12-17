// All binary target fields on the flat 4x4 parent. For this restricted
// alphabet a group must split exactly when its match bits are mixed.
import assert from 'node:assert/strict'
import { grid } from '../interior-donor/fixture.mjs'
import { cases, field } from './cases.mjs'
import { initial } from './plane.mjs'
import { areas, prepare } from './plan.mjs'

export function verify() {
  const root=initial(cases.point),histogram={}
  const squares=[0x0033,0x00cc,0x3300,0xcc00]
  let checked=0
  for (let bits=0;bits<65536;bits++) {
    const key=field((x,y)=>({height:(bits>>>(4*y+x))&1,drive:2}))
    const {work}=prepare(root,key)
    const count=Object.keys(work).length
    const expected=bits===0 || bits===65535 ? 1 :
      squares.reduce((n,q)=>n+((bits&q)===0 || (bits&q)===q ? 1 : 4),0)
    assert.equal(count,expected,'nonminimal binary cover '+bits)
    histogram[count]=(histogram[count] ?? 0)+1
    let predicted=0
    for (const [name,n] of Object.entries(work)) {
      assert.equal(n.range.lo,n.range.hi)
      for (const s of areas[name]) {
        if (n.range.lo===n.solid/n.area) predicted |= 1<<grid.indexOf(s)
        checked++
      }
    }
    assert.equal(predicted,65535^bits,'wrong sites for '+bits)
  }
  assert.equal(checked,1048576)
  return {keys:65536,checked,histogram}
}

if (import.meta.main) console.log(verify())
