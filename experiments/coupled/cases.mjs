import { immutable } from '../four-node/plane.mjs'
import { grid } from '../interior-donor/fixture.mjs'

// Height is the number of solid units per unit area. Only Q is reactive.
// Requiring the surface left by the first pulse is an invented gate.
const stock=Object.fromEntries([...grid].map(s=>[s,'GHKLOP'.includes(s)?2:1]))
const pulses=[{height:0,drive:2},{height:2,drive:1}]
const base={stock,pulses,transport:true}
export const cases=immutable({
  coupled:base,
  noFirst:{...base,pulses:[{height:0,drive:0},pulses[1]]},
  noTransport:{...base,transport:false},
  oneDonor:{...base,stock:{...stock,H:1}},
  cycle:{...base,pulses:[...pulses,{height:3,drive:-1},pulses[1]]},
  reunion:{...base,stock:Object.fromEntries([...grid].map(s=>
    [s,'KLOP'.includes(s)?2:s==='G'?8:0])),
    pulses:[pulses[0],{height:2,drive:0},{height:2,drive:-2}]},
})
