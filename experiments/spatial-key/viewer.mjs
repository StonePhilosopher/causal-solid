// Generate a stand-alone explorer from the verified runs at all 16 foci.
import { grid } from '../interior-donor/fixture.mjs'
import { areas } from './plan.mjs'
import { activity, controls, specimen } from './cases.mjs'
import { experiment } from './demo.mjs'

const map=(names,fn)=>Object.fromEntries([...names].map(n=>[n,fn(n)]))

function sample(key,site) {
  const [start,end]=experiment(specimen([key])).frames
  const e=end.event,work=e.plan.work
  const state=(frame,names)=>map(names,n=>{
    const {solid,broth}=frame.field[areas[n][0]]
    return [solid,broth]
  })
  const reacted=map(Object.keys(work),n=>{
    const d=e.decisions[n]
    return [d.surface+d.dA,d.broth+d.dB]
  })
  return {
    key:map(grid,s=>{
      const {target,drive}=end.answers[s].checks[0]
      return [target,drive]
    }),
    regions:map(Object.keys(work),n=>[work[n].range.lo,work[n].range.hi]),
    fields:[state(start,['R']),reacted,state(end,e.cover)],
    changes:Object.keys(e.applications),outcome:end.answers[site].checks[0].reason,
    transfers:e.rows.filter(r=>r.granted).map(r=>r.from+' → '+r.to+' ('+r.packet_ids.join(', ')+')'),
    plan:e.plan.digest.slice(0,12),
  }
}

const runs=map(grid,s=>Object.fromEntries(Object.entries(controls(s)).map(([id,key])=>[id,sample(key,s)])))

console.log(`<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Where the key fits · Causal Solid</title>
<style>
*{box-sizing:border-box}
:root{--ink:#183638;--sea:#00665b;--rust:#9d411e;--muted:#486461;--rule:#c7d3cc;--paper:#fcfaf4;--pale:#e6ece6}
body{margin:0;background:var(--paper);color:var(--ink);font:16px/1.48 system-ui,sans-serif}
main{width:min(94%,1040px);margin:auto;padding:clamp(14px,4vw,40px) 0}
header,footer,.bar,.toolbar,.mode,.stage{display:flex;align-items:center;flex-wrap:wrap;gap:8px}
header,footer,.bar,.toolbar{justify-content:space-between}
header,footer,small,.meta,.index{font:600 12px/1.5 ui-monospace,Consolas,monospace;color:var(--muted)}
header{letter-spacing:1.6px;color:var(--sea);text-transform:uppercase}
h1,h2,p{margin:0}
h1,h2{font:400 28px/1.18 Georgia,serif;letter-spacing:-.025em}
h1{font-size:clamp(38px,6vw,55px);margin:9px 0}
.toolbar{margin:23px 0 12px;padding:13px 0;border-block:1px solid var(--rule)}
.mode{font-size:14px;font-weight:600}.stage{gap:4px}
button,select{background:var(--pale);border:0;min-height:44px;padding:0 14px;cursor:pointer;
  color:var(--ink);border-radius:6px;font:600 14px system-ui,sans-serif}
button:hover,select:hover{background:#d4e4db}
button:focus-visible,select:focus-visible{outline:3px solid #be5a26;outline-offset:2px;z-index:1}
button[aria-pressed=true]{background:var(--ink);color:white}
#rule{min-height:45px;color:var(--muted);font-size:15px}
article{display:grid;grid-template-columns:repeat(3,1fr);gap:clamp(12px,3vw,34px)}
section h2{font-size:clamp(21px,2.6vw,27px)}
.board{display:grid;grid-template:repeat(4,1fr)/repeat(4,1fr);gap:4px;aspect-ratio:1;margin:11px 0}
.cell,.leaf{border-radius:6px;min-width:0;min-height:0;display:flex;flex-direction:column;
 align-items:center;justify-content:center;gap:4px;font:600 13px ui-monospace,Consolas,monospace}
.cell{padding:0}.cell b,.leaf b{font:500 21px Georgia,serif}
.leaf{background:var(--pale)}
.hit{background:#f4d6b5;color:#82340d}
.big b{font-size:clamp(22px,2.8vw,31px)}
#physical .leaf{background:#d4eae1}
#physical .layer{background:#f5e3ca}
.count{display:flex;gap:10px}
.count b:first-child{color:var(--rust)}.count b:last-child{color:var(--sea)}
small{display:block;text-align:center}
#story{border-block:1px solid var(--rule);padding:15px 0;margin:20px 0 12px}
#story h2{font-size:clamp(22px,3vw,29px);margin-bottom:7px}
#moves{font-size:14px;color:var(--muted);margin-top:6px}
footer{font-weight:400}
@media(max-width:820px){
  main{max-width:680px}.board{gap:3px}.cell,.leaf{gap:1px;font-size:11px}
  .cell b,.leaf b{font-size:16px}.count{gap:5px}.index{font-size:11px}
  .toolbar{gap:12px}button,select{padding:0 10px}
}
@media(max-width:680px){
  article{grid-template-columns:repeat(2,1fr)}
  section:last-child{grid-column:1/-1;max-width:265px;width:100%;justify-self:center}
  header span{display:none}body{font-size:15px}#rule{font-size:14px;margin-bottom:8px}
  .toolbar{margin:12px 0;gap:8px}.stage{display:grid;width:100%;grid-template-columns:repeat(3,1fr)}
  .mode{width:100%}select{flex:1;font-size:16px;min-width:0}
  .stage button{padding:0;font-size:13px}.big b{font-size:21px}
  .bar{gap:4px}.bar h2{font-size:20px}.index{font-size:11px}
  .cell b,.leaf b{font-size:15px}.board{gap:2px}
}
</style></head><body><main>
<header>Causal Solid <span>Spatial keys · 4 × 4 plane</span></header>
<h1>Where the key fits</h1>
<p>Choose a location in the key. The middle panel shows where to split the surface before anything reacts.</p>
<div class="toolbar">
<label class="mode">Key<select id="mode">
<option value="point">Point match</option><option value="diagonal">Original diagonal</option>
<option value="quadrant">Whole quadrant</option>
<option value="uniform">Uniform match</option><option value="miss">Miss by one</option>
<option value="quiet">Drive off</option><option value="clipped">Stock limit</option>
<option value="mean">Average the key</option></select></label>
<div class="stage" role="group" aria-label="Physical state">
<button>Before</button><button>Reaction</button><button>Transport</button>
</div></div>
<p id="rule"></p>
<article>
<section><div class="bar"><h2>Incoming key</h2><span class="index" id="focus"></span></div>
<div class="board" id="key"></div><small id="scale"></small></section>
<section><div class="bar"><h2>Plan</h2><span class="index" id="nwork"></span></div>
<div class="board" id="plan"></div><small>Orange can match height 0</small></section>
<section><div class="bar"><h2>Surface</h2><span class="index" id="nlive"></span></div>
<div class="board" id="physical"></div><small>Solid · broth per location</small></section>
</article>
<div id="story" aria-live="polite"><h2 id="title"></h2><p id="description"></p><p id="moves"></p></div>
<footer><span id="digest"></span><span>Checked runs · Invented height rule · 32 packets</span></footer>
</main>
<script>
const runs=${JSON.stringify(runs)},areas=${JSON.stringify(areas)},grid='${grid}'
const activity=${JSON.stringify(activity)}
const $=id=>document.getElementById(id)
const buttons=[...document.querySelectorAll('.stage button')]
let site='K',stage=0
function draw(id,values){
  const board=$(id)
  board.replaceChildren()
  for(const [name,[a,b]] of Object.entries(values)){
    const index=grid.indexOf(areas[name][0]),side=Math.sqrt(areas[name].length)
    const el=document.createElement('div')
    el.style.gridArea=[1+Math.floor(index/4),1+index%4,'span '+side,'span '+side].join(' / ')
    el.className='leaf'+(side>1?' big':'')+(id==='plan'?(a===0?' hit':''):(a?' layer':''))
    el.innerHTML='<span>'+name+'</span>'+(id==='plan'?'<b>'+(a===b?a:a+'–'+b)+'</b>':
      '<div class="count"><b>'+a+'</b><b>'+b+'</b></div>')
    board.append(el)
  }
}
function render(){
  const mode=$('mode').value,r=runs[site][mode],n=Object.keys(r.regions).length
  const fields=r.fields[stage],count=Object.keys(fields).length
  const rule={
    point:'Target height equals squared distance from '+site+'. Only '+site+' has target zero.',
    diagonal:'Subtract each row height (9, 7, 5, 3) from each column target (3, 5, 7, 9). The four zeros mark agreement.',
    quadrant:'The quadrant containing '+site+' asks for height zero. The other three ask for height one.',
    uniform:'All 16 locations ask for height zero at drive +2.',
    miss:'Add one to every squared distance. The smallest target anywhere is one.',
    quiet:'Only '+site+' has target zero. Drive is zero everywhere.',
    clipped:'Targets are zero everywhere. Drive is +3 at '+site+' and +2 elsewhere. Each location holds two packets.',
    mean:'Replace the whole distance field with its mean, '+r.key[site][0]+'. The one exact match disappears.'
  }
  $('rule').textContent=rule[mode]
  $('scale').textContent=mode==='diagonal'?'Key − keyhole · drive +2':
    mode==='clipped'?'Signed drive':'Target height · drive '+(mode==='quiet'?'0':'+2')
  $('focus').textContent='Focus '+site
  for(const b of $('key').children){
    const s=b.dataset.site,v=r.key[s][mode==='clipped'?1:0]
    const shown=mode==='diagonal'?(activity[s]>0?'+':'')+activity[s]:v
    b.innerHTML=s+'<b>'+shown+'</b>'
    b.setAttribute('aria-pressed',s===site)
    b.setAttribute('aria-label','Focus '+s+(mode==='diagonal'?', difference '+shown:'')+
      ', target '+r.key[s][0]+', drive '+r.key[s][1])
  }
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i===stage))
  draw('plan',r.regions);draw('physical',fields)
  $('nwork').textContent=n+' region'+(n===1?'':'s')
  $('nlive').textContent=count+(stage===1?' working':' live')
  $('title').textContent=['One surface, '+n+' planned region'+(n===1?'':'s'),
    r.changes.length+' of 16 locations grew',count+' live node'+(count===1?'':'s')+' after transport'][stage]
  const reaction={permitted:'The key fits.',stock_limited:'The key fits, but stock limits growth to two.',
    drive_blocked:'The surface aligns, but the drive is off.',predicate_mismatch:'The surface misses the target.'}
  const plan=n===10?'Only NE and SW can contain a zero. Split those two quadrants.':
    n===7?'Split the root into four squares. Split only the square containing '+site+'.':
    n===4?'Split the root once. Each quadrant can be checked as a unit.':
    'One check covers all sixteen locations.'
  $('description').textContent=stage===0?plan+' No material has moved. Select Reaction to apply the key.':
    stage===1?'At '+site+' · '+reaction[r.outcome]+' Reaction uses the planned regions.':
    count===1?'The physical field is uniform. One node retains the history of all sixteen addresses.':
    'The final partition follows both phases. Equal heights alone cannot justify a merge.'
  const proof=mode==='diagonal'?'The plan uses absolute differences as targets on a flat surface. This preserves every zero.':
    mode==='point'||mode==='quiet'?'The equation rules out twelve locations with three range checks.':
    mode==='miss'?'One range check rules out all sixteen locations.':
    'Plan labels show the minimum and maximum target in each region.'
  $('moves').textContent=stage===0?proof:
    stage===1?'Growth at '+(r.changes.join(', ')||'no locations')+'. Select Transport for the final field.':
    r.transfers.join('   ·   ')||'No transfer requested.'
  $('digest').textContent='Plan digest  '+r.plan+'…'
}
for(const s of grid){
  const b=document.createElement('button')
  b.dataset.site=s;b.className='cell'
  b.onclick=()=>{site=s;render()}
  $('key').append(b)
}
buttons.forEach((b,i)=>b.onclick=()=>{stage=i;render()})
$('mode').onchange=render
render()
</script></body></html>`)
