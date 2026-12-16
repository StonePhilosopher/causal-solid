import assert from 'node:assert/strict'
import test from 'node:test'
import fs, { mkdtempSync, rmdirSync, unlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { deserialize, serialize } from 'node:v8'
import { controls, initial as four } from '../four-node/plane.mjs'
import { cases, initial as donor } from '../interior-donor/fixture.mjs'
import { specimen as regrowth } from '../regrowth/fixture.mjs'
import { digest, fromFixture, program } from '../layouts/rules.mjs'
import { Store } from '../layouts/store.mjs'
import { why } from '../layouts/why.mjs'
import { EventStore } from '../shared-events/store.mjs'
import { BLOCK, GROUP, HASH, layout } from './format.mjs'
import { exportArchive } from './export.mjs'
import { record, specimen } from './fixture.mjs'
import { query } from './query.mjs'

function workspace(t) {
  const root=mkdtempSync(join(tmpdir(),'causal-read-')),path=join(root,'specimen.csr')
  t.after(()=>{
    try { unlinkSync(path) } catch (e) { if (e.code!=='ENOENT') throw e }
    rmdirSync(root)
  })
  return path
}
function save(path,store) {
  const out=exportArchive(store.save(),store.tip)
  writeFileSync(path,out.archive)
  return out
}
function unavailable(result) {
  assert.deepEqual(result.answer,{status:'unavailable'})
  assert(!result.activity && !result.tip && result.failure)
}

test('a quiet B, denied K and missing evidence give three different answers',t=>{
  const path=workspace(t),store=record(specimen('denied')),{archive,pin}=save(path,store)
  const quiet=query(path,pin,1,'broth'),denied=query(path,pin,10,'broth')
  assert.equal(quiet.answer.status,'known_absence')
  assert.deepEqual(quiet.activity,[{step:1,outcomes:['known_inactivity']}])
  assert.deepEqual(quiet.answer.influence,[])
  assert.equal(denied.answer.status,'known_absence')
  assert.deepEqual(denied.activity,[{step:1,outcomes:['prevented_transfer']}])
  const [e]=denied.answer.influence
  assert.deepEqual([e.from,e.to,e.requested,e.granted,e.shortfall],['G','K',1,0,1])
  assert.deepEqual(e.competitors.map(c=>[c.to,c.granted]),[['C',1],['F',1],['H',1]])
  assert.deepEqual([quiet.stats.replayed,denied.stats.replayed,denied.stats.applications],[1,2,5])
  writeFileSync(path,archive.subarray(0,-1))
  unavailable(query(path,pin,10,'broth'))
  unavailable(query(path,pin,1,'broth'))
})

test('B receives A.3 at step 1 without replaying the entire later donor timeline',t=>{
  const path=workspace(t),s=record(specimen('four')),{pin}=save(path,s)
  const q=query(path,pin,1)
  assert.deepEqual(q.answer,why(s,1))
  assert(q.answer.material.some(p=>p.packet==='A.3'))
  assert.deepEqual([q.stats.replayed,q.stats.applications],[6,7])
})

test('byte counters match positioned short reads and a missing required block stops the answer',t=>{
  const path=workspace(t),s=record(program(256,'mixed')),{pin,archive,sizes}=save(path,s)
  const original=fs.readSync,positions=new Set()
  let calls=0,interrupt=false
  t.mock.method(fs,'readSync',(fd,buffer,offset,length,position)=>{
    assert(Number.isInteger(position))
    if (interrupt && position>=sizes.manifest+sizes.directory) return 0
    calls++
    const size=original(fd,buffer,offset,Math.min(37,length),position)
    for (let k=position;k<position+size;k++) {
      assert(!positions.has(k),'read the same byte twice')
      positions.add(k)
    }
    return size
  })
  const q=query(path,pin,1)
  assert.deepEqual(q.answer,why(s,1))
  assert.equal(q.stats.bytes,positions.size)
  assert.equal(q.stats.reads,calls)
  assert(positions.size<archive.length)
  positions.clear()
  interrupt=true
  unavailable(query(path,pin,1))
})

test('all applications at every saved prefix match the flat solver in both phases',t=>{
  const path=workspace(t)
  const models=[...controls.map(control=>fromFixture(four({control}))),
    ...cases.map(scenario=>fromFixture(donor({scenario}))),
    ...[false,true].map(first=>fromFixture(regrowth(first).initial)),
    ...['mixed','modular','blocks'].map(profile=>program(8,profile))]
  for (const m of models) {
    const flat=new Store(m,'flat'),shared=new EventStore(m)
    for (let step=0;step<=m.drive.length;step++) {
      if (step) assert.deepEqual(shared.advance(step%2===0),flat.advance())
      const {pin,archive}=save(path,shared)
      for (let i=0;i<m.side**2;i++) for (const phase of ['solid','broth']) {
        const {answer,stats,tip}=query(path,pin,i,phase)
        assert.deepEqual(answer,why(flat,i,phase))
        assert.deepEqual(tip,shared.tip)
        assert(stats.bytes<=archive.length)
        assert.equal(stats.bytes,stats.dataBytes+stats.proofBytes+stats.manifestBytes)
      }
    }
  }
})

test('field equality cannot hide erasure, denial, suppression or exhaustion',t=>{
  const path=workspace(t),m=program(64,'mixed')
  const {pin}=save(path,record(m,5))
  const a=query(path,pin,0),b=query(path,pin,1)
  assert.equal(a.answer.surface,'erased')
  assert.equal(b.answer.surface,'never_grown')
  assert.deepEqual(a.activity[4].outcomes,['dissolution'])
  assert.deepEqual(b.activity[0].outcomes,['reaction_blocked'])
  const other=save(path,record(specimen('four')))
  const d=query(path,other.pin,3).answer.history.find(h=>h.reason==='stock_exhausted')
  assert(d.predicate_aligned && !d.key_fit)
  unavailable(query(path,pin,0))
})

test('data outside the requested blocks may be damaged without certifying the whole archive',t=>{
  const path=workspace(t),s=record(program(512,'mixed'))
  const {pin,archive,sizes}=save(path,s)
  const spec=layout(512,s.counts.map(p=>[p.events,p.templates]))
  const offset=spec.pages[0].ids+255
  const start=sizes.manifest+sizes.directory
  for (const pos of [start+offset,sizes.manifest+HASH*Math.floor(offset/BLOCK)]) {
    const bytes=Buffer.from(archive)
    bytes[pos]^=1
    writeFileSync(path,bytes)
    unavailable(query(path,pin,255))
    if (pos>=start) {
      const other=query(path,pin,0)
      assert.deepEqual(other.answer,why(s,0))
      assert(other.stats.bytes<archive.length)
    }
  }
  writeFileSync(path,archive)
  assert.deepEqual(query(path,pin,255).answer,why(s,255))
})

test('missing data, damaged proofs and mismatched pins fail closed without hiding caller errors',t=>{
  const path=workspace(t)
  const {pin,archive,sizes}=save(path,record(program(128,'blocks')))
  assert(sizes.directory>GROUP*HASH)
  for (const pos of [0,5,sizes.manifest,sizes.manifest+sizes.directory]) {
    const bytes=Buffer.from(archive)
    bytes[pos]^=3
    writeFileSync(path,bytes)
    unavailable(query(path,pin,0))
  }
  writeFileSync(path,archive)
  unavailable(query(path,'0'.repeat(64),0))
  unavailable(query(path,undefined,0))
  assert.throws(()=>query(path,pin,-1),/site outside/)
  assert.throws(()=>query(path,pin,0,'invalid'),/phase/)
  unlinkSync(path)
  unavailable(query(path,pin,0))
})

test('an exporter requires a verified source and independent expected tip',()=>{
  const m=program(8,'mixed'),s=record(m)
  const bytes=s.save(),raw=deserialize(Buffer.from(bytes))
  assert.throws(()=>exportArchive(bytes))
  assert.throws(()=>exportArchive(record(m,5).save(),s.tip))
  raw.pages[0].ids[0]^=1
  assert.throws(()=>exportArchive(serialize(raw),s.tip))
  const other=record(m,9,true)
  assert.deepEqual(exportArchive(bytes,s.tip),exportArchive(other.save(),s.tip))
})

test('the two shipped files reproduce their published answer digests with empty caches',()=>{
  const read=name=>JSON.parse(fs.readFileSync(new URL(name,import.meta.url)))
  const {results}=read('measurements.json')
  const prior=read('../shared-events/million.json')
  for (const name of ['million','denied']) {
    const r=results.find(x=>name==='million'?x.side===1024:x.profile==='denied')
    const path=new URL(name+'.csr',import.meta.url),n=r.side**2
    const ids=Array.from({length:r.queries/2},(_,i)=>(i*7321+17)%n)
    const answers=ids.map(i=>['solid','broth'].map(phase=>{
      const {answer,stats,tip}=query(path,r.pin,i,phase)
      assert.deepEqual(tip,r.tip)
      if (name==='million') {
        assert.deepEqual(tip,prior.tip)
        assert.equal(stats.sites,1)
        assert.equal(stats.replayed,9)
        assert(stats.bytes<stats.fileBytes)
      }
      return answer
    }))
    assert.equal(digest(JSON.stringify(answers)),r.queryHash)
    if (name==='million') assert.equal(r.queryHash,prior.queryHash)
  }
})
