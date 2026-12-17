// Build a portable viewer from verified runs. No solver or network in the browser.
import assert from 'node:assert/strict'
import { grid } from '../four-node/plane.mjs'
import { advance, initial } from './plane.mjs'
import { experiment, inspect, schedule } from './demo.mjs'

function histories(queries) {
  return Object.values(queries).map(q=>({surface:q.surface ?? q.status,edits:q.surface_to_substrate}))
}

function series(first) {
  const commands=schedule.map(op=>op.sites==='A'?{...op,sites:first}:op)
  const {frames}=experiment(commands)
  let state=initial()
  return frames.map(({step,active,totals,evaluations,fineEvaluations,queries,tip})=>{
    if (step) state=advance(state,commands[step-1])
    if (step===4) state={...state,events:{}}
    assert.equal(state.tip,tip)
    const solid=[...grid].map(s=>Boolean((state.live.P ?? state.live[s]).solid))
    const detached=step>=4 ? histories(inspect(state,tip)) : null
    return {active,totals,evaluations,fineEvaluations,solid,tip,detached,history:histories(queries)}
  })
}

const runs=Object.fromEntries([...grid].map(s=>[s,series(s)]))

console.log(`<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>One parent, four histories · Causal Solid</title>
<style>
*{box-sizing:border-box}
:root{--ink:#183338;--muted:#4b6869;--line:#c7d2cc;--teal:#00685f;--paper:#faf9f4;--ochre:#a14720}
body{background:var(--paper);color:var(--ink);font:16px/1.45 system-ui,sans-serif;margin:0}
main{width:min(94%,900px);margin:auto;padding:clamp(16px,4vw,42px) 0}
header,.under,footer,.cell,.row,.track,.switch{display:flex;align-items:center}
header,.under,footer{justify-content:space-between;gap:12px;flex-wrap:wrap}
header,small,footer{font:600 12px/1.5 ui-monospace,Consolas,monospace;color:var(--muted)}
header{color:var(--teal);letter-spacing:1.6px;text-transform:uppercase}
h1,h2,p{margin:0}h1,h2{font-family:Georgia,serif;font-weight:400;letter-spacing:-.034em}
h1{font-size:clamp(32px,6vw,58px);line-height:1.14;margin:12px 0}
h2{font-size:clamp(24px,3.5vw,31px);margin-bottom:13px}
nav{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin-top:25px}
button{font:600 14px system-ui;cursor:pointer;border:none;color:var(--muted);background:#e8ede7;
  min-height:46px;border-radius:6px}
button:hover{background:#d5e5de;color:var(--ink)}
button[aria-pressed=true]{background:var(--ink);color:white}
button:focus-visible,input:focus-visible{outline:3px solid #d47535;outline-offset:2px}
nav button{display:grid;place-items:center;gap:4px;padding:10px 0}
nav b{font:15px ui-monospace,Consolas,monospace}
#description{min-height:63px;padding:14px 0;color:var(--muted)}
article{display:grid;grid-template-columns: minmax(225px,32%) 1fr;gap:clamp(25px,6vw,70px);align-items:start}
#plane{display:grid;grid-template-columns:1fr 1fr;aspect-ratio:1;overflow:hidden;border-radius:10px;
  background:var(--paper)}
#plane.fine{gap:6px}
.cell{flex-direction:column;justify-content:center;gap:5px;background:#cfebe4;color:#0b645e;
  font:bold 16px ui-monospace,Consolas,monospace}
.cell svg{width:43%;max-width:64px}
.solid{background:#f4d9af;color:#8e401b}
.fine .cell{border-radius:6px}
#stock{display:block;text-align:center;margin-top:10px}
.row{min-height:59px;border-top:1px solid var(--line);gap:12px}
.row strong{font:600 17px ui-monospace,Consolas,monospace;color:var(--teal)}
.row span{font-size:15px}
.track{flex:1;justify-content:flex-end;gap:5px}
.track i{font-style:normal;font-size:14px;color:var(--muted)}
.track b{display:grid;place-items:center;width:31px;height:31px;border-radius:50%;
  background:#e1e8e2;color:var(--ink);font:600 15px ui-monospace,Consolas,monospace}
.track .growth{color:white;background:var(--ochre)}.track .dissolve{color:white;background:var(--teal)}
#guide{display:flex;flex-wrap:wrap;gap:4px 15px;margin-top:10px}
.under{border-block:1px solid var(--line);padding:15px 0;margin:22px 0 16px;font-size:14px}
.switch{gap:4px;flex-wrap:wrap}.switch span{margin-right:8px}.switch button{min-width:44px}
label{display:flex;align-items:center;gap:7px;cursor:pointer;min-height:44px}
label:has(:disabled){opacity:.65}
input{accent-color:var(--teal);width:19px;height:19px}
footer{margin-top:17px;font-weight:400}
@media(max-width:740px){
  article{grid-template-columns:1fr;gap:16px}
  #plane{width:min(100%,218px);margin:auto}
  h2{margin-bottom:8px}nav{margin-top:16px}nav span{font-size:11px}
  .row{min-height:48px}#description{font-size:14px}
}
@media(max-width:480px){
  nav span,header span{display:none}
  nav{gap:2px}.row{gap:6px}.row span{font-size:13px}.track{gap:2px}
  .track b{width:26px;height:26px;font-size:13px}
  .track i{font-size:12px}.switch span{margin-right:2px}
  #plane{width:175px}.switch button{min-width:40px}
}
</style></head>
<body><main>
<header>Causal Solid <span>Reversible subdivision</span></header>
<h1>One parent, four histories</h1>
<p>Letters mark permanent locations. Gaps separate the live nodes.</p>
<nav id="steps" aria-label="Step"></nav>
<div aria-live="polite">
<p id="description"></p>
<article>
<section><h2 id="present"></h2><div id="plane"></div><small id="stock"></small></section>
<section><h2>History by location</h2><div id="rows"></div>
<small id="guide"><span>Newest edit first</span><span>0 start</span><span>2, 5 growth</span><span>3 dissolution</span></small></section>
</article>
</div>
<div class="under">
<div class="switch" id="seed" role="group" aria-label="Initial growth location"><span>Early growth at</span></div>
<label><input type="checkbox" id="detach">Detach records through step 4</label>
</div>
<p id="result" aria-live="polite"></p>
<footer><span id="digest"></span><span>Invented rules · Closed 2 × 2 plane · No transport</span></footer>
</main>
<script>
const runs=${JSON.stringify(runs)}
const byId=id=>document.getElementById(id)
const sites=Object.keys(runs)
const actions=['Start','Split','Grow','Dissolve','Merge','Grow','Split']
const names={never_grown:'Never grown',erased:'Dissolved',first_growth:'First growth',regrown:'Regrowth',unavailable:'Unavailable'}
let step=4, seed='A'
const detach=byId('detach')
const fluid='<path d="M5 23 Q12 17 20 23 T35 23 T50 23 T65 23 M5 35 Q12 29 20 35 T35 35 T50 35 T65 35 M5 47 Q12 41 20 47 T35 47 T50 47 T65 47"/><circle cx="35" cy="11" r="4"/>'
const crystal='<path fill="#fff1cb" d="M12 43L19 15 40 6 58 23 52 47 30 56Z"/><path d="M12 43L33 33 58 23 M33 33L19 15 M33 33L30 56 M40 6L33 33 52 47"/>'
function render(){
  const f=runs[seed][step]
  const selected=step>=4 && detach.checked
  const history=selected?f.detached:f.history
  const lines=[
    'Four mineral units begin in the broth of one parent.',
    'The surface and broth split together. Each child gets its own packet.',
    'One unit grows at '+seed+'. The mixed surface cannot merge yet.',
    'The unit at '+seed+' dissolves. All four children now look alike.',
    'All four children merge. One live node holds four dissolved units.',
    'The parent grows all four units in '+f.evaluations+' calculation. The permanently divided grid needs '+f.fineEvaluations+'.',
    'Four new children inherit the solid. Splitting changes ownership without adding a material edit.'
  ]
  byId('description').textContent=step+' · '+lines[step]
  byId('present').textContent=f.active+' live node'+(f.active===1?'':'s')
  byId('plane').className=f.active===4?'fine':''
  byId('plane').innerHTML=sites.map((s,i)=>'<div class="cell '+(f.solid[i]?'solid':'')+
    '" aria-label="'+s+' '+(f.solid[i]?'solid':'dissolved')+'"><svg aria-hidden="true" viewBox="0 0 70 62" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">'+
    (f.solid[i]?crystal:fluid)+'</svg>'+s+'</div>').join('')
  byId('stock').textContent=f.totals.solid+' solid · '+f.totals.broth+' dissolved'
  byId('rows').innerHTML=history.map((q,i)=>'<div class="row"><strong>'+sites[i]+'</strong><span>'+
    names[q.surface]+'</span><div class="track">'+(q.edits?q.edits.map(n=>'<b class="'+
    (n===3?'dissolve':n?'growth':'')+'">'+n+'</b>').join('<i>→</i>'):'—')+'</div></div>').join('')
  byId('result').textContent=selected?
    'The physical state and its digest are unchanged. Reconnect the archive to answer history questions.':
    step<4?'Change the early growth location to see which history the parent will need to preserve.':
    step===4?seed+' grew and dissolved. The other locations never grew. Every packet is back in the broth.':
    seed+' records regrowth. The others record first growth. All four share the same growth event at step 5.'
  byId('digest').textContent='State digest  '+f.tip.slice(0,16)+'…'
  detach.disabled=step<4
  for(const [i,b] of [...byId('steps').children].entries())b.setAttribute('aria-pressed',step===i)
  for(const b of byId('seed').querySelectorAll('button'))b.setAttribute('aria-pressed',b.textContent===seed)
}
actions.forEach((a,i)=>{
  const b=document.createElement('button')
  b.setAttribute('aria-label','Step '+i+' '+a)
  b.innerHTML='<b>'+i+'</b><span>'+a+'</span>'
  b.onclick=()=>{step=i;if(i<4)detach.checked=false;render()}
  byId('steps').append(b)
})
for(const s of sites){
  const b=document.createElement('button')
  b.textContent=s
  b.onclick=()=>{seed=s;render()}
  byId('seed').append(b)
}
detach.onchange=render
render()
</script></body></html>`)
