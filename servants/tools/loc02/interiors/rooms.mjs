import assert from 'node:assert/strict'
import * as W from '../../../mapper/world.mjs'
import {pair} from '../../../mapper/environment/plan.mjs'
import {components} from '../../plan01/access.mjs'
import {outerCourse} from '../../loc01/frontage.mjs'
import {standing} from '../../loc01/fixtures.mjs'
import {lineOfWork} from '../architecture/cellar.mjs'
import {workSeats,workProof} from './staff.mjs'

const sheets=new WeakMap()
export function lookup(reg){
  if(!sheets.has(reg))sheets.set(reg,new Map([...reg.values()].filter(p=>p.survey).map(p=>[p.label,p])))
  return sheets.get(reg)
}
// Each floor sequence has witnesses for both axes beneath actual roofs.
// Continue its phase across a room. A new family starts at a wall.
const sheetsByUse={
  boards:['denbus1',['TP153','TP154','TP155','TP156'],2],
  scrub:['gecksetl',['BRN1000'],0],
  steel:['denbus1',['STLFLR01','STLFLR06'],1],
  concrete:['gecksetl',['CMT1000','CMT2000','CMT3000','CMT4000'],2]
}
const field={
  lodging:['bedding','bedroom','bunks','guest'],food:['kitchen','bar'],medicine:['triage','drugs','ward'],
  repair:['bench','assay','parts'],stock:['receiving','pantry','casks','stock','linen','freight','armory','evidence','cell'],
  trade:['lobby','counter','office','intake','dispatch','watch','reception','records']
}
const kind=role=>Object.keys(field).find(k=>field[k].includes(role))
const table=new WeakMap()
function series(name,batch,reg){
  if(!table.has(batch))table.set(batch,{})
  const cached=table.get(batch)
  if(!cached[name]){
    const [donor,labels,step]=sheetsByUse[name]
    const m=batch.site(donor),{terrain,objects}=m
    // A mounted roof can share a label with its floor. Select only a
    // terrain id actually used in this source.
    const ids=new Map(Object.values(terrain).map(k=>[reg.get(k).label,k]))
    const keys=labels.map(label=>ids.get(label))
    const addresses=objects.filter(o=>reg.get(o.proto).layer==='roof').map(o=>W.tileAt(m,o))
    for(const [i,id]of keys.entries()){
      assert(id&&reg.get(id).layer==='terrain','Unknown floor')
      for(const [x,y,offset]of [[1,0,1],[0,1,step]]){
        assert(addresses.some(([u,v])=>terrain[[u,v]]===id&&terrain[[u+x,v+y]]===keys[(i+offset)%keys.length]),
          'Unwitnessed floor phase '+name+' '+labels[i])
      }
    }
    cached[name]=(i,j)=>keys[(i+step*j)%keys.length]
  }
  return cached[name]
}
function roleFloor(use,wealth){
  if(use==='medicine')return wealth==='poor'?'concrete':'steel'
  if(use==='repair')return wealth==='prosperous'?'steel':'concrete'
  if(use==='food')return wealth==='prosperous'?'boards':'concrete'
  if(use==='lodging')return wealth==='poor'?'scrub':'boards'
  if(use==='stock')return wealth==='poor'?'scrub':'concrete'
  return wealth==='working'?'concrete':wealth==='poor'?'scrub':'boards'
}
const signs={
  saloon:['vctyctyd','BARSIGN','JCS1001',42,32],
  clinic:['vctyctyd','SIGN20','JCS3002',0,0],
  workshop:['geckjunk','MACHSIGN','JCS3002',0,0],
  warehouse:['gecksetl','MANGSIGN','JCS1000',0,0]
}
function signage(m,reg,batch,u,power){
  const test=signs[u.d.program]
  if(!test)return
  const [site,art,contact,dx,dy]=test,source=batch.site(site)
  const sample=source.objects.find(o=>reg.get(o.proto).label===art&&source.objects.some(b=>
    b.x+dx===o.x&&b.y+dy===o.y&&reg.get(b.proto).label===contact))
  assert(sample&&!sample.solid&&!sample.sight,'Missing source mount '+art)
  const entry=m.objects.find(o=>o.id===u.links[0].id)
  const row=b=>Math.abs((b.x-entry.x)/126+(b.y-entry.y)/32)<.8
  // Prefer the side pointed back at the entry, never cover an opening.
  const opening=W.describePlacement(entry,reg,m).rect
  const runs=m.objects.filter(o=>reg.get(o.proto).layer==='walls'&&row(o)).map(o=>W.describePlacement(o,reg,m).rect)
  const a=Math.min(...runs.map(r=>r.x)),b=Math.max(...runs.map(r=>r.x+r.w))
  const clear=o=>{
    if(art==='BARSIGN'&&o.x+dx<=entry.x)return false
    const {rect:r}=W.describePlacement({x:o.x+dx,y:o.y+dy,proto:sample.proto},reg,m)
    return r.x>=a-1&&r.x+r.w<=b+1&&(r.x>=opening.x+opening.w+2||r.x+r.w+2<=opening.x)
  }
  const spans=m.objects.filter(o=>reg.get(o.proto).label===contact&&row(o))
  // Both original boards sit on a two-part JCS3 bearing with exactly
  // the width and phase of a plain JCS1 pair. Reuse the entire pair.
  if(contact==='JCS3002'&&!spans.some(o=>W.hexDistance(entry,o)>2&&clear(o))){
    const find=(list,a,x,y,label)=>list.find(o=>o.x===a.x+x&&o.y===a.y+y&&reg.get(o.proto).label===label)
    const other=find(source.objects,sample,42,-32,'JCS3003')
    assert(other&&find(source.objects,sample,-84,0,'JCS1001'),'Missing paired support')
    const pair=m.objects.filter(o=>reg.get(o.proto).label==='JCS1000'&&row(o)&&W.hexDistance(entry,o)>2&&clear(o))
      .sort((a,b)=>W.hexDistance(entry,a)-W.hexDistance(entry,b))
      .find(o=>find(m.objects,o,42,-32,'JCS1001')&&find(m.objects,o,-84,0,'JCS1001'))
    if(pair){
      const right=find(m.objects,pair,42,-32,'JCS1001')
      const left=find(source.objects,sample,0,0,contact)
      for(const [a,b] of [[pair,left],[right,other]]){
        const dims=o=>{const p=reg.get(o.proto);return [p.width,p.height,p.pivot]}
        assert.deepEqual(dims(a),dims(b),'Sign backing phase')
        a.proto=b.proto
      }
      spans.push(pair)
    }
  }
  const eligible=spans.filter(o=>W.hexDistance(entry,o)>2)
  const candidates=eligible.filter(clear)
  const trim=candidates.sort((a,b)=>W.hexDistance(entry,a)-W.hexDistance(entry,b))[0]
  if(!trim)return {art,refusal:'no matching street course'}
  const o={id:'front-sign',proto:sample.proto,x:trim.x+dx,y:trim.y+dy,solid:false,sight:false,
    wallMount:{id:trim.id,dx,dy},group:trim.group,cutaway:!!trim.cutaway,
    ...(power==='grid'&&sample.lamp&&{lamp:structuredClone(sample.lamp)})}
  m.objects.push(o)
  return {id:o.id,art,contact,support:trim.id,site,dx,dy,powered:!!o.lamp}
}
function investment(m,reg,batch,u,c){
  const roles={},withdrawn=[]
  const [a,b]=u.origin
  for(const bay of u.d.bays){
    const {role}=bay,use=kind(role)
    assert(use,'Undefined operating purpose '+role)
    const floor=roleFloor(use,c.wealth),tile=series(floor,batch,reg)
    const v=u.visits.find(s=>s.role===role)
    const fitted=u.fittings.filter(f=>f.id.startsWith('unit-'+role+'-'))
    const active=[]
    for(const f of fitted){
      const o=m.objects.find(t=>t.id===f.id),label=reg.get(o.proto).label
      const spare=f.id!==v.id&&!o.action&&!o.container
      const supply=['BOXES','BARREL'].some(s=>label.startsWith(s))
      const gone=spare&&(c.occupancy==='abandoned'||(c.occupancy==='sparse'&&f!==fitted[1])||
        supply&&(c.scarcity==='empty'||(c.scarcity==='rationed'&&f!==fitted[1])))
      if(gone){
        m.objects.splice(m.objects.indexOf(o),1)
        u.fittings.splice(u.fittings.indexOf(f),1)
        withdrawn.push({id:o.id,art:label,why:supply&&c.scarcity==='empty'?'supply depleted':c.occupancy==='occupied'?'rationed':'vacated'})
      }else active.push({id:o.id,art:label})
    }
    assert(active[0]?.id===v.id)
    roles[role]={use,floor,active}
    for(const [j,row] of u.d.rows.entries())for(const [i,r] of row.entries())if(r===role)m.terrain[[a+i,b+j]]=tile(i,j)
  }
  return {roles,withdrawn}
}
export function dressRooms(built,reg,batch,c){
  const {unit:u,root,extra}=built
  const m=root.maps[0]
  const keep=workSeats(W.compilePlay(m,reg),[u],extra?[extra.main.work,extra.main.landing,extra.main.partner]:[])
  const duty=investment(m,reg,batch,u,c)
  const upkeep=c.maintenance==='derelict'?'vacant':c.maintenance
  const {windows,awning}=outerCourse(m,reg,u.d,u.origin,upkeep)
  const sign=signage(m,reg,batch,u,c.technology)
  const lamps=[],refused=[]
  const visible=extra?lineOfWork(m,reg,extra.objects.at(-1)):()=>true
  const sc=W.compilePlay(m,reg),rooms=components(sc,u.d)
  const avoid=new Set(keep.map(String))
  for(const a of u.mounts){
    const o=sc.ids.get(a.id).o
    for(const h of W.neighbors(m,W.hexAt(m,o)))avoid.add(String(pair(h)))
  }
  if(c.occupancy!=='abandoned'&&c.technology!=='unpowered'){
    const model=c.technology==='grid'?'FLAMP1':'FLAMP7'
    if(model==='FLAMP1')assert(batch.site('sfchina').objects.some(o=>o.proto==='sv-s117-244'&&o.lamp?.radius===560&&o.lamp.strength===.85))
    for(const [i,r] of rooms.entries()){
      const {role}=u.d.bays[i]
      if(i&&(c.occupancy==='sparse'||c.technology==='salvaged'||duty.roles[role].use==='stock'))continue
      let fixture
      try{
        fixture=standing(m,reg,r.cells,avoid,'room-light-'+role,u.d.seed,model,
          h=>visible({x:h.x,y:h.y,proto:lookup(reg).get(model).id}))
        const next=W.compilePlay(m,reg)
        workProof(next,[u])
        lamps.push({id:fixture.id,role,model})
      }catch(e){
        if(fixture)m.objects.splice(m.objects.indexOf(fixture),1)
        if(!/No clear lamp|Blocked staff route|Lost fitting|Locker back/.test(e.message))throw e
        refused.push({role,model,why:e.message})
      }
    }
  }
  workProof(W.compilePlay(m,reg),[u])
  u.interior={...duty,windows,awning,sign,lamps,refused}
  return built
}
