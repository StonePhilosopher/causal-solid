// The reader opens these fixtures directly. No V8 snapshot or solver run.
import { query } from './query.mjs'

const pins=new Map([
  ['million','fd9efc141931c5b9021d5e9fc14e643a25e54fcdd4ffe398b6dcc757670e1f99'],
  ['denied','23185f53d421170442b2c1a4d9907f4dbffbb5794ee9b059bdf8e73e93e57990'],
])

function inspect(name,i,phase) {
  if (!pins.has(name)) throw Error('choose million or denied')
  return query(new URL('./'+name+'.csr',import.meta.url),pins.get(name),i,phase)
}

const [name,site,phase]=process.argv.slice(2)
if (name) {
  const result=inspect(name,Number(site),phase)
  console.log(JSON.stringify(result,null,2))
  if (result.answer.status==='unavailable') process.exitCode=1
} else {
  for (const [fixture,i,pool] of [['million',0,'solid'],['million',1,'solid'],
    ['denied',1,'broth'],['denied',10,'broth']]) {
    const {answer:q,stats,activity,failure}=inspect(fixture,i,pool)
    if (failure) {
      console.error(fixture,i,'unavailable',failure)
      process.exitCode=1
      continue
    }
    const detail=fixture==='million'
      ?(q.surface==='regrown'?'regrowth':'first growth')+'   '+q.surface_to_substrate.join(' → ')
      :q.status+'   '+activity[0].outcomes.join(', ')
    console.log(fixture,'·',q.site,'·',pool,'·',detail)
    console.log('  Replayed',stats.replayed,stats.replayed===1?'application':'applications',
      ' ·  checked',stats.sites,stats.sites===1?'site':'sites',' ·  read',stats.bytes,'of',stats.fileBytes,'bytes')
    for (const e of q.influence) {
      console.log(' ',e.from+' → '+e.to,'requested',e.requested,'granted',e.granted)
      console.log('  Other grants',e.competitors.map(c=>e.from+' → '+c.to+' ('+c.granted+')').join(', '))
    }
  }
}
