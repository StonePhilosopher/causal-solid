import { immutable } from '../four-node/plane.mjs'
import { grid } from '../interior-donor/fixture.mjs'

export const field=fn=>Object.fromEntries([...grid].map((s,i)=>[s,fn(i%4,Math.floor(i/4),s)]))
export const uniform=(height,drive)=>field(()=>({height,drive}))
export const distance=(focus='K',offset=0,drive=2)=>({kind:'squared-distance/v1',focus,offset,drive})
// Direct samples for the dense control, independent of the square bounds.
export function focus(site='K',offset=0,drive=2) {
  const i=grid.indexOf(site)
  if (i<0 || site.length!==1) throw Error('unknown focus')
  return field((x,y)=>({height:(x-i%4)**2+(y-Math.floor(i/4))**2+offset,drive}))
}
export const specimen=(keys,transport=true,stock=field(()=>2))=>({stock,keys,transport})

// Preserve the original signed overlay for display. Its magnitude has
// the same zero set when tested against the flat parent.
export const activity=immutable(field((x,y)=>(3+2*x)-(9-2*y)))

export function controls(site) {
  const i=grid.indexOf(site)
  const left=2*Math.floor(i%4/2),top=2*Math.floor(i/8)
  const mean=Object.values(focus(site)).reduce((n,p)=>n+p.height,0)/16
  return {
    point:distance(site),
    diagonal:field((x,y,s)=>({height:Math.abs(activity[s]),drive:2})),
    quadrant:field((x,y)=>({height:x>=left && x<left+2 && y>=top && y<top+2 ? 0 : 1,drive:2})),
    uniform:uniform(0,2),
    miss:distance(site,1),
    quiet:distance(site,0,0),
    clipped:field((x,y,s)=>({height:0,drive:s===site?3:2})),
    mean:uniform(mean,2),
  }
}
const keys=controls('K')
export const cases=immutable({
  point:specimen([keys.point,uniform(2,1)]),
  shifted:specimen([distance('A')]),
  ...Object.fromEntries(Object.entries(keys).filter(([name])=>name!=='point')
    .map(([name,key])=>[name,specimen([key])])),
  moving:specimen([keys.point,distance('A',0,1)]),
})
