import assert from 'node:assert/strict'
import test from 'node:test'
import { replay, why } from '../four-node/ledger.mjs'
import { specimen, at, inspect } from './fixture.mjs'

const held = specimen(false), cycled = specimen(true)
test('after dissolution an empty site distinguishes erasure, absence and unavailable history',()=>{
  const left = at(held,5), right = at(cycled,5)
  const a = inspect(left), b = inspect(right)
  assert.equal(a.physical,b.physical)
  assert.notEqual(a.commitment,b.commitment)
  assert.deepEqual([a.status,b.status],['never_grown','erased'])
  assert.deepEqual([a.edits,b.edits],[[0],[5,1,0]])
  assert.deepEqual([a.origin,b.origin],[null,null])
  assert.deepEqual(b.path,['initial_broth','growth','dissolution'])
  assert.equal(why(left,'A').latest_encounter.reason,'stock_exhausted')
  assert.equal(why(right,'A').latest_encounter.reaction,'dissolution')
  for (const r of [left,right]) {
    const damaged = {...r,events:r.events.slice(1)}
    assert.deepEqual(inspect(damaged),{status:'unavailable'})
    assert.throws(()=>replay(damaged.initial,damaged.events))
  }
})

test('same packet and same growth date retain distinct histories across regrowth',()=>{
  const a = inspect(held), b = inspect(cycled)
  assert.equal(a.physical,b.physical)
  assert.deepEqual([a.status,b.status],['first_growth','regrown'])
  assert.deepEqual([a.origin,b.origin],[9,9])
  assert.deepEqual([a.edits,b.edits],[[9,0],[9,5,1,0]])
  assert.deepEqual(a.path,['initial_broth','growth'])
  assert.deepEqual(b.path,['initial_broth','growth','dissolution','growth'])
  for (const r of [held,cycled]) {
    assert.equal(inspect(r).packet,'A.1')
    assert.deepEqual(replay(r.initial,r.events,'DCBA'),r.state)
    for (const e of r.events) {
      assert.deepEqual(e.transfers,[])
      assert.deepEqual(e.balance.totals,{Ca:1,C:1,O:3,charge:0})
    }
  }
  assert.deepEqual(specimen(true,'ACDB'),cycled)
})
