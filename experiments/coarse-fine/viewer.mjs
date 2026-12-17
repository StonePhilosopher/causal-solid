// Print a standalone trace explorer from the same runs as the comparison.
import { cases } from './cases.mjs'
import { duration, experiment } from './demo.mjs'
import { quadrant } from './faces.mjs'

const runs={}
for (const [name,stock] of Object.entries(cases)) {
  const {frames}=experiment(stock,duration(name))
  runs[name]=frames.map(({coarse,counts,rows,answers,tip})=>({
    coarse,counts,rows,tip,
    sites:Object.fromEntries(Object.entries(answers).map(([s,q])=>[s,{
      owner:q.owner,activity:q.activity,
      paths:q.material.map(m=>[m.packet,m.path.map(p=>p.site ?? p.to).join(' → ')]),
    }])),
  }))
}

console.log(`<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Across the boundary · Causal Solid</title>
<style>
*{box-sizing:border-box}
:root{--ink:#183338;--muted:#466361;--line:#c7d2cc;--sea:#00665b;--paper:#faf9f4;--rust:#983c1d}
body{font:16px/1.45 system-ui,sans-serif;background:var(--paper);color:var(--ink);margin:0}
main{width:min(94%,1020px);margin:auto;padding:clamp(18px,3vw,40px) 0}
header,footer,nav,.switch,.top,.labels,.legend{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
header,footer,.top,.labels{justify-content:space-between}
header,footer,.labels,small,.legend{color:var(--muted);font:600 12px/1.5 ui-monospace,Consolas,monospace}
header{color:var(--sea);letter-spacing:1.5px;text-transform:uppercase}
h1,h2,p{margin:0}
h1,h2{font:400 28px/1.2 Georgia,serif;letter-spacing:-.03em}
h1{font-size:clamp(34px,5vw,56px);margin:10px 0}
nav{display:grid;grid-template-columns:repeat(6,1fr);margin:23px 0 15px}
button{background:#e6ece6;color:var(--ink);border:0;font:600 14px system-ui;cursor:pointer;min-height:44px;border-radius:6px}
button:hover{background:#d5e5de}
button:focus-visible{outline:3px solid #bf531e;outline-offset:2px;z-index:2}
nav [aria-pressed=true],.switch [aria-pressed=true]{background:var(--ink);color:white}
.switch button{padding:0 16px}button:disabled{opacity:.45;cursor:default}
#note{font-size:17px;max-width:72ch}
.top{min-height:58px;align-items:center}
.row{display:grid;grid-template-columns:1fr 1fr 1.13fr;gap:clamp(16px,3vw,32px);margin:20px 0 12px}
.labels{margin-bottom:8px;font-size:13px}
.board{position:relative;display:grid;grid-template-columns:repeat(4,1fr);aspect-ratio:1;isolation:isolate}
.tile{padding:0;margin:2px;border-radius:5px;display:flex;align-items:center;justify-content:center;gap:5px;
  background:#e7ece7;min-width:0;min-height:0;font:600 13px ui-monospace,Consolas,monospace}
.zone{background:#cde9e1;color:#05584f}
.tile b{font:500 clamp(20px,2vw,26px) Georgia,serif}
.tile[aria-pressed=true]{color:var(--ink);text-decoration:underline;text-underline-offset:4px}
.board.coarse:before{position:absolute;content:'';inset:calc(50% + 2px) 2px 2px calc(50% + 2px);background:#cde9e1;border-radius:6px;z-index:-1}
.tile:hover{background:#d6dfd9}
.flow{position:absolute;display:grid;place-items:center;width:8%;aspect-ratio:1;transform:translate(-50%,-50%);
  pointer-events:none;color:white;background:var(--sea);font:bold clamp(14px,1.4vw,17px)/1 system-ui;border-radius:50%}
.blocked{background:var(--rust)}
#summary{font-size:14px;margin-top:10px}
table{width:100%;border-collapse:collapse;font-size:14px;font-variant-numeric:tabular-nums}
th,td{text-align:left;padding:9px 2px;border-bottom:1px solid var(--line)}
th{color:var(--muted);font-size:12px;font-weight:600}
td:first-child{font-weight:650;white-space:nowrap}
td:last-child{font:13px ui-monospace,Consolas,monospace}
tr.sent{color:var(--sea)}tr.stopped{color:var(--rust)}
.ledger h2{font-size:24px}
.legend{gap:6px 18px}.legend span{white-space:nowrap}
#probe{border-block:1px solid var(--line);margin:19px 0 15px;padding:14px 0}
#paths{display:flex;gap:6px 20px;flex-wrap:wrap;margin:9px 0;font-size:15px}
#paths span{white-space:nowrap}#paths b{color:var(--sea);font:600 14px ui-monospace,Consolas,monospace}
footer{font-weight:400}
@media(max-width:900px){
  main{max-width:690px}.row{grid-template-columns:1fr 1fr}.ledger{grid-column:1/-1}
  #note{font-size:15px}nav{grid-template-columns:repeat(3,1fr)}
}
@media(max-width:530px){
  .row{gap:9px;row-gap:18px}.tile{flex-direction:column;font-size:11px;gap:1px;margin:1px}
  .tile b{font-size:16px;line-height:1}.labels{font-size:11px;gap:2px}.flow{font-size:11px;width:9%}
  header span{display:none}nav{gap:4px}nav button{font-size:13px}
  .tile[aria-pressed=true]{text-underline-offset:1px}
  th,td{padding:6px 1px}#probe h2{font-size:22px}.legend{font-size:11px}
}
</style></head><body><main>
<header>Causal Solid <span>Coarse–fine transport</span></header>
<h1>Across the boundary</h1>
<p>The green square covers K, L, O and P. Gaps separate live nodes. The numbers count packets at each location.</p>
<nav aria-label="Experiment"></nav>
<div class="top"><p id="note" aria-live="polite"></p>
<div class="switch" role="group" aria-label="Transfer step"><button>Step 1</button><button>Step 2</button></div></div>
<div class="row">
<section><div class="labels">Before <span id="old"></span></div><div id="before" class="board"></div></section>
<section><div class="labels">After <span id="current"></span></div><div id="after" class="board"></div></section>
<section class="ledger"><h2>Boundary transfers</h2>
<table><thead><tr><th>Face</th><th>Asked</th><th>Sent</th><th>Packets</th></tr></thead>
<tbody id="receipts"></tbody></table>
<p id="summary"></p></section>
</div>
<div class="legend"><span>→ transfer</span><span>× denied</span><span>Arrows show all active faces</span></div>
<section id="probe" aria-live="polite"><h2 id="location"></h2>
<div id="paths"></div><small id="evidence"></small></section>
<footer><span id="tip"></span><span>Invented rule · Closed plane · Select a location to see its history</span></footer>
</main><script>
const runs=${JSON.stringify(runs)}, patch='${quadrant}'
const cases={
 pair:['Two neighbors','G','K and L each supply one packet. The back of the patch keeps both of its packets per location.'],
 level:['Equal stock','K','The parent holds eight packets and G holds two. Each has two per unit volume, so nothing crosses.'],
 opposed:['Opposing flows','L','One packet leaves and one arrives. Total stock stays at eight, yet K and L now differ.'],
 denied:['Denied','K','G has three packets for four claims. K gets none. Compare its history with neighboring L.'],
 relay:['Relay','K','K sends two old packets to J and receives two from G. Its count stays at four.',
   'Only now can K spend the packets it received from G. Follow G.7 and G.8 back across the same face.'],
 reunion:['Reunion','J','G sends two packets into the patch at K. K now differs from the other three locations.',
   'All four locations are empty again. The parent returns. Select J to see how G.8 got there.']
}
const $=id=>document.getElementById(id)
const sites=Object.keys(runs.pair[0].counts)
let scenario='pair', step=1, site='G'
const nav=document.querySelector('nav'),steps=[...document.querySelectorAll('.switch button')]
const total=(f,ids=sites)=>[...ids].reduce((n,s)=>n+f.counts[s],0)
function board(id,f,flows){
  const el=$(id)
  el.classList.toggle('coarse',f.coarse)
  for(const [i,s] of sites.entries()){
    const button=el.children[i]
    button.innerHTML=s+' <b>'+f.counts[s]+'</b>'
    button.setAttribute('aria-label',id+' at '+s+', '+f.counts[s]+' packets')
  }
  el.querySelectorAll('.flow').forEach(e=>e.remove())
  for(const r of flows.filter(r=>r.requested)){
    const i=sites.indexOf(r.from),j=sites.indexOf(r.to)
    const marker=document.createElement('span')
    marker.className=r.granted?'flow':'flow blocked'
    marker.style.left=12.5*(i%4+j%4+1)+'%'
    marker.style.top=12.5*(Math.floor(i/4)+Math.floor(j/4)+1)+'%'
    marker.textContent=r.granted?({'1':'→','-1':'←','4':'↓','-4':'↑'})[j-i]:'×'
    marker.setAttribute('aria-hidden','true')
    el.append(marker)
  }
}
function probe(){
  const f=runs[scenario][step],q=f.sites[site]
  document.querySelectorAll('.tile').forEach(b=>b.setAttribute('aria-pressed',b.dataset.site===site))
  $('location').textContent='After step '+step+' at '+site+' · '+q.owner
  $('paths').innerHTML=q.paths.map(([p,path])=>'<span><b>'+p+'</b> &nbsp;'+path+'</span>').join('')||'No packets here.'
  const claims=f.rows.filter(r=>r.requested&&r.edge.includes(site))
  $('evidence').textContent=claims.map(r=>r.from+' → '+r.to+' granted '+r.granted+' of '+r.requested).join(' · ')||'No transfer requested here.'
}
function render(){
  const [a,b]=runs[scenario].slice(step-1,step+1)
  for(const button of nav.children)button.setAttribute('aria-pressed',button.dataset.name===scenario)
  steps.forEach((button,i)=>{button.disabled=i+1>=runs[scenario].length;button.setAttribute('aria-pressed',step===i+1)})
  $('note').textContent=cases[scenario][step+1]
  $('old').textContent=(a.coarse?13:16)+' live nodes'
  $('current').textContent=(b.coarse?13:16)+' live nodes'
  board('before',a,b.rows)
  board('after',b,[])
  $('receipts').innerHTML=['GK','HL','JK','NO'].map(edge=>{
    const r=b.rows.find(r=>r.edge===edge)
    const pair=r.requested?r.from+' → '+r.to:edge[0]+' · '+edge[1]
    return '<tr class="'+(r.granted?'sent':r.requested?'stopped':'')+'"><td>'+pair+'</td><td>'+r.requested+
      '</td><td>'+r.granted+'</td><td>'+(r.packet_ids.join(', ')||'—')+'</td></tr>'
  }).join('')
  $('summary').textContent='Green square '+total(a,patch)+' → '+total(b,patch)+' packets. Whole plane '+total(a)+' → '+total(b)+'.'
  $('tip').textContent='State digest  '+b.tip.slice(0,16)+'…'
  probe()
}
for(const [name,[label,focus]] of Object.entries(cases)){
  const b=document.createElement('button')
  b.textContent=label;b.dataset.name=name
  b.onclick=()=>{scenario=name;step=1;site=focus;render()}
  nav.append(b)
}
for(const id of ['before','after'])for(const s of sites){
  const button=document.createElement('button')
  button.className='tile'+(patch.includes(s)?' zone':'')
  button.dataset.site=s
  button.onclick=()=>{site=s;probe()}
  $(id).append(button)
}
steps.forEach((button,i)=>button.onclick=()=>{step=i+1;render()})
render()
</script></body></html>`)
