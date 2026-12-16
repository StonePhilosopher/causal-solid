import { pathToFileURL } from 'node:url'
import { apportion } from '../interior-donor/transport.mjs'
import { broth, neighbor, pair } from '../layouts/rules.mjs'
import { why } from '../layouts/why.mjs'
import { resultWord } from '../shared-events/page.mjs'
import { MissingEvidence, requireEvidence, withReader } from './read.mjs'

// Keep the phase's status separate from what happened in each encounter.
// Several outcomes can coexist, e.g. a successful grant and a denied edge.
function activity({id,dA,reason,edges}) {
  const outcomes=[]
  if (dA) outcomes.push(dA>0?'growth':'dissolution')
  else if (reason!=='predicate_mismatch') outcomes.push('reaction_blocked')
  if (edges.some(e=>e.granted)) outcomes.push('transfer')
  if (edges.some(e=>e.requested && !e.granted)) outcomes.push('prevented_transfer')
  if (!outcomes.length) outcomes.push('known_inactivity')
  return {step:id,outcomes}
}

function reconstruct({model,tip,headers,entry},site,phase,stats) {
  const n=model.side,N=n*n
  if (!Number.isInteger(site) || site<0 || site>=N) throw RangeError('site outside specimen')
  const applications=new Map(),sites=new Set()
  const origin=i=>pair(0,Array.isArray(model.stock)?model.stock[i]:model.stock)

  // A receipt witness needs the paired input and row on the opposite
  // side. Only follow earlier history if packet or influence replay asks.
  function lookup(i,t) {
    const key=t*N+i
    if (!applications.has(key)) {
      const {before,row}=entry(i,t)
      applications.set(key,{before,row,stock:broth(before)-row[1]})
      sites.add(i)
      stats.sites=sites.size
      stats.applications++
    }
    return applications.get(key)
  }

  function replay(i,t) {
    const a=lookup(i,t)
    if (a.after!==undefined) return a
    const previous=t===0?origin(i):replay(i,t-1).after
    requireEvidence(previous===a.before,'broken predecessor')
    const requests=[]
    for (let d=0;d<4;d++) {
      const r=a.row[2+2*d],g=a.row[3+2*d]
      if (!r && !g) continue
      const j=neighbor(i,d,n)
      requireEvidence(j>=0 && r!==0,'invalid edge')
      const b=lookup(j,t),off=2+2*(3-d)
      requireEvidence(b.row[off]===-r && b.row[off+1]===-g,'missing reciprocal receipt')
      const gap=a.stock-b.stock
      requireEvidence(Math.trunc(gap/2)===r && Math.abs(g)<=Math.abs(r) && g*r>=0,
        'inconsistent request')
      if (r>0) requests.push({edge:d,requested:r})
    }
    if (requests.length) {
      for (const q of apportion(a.stock,requests)) {
        requireEvidence(a.row[3+2*q.edge]===q.granted,'inconsistent grant')
      }
    }
    a.after=resultWord(a.before,a.row,0)
    stats.replayed++
    return a
  }

  const answer=why({model,headers,step:tip.step,
    latest:i=>tip.step?replay(i,tip.step-1).after:origin(i),
    readRow:(i,t)=>replay(i,t).row,
  },site,phase)
  return {answer,activity:answer.history.map(activity),tip,stats}
}

export function query(path,pin,site,phase='solid') {
  if (phase!=='solid' && phase!=='broth') throw RangeError('invalid phase')
  const stats={fileBytes:0,bytes:0,reads:0,manifestBytes:0,proofBytes:0,dataBytes:0,
    blocks:0,events:0,sites:0,applications:0,replayed:0}
  try {
    return withReader(path,pin,stats,reader=>reconstruct(reader,site,phase,stats))
  } catch (error) {
    // An unreadable source cannot support even a negative statement.
    // Keep programming errors and invalid queries visible to their caller.
    if (!(error instanceof MissingEvidence) && !error.syscall) throw error
    return {answer:{status:'unavailable'},failure:error.code??error.message,stats}
  }
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const [path,pin,site,phase]=process.argv.slice(2)
  if (site===undefined) throw Error('usage: node query.mjs FILE PIN SITE [solid|broth]')
  const result=query(path,pin,Number(site),phase)
  console.log(JSON.stringify(result,null,2))
  if (result.answer.status==='unavailable') process.exitCode=1
}
