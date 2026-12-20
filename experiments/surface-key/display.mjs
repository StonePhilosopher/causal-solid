const $=id=>document.getElementById(id)
let step=1,amount=4,yaw=.58,tilt=.44,zoom=1
const cards=[],clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
const names={'-1':'Vug wall',1:'Calcite #1',2:'Fluorite #2',5:'Galena #5',32:'Greenockite #32'}
const reasons={stock_exhausted:'Stock exhausted',stock_contested:'No packet left',
  drive_blocked:'Drive off',permitted:'Growth',path_blocked:'Covered',behind_wall:'Behind wall'}

function renderer(canvas,crop){
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,preserveDrawingBuffer:true})
  if(!gl)throw Error('This viewer requires WebGL 2.')
  const prog=gl.createProgram()
  function shader(type,src){
    const s=gl.createShader(type)
    gl.shaderSource(s,'#version 300 es\nprecision highp float;\n'+src)
    gl.compileShader(s)
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
    gl.attachShader(prog,s)
    gl.deleteShader(s)
  }
  shader(gl.VERTEX_SHADER,`
    layout(location=0) in vec3 p;
    layout(location=1) in float layer;
    layout(location=2) in vec3 edge;
    uniform vec3 rightV,upV,front;
    uniform vec2 span;
    uniform float count;
    out vec3 world;
    out vec3 bary;
    flat out float role;
    void main(){
      world=p;role=layer;bary=edge;
      vec3 q=p-vec3(0.,.34,0.);
      gl_Position=vec4(vec2(dot(q,rightV),dot(q,upV))/span,-dot(q,front)/80.,1.);
      if(layer>2.+count)gl_Position=vec4(0.,0.,2.,1.);
    }`)
  shader(gl.FRAGMENT_SHADER,`
    in vec3 world,bary;
    flat in float role;
    uniform float cuts,count,host,traceColors;
    uniform vec3 front;
    out vec4 outColor;
    void main(){
      vec3 n=normalize(cross(dFdx(world),dFdy(world)));
      if(dot(n,front)<0.)n=-n;
      vec3 k=normalize(vec3(-.54,.89,.51));
      float diff=max(0.,dot(n,k));
      float fill=max(.0,dot(n,normalize(vec3(.86,.43,-.72))));
      float spec=max(.0,dot(n,normalize(front+k)));
      vec3 edgeD=bary/max(fwidth(bary),vec3(.000001));
      float edge=1.-smoothstep(.36,1.12,min(edgeD.x,min(edgeD.y,edgeD.z)));
      bool ground=role<2.5;
      vec2 square=abs(world.xz);
      float d=max(square.y,square.x)-.24;
      if(ground&&(length(world.xz)>1.39||abs(world.y)>1.12))discard;
      vec3 base=mix(vec3(.41,.57,.61),vec3(.43,.46,.55),host);
      if(role>1.5)base=vec3(.38,.47,.48);
      if(role>2.5)base=role<3.5?vec3(1.,.662,.297):vec3(.32,.913,.756);
      vec3 color=base*(.44+.68*diff+.28*fill+.05*n.y);
      color+=vec3(.96,.99,1.)*pow(spec,ground?16.:35.)*(ground?.1:.36);
      if(ground){
        if(count>.5){
          vec2 offset=vec2(.54,-.51)*.48*count/.89;
          float t=clamp(dot(world.xz,offset)/dot(offset,offset),0.,1.);
          float shadow=length(world.xz-t*offset);
          color*=.65+.35*smoothstep(.09,.31+.15*t,shadow);
          color*=1.-.34*exp(-max(0.,d)*12.);
        }else if(role==1.&&abs(world.y)<.0001){
          color=mix(color,vec3(.4,.95,.78),.3*(1.-smoothstep(-.01,.0,d)));
          color=mix(color,vec3(1.,.91,.68),1.-smoothstep(.005,.018,abs(d)));
        }
        color*=1.-.29*smoothstep(.88,1.57,length(world.xz));
        if(cuts>0.)color=mix(color,vec3(.12,.235,.25),.83*edge);
      }else{
        float y=clamp(world.y-(role>3.5?.48:0.),0.,.48);
        float line=1.-smoothstep(.001,.008,min(y,.48-y));
        if(traceColors<.5){
          vec3 ref=reflect(-front,n);
          float sky=.5+.5*ref.y;
          float softbox=pow(max(0.,dot(ref,normalize(vec3(-.45,.81,.36)))),8.);
          float light=.20+.32*sky+.44*diff+.25*fill+.25*softbox;
          light+=.11*(y/.48-.5)+.065*sin(2.5*ref.x+4.*ref.z+world.y*6.);
          color=vec3(.915,.95,1.)*light;
          if(abs(n.y)>.9)color=mix(color,vec3(.99,.98,.95),.32);
        }
        if(abs(n.y)<.9)color+=line*.21;
        float bevel=abs(n.y)>.9?abs(d):abs(.24-min(square.x,square.y));
        color+=vec3(.22)*(1.-smoothstep(.0,.009,bevel));
        if(cuts>0.)color=mix(color,vec3(.97,.96,.82),edge*.61);
        color*=.89+.11*smoothstep(.0,.15,world.y);
      }
      outColor=vec4(color,1.);
    }`)
  gl.linkProgram(prog)
  if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog))
  gl.useProgram(prog)
  const buf=[]
  for(const [role,v] of crop.patches){
    for(let i=2;i<v.length;i++){
      // Internal fan diagonals are not polygon boundaries.
      const tri=[v[0],v[i-1],v[i]]
      for(let k=0;k<3;k++)buf.push(...tri[k],role,Number(k===0),
        Number(i!==v.length-1||k===1),Number(i!==2||k===2))
    }
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(buf),gl.STATIC_DRAW)
  for(const [attr,n,off] of [[0,3,0],[1,1,12],[2,3,16]]){
    gl.enableVertexAttribArray(attr)
    gl.vertexAttribPointer(attr,n,gl.FLOAT,false,28,off)
  }
  gl.clearColor(.07,.126,.147,1)
  gl.enable(gl.DEPTH_TEST)
  const uni=name=>gl.getUniformLocation(prog,name)
  return function draw(count){
    const w=canvas.clientWidth,h=canvas.clientHeight
    const dpr=Math.min(2.5,Math.max(1.8,devicePixelRatio))
    const W=Math.round(w*dpr),H=Math.round(h*dpr)
    if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
    const scale=Math.min(h/2.12,w/2.92)*zoom
    const s=Math.sin(yaw),c=Math.cos(yaw),a=Math.sin(tilt),b=Math.cos(tilt)
    gl.viewport(0,0,W,H)
    gl.uniform3f(uni('rightV'),c,0,-s)
    gl.uniform3f(uni('upV'),-a*s,b,-a*c)
    gl.uniform3f(uni('front'),b*s,a,b*c)
    gl.uniform2f(uni('span'),w/(2*scale),h/(2*scale))
    gl.uniform1f(uni('count'),count)
    gl.uniform1f(uni('cuts'),+$('cuts').checked)
    gl.uniform1f(uni('traceColors'),+$('colors').checked)
    gl.uniform1f(uni('host'),Number(crop.host!==-1))
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
    gl.drawArrays(gl.TRIANGLES,0,buf.length/7)
    canvas.nextElementSibling.style.width=.5*scale+'px'
    if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL draw failed')
  }
}
function rotate(x,y){
  yaw-=x*.009
  tilt=clamp(tilt+y*.008,.045,1.53)
  draw()
}
function add(crop){
  const node=document.createElement('article')
  const title=names[crop.host]
  node.innerHTML=`<div class="stage">
    <canvas aria-label="Rotate the ${title} specimen using the arrow keys" tabindex="0"></canvas>
    <div class="bar"><small>0.5 mm</small></div>
    <div class="heading"><h2>${title}</h2><span class="mono">Host ${crop.surface} · ${crop.fragments} fragments</span></div>
    <div class="state"></div></div>
    <div class="cardend"><div><strong></strong><p></p></div><div class="lineage"></div></div>`
  $('pair').appendChild(node)
  const canvas=node.querySelector('canvas')
  const paint=renderer(canvas,crop)
  const label=node.querySelector('.state'),main=node.querySelector('strong')
  const note=node.querySelector('p'),lineage=node.querySelector('.lineage')
  let start
  canvas.onpointerdown=e=>{start=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)}
  canvas.onpointermove=e=>{
    if(!start)return
    rotate(e.clientX-start[0],e.clientY-start[1])
    start=[e.clientX,e.clientY]
  }
  canvas.onpointerup=canvas.onpointercancel=()=>{start=null}
  canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.001),.75,3);draw()},{passive:false})
  canvas.onkeydown=e=>{
    const move={ArrowUp:[0,14],ArrowDown:[0,-14],ArrowLeft:[-16,0],ArrowRight:[16,0]}[e.key]
    if(move){e.preventDefault();rotate(...move)}
  }
  const action=()=>{
    const a=history()
    const first=a[0].events.find(x=>x[0]===crop.surface)
    const second=a[1].events.find(x=>x[0]===crop.cap)
    const deposits=[first,second].slice(0,step).filter(x=>x?.[2])
    const e=step===2?(second||a[1].events.find(x=>x[0]===crop.surface)):first
    const count=deposits.length
    paint(count)
    label.textContent=step?reasons[e[1]]:'Exposed'
    label.dataset.stop=String(step>0&&!e[2])
    main.textContent=step===0?'Full square base supported':e[2]?
      'Galena '+e[3]+' on '+(second&&step===2?first[3]:title):'No new deposit'
    note.textContent=step===0?'An empty site faces the fluid.':
      e[1]==='stock_contested'?'The other face received the last packet.':
      e[1]==='stock_exhausted'?'The exposed site has no packet available.':
      e[1]==='drive_blocked'?'The reaction drive is zero.':
      count===2?'The first contact is now covered.':'The new cap is available on pulse 2.'
    lineage.replaceChildren()
    for(const [, ,packet,id] of deposits){
      const item=document.createElement(lineage.childElementCount?'b':'div')
      item.textContent=packet+' → '+id
      lineage.appendChild(item)
    }
  }
  cards.push(action)
}
function history(){return data.control[Number($('drive').checked)+'-'+amount]}
function draw(){
  const rows=history()
  const left=step?rows[step-1].remaining:Array.from({length:amount},(_,i)=>'P'+(i+1))
  const used=amount-left.length
  $('packets').replaceChildren()
  for(let i=1;i<=4;i++){
    const chip=document.createElement('span')
    chip.textContent='P'+i
    chip.className=i>amount?'absent':left.includes('P'+i)?'':'used'
    $('packets').appendChild(chip)
  }
  $('stock').textContent=left.length+' of '+amount+' packets in broth'
  $('summary').textContent=!step?'Two clear sites share one broth. The outlines mark the proposed bases.':
    amount===0?'Both sites are exposed. Empty broth cannot fit either surface.':
    !$('drive').checked?'The sites remain exposed. Zero drive prevents growth.':
    amount===1?'One packet goes to the lower face ID. The other site stays empty.':
    step===1?'One galena cube grows on the wall and another on galena #5. Four other sites are blocked.':
    used===4?'The same rule now grows on both new caps. Each deposit has its own packet.':
    used===3?'The final packet grows on the first cap. The other cap stays exposed.':
    'Both caps are exposed. The first pulse used the entire supply.'
  $('count').textContent=amount
  $('minus').disabled=amount===0
  $('plus').disabled=amount===4
  for(const b of document.querySelectorAll('[data-step]'))b.setAttribute('aria-pressed',String(+b.dataset.step===step))
  for(const c of cards)c()
}
try{
  for(const crop of data.crops)add(crop)
  for(const event of data.blocked){
    const row=$('blocked').insertRow()
    const block={F245531:'Greenockite #32 coating',F051577:'Fluorite #2',F070468:'Nearer face of galena #5'}
    for(const text of [names[event.host],event.site,block[event.blocker]||'Behind the cavity wall','0'])row.insertCell().textContent=text
  }
  for(const b of document.querySelectorAll('[data-step]'))b.onclick=()=>{step=+b.dataset.step;draw()}
  $('minus').onclick=()=>{amount=clamp(amount-1,0,4);draw()}
  $('plus').onclick=()=>{amount=clamp(amount+1,0,4);draw()}
  $('drive').oninput=$('cuts').oninput=$('colors').oninput=draw
  $('reset').onclick=()=>{step=1;amount=4;yaw=.58;tilt=.44;zoom=1;$('cuts').checked=false;$('colors').checked=false;$('drive').checked=true;draw()}
  new ResizeObserver(draw).observe($('pair'))
  draw()
}catch(e){
  $('error').hidden=false
  $('error').textContent='Open in a current browser with WebGL 2. '+e.message
  throw e
}
