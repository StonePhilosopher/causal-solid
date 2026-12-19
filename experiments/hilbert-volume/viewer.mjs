import {readFileSync,writeFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {gunzipSync} from 'node:zlib'
import {openVolume,xyz,readHeader} from './geometry.mjs'

// Derive the guide from the independently decoded refined leaves. Bit 8
// marks a split base. Low bits mark its eight spatially indexed octants.
export function refinement(raw,hash){
  const guide=Array(4096).fill(0)
  const {meta}=openVolume(raw,undefined,({base,h,level})=>{
    if(level>0)guide[base]|=256
    if(level===2){
      const [x,y,z]=xyz(h>>3,5)
      guide[base]|=1<<((x&1)+2*(y&1)+4*(z&1))
    }
  })
  if(meta.sourceHash!==hash||meta.depth!==2)throw Error('mismatched subdivision guide')
  return guide
}

export function writeViewer(folder){
  const read=name=>readFileSync(new URL(name,import.meta.url),'utf8')
  const gz=readFileSync(join(folder,'mvt-16.h16.gz'))
  const [header]=readHeader(gunzipSync(gz))
  const mask=refinement(gunzipSync(readFileSync(join(folder,'mvt-refined.h16.gz'))),header.sourceHash)
  const {displayContact:witness,sourceSha256}=JSON.parse(readFileSync(join(folder,'measurements.json')))
  if(header.sourceHash!==sourceSha256||header.depth!==0)throw Error('mismatched measurements')
  const html=read('viewer.html')
    .replace('/*DECODE*/',()=>read('geometry.mjs').replace(/^export /gm,''))
    .replace('/*APP*/',()=>read('display.mjs').replace('/*WITNESS*/null',JSON.stringify(witness))
      .replace('/*GUIDE*/null',JSON.stringify(mask)))
    .replace('VOLUME_PAYLOAD',()=>gz.toString('base64'))
  writeFileSync(join(folder,'MVT-200.html'),html)
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const folder=resolve(process.argv[2]||'runs')
  writeViewer(folder)
}
