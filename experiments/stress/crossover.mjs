// A follow-up selected after seeing the sweep. Increase repetitions near
// the change of sign. Keep the original timings, including uneven trials.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { measure } from './benchmark.mjs'

const {results}=JSON.parse(readFileSync(new URL('measurements.json',import.meta.url)))
const repeats=20
const report={runtime:process.version,platform:process.platform,arch:process.arch,repeats,results:[]}
for (const tile of [16,32,64,128]) {
  const {config,proof}=results.find(({config:c})=>
    c.profile==='blocks' && c.side===256 && (c.tile ?? 128)===tile)
  const r=measure(config,repeats)
  assert.deepEqual(r.proof,proof)
  const grid=r.grid.totalTrials,adaptive=r.adaptive.totalTrials
  const wins=adaptive.filter((v,i)=>v<grid[i]).length
  report.results.push({tile,wins,grid:r.grid,adaptive:r.adaptive,tip:proof.tip})
  console.error('tile',tile,'grid',r.grid.ms.total,'adaptive',r.adaptive.ms.total,'wins',wins)
}
console.log(JSON.stringify(report,null,2))
