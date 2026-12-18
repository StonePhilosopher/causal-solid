// One 16-bit receipt per outgoing direction. High byte = request,
// low byte = grant. Positive requests above 255 abort the run.
export const offsets=side=>[-side,-1,1,side] // N, W, E, S in intrinsic edge order

// Specialize the interior donor rule to four bounded requests. Products
// fit exactly in Number. Scanning in edge order resolves equal remainders.
export function limit(rows,at,stock,residue) {
  let total=0
  for (let d=0;d<4;d++) total+=rows[at+d]>>>8
  if (total<=stock) return 0
  let left=stock
  for (let d=0;d<4;d++) {
    const requested=rows[at+d]>>>8,numerator=requested*stock
    const grant=Math.floor(numerator/total)
    residue[d]=numerator%total
    rows[at+d]=(requested<<8)|grant
    left-=grant
  }
  while (left-->0) {
    let best=0
    for (let d=1;d<4;d++) if (residue[d]>residue[best]) best=d
    rows[at+best]++
    residue[best]=-1
  }
  return total-stock
}

export function transport(plane,plan,reverse) {
  const {side,n,broth,rows,donors}=plane
  const stride=offsets(side),residue=[0,0,0,0]
  let contacts=0,requested=0,shortfall=0,denied=0
  rows.fill(0)
  donors.fill(0)
  function face(i,j,d) {
    contacts++
    const gap=broth[i]-broth[j],q=Math.floor(Math.abs(gap)/2)
    if (q===0) return
    if (q>255) throw RangeError('request exceeds receipt width')
    const from=gap>0?i:j,dir=gap>0?d:3-d
    donors[from]=1
    rows[from*4+dir]=(q<<8)|q
    requested+=q
  }

  // Each square owns its east and south faces. Interior contacts in a
  // uniform reacted square can only request zero. No search over pairs.
  if (plan) {
    for (let a=0;a<plan.count;a++) {
      const k=reverse?plan.count-1-a:a
      const i=plan.index[k],s=plan.width[k]
      if (i%side+s<side) {
        const end=i+s-1
        for (let u=end;u<end+s*side;u+=side) face(u,u+1,2)
      }
      if (i+s*side<n) {
        const end=i+(s-1)*side
        for (let u=end;u<end+s;u++) face(u,u+side,3)
      }
    }
  } else {
    for (let a=0;a<n;a++) {
      const i=reverse?n-1-a:a
      if (i%side!==side-1) face(i,i+1,2)
      if (i<n-side) face(i,i+side,3)
    }
  }

  // All grants are known before any arrival can affect an inventory.
  if (requested) {
    for (let i=0;i<n;i++) if (donors[i]) shortfall+=limit(rows,i*4,broth[i],residue)
    for (let a=0;a<n;a++) {
      const i=reverse?n-1-a:a
      if (!donors[i]) continue
      let spent=0
      for (let d=0;d<4;d++) {
        const r=rows[i*4+d],g=r&255
        if (g) {
          spent+=g
          broth[i+stride[d]]+=g
        } else if (r) denied++
      }
      broth[i]-=spent
    }
  }
  return {contacts,requested,granted:requested-shortfall,shortfall,denied}
}
