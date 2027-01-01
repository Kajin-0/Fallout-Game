// Summarize only verified drafts. Supply the optional P22 parent to recheck
// the exact single-map controls. Keep both inputs and output outside Git.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {hash} from '../stop.mjs'
import {freeze} from './ward.mjs'
import {graph} from './city.mjs'

const [dir,p22]=process.argv.slice(2)
function edges(input){
  const set=new Set()
  for(const path of input.routes)
    for(let i=1;i<path.length;i++)set.add([String(path[i-1]),String(path[i])].sort().join('/'))
  return set
}
for(const place of Object.keys(freeze.places)){
  if(p22){
    const file=join(p22,String(freeze.seeds[0]),place,'project.json')
    assert.equal(hash(readFileSync(file,'utf8')),freeze.places[place],'P22 primary drift')
  }
  const runs=freeze.seeds.map(seed=>{
    const read=k=>JSON.parse(readFileSync(join(dir,String(seed),place,k+'.json')))
    const {g,reports}=read('receipt'),root=read('project')
    assert.deepEqual(g,graph(place,seed))
    return root.maps.map((m,i)=>{
      const report=reports[i],r=g.wards[i]
      assert.equal(m.id,r.id)
      assert.deepEqual(r.parcels.map(p=>p.type),report.doors.map(d=>d.type))
      return {id:m.id,edges:edges(m.landscapeInput),lots:r.parcels,
        rooms:report.doors.reduce((n,d)=>n+d.joins.length,0),public:report.public}
    })
  })
  for(const [i,a] of runs[0].entries()){
    const b=runs[1][i],union=new Set([...a.edges,...b.edges]).size
    const common=[...a.edges].filter(e=>b.edges.has(e)).length
    const moved=a.lots.filter((l,j)=>String(l.origin)!==String(b.lots[j].origin)).length
    assert.equal(a.id,b.id)
    console.log(JSON.stringify({place,id:a.id,seeds:freeze.seeds,
      links:[a.edges.size,b.edges.size],common,union,turnover:1-common/union,
      moved,total:a.lots.length,rooms:[a.rooms,b.rooms],public:[a.public,b.public]}))
  }
}
