import {readHeader,openVolume} from './geometry.mjs'

// Interchange mesh in metres. Keep the part types and the behind-wall
// fragments individually selectable under each parent crystal.
export function model(raw){
  const [meta]=readHeader(raw)
  const groups=new Map()
  const values=new Float32Array(meta.triangles*9)
  let cursor=0
  openVolume(raw,({part,v})=>{
    const {owner,kind,label,buried}=meta.parts[part]
    const key=[owner,kind,buried].join('|')
    if(!groups.has(key))groups.set(key,{owner,kind,label,buried,runs:[]})
    const group=groups.get(key),start=cursor
    for(let i=2;i<v.length;i++){
      for(const p of [v[0],v[i-1],v[i]])for(const x of p)values[cursor++]=x*.001
    }
    group.runs.push(start,cursor)
  })
  if(cursor!==values.length)throw Error('mesh length')
  const data=Buffer.alloc(values.byteLength)
  const doc={asset:{version:'2.0',generator:'Causal Solid | bounded plane patches'},
    scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],accessors:[],bufferViews:[],
    materials:[{name:'Neutral',doubleSided:true,pbrMetallicRoughness:{
      baseColorFactor:[.71,.71,.71,1],roughnessFactor:.76,metallicFactor:0}}],
    buffers:[{byteLength:data.length}]}
  let offset=0
  const parents=new Map()
  for(const {owner,kind,label,buried,runs} of [...groups.values()].sort((a,b)=>a.owner-b.owner)){
    if(!parents.has(owner)){
      const parent={name:owner<0?'Cavity wall':'#'+owner+' '+label,children:[],extras:{owner}}
      doc.scenes[0].nodes.push(doc.nodes.length)
      doc.nodes.push(parent)
      parents.set(owner,parent)
    }
    const start=offset,min=[Infinity,Infinity,Infinity],max=min.map(x=>-x)
    for(let r=0;r<runs.length;r+=2)for(let i=runs[r];i<runs[r+1];i++){
      const j=i%3,x=values[i]
      min[j]=Math.min(x,min[j]);max[j]=Math.max(x,max[j])
      data.writeFloatLE(x,offset);offset+=4
    }
    const id=doc.meshes.length
    doc.bufferViews.push({buffer:0,byteOffset:start,byteLength:offset-start,target:34962})
    doc.accessors.push({bufferView:id,componentType:5126,count:(offset-start)/12,type:'VEC3',min,max})
    doc.meshes.push({primitives:[{attributes:{POSITION:id},material:0,mode:4}]})
    const parent=parents.get(owner)
    parent.children.push(doc.nodes.length)
    doc.nodes.push({name:parent.name+' / '+kind+(buried?' / behind wall':''),mesh:id,extras:{owner,kind,buried}})
  }
  const json=Buffer.from(JSON.stringify(doc))
  const length=Math.ceil(json.length/4)*4
  const header=Buffer.alloc(20+length+8,32)
  header.write('glTF')
  header.writeUInt32LE(2,4)
  header.writeUInt32LE(header.length+data.length,8)
  header.writeUInt32LE(length,12)
  header.write('JSON',16)
  json.copy(header,20)
  header.writeUInt32LE(data.length,20+length)
  header.write('BIN\0',24+length)
  return Buffer.concat([header,data])
}
