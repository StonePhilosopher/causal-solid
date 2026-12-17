// One coarsenable 2x2 square Q inside the fixed 4x4 specimen.
// All contacts are intersections of live patch edges in a chosen placement.
import assert from 'node:assert/strict'
import { grid } from '../interior-donor/fixture.mjs'

export const quadrant='KLOP'
export const patchAt=(live,site)=>live.Q && quadrant.includes(site) ? 'Q' : site
export const coverage=coarse=>coarse ? [...grid].filter(s=>!quadrant.includes(s)).join('')+'Q' : grid

// Transform square bounds as grid lines. Invert at a unit square when
// resolving a segment back to its two permanent material locations.
function bounds(name,pose) {
  const i=grid.indexOf(name==='Q'?'K':name), size=name==='Q'?2:1
  let x=i%4,y=Math.floor(i/4)
  if (pose>=4) x=4-size-x
  for (let r=0;r<pose%4;r++) [x,y]=[4-size-y,x]
  return {name,x,y,size}
}

function intrinsic(x,y,pose) {
  for (let r=0;r<pose%4;r++) [x,y]=[y,3-x]
  if (pose>=4) x=3-x
  return grid[4*y+x]
}

export function contacts(live,{pose=0,order=grid,reverse=false}={}) {
  assert(Number.isInteger(pose) && pose>=0 && pose<8)
  assert.equal([...order].sort().join(''),grid,'invalid traversal')
  const names=[...new Set([...order].map(s=>patchAt(live,s)))]
  assert.equal(Object.keys(live).sort().join(''),coverage(!!live.Q),'wrong live cover')
  const tiles=names.map(name=>bounds(name,pose))
  const faces=[],seen=new Set()

  function overlap(a,b,axis,along) {
    if (a[axis]+a.size!==b[axis]) return
    const start=Math.max(a[along],b[along])
    const end=Math.min(a[along]+a.size,b[along]+b.size)
    for (let k=start;k<end;k++) {
      const u=axis==='x'?intrinsic(b.x-1,k,pose):intrinsic(k,b.y-1,pose)
      const v=axis==='x'?intrinsic(b.x,k,pose):intrinsic(k,b.y,pose)
      assert.equal(patchAt(live,u),a.name)
      assert.equal(patchAt(live,v),b.name)
      const edge=u<v?u+v:v+u
      assert(!seen.has(edge),'double-counted face')
      seen.add(edge)
      faces.push({edge,length:1})
    }
  }

  for (const a of tiles) for (const b of tiles) if (a!==b) {
    overlap(a,b,'x','y')
    overlap(a,b,'y','x')
  }
  assert.equal(faces.length,live.Q?20:24,'missing face')
  return reverse?faces.reverse():faces
}
