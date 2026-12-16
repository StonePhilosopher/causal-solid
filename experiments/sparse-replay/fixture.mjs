import { writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { initial as four } from '../four-node/plane.mjs'
import { initial as donor } from '../interior-donor/fixture.mjs'
import { fromFixture, program } from '../layouts/rules.mjs'
import { EventStore } from '../shared-events/store.mjs'
import { exportArchive } from './export.mjs'

export function specimen(name,side) {
  if (name==='four') return fromFixture(four())
  if (name==='denied') return fromFixture(donor({scenario:name}))
  return program(side,name)
}

export function record(model,steps=model.drive.length,reverse=false) {
  const store=new EventStore(model)
  for (let t=0;t<steps;t++) store.advance(reverse)
  return store
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const [path,name='mixed',side='1024']=process.argv.slice(2)
  if (!path) throw Error('usage: node fixture.mjs NEW_FILE [mixed|blocks|modular|four|denied] [SIDE]')
  const s=record(specimen(name,Number(side)))
  const snapshot=s.save(),{pin,archive,sizes}=exportArchive(snapshot,s.tip)
  writeFileSync(path,archive,{flag:'wx'})
  console.log(JSON.stringify({path,pin,tip:s.tip,sourceBytes:snapshot.length,archiveBytes:archive.length,sizes},null,2))
}
