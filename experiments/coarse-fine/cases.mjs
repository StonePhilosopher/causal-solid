import { immutable } from '../four-node/plane.mjs'
import { grid } from '../interior-donor/fixture.mjs'
import { quadrant } from './faces.mjs'

function field(background,q,other={}) {
  return Object.fromEntries([...grid].map(s=>[s,quadrant.includes(s)?q:other[s] ?? background]))
}

export const cases=immutable({
  pair:field(1,2,{G:0,H:0}),
  level:field(2,2),
  opposed:field(1,2,{G:0,H:4}),
  denied:field(0,0,{G:3}),
  relay:field(4,4,{G:8,J:0}),
  reunion:field(0,0,{G:8}),
})
