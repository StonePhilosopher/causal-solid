// Print a self-contained reader for a saved suite and its follow-up.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { suite } from './benchmark.mjs'

const read=file=>JSON.parse(readFileSync(file,'utf8'))
const report=read(process.argv[2] ?? new URL('measurements.json',import.meta.url))
assert.deepEqual(report.results.map(r=>r.config),suite())
const follow=process.argv[2]?null:read(new URL('crossover.json',import.meta.url))
const json=x=>JSON.stringify(x).replaceAll('<','\\u003c')
console.log(`<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Causal Solid · A plane under load</title>
<style>
:root{color-scheme:light dark;--paper:#fbfaf5;--ink:#183435;--rule:#cfdbd5;--muted:#4c6261;--wash:#e7f2ec;--grid:#a65529;--adaptive:#047570}
@media(prefers-color-scheme:dark){:root{--paper:#132327;--ink:#e6efef;--rule:#3f575c;--muted:#bacbc9;--wash:#20393b;--grid:#e69968;--adaptive:#5acbb8}}
*{box-sizing:border-box}
body{margin:0 auto;padding:30px 20px 40px;max-width:1050px;background:var(--paper);color:var(--ink);font:16px/1.45 system-ui,sans-serif}
header,nav,.key,.line,footer,.bars{display:flex;align-items:center;gap:12px;justify-content:space-between;flex-wrap:wrap}
header,footer{font:12px/1.5 ui-monospace,monospace;color:var(--adaptive);letter-spacing:.04em}
h1,h2{font-family:Georgia,serif;line-height:1.1;font-weight:400;margin:.2em 0}
h1{font-size:clamp(32px,5.8vw,56px)}h2{font-size:clamp(23px,3vw,31px)}
p{margin:6px 0 14px}p,footer{max-width:80ch}
nav{margin:20px 0 12px;border-block:1px solid var(--rule);padding:12px 0}
select,button{color:inherit;background:none;border:none;font:inherit;cursor:pointer}
button:focus-visible,select:focus-visible{outline:2px solid var(--adaptive)}
label{display:flex;align-items:center;gap:12px}
select,#modes{background:var(--wash);border-radius:6px;font-size:15px}
select{padding:10px 12px}
#modes{display:flex;padding:3px}
#modes button{padding:8px 14px;border-radius:5px}
#modes button[aria-pressed=true]{color:var(--paper);background:var(--ink)}
.key{justify-content:flex-start;font-size:14px;padding:4px 0 10px}
.key span{display:flex;gap:6px;align-items:center}
.key small{margin-left:auto}
small{font-size:13px;color:var(--muted)}
i{display:block;height:8px;background:var(--grid);width:18px}
i.adaptive{background:var(--adaptive)}
.row{display:grid;align-items:center;grid-template-columns:155px minmax(0,1fr) 138px;width:100%;padding:9px 12px;text-align:left;gap:12px;border-top:1px solid var(--rule)}
.row[aria-pressed=true]{background:var(--wash)}
.row:hover .name,.row[aria-pressed=true] .name{text-decoration:underline;text-underline-offset:3px}
.bars{display:grid;grid-template-columns:minmax(0,1fr) 62px;gap:1px 6px;text-align:right;font-size:13px;font-variant-numeric:tabular-nums}
.bars i{height:10px}
.change{font-size:14px;text-align:right;font-variant-numeric:tabular-nums}
section{padding:14px 0 10px;border-top:1px solid var(--rule)}
#note{font-size:15px}
.line{gap:12px;margin:12px 0;align-items:baseline}
.line div{flex:1 0 140px}
.line strong{display:block;font-weight:500;font-size:21px;font-variant-numeric:tabular-nums}
#facts{font-size:14px;color:var(--muted);margin-bottom:4px}
footer{border-top:1px solid var(--rule);max-width:none;padding-top:12px}
@media(max-width:670px){
body{padding:16px 12px}header span:last-child{display:none}
label,#modes{width:100%}select{flex:1}#modes button{flex:1;padding:9px 3px;font-size:14px}
.key small{width:100%;margin:0}.row{grid-template-columns:1fr auto;gap:3px;padding:7px 5px}
.bars{grid-row:2;grid-column:1/-1}.change{font-size:13px}.name{font-size:15px}
.line{gap:10px 6px}.line div{flex-basis:125px}.line strong{font-size:18px}
}
</style></head><body>
<header><span>CAUSAL SOLID  /  BENCHMARK</span><span>CONNECTED PLANE · CLOSED BOUNDARY</span></header>
<h1>A plane under load</h1>
<p>Time per pulse on the same physical field. Shorter bars mean less time. Select a row to inspect its workload.</p>
<nav aria-label="Comparison">
<label>Run<select id="size">
<option value="2048">2,048 × 2,048</option>
<option value="1024" selected>1,024 × 1,024</option>
<option value="256">256 × 256</option>
<option value="64">64 × 64</option>
<option value="tiles">Tile sweep · 256 × 256</option>
<option value="soak">Long run · 128 × 128</option>
</select></label>
<div id="modes"><button data-mode="total">Full pulse</button><button data-mode="solve">Solver</button><button data-mode="record">History</button></div>
</nav>
<div class="key"><span><i></i>Grid</span><span><i class="adaptive"></i>Adaptive</span><small id="unit"></small></div>
<div id="plot"></div>
<section aria-live="polite">
<h2 id="caption"></h2><p id="note"></p>
<div class="line" id="counts"></div>
<p id="facts"></p>
</section>
<footer><span id="system"></span><span id="tip"></span></footer>
<script>
const data=${json(report)},follow=${json(follow)}
const names={uniform:'Uniform',point:'Moving point',band:'Diagonal band',blocks:'Broad patches',
  checker:'Checkerboard',sampled:'Random pixels',straddle:'Range miss',soak:'Mixed pulses'}
const explain={
  uniform:'Every location grows and dissolves together. One decision moves many individually named packets.',
  point:'A moving focus creates local demand. The next key can deposit material that crossed a face.',
  band:'A thin diagonal cuts across many squares. Large regions on both sides can be ruled out.',
  blocks:'Two opposite quadrants grow first. Half the surface reacts, just as in the checkerboard.',
  checker:'Half the surface grows first. Each location borders the opposite pattern, forcing individual checks.',
  sampled:'Each new binary field is materialized. The adaptive method also builds a range index for it.',
  straddle:'After one uniform growth pulse, height one lies between targets zero and two. Every later test fails.',
  soak:'Moving keys, growth, dissolution, random inputs and zero drive alternate over 256 pulses.'}
const $=id=>document.getElementById(id)
const fmt=n=>n.toLocaleString('en-US'),tile=r=>r.config.profile==='checker'?1:r.config.tile||128
let mode='total',selected='blocks'
const phase=()=>({total:'Full pulse',solve:'Solver',record:'History'})[mode]
const title=r=>$('size').value==='tiles'?tile(r)+' × '+tile(r)+' tiles':names[r.config.profile]
function detail(r){
  const c=r.config,p=r.proof,a=p.adaptive
  const diff=100*(r.adaptive.ms[mode]/r.grid.ms[mode]-1)
  $('caption').textContent=title(r)+' · '+(diff>0?'grid':'adaptive')+' faster'
  let text=explain[c.profile]
  if($('size').value==='tiles'){
    text='Each test starts with 32,768 reacting locations. Transport can change how finely later pulses must be resolved.'
    const extra=follow?.results.find(d=>d.tile===tile(r))
    if(extra) text+=' In a separate '+follow.repeats+'-pair repeat, adaptive took less time for the full pulse in '+extra.wins+' pairs.'
  }
  $('note').textContent=text
  const counts=[['Grid decisions',fmt(p.grid.decisions)],['Adaptive decisions',fmt(a.decisions)],
    ['Packets transferred',fmt(a.granted)],['Receipt data',(p.receiptBytes/2**20).toFixed(2)+' MiB']]
  $('counts').replaceChildren(...counts.map(([name,value])=>{
    const el=document.createElement('div')
    el.innerHTML='<small>'+name+'</small><strong>'+value+'</strong>'
    return el
  }))
  $('facts').textContent='Totals across '+fmt(c.steps)+' pulses. Full pulse p95 was '+r.grid.pulseP95.toFixed(2)+' ms on the grid and '+r.adaptive.pulseP95.toFixed(2)+' ms with adaptive subdivision.'
  $('tip').textContent='Matching history · '+p.tip.slice(0,12)
}
function render(){
  const v=$('size').value
  const rows=v==='tiles'?data.results.filter(r=>r.config.side===256&&['blocks','checker'].includes(r.config.profile)).sort((a,b)=>tile(a)-tile(b)):
    data.results.filter(r=>v==='soak'?r.config.profile==='soak':r.config.side===Number(v)&&!r.config.tile)
  const cap=Math.max(...rows.flatMap(r=>[r.grid.ms[mode],r.adaptive.ms[mode]]))
  const digits=cap<1?3:2
  const active=rows.find(r=>v==='tiles'?tile(r)===selected:r.config.profile===selected)||rows[0]
  $('unit').textContent=phase()+' · ms per pulse · median of '+data.repeats+' trial means'
  for(const el of $('modes').children)el.setAttribute('aria-pressed',el.dataset.mode===mode)
  $('plot').replaceChildren(...rows.map(r=>{
    const b=document.createElement('button')
    const g=r.grid.ms[mode],a=r.adaptive.ms[mode],diff=100*(a/g-1)
    const label=Math.abs(diff).toFixed(1)+'% '+(diff<0?'less':'more')+' time'
    b.className='row'
    b.setAttribute('aria-pressed',r===active)
    b.setAttribute('aria-label',title(r)+', grid '+g+' ms, adaptive '+a+' ms, adaptive uses '+label)
    b.innerHTML='<span class="name">'+title(r)+'</span><span class="bars">'+
      '<i style="width:'+100*g/cap+'%"></i><span>'+g.toFixed(digits)+'</span>'+
      '<i class="adaptive" style="width:'+100*a/cap+'%"></i><span>'+a.toFixed(digits)+'</span></span>'+
      '<span class="change">'+label+'</span>'
    b.onclick=()=>{
      selected=v==='tiles'?tile(r):r.config.profile
      for(const el of $('plot').children)el.setAttribute('aria-pressed',el===b)
      detail(r)
    }
    return b
  }))
  detail(active)
}
$('system').textContent=data.cpu+' · Node '+data.runtime+' · '+data.platform
$('size').onchange=()=>{selected=$('size').value==='tiles'?64:'blocks';render()}
for(const el of $('modes').children)el.onclick=()=>{mode=el.dataset.mode;render()}
render()
</script></body></html>`)
