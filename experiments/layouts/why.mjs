import assert from 'node:assert/strict'
import { WIDTH, broth, neighbor, reasons, solid, surface } from './rules.mjs'

// Reconstruct only the space-time neighborhood feeding this query. Numeric
// labels sort by intrinsic source then ordinal. All inputs use <= 8 packets
// per site. Material and supply remain separate even in the same batch.
export function why(store,site,phase='solid') {
  if (!store) return {status:'unavailable'}
  assert(phase==='solid' || phase==='broth')
  const {side,stock,drive,control,profile}=store.model, N=side**2
  const label=i=>side<=4?String.fromCharCode(65+i):String(i)
  const headers=store.headers, rows=new Map(), memo=new Map(), donors=new Map()
  // A seekable reader supplies just the application needed here. Existing
  // stores still return one cached timeline per visited address.
  function row(i,t) {
    if (store.readRow) return store.readRow(i,t)
    if (!rows.has(i)) rows.set(i,store.timeline(i))
    return rows.get(i).subarray(t*WIDTH,(t+1)*WIDTH)
  }
  function source(i) {
    const n=Array.isArray(stock)?stock[i]:stock
    return {solid:[],broth:Array.from({length:n},(_,j)=>({
      id:i*16+j,packet:label(i)+'.'+(j+1),
      path:[{event:0,kind:'initial_broth',site:label(i)}],
    }))}
  }
  const append=(p,event)=>({...p,path:p.path.concat(event)})
  const ascending=(a,b)=>a.id-b.id

  function react(i,t) {
    const key=t*N+i
    if (donors.has(key)) return donors.get(key)
    const prev=at(i,t),record=row(i,t),delta=record[1]
    const a=prev.solid.slice(),b=prev.broth.slice()
    const kind=delta>0?'growth':'dissolution'
    // Growth appends packets in increasing label order. Removing the tail
    // implements newest deposit first, highest ID on ties.
    const moving=delta>0 ? b.splice(0,delta) : delta<0 ? a.splice(delta) : []
    assert.equal(moving.length,Math.abs(delta))
    for (const p of moving) (delta>0?a:b).push(append(p,{event:t+1,kind,site:label(i),delta}))
    b.sort(ascending)
    const send=[[],[],[],[]]
    let sent=0
    for (let d=0;d<4;d++) {
      const grant=record[3+2*d]
      if (grant<=0) continue
      send[d]=b.slice(sent,sent+grant)
      sent+=grant
    }
    assert(sent<=b.length)
    const result={solid:a,broth:b.slice(sent),send}
    donors.set(key,result)
    return result
  }
  function at(i,step) {
    const key=step*N+i
    if (memo.has(key)) return memo.get(key)
    let held
    if (step===0) held=source(i)
    else {
      const t=step-1,local=react(i,t),record=row(i,t)
      held={solid:local.solid,broth:local.broth.slice()}
      for (let d=0;d<4;d++) {
        const amount=-record[3+2*d]
        if (amount<=0) continue
        const j=neighbor(i,d,side),incoming=react(j,t).send[3-d]
        assert.equal(incoming.length,amount)
        for (const p of incoming) held.broth.push(append(p,{
          event:step,kind:'transport',from:label(j),to:label(i),amount,donor:j,direction:3-d,
        }))
      }
      held.broth.sort(ascending)
    }
    memo.set(key,held)
    return held
  }

  const evidence=new Map()
  function brothParent(i,t) {
    for (let step=t;step>0;step--) {
      const record=row(i,step-1)
      // A net zero exchange still changes the broth's packet ancestry.
      for (let k=1;k<WIDTH;k+=2) if (record[k]) return step
    }
    return 0
  }
  function account(t,from,d) {
    const key=(t*N+from)*4+d
    if (evidence.has(key)) return
    const record=row(from,t),donor_dA=record[1]
    const donor_before=at(from,t).broth.length
    const requested=record[2+2*d],granted=record[3+2*d]
    const donor_after=donor_before-donor_dA
    const competing=[]
    let total=requested
    for (let k=0;k<4;k++) {
      const r=record[2+2*k]
      if (k===d || r<=0) continue
      total+=r
      competing.push({to:label(neighbor(from,k,side)),requested:r,granted:record[3+2*k]})
    }
    evidence.set(key,{event:t+1,from:label(from),to:label(neighbor(from,d,side)),
      donor_before,donor_dA,donor_after,donor_broth_parent:brothParent(from,t),
      requested,granted,shortfall:requested-granted,
      competitors:total>donor_after?competing:[]})
  }
  const final=at(site,store.step),word=store.latest(site)
  assert.equal(final.solid.length,solid(word))
  assert.equal(final.broth.length,broth(word))
  const material=final[phase].map(p=>({
    packet:p.packet,origin:p.path.at(-1).event,
    path:p.path.map(({donor,direction,...event})=>{
      if (donor!==undefined) account(event.event-1,donor,direction)
      return event
    })
  }))
  const history=[],surface_to_substrate=[0]
  let latest_encounter_event=null,last_material_edit=0,erased=false
  const cls=surface(store.model,site)
  for (let t=0;t<store.step;t++) {
    const record=row(site,t),code=record[0],dA=record[1]
    const prior=at(site,t), aligned=cls===t%4
    const available=drive[t]<0?prior.solid.length:prior.broth.length
    const bypass=!aligned && (profile==='mixed'||control==='bypass-predicate')
    const edges=[]
    for (let d=0;d<4;d++) {
      const j=neighbor(site,d,side)
      if (j<0) continue
      const r=record[2+2*d],g=record[3+2*d]
      if (r<0 && !g && phase==='broth') account(t,j,3-d)
      edges.push({neighbor:label(j),direction:r<0?'in':r>0?'out':'idle',
        requested:Math.abs(r),granted:Math.abs(g),shortfall:Math.abs(r)-Math.abs(g)})
    }
    const requested=code>=4?drive[t]:0
    history.push({...headers[t],surface_parent:last_material_edit,broth_parent:brothParent(site,t),
      previous_encounter:latest_encounter_event,
      surface_class:cls,key_class:t%4,predicate_aligned:aligned,predicate_bypassed:bypass,
      chemistry_compatible:true,inventory_sufficient:available>0,signed_drive:drive[t],
      drive_permitted:code<2?'not_evaluated':code!==2,key_fit:aligned && code>=3,
      reason:reasons[code],requested,dA,shortfall:Math.abs(requested)-Math.abs(dA),
      dissolved_before:prior.broth.length,edges})
    if (aligned || bypass) latest_encounter_event=t+1
    if (dA) {
      last_material_edit=t+1
      surface_to_substrate.unshift(t+1)
      if (dA<0 && !at(site,t+1).solid.length) erased=true
    }
  }
  return {site:label(site),phase,status:material.length?'present':'known_absence',
    surface:final.solid.length?(erased?'regrown':'grown'):(erased?'erased':'never_grown'),
    latest_encounter_event,last_material_edit,surface_to_substrate,
    material_origin_event:final.solid.at(-1)?.path.at(-1).event ?? null,
    material,influence:[...evidence.entries()].sort(([a],[b])=>a-b).map(([,v])=>v),history}
}
