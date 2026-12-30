// A survey of a journey, independent of the open editor page. The point
// overlays are measurements. No actor, slot or visit is spawned here.
import '../data/items.js'
import {supplies} from './content.mjs'
import * as W from './world.mjs'
import * as X from './project.mjs'
import {validateSave} from './saves.mjs'
import {regionMap} from './session.mjs'
import {artwork} from './render.mjs'
import {illuminate,activeLight} from './lighting.mjs'
import {hour} from './frontier/almanac.mjs'
import {esc,$,on,row,btn,select,value,toggle} from './forms.mjs'

const stock=[...new Set([...supplies,...Object.keys(window.SERVANTS_ITEMS)])]
const colors={party:'#faf1c3',person:'#5be2c1',danger:'#ff8467',door:'#95cfff',object:'#ffc66c'}
const gate=d=>d.locked?'locked':d.open?'open':'shut'
const point=({x,y})=>({x,y})
const legal=(m,p)=>p&&p.x>=0&&p.x<=m.width&&p.y>=0&&p.y<=m.height&&Number.isFinite(p.x+p.y)
function samples(base,scene,{field,phase,ground}){
  const {visit:v}=field,id=base.id,a=v.regions[id],records=[]
  function mark(kind,key,name,condition,at,source,detail){
    if(!legal(base,at))throw Error('Position outside '+base.title+' · '+key)
    records.push({kind,key,name,condition,at:point(at),source:source&&point(source),detail})
  }
  if(v.here===id)mark('party','arrival',phase==='field'?'Player':'Last field position',
    'Hex '+field.at.cell.join(', '),W.hex(base,...field.at.cell),null,field.at)
  const local=p=>p?.zoneId==='mapper-'+id
  const c=ground.companion
  if(local(c))mark('party','companion','Companion',c.id+' · '+c.hp+' HP',c,null,
    {id:c.id,weapon:c.weapon,armor:c.armor,order:c.order})
  for(const p of base.actors||[]){
    const t=a.actors[p.id]
    if(!t)continue
    const state=t.dead?'dead':t.hostile?'hostile':t.prone?'prone':t.hp+' HP'
    const memo=a.memory[p.id]
    mark(t.dead||t.hostile?'danger':'person',p.id,p.name,state+(memo?' · '+memo:''),
      t,p,{role:p.role,conversation:memo,stock:field.shops?.[p.id],...t})
  }
  for(const o of base.objects){
    const k=o.id,e=scene.ids.get(k)
    if(o.door){
      const now=e.o.door
      mark('door',k,o.label||k,gate(o.door)===gate(now)?gate(now):gate(o.door)+' → '+gate(now),o,o,
        {original:gate(o.door),open:now.open,locked:!!now.locked})
    }else if(o.container||a.fixtures?.[k]||a.unlocked[k]||a.disarmed[k]){
      const h=a.containers[k]
      const contents=h?.opened?(h.caps||[...Object.values(h.tokens),...Object.values(h.bag)].some(Boolean)?
        'opened':'emptied'):o.container?'sealed':''
      mark('object',k,o.label||k,[contents,a.unlocked[k]&&'unlocked',a.disarmed[k]&&'disarmed',
        a.fixtures?.[k]&&'changed'].filter(Boolean).join(' · '),e.o,o,{contents:h,from:o.proto,to:e.o.proto})
    }
  }
  for(const group of ['drops','traps']){
    const items=ground[group]||[]
    X.ensure(Array.isArray(items)&&items.length<=2000,'Invalid ground record')
    items.forEach((p,i)=>{
      if(!local(p))return
      X.ensure(stock.includes(p.id),'Unknown ground item')
      mark(p.armed?'danger':'object',group+'-'+i,window.SERVANTS_ITEMS[p.id]?.name||p.id,
        group==='drops'?'Dropped × '+p.qty:p.armed?'Armed':'Disarmed',p,null,p)
    })
  }
  return records
}

export async function visitDesk(info,tools){
  const {api,shelf,board,split,rows,pre,label,pick,jump,problem}=tools
  const {root,kit}=api.state(),{field}=info
  validateSave(field,root,kit.reg,{campaign:true,stock})
  const v=field.visit,places=Object.keys(v.regions).map(id=>[id,X.page(root,id).title])
  board.innerHTML=split(
    row(select('visitMap','Recorded map',places,v.here),btn('bookReturn','Back to records'))+
    '<small id="surveyTime"></small>'+pick('visitFilter','Name, ID or condition')+
    '<div class="scroll" id="surveyRows"></div>',
    row(select('visitMode','Compare',[['visit','Saved state'],['design','Authored layout']]),
      toggle('visitRoof','Cutaway',true),toggle('visitPins','Pins',true),btn('visitZoom','Zoom to pin'))+
    '<div id="surveyView"><canvas id="visitMapImage" width="1040" height="626" aria-label="Saved positions"></canvas></div>'+
    '<small id="sampleKey">Circles show people. Squares mark doors and objects. Select a pin or row.</small>'+
    '<div id="surveyFocus"></div>')
  const c=$('visitMapImage'),g=c.getContext('2d'),host=$('surveyRows')
  let pins=[],selected=null,zoom=false,points=[],view,base,generation=0,focus
  const alive=token=>c.isConnected&&token===generation&&info===shelf.info
  function present(){
    if(!view)return
    const full=value('visitMode')==='visit'
    const {scene,display}=view
    const at=p=>full?p.at:p.source
    const centre=selected&&(at(selected)||selected.at)
    const scale=zoom?2:Math.min(c.width/base.width,c.height/base.height)
    const dx=zoom?W.clamp(c.width/2-(centre?.x??base.width/2)*scale,c.width-base.width*scale,0):(c.width-base.width*scale)/2
    const dy=zoom?W.clamp(c.height/2-(centre?.y??base.height/2)*scale,c.height-base.height*scale,0):(c.height-base.height*scale)/2
    g.fillStyle='#0c1113'
    g.fillRect(0,0,c.width,c.height)
    g.save()
    try{
      g.setTransform(scale,0,0,scale,dx,dy)
      const flags=full?v.flags:{}
      display.draw(g,$('visitRoof').checked,null,flags)
      if(activeLight(scene))illuminate(g,scene,display.reveal,info.minute,flags)
    }finally{g.restore()}
    points=[]
    for(const p of pins){
      const q=at(p)
      if(q&&$('visitPins').checked)points.push({x:dx+scale*q.x,y:dy+scale*q.y,p})
    }
    for(const {x,y,p} of points.slice().sort((a,b)=>+(a.p===selected)-+(b.p===selected))){
      const r=p===selected?13:8
      g.beginPath()
      if(p.kind==='door'||p.kind==='object')g.rect(x-r,y-r,r*2,r*2)
      else g.arc(x,y,r,0,Math.PI*2)
      g.fillStyle=colors[p.kind];g.fill()
      g.lineWidth=3;g.strokeStyle='#121a1b';g.stroke()
      if(p===selected){
        g.beginPath();g.arc(x,y,24,0,Math.PI*2)
        g.strokeStyle='#161d1f';g.lineWidth=8;g.stroke()
        g.strokeStyle='#fff';g.lineWidth=4;g.stroke()
      }
    }
    if(selected){
      const {key,name,condition,kind,source}=selected
      const loc=at(selected)
      const where=loc?Math.round(loc.x)+', '+Math.round(loc.y):'No original position'
      const diff=source&&(source.x!==selected.at.x||source.y!==selected.at.y)
      const delta=diff?' · moved '+Math.round(Math.hypot(source.x-selected.at.x,source.y-selected.at.y))+' px from source':''
      $('surveyFocus').innerHTML=row('<strong style="color:'+colors[kind]+'">'+esc(name)+'</strong>',root.maps.some(m=>m.id===base.id)?btn('visitJump',source?'Inspect source':'Open here'):'<small>Survey sector</small>')+
        '<code>'+esc(where)+' · '+esc(key)+'</code>'+
        '<div>'+esc('Saved · '+condition+delta)+'</div>'+pre(selected.detail)
      on('visitJump',()=>jump({map:base.id,id:source?key:null,point:selected.at}))
    }
  }
  function choose(p){
    selected=p
    if(!p)$('surveyFocus').textContent='No record matches.'
    present()
  }
  function list(){
    const t=value('visitFilter').toLowerCase()
    const found=pins.filter(p=>[p.kind,p.name,p.key,p.condition].join(' ').toLowerCase().includes(t))
    rows(found,host,choose,p=>'<span><i style="color:'+colors[p.kind]+'">●</i> '+esc(p.name)+'<small>'+
      esc(p.key+' · '+p.condition)+'</small></span>')
    focus=p=>{
      if(!found.includes(p)){$('visitFilter').value='';list();return focus(p)}
      const i=found.indexOf(p)
      if(i>=75){
        // Keep an arbitrary number of drops selectable even when a
        // short ID also matches a full page of other records.
        $('visitFilter').value=p.key
        list()
        choose(p)
        return
      }
      const b=host.querySelector('[data-index="'+i+'"]')
      b?.click()
      b?.scrollIntoView({block:'nearest'})
    }
  }
  async function load(){
    const token=++generation
    const id=value('visitMap'),full=value('visitMode')==='visit',same=base?.id===id
    const previous=same?selected?.key:null
    pins=points=[]
    view=null
    g.clearRect(0,0,c.width,c.height)
    host.innerHTML=''
    $('surveyFocus').textContent='Reading the local kit…'
    try{
      base=X.page(root,id)
      const area=v.regions[id]
      $('surveyTime').textContent=area.visits+' visit'+(area.visits===1?'':'s')+
        ' · last active '+hour(area.lastActive??info.minute)+' · campaign light '+hour(info.minute)
      const restored=regionMap(root,v,id)
      const ids=X.manifest(base,kit.reg).pieces
      try{
        await kit.prepare(ids)
        if(!alive(token))return
        const saved=W.compilePlay(restored,kit.reg)
        const scene=full?saved:W.compilePlay(base,kit.reg)
        pins=samples(base,saved,info)
        // Retain only this survey's references across LRU pruning. The
        // editor's selected page and tool remain pinned independently.
        const art=new Map(ids.map(k=>[k,kit.art.get(k)]))
        view={scene,display:artwork(scene,art)}
        if(!same){$('visitFilter').value='';zoom=false;$('visitZoom').textContent='Zoom to pin'}
        list()
        const keep=pins.find(p=>p.key===previous)
        if(keep)focus(keep)
      }finally{kit.prune()}
    }catch(e){if(alive(token))$('surveyFocus').innerHTML=problem(e)}
  }
  c.onclick=e=>{
    const b=c.getBoundingClientRect(),x=(e.clientX-b.x)*c.width/b.width,y=(e.clientY-b.y)*c.height/b.height
    const dist=p=>Math.hypot(p.x-x,p.y-y)
    const hit=points.filter(p=>dist(p)<24).sort((a,b)=>dist(a)-dist(b))[0]
    if(hit)focus(hit.p)
  }
  on('bookReturn',()=>tools.panel('book'))
  on('visitZoom',()=>{zoom=!zoom;$('visitZoom').textContent=zoom?'Fit map':'Zoom to pin';present()})
  $('visitRoof').onchange=$('visitPins').onchange=present
  $('visitMap').onchange=$('visitMode').onchange=load
  $('visitFilter').oninput=list
  await load()
}
