import {writeFileSync,mkdirSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {input} from './specimen.mjs'
import {study} from './study.mjs'
import {exportScene} from './export.mjs'
import {html} from './viewer.mjs'

const out=resolve(process.argv[2]||'runs/surface-key')
mkdirSync(out,{recursive:true})
const save=(name,value)=>writeFileSync(join(out,name),value)
const json=(name,value)=>save(name,JSON.stringify(value,null,2)+'\n')
const result=study(input())
json('evidence.json',result.evidence)
json('trace.json',result.detail.result)
json('controls.json',result.control)
save('one-key.html',html(result))
const {glb,gz,verifiedFaces}=exportScene(result.detail.result.trace[1].next)
save('growth.glb',glb)
save('growth.h16.gz',gz)
console.log(result.evidence.commitment)
console.table(result.evidence.pulses[0].events)
console.table(result.evidence.ancestry.map(x=>({deposit:x.deposit,packet:x.material.packet,
  support:x.support.map(s=>s.surface).join(' -> ')})))
console.log(verifiedFaces,'source triangles verified in the exported sculpture')
