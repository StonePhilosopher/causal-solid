// The planner sees the live physical cover and the incoming spatial key.
// It has no packet table, reaction operator, transport results or archive.
import assert from 'node:assert/strict'
import { hash, immutable } from '../four-node/plane.mjs'
import { grid } from '../interior-donor/fixture.mjs'

export const areas=immutable({R:grid,NW:'ABEF',NE:'CDGH',SW:'IJMN',SE:'KLOP',
  ...Object.fromEntries([...grid].map(s=>[s,s]))})
export const quarters=Object.freeze(['NW','NE','SW','SE'])
const children=name=>name==='R'?quarters:[...areas[name]]
const quarter=Object.fromEntries(quarters.flatMap(q=>[...areas[q]].map(s=>[s,q])))
export const owner=(cover,s)=>Object.hasOwn(cover,'R')?'R':
  Object.hasOwn(cover,quarter[s])?quarter[s]:s

export function validateCover(cover) {
  const ids=Object.keys(cover)
  assert(ids.every(name=>Object.hasOwn(areas,name)),'unknown patch')
  assert.equal(ids.flatMap(name=>[...areas[name]]).sort().join(''),grid,'overlap or gap')
}

export function validateKey(key) {
  if (Object.hasOwn(key,'kind')) {
    const {focus,offset,drive}=key
    assert.deepEqual(key,{kind:'squared-distance/v1',focus,offset,drive},'unknown equation')
    assert([...grid].includes(focus),'invalid focus')
    assert(Number.isSafeInteger(offset) && offset>=0 && offset<=Number.MAX_SAFE_INTEGER-18,
      'invalid offset')
    assert(Number.isInteger(drive) && Math.abs(drive)<=8,'invalid drive')
    return
  }
  assert.deepEqual(Object.keys(key).sort(),[...grid],'key must cover A through P')
  for (const tooth of Object.values(key)) {
    const {height,drive}=tooth
    assert.deepEqual(tooth,{height,drive})
    assert(Number.isSafeInteger(height) && height>=0,'invalid target')
    assert(Number.isInteger(drive) && Math.abs(drive)<=8,'invalid drive')
  }
}

// On an integer square the closest x and y are attained together, as
// are the farthest x and y. No sampling inside the square is needed.
export function squareDistance(u,v,x,y,size,offset=0) {
  const right=x+size-1,bottom=y+size-1
  const lo=offset+Math.max(0,x-u,u-right)**2+Math.max(0,y-v,v-bottom)**2
  const hi=offset+Math.max((u-x)**2,(u-right)**2)+Math.max((v-y)**2,(v-bottom)**2)
  return {lo,hi}
}

function distanceBounds({focus,offset,drive},name) {
  const center=grid.indexOf(focus),first=grid.indexOf(areas[name][0])
  const {lo,hi}=squareDistance(center%4,Math.floor(center/4),first%4,Math.floor(first/4),
    Math.sqrt(areas[name].length),offset)
  return {lo,hi,minDrive:drive,maxDrive:drive}
}

export const canShare=(surface,lo,hi,minDrive,maxDrive)=>
  minDrive===maxDrive && (lo===hi || surface<lo || surface>hi)

export const targetAt=(key,s)=>Object.hasOwn(key,'kind')?distanceBounds(key,s).lo:key[s].height

// Equations answer range queries on demand. Arbitrary sampled keys need
// a bottom-up pass over the field before they can answer the same query.
function boundsFor(key) {
  validateKey(key)
  if (Object.hasOwn(key,'kind')) return name=>distanceBounds(key,name)
  const index={}
  function visit(name) {
    if (areas[name].length===1) {
      const {height,drive}=key[name]
      return index[name]={lo:height,hi:height,minDrive:drive,maxDrive:drive}
    }
    const parts=children(name).map(visit)
    return index[name]={
      lo:Math.min(...parts.map(x=>x.lo)),hi:Math.max(...parts.map(x=>x.hi)),
      minDrive:Math.min(...parts.map(x=>x.minDrive)),maxDrive:Math.max(...parts.map(x=>x.maxDrive)),
    }
  }
  visit('R')
  return name=>index[name]
}

export function prepare({live,tip,step},key) {
  validateCover(live)
  const bounds=boundsFor(key),splits={},work={}
  function visit(name,source) {
    const n=live[source],surface=n.solid/n.area,broth=n.broth/n.volume
    const range=bounds(name),{lo,hi,minDrive,maxDrive}=range
    const sameDrive=minDrive===maxDrive
    if (canShare(surface,lo,hi,minDrive,maxDrive)) {
      const area=areas[name].length
      work[name]={source,range,proof:lo===hi?'uniform_key':'outside_range',
        area,volume:area,solid:surface*area,broth:broth*area}
      return
    }
    splits[name]={source,range,surface,reason:sameDrive?'possible_alignment':'varying_drive'}
    for (const child of children(name)) visit(child,source)
  }
  for (const source of Object.keys(live)) visit(source,source)
  validateCover(work)
  const plan={step:step+1,pre:tip,key_hash:hash(key),splits,work}
  return immutable({...plan,digest:hash(plan)})
}

// Only published phase quantities determine the next physical cover.
// Temporary work on a finer key does not end a physical node's lifetime.
export function pack(previous,step,values) {
  const live={}
  function visit(name) {
    const sites=areas[name],first=values[sites[0]]
    if ([...sites].every(s=>values[s].solid===first.solid && values[s].broth===first.broth)) {
      const area=sites.length
      live[name]={born:previous[name]?.born ?? step,area,volume:area,
        solid:area*first.solid,broth:area*first.broth}
    } else for (const c of children(name)) visit(c)
  }
  visit('R')
  return live
}
