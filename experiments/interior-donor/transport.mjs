// Invented transport law. The caller supplies the full, reacted packet map.
// Fixed single-letter IDs travel with the specimen, including under reflection.
import assert from 'node:assert/strict'

const byEdge = (a,b) => a.edge < b.edge ? -1 : a.edge > b.edge ? 1 : 0
const exact = n => {
  assert(Number.isSafeInteger(n) && n >= 0,'expected a nonnegative safe integer')
  return n
}

// All fractional remainders for a donor have the same denominator. Rank the
// numerators directly. Never use floating point fractions or packet labels.
export function apportion(stock, requests) {
  exact(stock)
  const total = exact(requests.reduce((n,r) => n+exact(r.requested),0))
  const budget = Math.min(total,stock)
  const quotas = requests.map(({edge,requested}) => {
    const numerator = BigInt(budget)*BigInt(requested)
    const denominator = BigInt(total || 1)
    return {
      edge, requested, base:Number(numerator/denominator),
      remainder:Number(numerator%denominator),
    }
  })
  assert.equal(new Set(quotas.map(q=>q.edge)).size,quotas.length,'duplicate donor edge')
  const extra = budget - quotas.reduce((n,q) => n+q.base,0)
  quotas.sort((a,b) => b.remainder-a.remainder || byEdge(a,b))
  const grants = quotas.map((q,i) => {
    const granted = q.base + Number(i < extra)
    assert(granted <= q.requested)
    return {...q,granted,shortfall:q.requested-granted}
  })
  assert.equal(grants.reduce((n,g)=>n+g.granted,0),budget)
  return grants.sort(byEdge)
}

export function transport(reacted, edges) {
  // Phase 1. Read all edge requests from one unchanged broth field.
  const rows = new Map(), outgoing = new Map()
  for (const [a,b] of edges) {
    const edge = [a,b].sort().join('')
    assert(a !== b && !rows.has(edge),'invalid or duplicate edge')
    const gap = reacted[a].length-reacted[b].length
    const requested = Math.floor(Math.abs(gap)/2)
    const from = gap === 0 ? null : gap > 0 ? a : b
    const to = gap === 0 ? null : gap > 0 ? b : a
    const row = {edge,from,to,requested,granted:0,shortfall:0,packet_ids:[]}
    rows.set(edge,row)
    if (requested > 0) {
      if (!outgoing.has(from)) outgoing.set(from,[])
      outgoing.get(from).push(row)
    }
  }

  // Phase 2. Resolve every donor before selecting even the first packet.
  for (const [from,requests] of outgoing) {
    const available = reacted[from].length
    const total_requested = requests.reduce((n,r)=>n+r.requested,0)
    for (const q of apportion(available,requests)) {
      Object.assign(rows.get(q.edge),q,{available,total_requested})
    }
  }

  // Phase 3. Intrinsic edge order fixes packet identity independently of quota
  // rank. A donor may also receive, but cannot spend an arrival in this step.
  const ordered = [...rows.values()].sort(byEdge)
  const stocks = new Map()
  for (const row of ordered) {
    if (!row.granted) continue
    if (!stocks.has(row.from)) stocks.set(row.from,[...reacted[row.from]].sort())
    row.packet_ids = stocks.get(row.from).splice(0,row.granted)
    assert.equal(row.packet_ids.length,row.granted,'donor overdraw')
  }
  return ordered
}
