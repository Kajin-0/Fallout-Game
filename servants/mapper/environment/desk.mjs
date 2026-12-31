// Loaded only in the local references desk. Preview once per gesture,
// never in the viewport's drawing callback or in the player.
import * as W from '../world.mjs'
import {layerView,lockedChange} from '../drafting.mjs'
import {artwork,loadKit,path} from '../render.mjs'
import {manifest} from '../project.mjs'
import {$,btn,on,num,row,select} from '../forms.mjs'
import {sourceLevel} from '../survey/load.mjs'
import {groups} from './library.mjs'
import {detached} from './plan.mjs'
import {examples} from './layouts.mjs'
import {compiler,sources} from './compose.mjs'
import {preview,density,profileOf} from './brushes.mjs'
import {polygon,line} from './strokes.mjs'

const titles={terrain:'Terrain',cluster:'Cluster',fill:'Fill',path:'Path',transition:'Transition',region:'Region'}
const hint=tool=>polygon(tool)?'Click 3+ corners':line(tool)?'Click a start and turns':'Click or drag a stroke'
const actions=[['lock','Lock'],['unlock','Unlock'],['clear','Clear generated'],['regenerate','Regenerate']]
const materials=[['rough','Broken soil'],['packed','Packed earth'],['mixed','Mixed patches']]
const profiles=Object.entries(examples).map(([k,d])=>[k,d.label])
const pick=(m,p,poly)=>poly?W.unproject(m,p).map(Math.round):W.tileAt(m,p)
const project=(m,[u,v],poly)=>W.project(m,poly?u:u+.5,poly?v:v+.5)
const top=counts=>Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([k,n])=>n+' '+k).join(' · ')
function summary(r){
  const {stats:s,mask}=r
  const numbers=[[s.tiles,'tiles'],[s.groups,'groups added'],[s.removed,'removed'],[s.retained,'kept'],[s.locks,'locks changed']]
  const result=numbers.filter(([n])=>n).map(([n,k])=>n+' '+k).join(' · ')
  return [r.ok?result:'No change',mask.size+' selected',top(s.skipped),top(s.veto)&&'Vetoes '+top(s.veto)].filter(Boolean).join(' · ')
}
function outline(g,z,map,keys,changed){
  const sides=[[0,-1],[1,0],[0,1],[-1,0]]
  g.lineWidth=1.5/z
  for(const k of keys){
    const [u,v]=k.split(',').map(Number),a=W.diamond(map,u,v)
    if(changed&&!changed.has(k)){
      path(g,a);g.fillStyle='#d2825b30';g.fill()
    }
    g.beginPath()
    for(const [i,[x,y]] of sides.entries()){
      if(keys.has([u+x,v+y].join()))continue
      const b=a[(i+1)%4]
      g.moveTo(a[i].x,a[i].y);g.lineTo(b.x,b.y)
    }
    g.stroke()
  }
}
// Compare an unbound original at the exact current camera transform.
// A custom draft uses the spawn as the reference centre.
async function compare(doc,profile){
  const d=examples[profile]
  const [src,kit]=await Promise.all([sourceLevel({source:d.source,level:0}),
    loadKit({lazy:true,survey:true,original:true})])
  const origin=W.project(src,...d.center)
  const target=doc.id==='plain-'+profile?W.project(doc,...d.center):W.hex(doc,...doc.spawn)
  const shift={x:target.x-origin.x,y:target.y-origin.y}
  const close=p=>Math.abs(p.x-origin.x)<5000&&Math.abs(p.y-origin.y)<3200
  const map={...src,objects:src.objects.filter(close),terrain:Object.fromEntries(
    Object.entries(src.terrain).filter(([k])=>close(W.project(src,...k.split(',').map(Number)))))}
  const ids=[...new Set([...Object.values(map.terrain),...map.objects.map(o=>o.proto)])]
  kit.retain(ids,'compare')
  await kit.prepare(ids)
  const visual=artwork(W.compilePlay(map,kit.reg),kit.art)
  return {draw(g,cut){
    g.save()
    g.translate(shift.x,shift.y)
    visual.draw(g,cut)
    g.restore()
  }}
}
export function start(api,begin,tool){
  const {state,render,toast,selectMode}=api
  const {root,doc,ui,kit,canvas,view}=state()
  if(!detached(doc)||root.m01||root.survey||root.edition){
    toast('Choose Landscape and open a bare outdoor draft first.',true)
    return
  }
  const has=Object.hasOwn(examples,profileOf(doc))
  const cfg={tool,profile:has?profileOf(doc):'road',size:tool==='cluster'?4:3,
    density:50,group:'grass-tongue',seed:doc.landscape?.seed??24,material:'rough',action:'lock'}
  const poly=polygon(tool),multi=poly||line(tool)
  let points=[],pending=0,result,visual,revision=doc,warning='',heat,hot=false,original,source=false,drag
  const sites={},live=()=>ui.job===job&&ui.mode==='construct'
  const job={type:'environment',tool,hint:hint(tool)+' · Enter applies · Esc cancels',mount,display,overlay,key,click,
    dispose(){pending++;drag?.abort();kit.retain([],'stroke')}}
  function reset(){
    pending++
    result=visual=heat=null
    warning=''
    kit.retain([],'stroke')
  }
  function paintResult(){
    if(!live()||!$('envApply'))return
    if(hot&&!heat)heat=density(result?.map||revision)
    const {hidden,locks}=state()
    const blocked=result?.ok&&lockedChange(revision,result.map,kit.reg,new Set([...hidden,...locks]))
    $('envApply').disabled=!!(source||blocked||drag||!result?.ok)
    $('envBack').disabled=!points.length||source
    $('envOriginal').setAttribute('aria-pressed',source)
    $('envHeat').setAttribute('aria-pressed',hot)
    $('envResult').textContent=source?(original?'Original · '+examples[cfg.profile].source.toUpperCase()+' / 0 · read only':'Loading original…'):
      blocked?'Show and unlock the affected layers first.':warning||(result?summary(result):hint(tool)+' · '+points.length+' points')
    $('envLegend').hidden=!hot||source
    render()
  }
  function mount(){
    if(revision!==state().doc){
      reset();points=[];revision=state().doc;original=null;source=false
      if(!detached(revision)){queueMicrotask(()=>{if(live())selectMode('select')});return}
    }
    if(visual)visual=artwork(layerView(result.scene,state().hidden),kit.art)
    const region=tool==='region',cluster=tool==='cluster'
    $('envControls').innerHTML=(region?select('envAction','Selection',actions,cfg.action):
      cluster?select('envGroup','Composition · required support',groups.map(d=>[d.id,d.name+' · '+d.surface]),cfg.group):
      tool==='path'?'<p>Packed track · broken shoulders</p>':
      select('envSoil',tool==='transition'?'Positive side · U/V':'Exposed soil',tool==='transition'?materials.slice(0,2):materials,cfg.material))+
      (tool==='transition'?'<p>Reverse the stroke to swap sides.</p>':'')+
      (region&&cfg.action==='regenerate'||!has?select('envProfile','Landscape / reference',profiles,cfg.profile):'')+
      (region&&cfg.action!=='regenerate'?'':row(poly?'':num('envSize','Radius',cfg.size,1,10),
        cluster?num('envDensity','Density %',cfg.density,1,100):'',num('envSeed','Seed',cfg.seed,0,4294967295)))+
      row(btn('envHeat','Density'),btn('envOriginal','Original'),btn('envBack','Step back'))+
      '<p id="envLegend">Within 2 hexes · mint 1–2 · gold 3–5 · red 6+</p>'+
      '<p id="envResult" role="status"></p>'+row(btn('envApply','Apply','affirm'),btn('envCancel','Cancel'))
    for(const [id,field] of Object.entries({envGroup:'group',envAction:'action',envProfile:'profile',envSize:'size',
      envDensity:'density',envSeed:'seed',envSoil:'material'})){
      const el=$(id)
      if(!el)continue
      el.oninput=()=>{
        cfg[field]=el.type==='number'?el.valueAsNumber:el.value
        if(field==='profile'){source=false;original=null}
        reset()
        if(field==='action')mount()
        schedule()
      }
      if(el.tagName==='SELECT')el.onchange=()=>canvas.focus()
    }
    on('envApply',apply)
    on('envCancel',cancel)
    on('envBack',back)
    on('envHeat',toggle)
    on('envOriginal',reference)
    paintResult()
  }
  async function reference(){
    source=!source
    paintResult()
    if(!source||original)return
    const before=revision,profile=cfg.profile
    try{
      const image=await compare(before,profile)
      if(live()&&profile===cfg.profile&&revision===before)original=image
    }catch(e){source=false;if(live())toast(e.message,true)}
    paintResult()
  }
  function cancel(){selectMode('select');canvas.focus()}
  function back(){if(!source&&!drag){points.pop();schedule()}}
  function toggle(){hot=!hot;source=false;paintResult()}
  function key(k,e){
    const fn={enter:apply,escape:cancel,backspace:back,d:toggle,o:reference}[k]
    if(typeof fn!=='function')return false
    e.preventDefault();fn();return true
  }
  function apply(){
    if(!live()||$('envApply').disabled||state().doc!==revision)return
    const {map}=result
    const region=tool==='region'&&points
    if(api.edit(m=>Object.assign(m,map),[])){
      if(region){points=region;warning='Applied · change action or seed to reuse the outline';paintResult()}
      canvas.focus()
      toast(titles[tool]+' applied · Ctrl Z to undo')
    }
  }
  function schedule(){
    reset()
    if(points.length<(poly?3:multi?2:1)){paintResult();return}
    warning='Checking supports and clearance…'
    paintResult()
    const token=pending
    setTimeout(()=>{if(live()&&token===pending)build(token)},65)
  }
  async function build(token){
    const valid=()=>live()&&pending===token&&revision===state().doc
    const {reg}=kit
    try{
      const required=tool==='cluster'?[groups.find(d=>d.id===cfg.group).site]:
        tool==='region'&&cfg.action==='regenerate'?sources:[]
      await Promise.all(required.filter(s=>!sites[s]).map(async source=>{sites[source]=await sourceLevel({source,level:0})}))
      if(!valid())return
      const r=preview(revision,reg,compiler(reg,sites),{...cfg,points})
      if(r.ok&&r.scene){
        const ids=manifest(r.map,reg).pieces
        kit.retain(ids,'stroke')
        await kit.prepare(ids)
        if(!valid())return
        visual=artwork(layerView(r.scene,state().hidden),kit.art)
      }
      heat=null
      result=r
      warning=''
    }catch(e){if(valid())warning=e.message}
    if(valid())paintResult()
  }
  function click(mouse,e){
    if(source||drag||e.button!==0)return
    const pt=pick(revision,mouse,poly)
    if(!multi)points=[]
    if(points.length>=256)return toast('Finish this stroke first.')
    if(String(points.at(-1))!==String(pt))points.push(pt)
    if(multi){schedule();return}
    reset()
    drag=new AbortController()
    const {signal}=drag
    canvas.setPointerCapture(e.pointerId)
    canvas.addEventListener('pointermove',event=>{
      if(e.pointerId!==event.pointerId)return
      const pos=pick(revision,W.ground(view.cam,view.local(event)),false)
      if(points.length<256&&String(points.at(-1))!==String(pos))points.push(pos)
      render()
    },{signal})
    const end=event=>{
      if(e.pointerId!==event.pointerId)return
      drag.abort();drag=null
      if(event.type!=='pointerup')points=[]
      schedule()
    }
    for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,end,{signal})
    paintResult()
  }
  function display(opts,mouse){
    if(source&&original){
      opts.visual={draw(){}};opts.debug=false;opts.trace=null
      opts.overlay=(g,z)=>{g.fillStyle='#171d1b';g.fillRect(0,0,revision.width,revision.height);original.draw(g,opts.cut);badge(g,z)}
      return true
    }
    if(visual){opts.scene=result.scene;opts.visual=visual}
    return false
  }
  function badge(g,z){
    const title=source?(original?'ORIGINAL  /  '+examples[cfg.profile].source.toUpperCase()+' · 0':'Loading original…'):
      (result?.ok?'PREVIEW':'DRAFT')+'  /  '+titles[tool]+(tool==='region'?' · '+cfg.action:'')
    const text=title+'  /  '+Math.round(100*z)+'%'
    g.save();g.translate((12-view.cam.x)/z,(canvas.clientHeight-44-view.cam.y)/z);g.scale(1/z,1/z)
    g.font='bold 13px system-ui';g.fillStyle='#0d1919ef';g.fillRect(0,0,g.measureText(text).width+24,30)
    g.fillStyle=source?'#ffdc8c':'#abf4d9';g.textAlign='left';g.fillText(text,12,20);g.restore()
  }
  function overlay(g,z,mouse){
    if(!live())return
    g.save()
    const map=result?.map||revision
    if(hot&&heat){
      for(const c of heat.values()){
        g.beginPath();g.arc(c.x,c.y,22,0,Math.PI*2)
        g.fillStyle=c.count>=6?'#fc684fbf':c.count>=3?'#ffd465ae':'#7be8b597';g.fill()
      }
    }
    const locks=new Set(map.landscapeInput?.brushLocks)
    if(locks.size){
      g.strokeStyle='#8cc7ff'
      outline(g,z,map,locks)
    }
    if(result){
      g.strokeStyle=result.ok?'#b6ffda':'#ff946d'
      outline(g,z,map,result.mask,result.changed)
    }
    const hover=mouse&&pick(map,mouse,poly)
    if(hover&&!multi&&Number.isInteger(cfg.size)&&cfg.size>=1&&cfg.size<=10){
      const keys=new Set()
      for(let i=-cfg.size;i<=cfg.size;i++)for(let j=-cfg.size;j<=cfg.size;j++){
        if(Math.hypot(i,j)<=cfg.size)keys.add([hover[0]+i,hover[1]+j].join())
      }
      g.strokeStyle='#ffe69e';outline(g,z,map,keys)
    }
    const linePoints=points.map(p=>project(map,p,poly))
    g.lineWidth=2/z;g.strokeStyle='#ffdc8c';g.fillStyle='#ffdc8c'
    g.beginPath()
    for(const p of linePoints)g.lineTo(p.x,p.y)
    if(poly&&points.length>=3)g.closePath()
    g.stroke()
    if(multi&&hover&&points.length){
      const a=linePoints.at(-1),b=project(map,hover,poly)
      g.setLineDash([4/z,4/z]);g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.stroke()
    }
    if(multi)for(const p of linePoints)g.fillRect(p.x-3/z,p.y-3/z,6/z,6/z)
    badge(g,z)
    g.restore()
  }
  begin(job)
  $('studio').scrollTop=0
}
