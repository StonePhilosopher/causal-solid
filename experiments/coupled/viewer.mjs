// Generate a portable viewer from the checked runs, including the state
// between operators. All six cells shown belong to the full 4x4 specimen.
import { quadrant } from '../coarse-fine/faces.mjs'
import { cases } from './cases.mjs'
import { experiment } from './demo.mjs'

const focus='GH'+quadrant
const view=(keys,fn)=>Object.fromEntries([...keys].map(s=>[s,fn(s)]))
const counts=f=>view(focus,s=>[f.field[s].solid,f.field[s].broth])
const runs={}
for (const [name,input] of Object.entries(cases)) {
  const {frames}=experiment(input)
  runs[name]=frames.slice(1).map((f,i)=>{
    const start=frames[i],before=counts(start),reacted=counts(start),after=counts(f)
    const probes=view(quadrant,s=>{
      const q=f.answers[s],check=q.checks.at(-1)
      reacted[s]=[check.surface+check.dA,check.broth+check.dB]
      const paths=phase=>q[phase].material.map(m=>[m.packet,m.path.map(p=>{
        if (p.kind==='initial_broth') return 'broth at '+p.site
        if (p.kind==='transport') return p.from+' → '+p.to+' (step '+p.event+')'
        return p.kind+' at '+p.site+' (step '+p.event+')'
      }).join(' · ')])
      return {check,owner:q.owner,solid:paths('solid'),broth:paths('broth')}
    })
    const {rows,change,decisions}=f.event
    return {before,reacted,after,probes,change,was:start.coarse,now:f.coarse,
      calls:Object.keys(decisions).length,transport:input.transport,
      flows:rows.filter(r=>r.requested),totals:f.totals,tip:f.tip}
  })
}

console.log(`<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Where the next layer grows · Causal Solid</title>
<style>
*{box-sizing:border-box}
:root{--ink:#173538;--teal:#00665c;--rust:#9c401d;--muted:#456360;--rule:#c8d4cc;--paper:#fcfaf4}
body{margin:0;background:var(--paper);color:var(--ink);font:16px/1.42 system-ui,sans-serif}
main{width:min(94%,1000px);margin:auto;padding:clamp(14px,3vw,38px) 0}
header,footer,.bar,.pick,.legend,.count,.tile{display:flex;align-items:center;gap:8px}
header,footer,.bar{justify-content:space-between;flex-wrap:wrap}
header,footer,small,.legend,#moves,.mono{color:var(--muted);font:600 13px/1.45 ui-monospace,Consolas,monospace}
header{letter-spacing:1.5px;text-transform:uppercase;color:var(--teal)}
h1,h2,p{margin:0}h1,h2{font:400 28px/1.2 Georgia,serif;letter-spacing:-.025em}
h1{font-size:clamp(32px,5.4vw,53px);margin:9px 0}
nav,.triptych{display:grid;gap:6px;grid-template-columns:repeat(6,1fr);margin:20px 0 14px}
button{cursor:pointer;min-height:44px;min-width:44px;border:0;border-radius:6px;color:var(--ink);
  background:#e6ece6;font:600 14px system-ui,sans-serif}
button:hover{background:#d4e4de}
button:focus-visible{outline:3px solid #c45724;outline-offset:2px}
button[aria-pressed=true]{background:var(--ink);color:white}
.pick{gap:4px;flex-wrap:wrap}.pick span{font-weight:600;font-size:14px;margin-right:6px}
.legend{gap:12px;flex-wrap:wrap}
.s{color:var(--rust)}.b{color:var(--teal)}
.triptych{grid-template-columns:repeat(3,1fr);gap:clamp(10px,3vw,32px);margin:17px 0}
section h2{font-size:clamp(18px,2.4vw,25px)}
.map{display:grid;grid-template-columns:1fr 1fr;margin-top:10px;position:relative;isolation:isolate}
.tile{justify-content:space-around;height:67px;margin:2px;background:#e7ece8;
  border-radius:5px;padding:6px;font:600 15px ui-monospace,Consolas,monospace}
.reactive{background:#d2eae1}
.coarse:before{content:'';position:absolute;inset:calc(33.333% + 2px) 2px 2px;
  z-index:-1;background:#d2eae1;border-radius:5px}
.count{font-size:23px;gap:10px;justify-content:center;font-weight:500}
.count b{font-weight:600}
.chosen{border-bottom:2px solid currentColor}
#moves{border-bottom:1px solid var(--rule);padding:0 0 15px;margin-bottom:14px}
#moves span{display:inline-block;margin-right:18px}#result{margin-bottom:8px}
#reaction{margin:9px 0 4px}#explain{color:var(--muted);font-size:14px;margin-bottom:14px}
#paths{font-size:14px;border-block:1px solid var(--rule);padding:8px 0}
.path{display:grid;grid-template-columns:48px 54px 1fr;gap:5px;padding:4px 0}
footer{margin-top:14px;font-size:12px;font-weight:400}
@media(max-width:785px){nav{grid-template-columns:repeat(3,1fr)}.tile{gap:4px;flex-direction:column}
  .count{font-size:18px}.triptych{gap:8px}.legend{font-size:12px}}
@media(max-width:535px){
  body{font-size:15px}header span{display:none}nav{gap:4px;margin-top:12px}button{font-size:13px}
  .tile{font-size:12px;margin:1px;height:57px;gap:3px;padding:3px}.count{gap:5px;font-size:15px}
  .triptych{gap:6px}section h2{font:600 12px/1.3 system-ui;letter-spacing:0}
  .map{margin-top:5px}.path{grid-template-columns:38px 43px 1fr;font-size:13px}
  .legend{gap:8px}.bar{gap:10px}#result{font-size:22px}.pick span{font-size:13px}
}
</style></head>
<body><main>
<header>Causal Solid <span>Reaction and transport</span></header>
<h1>Where the next layer grows</h1>
<p>Watch the broth cross from G and H into the green patch. Then select pulse 2 to see where growth follows.</p>
<nav aria-label="Control case"></nav>
<div class="bar">
<div class="pick" id="pulse" role="group" aria-label="Pulse"><span>Pulse</span></div>
<div class="legend"><span class="s">Left · solid</span><span class="b">Right · broth</span></div>
</div>
<div class="triptych">
<section><h2>Start</h2><div id="before" class="map"></div></section>
<section><h2>After reaction</h2><div id="reacted" class="map"></div></section>
<section><h2>After transport</h2><div id="after" class="map"></div></section>
</div>
<div aria-live="polite">
<h2 id="result"></h2>
<div id="moves"></div>
</div>
<div class="bar"><div class="pick" id="probe" role="group" aria-label="Location"><span>Inspect</span></div>
<small id="owner"></small></div>
<div aria-live="polite"><p id="reaction"></p><p id="explain"></p><div id="paths"></div></div>
<footer><span id="totals"></span><span>6 of 16 locations · Gaps separate live nodes · Invented rule</span></footer>
</main><script>
const runs=${JSON.stringify(runs)}
const labels={coupled:'Coupled',noFirst:'First drive off',noTransport:'Transport off',
  oneDonor:'One donor',cycle:'Regrowth',reunion:'Merge again'}
const $=id=>document.getElementById(id)
let key='coupled',step=0,site='K'
function choose(parent,values,callback){
  for(const [k,label] of Object.entries(values)){
    const b=document.createElement('button')
    b.textContent=label;b.dataset.value=k
    b.onclick=()=>{callback(k);render()}
    parent.append(b)
  }
}
function mark(parent,value){
  for(const b of parent.querySelectorAll('button'))b.setAttribute('aria-pressed',b.dataset.value===String(value))
}
const nav=document.querySelector('nav')
choose(nav,labels,k=>{key=k;step=Math.min(step,runs[k].length-1)})
choose($('pulse'),{0:1,1:2,2:3,3:4},k=>{step=Number(k)})
choose($('probe'),{K:'K',L:'L',O:'O',P:'P'},s=>{site=s})
function render(){
  const f=runs[key][step],q=f.probes[site],d=q.check
  mark(nav,key);mark($('pulse'),step);mark($('probe'),site)
  for(const button of $('pulse').querySelectorAll('button'))button.hidden=Number(button.dataset.value)>=runs[key].length
  for(const id of ['before','reacted','after']){
    const map=$(id)
    map.classList.toggle('coarse',id==='after'?f.now:f.was)
    map.innerHTML=Object.entries(f[id]).map(([s,[a,b]])=>
      '<div class="tile '+('KLOP'.includes(s)?'reactive':'')+'" aria-label="'+s+', '+a+' solid, '+b+' broth">'+
      '<span class="'+(s===site?'chosen':'')+'">'+s+'</span><div class="count"><b class="s">'+a+
      '</b><b class="b">'+b+'</b></div></div>').join('')
  }
  const end=f.change==='split'?'the patch splits':f.change==='merge'?'the patch merges':
    f.now?'one node remains':'four nodes remain'
  $('result').textContent=f.calls+(f.calls===1?' reaction check':' reaction checks')+' · '+end
  $('moves').innerHTML=!f.transport?'Transport disabled':f.flows.length?
    f.flows.map(r=>'<span>'+r.from+' → '+r.to+' &nbsp;'+(r.packet_ids.join(', ')||'denied')+'</span>').join(''):
    'No transfer requested'
  $('owner').textContent='Live owner '+d.owner+' → '+q.owner
  const reason={predicate_mismatch:'Surface mismatch',stock_exhausted:'Stock exhausted',drive_blocked:'Drive off',
    stock_limited:'Limited by stock',permitted:'Key fits'}
  $('reaction').textContent=site+' · '+reason[d.reason]+(d.dA?' · '+d.reaction+' of '+d.packet_ids.join(', '):' · no reaction')
  $('explain').textContent='Pulse '+(step+1)+' requires height '+d.target+' with drive '+d.drive+'. Actual height '+d.surface+
    '. Broth before reaction '+d.broth+', after reaction '+(d.broth+d.dB)+', after transport '+f.after[site][1]+'.'
  $('paths').innerHTML=['solid','broth'].flatMap(phase=>q[phase].map(([p,path])=>
    '<div class="path"><b>'+p+'</b><b class="'+phase[0]+'">'+phase+'</b><span>'+path+'</span></div>')).join('')||
    'No material at this location.'
  $('totals').textContent='Whole plane · '+f.totals.solid+' solid + '+f.totals.broth+' dissolved = '+f.totals.Ca+' packets'
}
render()
</script></body></html>`)
