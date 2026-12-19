// Embedded by viewer.mjs after the geometry reader. No network or assets.
const $=id=>document.getElementById(id)
const status=$('status')
try{
  const zip=Uint8Array.from(atob($('archive').textContent),c=>c.charCodeAt(0))
  $('archive').remove()
  const body=new Blob([zip]).stream().pipeThrough(new DecompressionStream('gzip'))
  const bytes=new Uint8Array(await new Response(body).arrayBuffer())
  start(bytes)
}catch(error){
  status.hidden=false
  status.textContent='Could not display the geometry. Open in a current browser with WebGL 2 enabled. '+error.message
  console.error(error)
}

function start(bytes){
  const contact=/*WITNESS*/null
  const guide=/*GUIDE*/null
  const [meta]=readHeader(bytes)
  const canvas=$('mesh'),overlay=$('path'),pen=overlay.getContext('2d')
  const gl=canvas.getContext('webgl2',{antialias:false,alpha:false,preserveDrawingBuffer:true})
  if(!gl)throw Error('WebGL 2 unavailable')
  const clamp=(x,a,b)=>Math.min(b,Math.max(x,a))
  const middle=meta.origin.map(x=>x+meta.size/2)
  const cells=Array.from({length:4096},(_,i)=>({
    grid:xyz(i),center:xyz(i).map((x,k)=>meta.origin[k]+x*4+2),owners:new Set(),count:0
  }))
  const floats=new Float32Array(meta.triangles*3*10)
  const groups=new Map()
  let cursor=0
  openVolume(bytes,({v,part,cell})=>{
    const {owner,kind,label,buried}=meta.parts[part]
    const n=measure(v).n,c=cells[cell.base]
    c.count++
    c.owners.add(owner)
    if(!groups.has(owner))groups.set(owner,{label,lo:[Infinity,Infinity,Infinity],hi:[-Infinity,-Infinity,-Infinity],inside:false})
    const group=groups.get(owner)
    group.inside||=!buried
    for(const p of v)for(let k=0;k<3;k++){
      group.lo[k]=Math.min(group.lo[k],p[k]);group.hi[k]=Math.max(group.hi[k],p[k])
    }
    for(let i=2;i<v.length;i++)for(const p of [v[0],v[i-1],v[i]]){
      floats[cursor++]=p[0];floats[cursor++]=p[1];floats[cursor++]=p[2]
      floats[cursor++]=n[0];floats[cursor++]=n[1];floats[cursor++]=n[2]
      floats[cursor++]=owner<0?0:owner
      floats[cursor++]=cell.base
      floats[cursor++]=buried?1:0
      floats[cursor++]=guide[cell.base]*4+(kind==='satellite'?1:kind==='surface'?2:0)
    }
  })
  if(cursor!==floats.length)throw Error('triangle count')
  for(const [id,row] of [...groups].sort((a,b)=>a[0]-b[0])){
    if(id<0)continue
    const option=document.createElement('option')
    option.value=id
    option.textContent='#'+id+'  '+row.label+(row.inside?'':' · behind wall')
    $('list').appendChild(option)
  }

  function program(vs,fs){
    const p=gl.createProgram()
    for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
      const s=gl.createShader(type)
      gl.shaderSource(s,'#version 300 es\nprecision highp float;\nprecision highp int;\n'+src)
      gl.compileShader(s)
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
      gl.attachShader(p,s)
      gl.deleteShader(s)
    }
    gl.linkProgram(p)
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
    const loc={}
    return (values={})=>{
      gl.useProgram(p)
      for(const [key,x] of Object.entries(values)){
        const u=loc[key]??=gl.getUniformLocation(p,key)
        if(typeof x==='number')gl.uniform1f(u,x)
        else if(typeof x==='string')gl.uniform1i(u,Number(x))
        else gl['uniform'+x.length+'fv'](u,x)
      }
    }
  }
  const first=program(`
    layout(location=0) in vec3 pos;
    layout(location=1) in vec3 normal;
    layout(location=2) in vec4 tags;
    uniform vec3 center,side,up,front,origin;
    uniform vec2 halfSize;
    uniform vec4 mask,selected;
    uniform float node,hideSat,hideCoat;
    flat out vec4 ids;
    flat out int splits;
    flat out vec3 N;
    out vec3 point;
    void main(){
      ids=tags;
      splits=int(tags.w)>>2;
      ids.w=float(int(tags.w)&3);
      bool wall=tags.x==0.;
      bool chosen=selected.x==0.||any(equal(selected.xyz,vec3(tags.x)));
      bool hidden=wall?mask.x==1.:mask.x==2.||!chosen;
      hidden=hidden||tags.z>mask.y||(node>=0.&&tags.y!=node)||(hideSat>0.&&ids.w==1.)||(hideCoat>0.&&ids.w==2.);
      if(hidden){gl_Position=vec4(0.,0.,2.,1.);return;}
      N=vec3(dot(normal,side),dot(normal,up),dot(normal,front));
      vec3 d=pos-center;
      point=pos-origin;
      gl_Position=vec4(vec2(dot(d,side),dot(d,up))/halfSize,-dot(d,front)/96.,1.);
    }`,`
    flat in vec4 ids;
    flat in int splits;
    flat in vec3 N;
    in vec3 point;
    uniform vec4 mask;
    uniform vec3 front;
    layout(location=0) out vec4 geom;
    layout(location=1) out vec4 info;
    void main(){
      if(dot(point,front)>mask.z)discard;
      vec3 n=N.z<0.?-N:N;
      vec3 d=point*.25;
      vec3 width=fwidth(d);
      float factor=1.;
      if(mask.w>1.5&&splits>0){
        ivec3 cell=ivec3(fract(d)*2.);
        int bit=cell.x+2*cell.y+4*cell.z;
        factor=(splits&(1<<bit))!=0?4.:2.;
      }
      vec3 line=abs(fract(d*factor+.5)-.5)/max(width*factor,vec3(.00001));
      float edge=1.-smoothstep(.22,1.05,min(min(line.x,line.y),line.z));
      geom=vec4(n*.5+.5,min(mask.w,1.)*edge);
      info=vec4(mod(ids.y,256.),floor(ids.y/256.),ids.x,1.+ids.z+2.*ids.w)/255.;
    }`)
  const light=program(`
    out vec2 uv;
    void main(){
      uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
      gl_Position=vec4(uv*2.-1.,0.,1.);
    }`,`
    in vec2 uv;
    out vec4 frag;
    uniform highp sampler2D posTex,idTex,zTex;
    uniform vec2 size;
    uniform float cell,accent,steps;
    uniform vec4 selected;
    float hash(vec2 p){return fract(52.982*.999*fract(dot(p,vec2(.06711056,.00583715))));}
    void main(){
      vec4 info=floor(texture(idTex,uv)*255.+.5);
      float r=length((uv-.5)*vec2(1.,1.12));
      float seed=hash(gl_FragCoord.xy);
      if(info.w<.5){
        vec3 bg=mix(vec3(.122,.178,.20),vec3(.034,.063,.078),smoothstep(.10,.82,r));
        frag=vec4(bg+(seed-.5)/255.,1.);return;
      }
      vec4 data=texture(posTex,uv);
      vec3 n=normalize(2.*data.xyz-1.);
      float z=texture(zTex,uv).r;
      // Orthographic depth deltas are linear in millimetres.
      float shade=0.,weight=0.;
      float reach=clamp(size.y*.064,.035,4.5);
      vec2 dir=vec2(cos(seed*6.2831853),sin(seed*6.2831853));
      for(int i=0;i<32;i++){
        if(float(i)>=steps)break;
        float t=(float(i)+.8)/steps;
        dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
        vec2 dp=dir*reach*(.02+t*t);
        vec2 q=uv+dp/size;
        float val=texture(zTex,q).r;
        vec3 D=vec3(dp,(z-val)*192.);
        float len=length(D);
        float w=1.-.55*t;
        shade+=w*max(0.,dot(D,n)/max(.0001,len)-.065)*(1.-smoothstep(.15*reach,2.35*reach,len));
        weight+=w;
      }
      float ao=exp(-4.7*shade/weight);
      vec3 key=normalize(vec3(-.58,.77,.52));
      vec3 fill=normalize(vec3(.93,.35,.12));
      vec3 rim=normalize(vec3(.24,.5,-.72));
      float k=max(dot(n,key),0.);
      float f=max(dot(n,fill),0.);
      float b=max(dot(n,rim),0.);
      float gloss=max(0.,dot(n,normalize(key+vec3(0,0,1))));
      bool wall=info.z<.5;
      bool behind=mod(info.w,2.)<.5;
      vec3 clay=wall?vec3(.49,.60,.68):vec3(.986,.892,.734);
      if(info.w>4.5&&selected.x==0.)clay=vec3(.54,.70,.715);
      if(selected.x>0.&&!wall){
        if(info.z==selected.y)clay=vec3(.47,.91,.83);
        if(info.z==selected.z)clay=vec3(.97,.59,.42);
      }
    if(behind&&selected.x==0.)clay=vec3(.84,.49,.34);
      vec3 c=clay*(vec3(.325,.367,.41)+vec3(.74,.685,.595)*k+vec3(.206,.244,.266)*f+.4*b);
      c+=vec3(1.,.99,.972)*pow(gloss,wall?13.:39.)*(wall?.09:.26);
      c+=vec3(.05,.088,.095)*pow(1.-n.z,3.);
      c*=ao*(.96+.07*n.y)*(1.-.09*r);
      if(accent>.5&&abs(cell-info.x-info.y*256.)<.5)c=mix(c,vec3(.4,.99,.825),.38);
      c=mix(c,vec3(.052,.19,.199),data.w*.65);
      frag=vec4(c+(seed-.5)/255.,1.);
    }`)
  const vao=gl.createVertexArray()
  gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER,floats,gl.STATIC_DRAW)
  for(const [i,n,offset] of [[0,3,0],[1,3,12],[2,4,24]]){
    gl.enableVertexAttribArray(i)
    gl.vertexAttribPointer(i,n,gl.FLOAT,false,40,offset)
  }
  gl.bindVertexArray(null)
  const fb=gl.createFramebuffer(),textures=[]
  let w,h,ratio
  function resize(){
    w=canvas.clientWidth;h=canvas.clientHeight
    if(!w||!h)return false
    ratio=Math.min(Math.max(1.5,devicePixelRatio),2,Math.sqrt(3500000/(w*h)))
    const width=Math.round(w*ratio),height=Math.round(h*ratio)
    if(canvas.width===width&&canvas.height===height&&textures.length)return true
    canvas.width=overlay.width=width
    canvas.height=overlay.height=height
    gl.bindFramebuffer(gl.FRAMEBUFFER,fb)
    for(let i=0;i<3;i++){
      gl.activeTexture(gl.TEXTURE0+i)
      if(textures[i])gl.deleteTexture(textures[i])
      gl.bindTexture(gl.TEXTURE_2D,textures[i]=gl.createTexture())
      gl.texStorage2D(gl.TEXTURE_2D,1,i===2?gl.DEPTH_COMPONENT24:gl.RGBA8,width,height)
      for(const x of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,x,gl.NEAREST)
      for(const x of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,x,gl.CLAMP_TO_EDGE)
      gl.framebufferTexture2D(gl.FRAMEBUFFER,i===2?gl.DEPTH_ATTACHMENT:gl.COLOR_ATTACHMENT0+i,gl.TEXTURE_2D,textures[i],0)
    }
    gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1])
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('WebGL buffer setup')
    return true
  }
  let center,scale,yaw,pitch,mode,isolated,highlight,selection
  let right,up,front,pixels,selectedName='',pointer=null,dirty=false
  const tours={'-1':[3,5,6],'-2':[5,86],'-3':[57,84,85]}
  function selectionIds(){return [...(tours[selection]||[selection]),-1,-1,-1].slice(0,4)}
  function address(){return +$('rank').value}
  function frame(){
    if(!dirty)requestAnimationFrame(()=>{dirty=false;draw()})
    dirty=true
  }
  function all(){
    center=middle.slice()
    center[1]+=4.65
    scale=35
  }
  function fit(ids){
    // Tangent to the direction between the two closest body surfaces.
    // This frames the gap for this specimen, without moving either mesh.
    if(selection===-2){
      center=[-10.45,1.55,-19.95];scale=4.7;yaw=1.620818;pitch=0
      return
    }
    if(selection===-1){
      center=[-10.55,3.2,-22.5];scale=6.5;yaw=1.620818;pitch=0
      return
    }
    const lo=[Infinity,Infinity,Infinity],hi=lo.map(x=>-x)
    for(const id of ids){
      const g=groups.get(id)
      for(let i=0;i<3;i++){
        lo[i]=Math.min(lo[i],g.lo[i])
        hi[i]=Math.max(hi[i],g.hi[i])
      }
    }
    center=lo.map((a,k)=>(a+hi[k])/2)
    scale=clamp(Math.hypot(...sub(hi,lo))*.574,.15,36)
  }
  function reset(){
    all()
    yaw=.26;pitch=.25;mode=0;isolated=false;highlight=false;selection=0;selectedName=''
    $('rank').value=1999;$('cut').value=5;$('piece').value=0
    for(const id of ['grid','refine','curve','buried','bodies','coats'])$(id).checked=false
    frame()
  }
  function showSite(){
    const c=cells[address()]
    highlight=true
    if(isolated&&!c.count){isolated=false;all()}
    if(isolated){center=c.center.slice();scale=3.7}
    frame()
  }
  function labels(){
    const i=address(),c=cells[i],num=c.owners.size-Number(c.owners.has(-1))
    $('depth').textContent=(+$('cut').value).toFixed(2)+' mm'
    $('cutGroup').disabled=isolated||mode===1
    $('address').textContent='H'+String(i).padStart(4,'0')
    $('coords').textContent='('+c.grid.join(', ')+')'
    $('read').innerHTML=c.count?'<strong>'+[c.owners.has(-1)?'Wall':'',num?num+' crystal'+(num===1?'':'s'):''].filter(Boolean).join(' + ')+'</strong> · '+c.count.toLocaleString('en-US')+' patches':'No surfaces in this node'
    $('slice').disabled=!c.count
    if($('refine').checked){
      const leaves=1+7*(guide[i].toString(2).match(/1/g)||[]).length
      $('read').innerHTML+='<br>'+leaves+' '+(leaves===1?'leaf · 4 mm':'leaves · '+(leaves>8?'1':'2')+' mm minimum')
    }
    $('slice').textContent=isolated?'Leave node':'Isolate node'
    $('slice').setAttribute('aria-pressed',String(isolated))
    for(const b of document.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',String(!isolated&&mode===+b.dataset.mode))
    const names=['Cavity section','Crystals','Cavity wall']
    const details=['4 mm nodes · 64 mm cube','Cavity-side surfaces','Section follows the camera']
    if($('buried').checked&&mode!==2)details[mode]='Copper marks behind-wall surfaces'
    if(selection>0){
      names[mode]='#'+selection+' · '+groups.get(selection).label
      details[mode]=groups.get(selection).inside?'Crystal geometry':'Entirely behind the wall'
    }else if(selection<0){
      names[mode]=$('piece').selectedOptions[0].textContent.split(' · ')[1]
      details[mode]=tours[selection].map((x,k)=>['Ivory','Mint','Coral'][k]+' #'+x).join(' · ')
      if(selection===-2&&$('bodies').checked)names[mode]='Display bodies · '+contact.bodyGapMm.toFixed(3)+' mm gap'
    }
    $('tag').classList.toggle('study',!!selection)
    $('view').textContent=isolated?'Node '+$('address').textContent:selectedName||names[mode]
    $('hint').textContent=isolated?'4 × 4 × 4 mm · Local geometry':details[mode]
    const mm=[.01,.02,.05,.1,.2,.5,1,2,5,10,20,50].filter(v=>v*pixels<Math.min(w*.21,134)).pop()||.01
    $('scale').style.width=mm*pixels+'px'
    $('scale').firstElementChild.textContent=mm+' mm'
  }
  function draw(){
    if(!resize())return
    pixels=Math.min(w,h)/(2*scale)
    const size=[w/pixels,h/pixels]
    front=[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)]
    right=[Math.cos(yaw),0,-Math.sin(yaw)]
    up=cross(front,right)
    const selected=selectionIds()
    gl.viewport(0,0,canvas.width,canvas.height)
    gl.bindFramebuffer(gl.FRAMEBUFFER,fb)
    gl.enable(gl.DEPTH_TEST)
    gl.clearColor(0,0,0,0)
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
    first({center,origin:middle,side:right,up,front,halfSize:size.map(x=>x/2),selected,
      mask:[mode,Number($('buried').checked),isolated||mode===1?100:+$('cut').value,$('refine').checked?2:Number($('grid').checked)],
      node:isolated?address():-1,hideSat:Number($('bodies').checked),hideCoat:Number($('coats').checked)})
    gl.bindVertexArray(vao)
    gl.drawArrays(gl.TRIANGLES,0,meta.triangles*3)
    gl.bindVertexArray(null)
    gl.bindFramebuffer(gl.FRAMEBUFFER,null)
    gl.disable(gl.DEPTH_TEST)
    light({posTex:'0',idTex:'1',zTex:'2',size,selected,cell:address(),accent:Number(!isolated&&highlight),steps:pointer?9:32})
    gl.drawArrays(gl.TRIANGLES,0,3)
    if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL drawing error')
    labels()
    drawOverlay()
    status.hidden=true
  }
  function project(p){
    const d=sub(p,center)
    return [w/2+pixels*dot(d,right),h/2-pixels*dot(d,up)]
  }
  function box(c,r,color){
    const corners=Array.from({length:8},(_,i)=>project(c.map((x,j)=>x+((i>>j)&1?r:-r))))
    pen.lineWidth=1.25;pen.strokeStyle=color;pen.beginPath()
    for(let i=0;i<8;i++)for(let j=1;j<=4;j*=2)if(!(i&j)){
      pen.moveTo(...corners[i]);pen.lineTo(...corners[i|j])
    }
    pen.stroke()
  }
  function drawOverlay(){
    pen.setTransform(overlay.width/w,0,0,overlay.height/h,0,0)
    pen.clearRect(0,0,w,h)
    if($('curve').checked){
      box(middle,32,'#abc7cb77')
      function line(a,b,width,color){
        pen.lineWidth=width;pen.strokeStyle=color;pen.beginPath()
        for(let i=a;i<=b;i++)pen.lineTo(...project(cells[i].center))
        pen.stroke()
      }
      line(0,4095,.9,'#84e8dc38')
      const h=address()
      line(Math.max(0,h-24),h,2.2,'#ffe4aa')
      line(h,Math.min(4095,h+24),2.2,'#60e3d3')
    }
    if(isolated||highlight||$('curve').checked)box(cells[address()].center,2,isolated?'#9cfde277':'#adffe6')
    if(selection===-2&&$('bodies').checked&&$('buried').checked){
      const a=project(contact.point),b=project(contact.projection)
      pen.strokeStyle='#132429';pen.lineWidth=4
      pen.beginPath();pen.moveTo(...a);pen.lineTo(...b);pen.stroke()
      pen.strokeStyle=pen.fillStyle='#fff4c8';pen.lineWidth=1.7;pen.stroke()
      for(const p of [a,b]){
        pen.beginPath();pen.arc(...p,3.4,0,2*Math.PI);pen.fill()
        pen.strokeStyle='#132429';pen.stroke()
      }
    }
    const x=43,y=h-42
    for(const [k,name] of ['X','Y','Z'].entries()){
      const a=right[k],b=-up[k]
      pen.beginPath();pen.moveTo(x,y);pen.lineTo(x+21*a,y+21*b)
      pen.strokeStyle=pen.fillStyle=['#e7af8a','#9dd3b5','#8bb7d6'][k]
      pen.lineWidth=1.5;pen.stroke()
      pen.textAlign='center';pen.textBaseline='middle';pen.font='11px Consolas,monospace'
      pen.fillText(name,x+32*a,y+32*b)
    }
  }
  function pick(x,y){
    const b=canvas.getBoundingClientRect(),p=new Uint8Array(4)
    gl.bindFramebuffer(gl.FRAMEBUFFER,fb)
    gl.readBuffer(gl.COLOR_ATTACHMENT1)
    gl.readPixels(Math.floor((x-b.left)*canvas.width/b.width),canvas.height-1-Math.floor((y-b.top)*canvas.height/b.height),1,1,gl.RGBA,gl.UNSIGNED_BYTE,p)
    gl.bindFramebuffer(gl.FRAMEBUFFER,null)
    selectedName=''
    if(!p[3]){highlight=false;frame();return}
    $('rank').value=p[0]+256*p[1]
    const id=p[2]
    selectedName=(id?'#'+id+' '+groups.get(id).label:'Wall')+' · H'+$('rank').value
    if(p[3]>2)selectedName+=p[3]>4?' · Surface':' · Satellite'
    showSite()
  }
  function zoom(factor){scale=clamp(scale*factor,.04,80);frame()}
  function rotate(dx,dy){yaw-=dx;pitch=clamp(pitch+dy,-1.555,1.555);frame()}
  canvas.onpointerdown=e=>{
    if(!e.isPrimary)return
    canvas.setPointerCapture(e.pointerId)
    pointer={x:e.clientX,y:e.clientY,pan:e.shiftKey||e.button!==0,dist:0}
  }
  canvas.onpointermove=e=>{
    if(!pointer||!e.isPrimary)return
    const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y
    pointer.x=e.clientX;pointer.y=e.clientY;pointer.dist+=Math.hypot(dx,dy)
    if(pointer.pan){
      center=center.map((v,i)=>v-(dx*right[i]-dy*up[i])/pixels);frame()
    }else rotate(dx*.009,dy*.009)
  }
  canvas.onpointerup=e=>{
    if(!pointer||!e.isPrimary)return
    if(pointer.dist<4)pick(e.clientX,e.clientY)
    pointer=null;frame()
  }
  canvas.onpointercancel=()=>{pointer=null;frame()}
  canvas.oncontextmenu=e=>e.preventDefault()
  canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(e.deltaY*.001))},{passive:false})
  canvas.onkeydown=e=>{
    if(e.key==='ArrowLeft')rotate(-.15,0)
    else if(e.key==='ArrowRight')rotate(.15,0)
    else if(e.key==='ArrowUp')rotate(0,-.15)
    else if(e.key==='ArrowDown')rotate(0,.15)
    else if(e.key==='+'||e.key==='=')zoom(.8)
    else if(e.key==='-')zoom(1.25)
    else if(e.key==='Escape')reset()
    else return
    e.preventDefault()
  }
  $('minus').onclick=()=>zoom(1.25);$('plus').onclick=()=>zoom(.8)
  $('reset').onclick=reset
  for(const id of ['cut','buried','bodies','coats'])$(id).oninput=()=>{selectedName='';frame()}
  $('grid').oninput=()=>{if(!$('grid').checked)$('refine').checked=false;frame()}
  $('refine').oninput=()=>{if($('refine').checked)$('grid').checked=true;frame()}
  $('curve').oninput=()=>{
    if(!isolated){
      if($('curve').checked){center=middle.slice();scale=53}
      else if(selection)fit(tours[selection]||[selection])
      else all()
    }
    frame()
  }
  $('rank').oninput=()=>{selectedName='';showSite()}
  $('next').onclick=()=>{
    let i=address()
    do{i=(i+1)%4096}while(!cells[i].count)
    $('rank').value=i;selectedName='';showSite()
  }
  $('slice').onclick=()=>{
    isolated=!isolated;selection=0;mode=0;selectedName=''
    $('piece').value=0;$('buried').checked=isolated;$('bodies').checked=false;$('coats').checked=false
    $('curve').checked=false
    if(!isolated)all()
    showSite()
  }
  $('piece').onchange=()=>{
    selection=+$('piece').value
    mode=1;isolated=false;highlight=false;selectedName=''
    $('buried').checked=!!selection
    if(selection===-2)$('rank').value=2009
    if(selection===-1)$('rank').value=1999
    $('coats').checked=false
    $('curve').checked=false
    if(selection)fit(tours[selection]||[selection])
    else all()
    frame()
  }
  for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>{
    if(selection||isolated){all();$('buried').checked=false}
    mode=+b.dataset.mode;selection=0;isolated=false;selectedName='';highlight=false
    $('piece').value=0;frame()
  }
  reset()
  new ResizeObserver(frame).observe(canvas)
  draw()
}
