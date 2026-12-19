import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {source,encode,digest} from './encode.mjs'
import {verify} from './verify.mjs'
import {model} from './model.mjs'
import {writeViewer} from './viewer.mjs'
import {contact} from './contact.mjs'

const folder=resolve(process.argv[2]||'runs')
const read=name=>readFileSync(new URL(name,import.meta.url))
mkdirSync(folder,{recursive:true})
const input=source(read('specimen.soup.gz'))
const count=parts=>new Set(parts.filter(p=>p.owner>=0).map(p=>p.owner)).size
const results={sourceSha256:input.sourceHash,sourceFaces:input.faces.length,
  owners:count(input.parts),reachingCavity:count(input.parts.filter(p=>!p.buried)),
  sizeMm:input.size,originMm:input.origin,cellMm:input.size/16,displayContact:contact(input)}
let fixed
for(const [name,depth] of [['fixed',0],['refined',2]]){
  const {gz,stats}=encode(input,depth)
  const file=join(folder,depth?'mvt-refined.h16.gz':'mvt-16.h16.gz')
  writeFileSync(file,gz)
  const saved=readFileSync(file)
  const {figures,owners}=verify(input,saved)
  if(!depth)fixed=owners
  else assert.deepEqual(owners,fixed)
  const raw=gunzipSync(saved)
  results[name]={...stats,...figures,bytes:saved.length,rawSha256:digest(raw)}
  if(!depth){
    writeFileSync(join(folder,'MVT-200.glb'),model(raw))
  }
}
writeFileSync(join(folder,'measurements.json'),JSON.stringify(results,null,2)+'\n')
writeViewer(folder)
console.log(JSON.stringify(results,null,2))
