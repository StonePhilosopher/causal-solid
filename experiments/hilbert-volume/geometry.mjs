/** Small, bounded, face-continuous 3-D Hilbert grids (1 to 10 bits per axis).
 * Address convention: Skilling transpose, high bits x,y,z, origin 000.
 * This part also runs in the standalone reader. */
export function xyz(h,bits=4) {
  if(!Number.isInteger(bits)||bits<1||bits>10||!Number.isInteger(h)||h<0||h>=8**bits)throw RangeError('Hilbert address')
  const p=[0,0,0]
  for(let b=3*bits-1;b>=0;b--){
    const j=2-b%3
    p[j]=2*p[j]+((h>>>b)&1)
  }
  const t=p[2]>>1
  p[2]^=p[1];p[1]^=p[0];p[0]^=t
  for(let bit=2;bit<2**bits;bit*=2)for(let j=2;j>=0;j--){
    if(p[j]&bit)p[0]^=bit-1
    else{
      const m=(p[0]^p[j])&(bit-1)
      p[0]^=m;p[j]^=m
    }
  }
  return p
}
export function sub(a,b){return [a[0]-b[0],a[1]-b[1],a[2]-b[2]]}
export function dot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]}
export function cross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
export function measure(v) {
  let x=0,y=0,z=0
  for(let k=2;k<v.length;k++){
    const t=cross(sub(v[k-1],v[0]),sub(v[k],v[0]))
    x+=t[0];y+=t[1];z+=t[2]
  }
  const length=Math.hypot(x,y,z)
  return {area:length*.5,n:length?[x/length,y/length,z/length]:[0,0,0]}
}
// Each boundary carries the source face and a piece identifier through every cut.
// A polygon lying exactly on a median belongs to the positive side only.
export function bisect(p,axis,mid) {
  const v=p.v
  let lo=false,hi=false
  for(const x of v){lo||=x[axis]<mid;hi||=x[axis]>mid}
  if(!lo)return [null,p]
  if(!hi)return [p,null]
  const a=[],b=[]
  for(let i=0;i<v.length;i++){
    const x=v[i],y=v[(i+1)%v.length],d=x[axis]-mid,e=y[axis]-mid
    if(d<=0)a.push(x)
    if(d>=0)b.push(x)
    if(d*e<0){
      // Interpolate in coordinate order so a reversed edge gives the same point.
      const left=d<0?x:y,right=d<0?y:x
      const t=(mid-left[axis])/(right[axis]-left[axis])
      const q=left.map((n,j)=>j===axis?mid:n+t*(right[j]-n))
      a.push(q);b.push(q)
    }
  }
  const part=u=>{
    const area=measure(u).area
    return area>0?{...p,v:u,area}:null
  }
  return [part(a),part(b)]
}
export function children(pieces,origin,side) {
  const bins=Array.from({length:8},()=>[])
  const mid=origin.map(x=>x+side/2)
  function cut(p,k,i){
    if(k===3){bins[i].push(p);return}
    const [a,b]=bisect(p,k,mid[k])
    if(a)cut(a,k+1,i)
    if(b)cut(b,k+1,i+(1<<k))
  }
  for(const p of pieces)cut(p,0,0)
  return bins
}
export function readHeader(bytes) {
  const stop=bytes.indexOf(10)
  if(stop<0)throw Error('missing header')
  return [JSON.parse(new TextDecoder().decode(bytes.subarray(0,stop))),stop+1]
}
// Read an independent stream. Never consult the reference geometry.
export function openVolume(bytes,onFace=()=>{},onLeaf) {
  const [meta,offset]=readHeader(bytes)
  if(meta.format!=='hilbert-patches-v1'||meta.base!==16||meta.index?.length!==4097||
     ![0,1,2].includes(meta.depth)||meta.origin?.length!==3||!meta.origin.every(Number.isFinite)||
     !(meta.size>0)||!Number.isFinite(meta.size)||!meta.parts?.length)throw Error('volume format')
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  let i=offset,faces=0,leaves=0,covered=0
  const u32=()=>{const x=view.getUint32(i,true);i+=4;return x}
  for(let base=0;base<4096;base++){
    if(meta.index[base]!==i-offset)throw Error('cell index')
    const stop=offset+meta.index[base+1]
    let span=0
    while(i<stop){
      const level=view.getUint8(i++),h=u32(),count=u32()
      if(level>meta.depth||Math.floor(h/8**level)!==base||h*8**(2-level)!==covered)throw Error('address coverage')
      const delta=8**(2-level)
      span+=delta;covered+=delta
      const side=meta.size/(16<<level),grid=xyz(h,4+level)
      const origin=grid.map((x,j)=>meta.origin[j]+x*side)
      const cell={base,h,level,origin,side,count}
      onLeaf?.(cell);leaves++
      for(let j=0;j<count;j++){
        const part=view.getUint16(i,true);i+=2
        const face=u32(),flag=view.getUint8(i++),axis=flag&3,len=(flag>>2)&31,wide=!!(flag&128)
        if(axis>2||len<3||len>12||part>=meta.parts.length)throw Error('bad patch')
        function num(){
          const x=wide?view.getFloat64(i,true):view.getFloat32(i,true)
          i+=wide?8:4
          return x
        }
        const a=num(),b=num(),c=num(),v=[]
        for(let k=0;k<len;k++){
          const u=num(),w=num(),z=a*u+b*w+c
          const q=axis===2?[u,w,z]:axis===1?[w,z,u]:[z,u,w]
          if(!q.every(s=>s>=-2e-6&&s<=1+2e-6))throw Error('patch outside leaf')
          v.push(q.map((x,k)=>origin[k]+x*side))
        }
        onFace({cell,v,face,part,wide})
        faces++
      }
    }
    if(span!==64||stop!==i)throw Error('incomplete cell')
  }
  if(i!==bytes.byteLength||covered!==64**3||faces!==meta.patches||leaves!==meta.leaves)throw Error('truncated or excess data')
  return {meta,faces,leaves}
}
