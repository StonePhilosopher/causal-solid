import { program, solid, broth } from './rules.mjs'
import { Store } from './store.mjs'
import { why } from './why.mjs'

const [profile='mixed',size='4',layout='hilbert',query] = process.argv.slice(2)
const n=Number(size), model=program(n,profile), store=new Store(model,layout)
for (let step=0;step<=model.drive.length;step++) {
  if (step) store.advance()
  if (query!==undefined) continue
  const {fields,heads,records}=store.counts
  console.log('Step',step,'· field entries',fields,'· history index entries',heads,'· records',records)
  const field=store.field()
  if (n<=16) {
    const line=(f,v)=>Array.from(field.subarray(v*n,v*n+n),f).map(x=>String(x).padStart(2)).join(' ')
    const gap=' '.repeat(n*3-2)
    console.log('Solid'+gap+'Broth')
    for (let v=n-1;v>=0;v--) console.log(line(solid,v)+'    '+line(broth,v))
  }
  if (step) {
    const meta=store.headers.at(-1)
    console.log('Totals',meta.totals,'residual',meta.residual)
    console.log('SHA-256',meta.outputs_hash)
  }
}
store.replay()
if (query!==undefined) {
  const id=Number(query)
  console.log(JSON.stringify({solid:why(store,id),broth:why(store,id,'broth')},null,2))
}
