// Independent, always-fine control. Four explicit packet histories, updated
// forward. No parent nodes, predecessor links, bit sets or aggregate solver.
import assert from 'node:assert/strict'

export function permanentGrid() {
  return ['A','B','C','D'].map(site=>({
    site,solid:0,broth:1,area:1,volume:1,latest_encounter_event:null,
    material_origin_event:null,last_material_edit:0,surface_to_substrate:[0],
    packet:{id:site+'.1',phase:'broth',origin:0,path:[{event:0,kind:'initial_broth'}]},
    surface:'never_grown',status:'known_absence',encounters:[],
  }))
}

export function expose(cells,step,{kind,sites}) {
  if (kind==='split' || kind==='merge') return 0
  let evaluations=0
  for (const c of cells) {
    if (!sites.includes(c.site)) continue
    evaluations++
    c.latest_encounter_event=step
    const grow=kind==='growth'
    const fit=c.packet.phase===(grow?'broth':'solid')
    c.encounters.unshift({step,kind,key_fit:fit,reason:fit?'permitted':'stock_exhausted',
      delta:fit ? (grow?1:-1) : 0})
    if (!fit) continue
    c.solid=grow?1:0
    c.broth=grow?0:1
    c.material_origin_event=grow?step:null
    c.surface=grow ? (c.last_material_edit?'regrown':'first_growth') : 'erased'
    c.status=grow?'present':'known_absence'
    c.last_material_edit=step
    c.surface_to_substrate.unshift(step)
    c.packet.phase=grow?'solid':'broth'
    c.packet.origin=step
    c.packet.path.push({event:step,kind})
  }
  return evaluations
}

export function compare(cells,state,queries) {
  cells.forEach(({area,volume,...expected},index)=>{
    const {route,owner,...answer}=queries[expected.site]
    assert.deepEqual(answer,expected,'history differs at '+expected.site+' step '+state.step)
    const name=state.live.P?'P':expected.site
    const n=state.live[name], scale=name==='P'?4:1
    assert.equal(owner,name+'@'+n.born)
    assert.equal(n.area,area*scale)
    assert.equal(n.volume,volume*scale)
    assert.equal(n.solid,expected.solid*scale)
    assert.equal(n.broth,expected.broth*scale)
    assert(n.packets & (1<<index))
  })
}
