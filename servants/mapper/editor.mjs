import {exception} from './frame-fit.mjs'
import {signedPanel,bindPanel} from './loc02/fitting-panel.mjs'
import {retainLocks} from './loc02/retention.mjs'
import {checkMove} from './loc02/working.mjs'
import {fittingNotes} from './fitting-check.mjs'
import {regional as districtSources} from './regional-shelves.mjs'
import {palettes,options as paletteOptions} from './district-palettes.mjs'
import * as W from './world.mjs'
import {identify,recommended,identity,placement} from './piece-use.mjs'
import {artwork,loadKit,pick} from './render.mjs'
import {viewport} from './viewport.mjs'
import * as D from './drafting.mjs'
import {icon} from './icons.mjs'
import * as X from './project.mjs'
import * as B from './construction.mjs'
import {archive,regional} from './regional-store.mjs'
import {materials,collection} from './frontier/districts/blocks.mjs'
import {adjustGround} from './environment/edit.mjs'
import {sections} from './survey/drafts.mjs'
import {workspace} from './studio.mjs'
import {comparison} from './survey/comparison.mjs'

const $=id=>document.getElementById(id)
const canvas=$('field')
const reference=comparison($('compare'),render,toast)
const params=new URL(location.href).searchParams
const site=params.get('survey')
const bound=params.get('edit')==='m01'
const references=params.has('references')
const prefix='servants.mapper.v1.'+(bound?'m01.':site?'inspection.'+site+'.':references?'references.':'')
const archived=r=>regional(r)||r?.survey===1
const archiveKey=r=>r?.survey===1?r.id:r?.m01===1?'m01':r?.charter===1?'f06':r?.edition===5
const categories={all:'All',terrain:'Terrain',walls:'Walls',props:'Props',roof:'Roof'}
const ui={grid:false,cut:true,debug:false,mode:'select',selected:null,brush:'oil',group:'all'}
Object.assign(ui,{selection:[],tune:false,paths:false,size:1,room:'',cutWalls:false})
const locks=new Set(), hidden=new Set(), undo=[], redo=[]
const unavailable=layer=>locks.has(layer)||hidden.has(layer)
let root,base,desk,vault
const archives=new Map()
const project=()=>X.isProject(root)
const slot=(root,key)=>(X.isProject(root)?'project.':'')+key
const savedSlot=root=>slot(root,'saved.'+root.id)
let survey,clipboard,saveWhenOpened
const samples=new Map()
const members=()=>ui.selection.map(id=>scene.ids.get(id)).filter(Boolean)
const selection=()=>ui.selection.length ? [...ui.selection] : ui.selected
function choose(value) {
  ui.selection=(Array.isArray(value)?value:[value]).filter(id=>scene.ids.has(id))
  ui.selected=ui.selection[0] || (typeof value==='string' && value.includes(',') ? value : null)
  if (ui.selection.length!==1) ui.tune=false
}
function defaults() {
  const p=brush()
  return {
    ...D.printDefaults(p),
    ...(ui.room && ['roof','walls'].includes(p.layer)?{group:ui.room}:{}),
    ...(p.layer==='walls' && ui.cutWalls?{cutaway:true}:{})
  }
}
let kit,view,source,doc,scene,visual,saved='',drag,mouse,space=false,scheduled=false,messageTimer
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const on=(id,fn)=>$(id).addEventListener('click',fn)
const inside=p=>p && p.x>=0 && p.x<doc.width && p.y>=0 && p.y<doc.height
const selected=()=>scene.ids.get(ui.selected)
const brush=()=>kit.reg.get(ui.brush)
const saveKey=()=>prefix+savedSlot(root)
// Edits install a different root. Do not reserialize every other district
// just to update the dirty flag when the selection changes.
let lastRoot,lastSnapshot,priorSections
function snapshot(){
  if(lastRoot!==root){lastSnapshot=JSON.stringify(root);lastRoot=root}
  return lastSnapshot
}
const dirty=()=>saved!==snapshot()

function toast(text,bad=false) {
  $('toast').textContent=text
  $('toast').classList.toggle('error',bad)
  $('toast').hidden=false
  clearTimeout(messageTimer)
  messageTimer=setTimeout(()=>$('toast').hidden=true,bad?5400:2400)
}

function render() {
  if (scheduled || !scene) return
  scheduled=true
  requestAnimationFrame(()=>{
    scheduled=false
    if(!visual)return
    if(desk?.builder.draw())return
    if(reference.image){
      $('trace').hidden=true
      view.render({...reference.image,selection:[],grid:ui.grid,cut:ui.cut,previewHour:ui.previewHour})
      return
    }
    const opts={scene,visual,...ui,debug:ui.debug?ui.mask:ui.mode==='spawn'}
    if (drag?.stroke) opts.stroke=drag.stroke
    if (drag?.moving) opts.ghosts=drag.moving.map(o=>W.describePlacement(o,kit.reg,doc))
    if (drag?.marquee) opts.marquee={a:drag.world,b:mouse}
    const hovering=inside(mouse) && !space && !drag?.pan
    if (hovering) {
      if (ui.mode==='paint' && kit.art.has(brush().id) && !unavailable(brush().layer)) {
        const p=brush()
        if (p.layer==='terrain') {
          opts.hoverTile={cell:W.address(doc,mouse),id:p.id}
          const cells=drag?.stroke || new Map()
          if (!drag && ui.tool!=='polygon') for (const key of D.sweep(doc,mouse,mouse,ui.size).keys()) cells.set(key,p.id)
          opts.stroke=cells
        } else {
          opts.ghosts=pointsForBrush(drag).map(point=>W.describePlacement({proto:p.id,...point,...defaults()},kit.reg,doc))
        }
      }
      if (ui.mode==='spawn') opts.spawn=W.hexAt(doc,mouse)
    }
    $('trace').hidden=!(hovering && ui.paths && scene.start)
    if (!$('trace').hidden) {
      const ray=opts.trace=D.trace(scene,survey.back,mouse)
      const length=ray.route.length
      $('trace').textContent=(length ? (length-1)+' steps' : 'No path')+'  ·  '+
        (ray.obstacle?'Sight blocked by '+ray.obstacle:'Clear sight')+
        (doc.spatial?'  ·  '+(ray.shot?'Stops at '+ray.shot.name:'Shot clear')+(ray.cover?'  ·  −'+Math.round(ray.cover*60)+' aim':''):'')
    }
    desk?.preview(opts,hovering?mouse:null,drag)
    view.render(opts)
    $('percent').textContent=Math.round(view.cam.zoom*100)+'%'
    canvas.style.cursor=drag?.pan?'grabbing':space||ui.mode==='pan'?'grab':ui.mode==='select'&&!ui.tune?'default':'crosshair'
  })
}

function selectMode(mode,selection=null) {
  if(mode!=='construct')ui.job=null
  ui.points=[]
  ui.mode=mode
  ui.tune=false
  choose(selection)
  drag=null
  if (mode==='paint' && brush().layer==='roof') ui.cut=false
  update()
}

// Local prototype labels participate in exactly the same filters as
// installed families. Keep the selected filter if it survives an undo.
let collections=''
const constructionKits=new Map()
function collectionMenu(pieces) {
  const selector=$('family'),prior=selector.value
  const families=[...new Set(pieces.map(p=>p.family).filter(Boolean))].sort()
  const shelves=[...palettes,...districtSources].map(room=>paletteOptions(room,kit.reg))
  const signature=JSON.stringify([families,...shelves.map(ids=>[...ids])])
  if(collections===signature)return
  collections=signature
  selector.replaceChildren(new Option('All collections',''))
  for(const [name,value] of [['★ Favorites','*'],['Recently used','~']])selector.add(new Option(name,value))
  constructionKits.clear()
  for(const [i,ids] of shelves.entries()){
    if(!ids.size)continue
    const {district,room,reference,tip}=palettes[i]||districtSources[i-palettes.length]
    const key='@'+district+'/'+room
    const entry=new Option(district+' · '+room,key)
    entry.title=reference+'. '+tip
    selector.add(entry)
    constructionKits.set(key,ids)
  }
  if(kit.reg.has('tied-track')){
    const group=document.createElement('optgroup')
    group.label='Building kits'
    selector.add(group)
    const all=collection(kit.reg).filter(a=>a.objects.every(o=>recommended(o.proto)))
    for(const [id,material] of Object.entries(materials)){
      const key='/'+id
      const parts=all.filter(d=>d.family===material.name)
      const ids=new Set([...Object.values(material),...parts.flatMap(d=>d.objects.map(o=>o.proto))])
      constructionKits.set(key,ids)
      group.append(new Option(material.name,key))
    }
  }
  for(const family of families)selector.add(new Option(family,family))
  for(const bank of new Set(['F01',...pieces.map(p=>p.bank).filter(Boolean)]))
    selector.add(new Option(({F01:'F01 · Original kit',F02:'F02 · Additions',F03:'F03 · Settlement'})[bank]||bank,bank))
  if([...selector.options].some(o=>o.value===prior))selector.value=prior
}
function list() {
  const all=[...kit.reg.values()]
  collectionMenu(all)
  const menu=$('family')
  menu.title=menu.selectedOptions[0]?.title||'Filter the library by district, room or collection'
  const words=$('search').value.toLowerCase().trim().split(/\s+/)
  const section=(site||bound||references)&&doc?new Set(X.manifest(doc,kit.reg).pieces):null
  const pieces=all.filter(p=>{
    if(p.id==='collector'&&!words[0]&&!menu.value)return false
    if(section&&!words[0]&&!$('family').value&&!section.has(p.id)&&p.survey)return false
    const family=$('family').value
    if (family==='*') {if(!desk.favorites.has(p.id))return false}
    else if(family==='~'){if(!desk.recent.includes(p.id))return false}
    else if(constructionKits.has(family)){if(!constructionKits.get(family).has(p.id))return false}
    else if(family && family!==p.family && family!==p.bank)return false
    const term=[p.id,p.frameFit?.frm,p.frameFit?.alias,p.label,p.layer,p.family,p.material,p.bank,p.orientation,...p.tags].join(' ').toLowerCase()
    return (ui.group==='all'||p.layer===ui.group) && words.every(w=>term.includes(w))
  })
  if(menu.value.startsWith('@')&&constructionKits.has(menu.value)){
    const order=new Map([...constructionKits.get(menu.value)].map((id,i)=>[id,i]))
    pieces.sort((a,b)=>order.get(a.id)-order.get(b.id))
  }
  if($('family').value==='~')pieces.sort((a,b)=>desk.recent.indexOf(a.id)-desk.recent.indexOf(b.id))
  $('count').textContent=pieces.length
  $('groups').innerHTML=Object.entries(categories).map(([id,title])=>
    '<button data-group="'+id+'" aria-pressed="'+(id===ui.group)+'">'+title+'</button>').join('')
  $('cards').innerHTML=pieces.map(p=>
    '<button class="'+(desk.favorites.has(p.id)?'fav':'')+'" data-proto="'+p.id+'" title="'+escape(p.legacyIssue||p.label)+' · '+escape(p.family||categories[p.layer])+' · '+escape(p.orientation||p.axis||'fixed')+'" aria-pressed="false">'+
    '<img loading="lazy" decoding="async" src="kit/'+p.thumb+'" alt="" draggable="false"><span>'+(p.legacyIssue?'⚠ ':'')+escape(p.label)+'</span></button>'
  ).join('') || '<p>No matches in this category</p>'
  $('cards').scrollTop=0
  markBrush()
}

function markBrush() {
  for (const el of $('cards').children) {
    if (el.dataset.proto) el.setAttribute('aria-pressed',ui.mode==='paint' && el.dataset.proto===ui.brush)
  }
}

function preview(p,sub) {
  return '<div class="card"><img alt="" src="kit/'+p.thumb+'"><div><strong>'+escape(p.label)+'</strong>'+
    '<small title="'+escape(sub)+'">'+escape(sub)+'</small></div></div>'
}
function check(name,label,value) {
  return '<label class="check"><input type="checkbox" data-field="'+name+'" '+(value?'checked':'')+'>'+label+'</label>'
}
function number(name,label,value,min,max) {
  return '<label>'+label+'<input type="number" min="'+min+'" max="'+max+'" step="1" value="'+value+'" data-field="'+name+'"></label>'
}
function groupTools(en) {
  const attached=members().some(e=>e.o.bundle)
  return '<div class="inline-tools">'+
    (en && ui.selection.length>1?'<button id="link">Group</button>':'')+
    (attached?'<button id="unlink">Ungroup</button>':'')+
    '<button id="copy">Copy</button><button id="makeSet">Save set</button></div>'+
    '<div class="row"><button id="duplicate">'+icon('copy')+'Duplicate</button>'+
    '<button class="danger" id="delete" title="Delete (Del)">'+icon('delete')+'Delete</button></div>'
}
function field(name,label,value) {
  return '<label>'+label+'<input data-field="'+name+'" maxlength="46" type="text" placeholder="bay" value="'+escape(value)+'"></label>'
}
function fittingHint(p,en){
  const image=kit.art.get(p.id)?.image
  const density=image&&p.pixels?image.width/p.pixels[0]:1
  const old=(density>1?'<p class="note" data-density>Registered paint · '+density+'× · fixed floor pin</p>':'')+mountHint(p)
  if(en?.course)return '<p class="note" data-fit>Joined wall · '+Math.round(en.course.height)+' rise · fixed sill</p>'+old
  if(en?.union)return '<p class="note" data-fit>Paired pump · move both parts to keep the pipe seated</p>'+old
  if(p.fitIssue)return '<p class="note" data-fit>Stale frame. Check alias and paint before use.</p>'+old
  if(p.survey)return '<p class="note" data-fit>Source frame · '+escape(p.projectArt||p.id)+' · '+p.width+' × '+p.height+
    ' survey units · '+(p.coat?'registered paint':'original')+'</p>'+old
  const c=p.calibration,r=p.frameFit
  if(p.measured){
    const a=en||W.describePlacement({proto:p.id,x:0,y:0,...D.printDefaults(p)},kit.reg,doc)
    return '<p class="note" data-fit>'+escape(p.measured.source+' · '+a.registration)+'<br>'+
      [a.rect.w,a.rect.h].map(n=>Number(n.toFixed(2))).join(' × ')+' world units</p>'+old
  }
  if(!c)return old
  const o=en?.o||{x:0,y:0,proto:p.id},e=en||W.describePlacement(o,kit.reg,doc)
  const n=x=>Number(x.toFixed(2)),pair=v=>v.map(n).join(' × ')
  const dims=[e.rect.w,e.rect.h],ref=r.native.map((v,i)=>v*(i?e.artY:e.artX))
  const reason=exception(p,o)||(o.pivot?'Edited pin':o.scaleFromFrame?'Edited scale':c.original?'Original':'Reviewed paint')
  return '<p class="note" data-fit><b>'+escape(r.frm+' · '+reason)+'</b><br>'+
    'Source '+pair(r.size)+' px · pin '+r.pin.join(', ')+'<br>Frame '+pair(ref)+' → '+pair(dims)+
    '<br>Draw ratio '+pair(dims.map((v,i)=>v/ref[i]))+' · pin '+e.pivot.map((v,i)=>n(v*dims[i])).join(', ')+
    (r.mount?'<br>Contact '+r.mount.contact.map(n).join(', ')+' · '+escape(r.mount.reason):'')+
    '<br>'+escape(r.evidence)+'</p>'+old
}
function mountHint(p){
  const info=identity[p.id],use=placement[p.id]
  if(!Array.isArray(use)||!Array.isArray(info))return ''
  const [confidence,advice,w,h]=use
  const meta=[info[2],info[1],p.orientation||'fixed',confidence,w&&w+' × '+h+' native'].filter(Boolean)
  return '<p class="note" data-placement><b>'+escape(meta.join(' · '))+'</b><br>'+escape(advice)+'</p>'
}
function inspector() {
  const en=selected(), at=ui.selected?.includes(',') && ui.selected
  let html='<div class="block">'
  if (en && ui.selection.length>1) {
    const list=members(), linked=en.o.bundle && list.every(e=>e.o.bundle===en.o.bundle)
    html+='<h3>'+ui.selection.length+' objects'+(linked?' · Group':'')+'</h3>'+
      '<p>Drag together. Shift adds or removes a selection. Ctrl picks one member.</p>'+
      '<div class="row">'+number('x','Lead X',en.o.x,-160,doc.width+160)+number('y','Lead Y',en.o.y,-72,doc.height+72)+'</div>'
    const structure=list.filter(e=>e.p.layer!=='props'||e.o.onRoof||e.o.cutaway)
    if (structure.length) {
      const groups=new Set(structure.map(e=>e.group))
      html+=field('group','Room for walls and roofs',groups.size===1?structure[0].group:'')
      const walls=structure.filter(e=>e.dx)
      if (walls.length) html+=check('cutaway','Cut away selected walls',walls.every(e=>e.o.cutaway))
    }
    html+=groupTools(en)
  } else if (en) {
    const {o,p}=en
    const [dx,dy]=o.offset||[0,0]
    const signed=o.fitting&&root.location?.version===2&&!doc.survey?.source
    html+=preview(p,o.id)+fittingHint(p,en)+'<label>Name<input data-field="label" type="text" maxlength="48" value="'+escape(o.label||p.label)+'"></label>'+
      (signed?signedPanel(scene,o.id):'<div class="row">'+number('x','Floor X',o.x,-160,doc.width+160)+number('y','Floor Y',o.y,-72,doc.height+72)+'</div>'+
      '<div class="row">'+number('dx','Art offset X',dx,-128,128)+number('dy','Art offset Y',dy,-520,128)+'</div>')
    if (p.layer==='props'&&!signed) {
      const [rx=20,ry=12]=o.foot||p.foot
      if(!p.survey&&!doc.survey)html+='<label>Scale · art and footprint<input type="number" min="0.1" max="4" step="any" data-field="scale" value="'+(o.scale??1)+'"></label>'
      html+='<details id="shape" '+(ui.tune?'open':'')+'><summary>Anchor &amp; footprint</summary>'+
        '<p>Click inside the image to move its floor pin. The art stays in place. Orange blocks movement.</p>'+
        '<div class="row">'+number('rx','Radius X',rx,1,280)+number('ry','Radius Y',ry,1,280)+'</div>'+
        '<div class="row">'+number('slope','Slope %',Math.round(en.slope*100),-100,100)+
        '<button id="resetShape">Reset</button></div></details>'
    }
    if (p.layer!=='roof'&&!o.onRoof) html+=(signed?'':check('solid','Blocks movement',en.solid))+check('sight','Blocks sight',en.flags.sight)
    if (p.layer==='props') {
      if(!o.onRoof)html+=check('container','Parts container',o.container)
      if(!signed&&!o.container&&!o.action&&!o.footprints)html+=check('onRoof','Fit to roof',o.onRoof)
      if(!signed&&!o.onRoof)html+=check('cutaway','Hide with façade',o.cutaway)
      if(!p.bakedShadow&&!p.flat)html+=check('castsShadow','Cast shadow',o.castsShadow!==false)
    }
    if (p.layer==='walls') html+=check('cutaway','Cut away on entry',o.cutaway)
    if (p.layer!=='props'||o.onRoof||o.cutaway) html+=field('group','Room group',en.group)+'<div class="inline-tools"><button id="roomSelect">Select room</button></div>'
    html+=groupTools(en)
  } else if (at && doc.terrain[at]) {
    const p=kit.reg.get(doc.terrain[at])
    html+=preview(p,'Tile  '+at)+'<p>Ground stays beneath the objects above it. Choose another terrain tile to paint.</p>'+
      '<div class="row"><button id="sample">'+icon('paint')+'Use as brush</button></div>'
  } else if (ui.mode==='paint') {
    const p=brush(), file=(p.projectArt||kit.catalog.sources[p.source].file).split('/').at(-1)
    html+=preview(p,p.legacyIssue||(p.family||categories[p.layer])+' · '+(p.orientation||'fixed'))+fittingHint(p)+'<p>'+escape(p.tags.join(' · '))+'</p>'
    if (p.layer==='terrain'||p.layer==='roof') {
      html+='<div class="inline-tools">'+[1,3,5].map(n=>'<button data-size="'+n+'" aria-pressed="'+(ui.size===n)+'">'+n+' × '+n+'</button>').join('')+'</div>'
    }
    if (p.layer==='walls'||p.layer==='roof') html+=field('room','Room group',ui.room)
    if (p.layer==='walls') html+=check('cutWalls','Cut away on entry',ui.cutWalls)
    html+='<p>'+({terrain:'Drag to paint a continuous strip.',roof:'Drag to tile a room. Press R to see below the roof.',
      walls:'Drag along the wall to repeat it. Snap to a joint or hold Alt to place freely.',
      props:'Click to place. Hold Alt for free placement. V selects a piece.'})[p.layer]+'</p>'+
      '<p class="note">'+escape(file)+'<br>'+p.pixels.join(' × ')+' px · '+p.id+'<br>Grade '+p.grade+' · '+(p.bank||'F01')+'</p>'
    if (locks.has(p.layer)) html+='<p class="bad">Unlock this layer below to paint.</p>'
  } else {
    html+='<h3>Map settings</h3><label>Map title<input type="text" data-field="title" maxlength="64" value="'+escape(doc.title)+'"></label>'+
      '<div class="line">Start hex <span class="number">'+doc.spawn.join(', ')+'</span></div>'+
      '<div class="row"><button id="changeStart">'+icon('pin')+'Set start on map</button></div></div>'+
      '<div class="block"><h3>Editing</h3><p>Pick a piece to place. Shift-click several or drag a box on open ground. Ctrl G groups them.</p>'
  }
  if(en){
    const findings=fittingNotes(doc,kit.reg,desk?.studies()).filter(f=>ui.selection.includes(f.id))
    for(const finding of findings.slice(0,3))html+='<p class="note"><b>'+escape(finding.code||(finding.physical?'Join':'Context'))+' · '+escape(finding.id)+'</b> '+escape(finding.text)+' Optional review.</p>'
  }
  if (clipboard?.length) html+='<div class="inline-tools"><button id="paste">Paste '+clipboard.length+' here</button></div>'
  $('info').innerHTML=html+'</div>'
  const controls={delete:remove,duplicate,link:()=>link(true),unlink:()=>link(false),copy:copySelection,
    paste:()=>paste(clipboard),makeSet:saveSet,changeStart:()=>selectMode('spawn'),sample:()=>activate(doc.terrain[at]),
    roomSelect:()=>selectRoom(en),resetShape:()=>edit(m=>{
      const o=m.objects.find(o=>o.id===en.o.id)
      for (const k of ['foot','pivot','slope','offset']) delete o[k]
    })}
  for (const [id,fn] of Object.entries(controls)) if ($(id)) on(id,fn)
  for (const btn of $('info').querySelectorAll('[data-size]')) btn.onclick=()=>{ui.size=Number(btn.dataset.size);update()}
  if(en?.o.fitting)bindPanel($('info'),en.o.id,change=>{
    if(edit(change))toast('Fitting checked and applied.')
  })
  const shape=$('shape')
  if (shape) shape.ontoggle=()=>{if (shape.isConnected) {ui.tune=shape.open;render()}}
}
function update() {
  const active=brush()
  $('mapTitle').textContent=doc.title
  $('dimensions').textContent=doc.width+' × '+doc.height
  document.title=doc.title+' · World Mapper'
  $('status').textContent=dirty()?'Unsaved changes':read(savedSlot(root))===saved?'Saved locally':'Original sample'
  $('status').classList.toggle('dirty',dirty())
  $('undo').disabled=!undo.length
  $('redo').disabled=!redo.length
  $('play').disabled=!(scene.start && scene.cells.length>1)
  for (const el of $('modes').children) el.setAttribute('aria-pressed',el.dataset.mode===ui.mode)
  for (const [id,k] of [['grid','grid'],['roof','cut'],['collision','debug'],['paths','paths']]) $(id).setAttribute('aria-pressed',ui[k])
  $('context').innerHTML=icon(({construct:'sets',select:'pointer',paint:'paint',spawn:'pin',pan:'hand'})[ui.mode])+
    escape(({construct:ui.job?.hint,select:'Select   ·   Shift adds   ·   Drag open ground to box-select',paint:'Place   ·   '+active.label+'   ·   Esc to finish',
      spawn:'Set start   ·   Choose an open hex',pan:'Pan   ·   Drag to move the view'})[ui.mode])
  $('snap').textContent=ui.mode==='paint'?({terrain:'Tile brush',walls:'Wall corners',roof:'Roof tiles',props:'Hex snap'})[active.layer]:'Floor plane'
  $('hint').textContent='Space + drag   Pan     ·     Wheel   Zoom     ·     F   Fit     ·     ?   Shortcuts'
  const counts={terrain:Object.keys(doc.terrain).length,walls:0,props:0,roof:0}
  for (const {p} of scene.entries) counts[p.layer]++
  if(project()){counts.people=doc.actors?.length||0;counts.exits=doc.exits?.length||0}
  if(scene.roofCells.size||['interior','exterior'].some(unavailable)){
    counts.interior=scene.groundObjects.filter(e=>D.contents(scene,e)==='interior').length
    counts.exterior=counts.props-counts.interior
  }
  const labels={...categories,people:'People',exits:'Exits',interior:'Interior props',exterior:'Exterior props'}
  $('layers').innerHTML=Object.entries(counts).map(([k,v])=>'<div class="line">'+icon(k==='people'?'pin':k==='exits'?'path':['interior','exterior'].includes(k)?'sets':k)+labels[k]+
    '<div class="spacer"></div><span class="number">'+v+'</span><button data-hide="'+k+'" title="'+(hidden.has(k)?'Show':'Hide')+'" aria-label="Toggle '+k+
    '" aria-pressed="'+hidden.has(k)+'">'+icon(hidden.has(k)?'hide':'see')+'</button><button data-lock="'+k+'" aria-label="Lock '+labels[k]+
    '" title="'+(locks.has(k)?'Unlock ':'Lock ')+labels[k]+'" aria-pressed="'+locks.has(k)+'">'+icon(locks.has(k)?'lock':'unlock')+'</button></div>').join('')
  $('warnings').textContent=survey.warnings.slice(0,4).join(' · ')+(survey.warnings.length>4?' …':'')
  $('check').classList.toggle('bad',$('play').disabled)
  $('check').innerHTML=$('play').disabled?icon('warning')+'Move the blocked start':icon('check')+scene.cells.length+' reachable hexes'
  markBrush()
  inspector()
  desk?.refresh()
  render()
}

function backup() {
  try {
    if(archived(root)){
      if(!vault)throw Error('No regional archive.')
      if(!root.survey)localStorage.setItem(prefix+'active',root.m01===1?'@m01':root.charter===1?'@f06':root.edition===5?'@f05':'@frontier')
      vault.flush('draft',snapshot(),doc.id).catch(e=>toast(e.message+' Export to keep this draft.',true))
      return
    }
    localStorage.setItem(prefix+slot(root,'draft'),snapshot())
    localStorage.setItem(prefix+'active',project()?doc.id:'')
  } catch { toast('Draft unavailable. Export JSON to keep this map.',true) }
}
function display(compiled) {
  return artwork(D.layerView(compiled,hidden),kit.art)
}
function install(next,active) {
  const registry=X.registry(base,next),map=X.page(next,active)||X.page(next)
  const compiled=W.compilePlay(map,registry)
  const ids=X.manifest(map,registry).pieces
  const ready=kit.ready(ids)
  const picture=ready?display(compiled):null
  root=next
  vault=archives.get(archiveKey(root))
  kit.reg=registry
  doc=map
  reference.reset(map.survey)
  scene=compiled
  survey=D.survey(compiled)
  visual=picture
  kit.retain(ids,'document')
  desk?.builder.leave()
  const loading=$('loading')
  loading.hidden=ready
  if(!ready){
    loading.textContent='Opening '+map.title+'…'
    kit.prepare(ids).then(()=>{
      if(scene!==compiled)return
      visual=display(compiled)
      loading.hidden=true
      kit.prune()
      render()
    }).catch(e=>{
      if(scene!==compiled)return
      loading.textContent='Missing local artwork. '+e.message+' · Open another map or reinstall the kit.'
    })
  }
}
function load(next,baseline,active) {
  locks.clear()
  hidden.clear()
  install(next,active)
  undo.length=redo.length=0
  priorSections=null
  saved=baseline
  saveWhenOpened=read(savedSlot(root))
  ui.room=''
  ui.cutWalls=false
  ui.size=1
  view.fit(doc)
  ui.cut=!doc.survey
  mouse=null
  desk?.reset(true)
  selectMode('select')
  if(desk)list()
}
function switchPage(id) {
  try {
    if(!project()||!X.page(root,id))throw Error('No destination on this project')
    install(root,id);view.fit(doc);mouse=null;ui.room='';ui.cutWalls=false
    desk.reset();selectMode('select');if(archived(root))list();backup()
  } catch(e){toast(e.message,true)}
}
// The history is project-wide. A link edits two pages and a prototype
// can move parts even if its layer is empty on the page in view.
function locked(before,after){
  const fixed=new Set([...locks,...hidden])
  if(!fixed.size)return false
  const differs=(a,b)=>JSON.stringify(a)!==JSON.stringify(b)
  const a=before.prototypes||{},b=after.prototypes||{}
  for(const id of new Set([...Object.keys(a),...Object.keys(b)])){
    const layer=base.get(id)?.layer
    const props=layer==='props'&&(fixed.has('interior')||fixed.has('exterior'))
    if((fixed.has(layer)||props)&&differs(a[id],b[id]))return true
  }
  const maps=r=>new Map(X.documents(r).map(m=>[m.id,m])),left=maps(before),right=maps(after)
  const empty={objects:[],terrain:{}}
  for(const id of new Set([...left.keys(),...right.keys()])){
    const x=left.get(id)||empty,y=right.get(id)||empty
    if(D.lockedChange(x,y,kit.reg,fixed)||
        fixed.has('people')&&differs(x.actors||[],y.actors||[])||
        fixed.has('exits')&&differs(x.exits||[],y.exits||[]))return true
  }
  return false
}
function checkpoint(){
  const meta={selected:selection(),map:doc.id}
  if(!root.m01)return {...meta,text:snapshot()}
  const record=priorSections=sections(root,priorSections)
  return {...meta,get text(){return record.text}}
}
function edit(change,select=selection(),active=doc.id) {
  try {
    const next=structuredClone(root),map=X.page(next,doc.id),prev=checkpoint()
    change(map,next)
    if(doc.spatial)B.moveFloor(doc,map,kit.reg)
    if(doc.survey&&references)adjustGround(doc,map,kit.reg)
    if(root.location?.version===2&&doc.survey&&!doc.survey.source)checkMove(scene,map,kit.reg)
    retainLocks(root,next)
    if(locked(root,next))throw Error('Show and unlock the affected layers first.')
    if(D.roofOverlap(map,kit.reg)&&!D.roofOverlap(doc,kit.reg))throw Error('Roof tiles already occupy that space.')
    const serialized=JSON.stringify(next)
    if(serialized!==snapshot()){
      X.validate(next,base)
      install(next,active)
      lastRoot=root
      lastSnapshot=serialized
      undo.push(prev)
      if(undo.length>60)undo.shift()
      redo.length=0
      backup()
      if(prev.map!==doc.id){view.fit(doc);mouse=null;desk.reset()}
    }
    choose(select);update()
    return true
  } catch(e){toast(e.message,true);update();return false}
}
// A builder transaction can cross project identities. A saved edited
// project must never become the destination of a regenerated variant.
function allowLocation(){
  return references&&!bound&&!site&&!archived(root)&&!root?.routes&&!root?.charter
}
function switchIdentity(){
  saveWhenOpened=read(savedSlot(root))
  saved=saveWhenOpened??(samples.has(root.id)?JSON.stringify(samples.get(root.id)):'')
  view.fit(doc)
  mouse=null
  ui.cut=!doc.survey
  ui.room=''
  ui.cutWalls=false
  desk.reset(true)
}
function applyLocation(next,origin,revisedMap=null){
  try{
    if(!allowLocation()||root!==origin||(!revisedMap&&dirty())||drag||!$('session').hidden)
      throw Error('Current draft changed. Save and preview again.')
    if(locks.size||hidden.size)throw Error('Show and unlock all layers first.')
    X.validate(next,base)
    if(revisedMap){
      if(root.location?.version!==2||root.id!==next.id||!X.page(next,revisedMap))
        throw Error('Project or review floor changed.')
      const prev=checkpoint()
      install(next,revisedMap)
      undo.push(prev)
      if(undo.length>60)undo.shift()
      redo.length=0
      if(prev.map!==doc.id){view.fit(doc);mouse=null}
      desk.reset()
      backup()
      selectMode('select')
      list()
      return true
    }
    const original=next.id
    // Some controls intentionally share an ID across seeds.
    let n=1
    while(read(savedSlot(next))&&read(savedSlot(next))!==JSON.stringify(next)){
      const suffix='-copy-'+(++n)
      next={...next,id:original.slice(0,56-suffix.length)+suffix}
    }
    const prev=checkpoint()
    install(next,next.entry)
    undo.push({...prev,boundary:true})
    if(undo.length>60)undo.shift()
    redo.length=0
    switchIdentity()
    backup()
    selectMode('select')
    list()
    if(next.id!==original)toast('Saved draft protected. New copy · '+next.id)
    return true
  }catch(e){toast(e.message,true);return false}
}
function history(from,to) {
  if(!from.length)return
  const item=from.at(-1),next=X.decode(item.text,base)
  if(locked(root,next))return toast('Show and unlock the affected layers first.',true)
  const prev=checkpoint()
  install(next,item.map)
  if(item.boundary)prev.boundary=true
  to.push(prev);from.pop()
  if(item.boundary)switchIdentity()
  else if(prev.map!==doc.id){view.fit(doc);mouse=null;desk.reset()}
  backup();selectMode('select',item.selected)
  if(item.boundary||project())list()
}
function activate(id) {
  desk.brush(id)
  ui.brush=id
  const paints=new Set([id])
  if(brush().course)for(const side of ['before','after']){
    let link=brush()
    while(link?.course?.[side]&&paints.size<96){
      link=kit.reg.get(link.course[side][0])
      if(!link||paints.has(link.id))break
      paints.add(link.id)
    }
  }
  kit.pin('tool',[...paints])
  kit.prepare([...paints]).then(()=>{kit.prune();render()}).catch(e=>toast(e.message,true))
  mouse=null
  selectMode('paint')
  canvas.focus()
}
function remove() {
  if (!ui.selection.length) return
  ui.mode='select'
  edit(m=>{
    m.objects=m.objects.filter(o=>!ui.selection.includes(o.id))
    for(const o of m.objects)if(o.behind)o.behind=o.behind.filter(id=>!ui.selection.includes(id))
  },null)
}
function copySelection() {
  if (!ui.selection.length) return
  clipboard=structuredClone(members().map(e=>e.o))
  toast('Copied '+clipboard.length+' · Point and press Ctrl V')
  inspector()
}
function paste(list,point=null) {
  if (!list?.length) return toast('Select and copy an object first.')
  const ids=[]
  ui.mode='select'
  ui.tune=false
  if (edit(m=>ids.push(...D.duplicate(m,kit.reg,list,point)),ids)) {
    if (members().some(e=>e.p.layer==='roof')) ui.cut=false
    update()
  }
}
function duplicate() {
  if (ui.selection.length) paste(members().map(e=>e.o))
}
function link(join) {
  if (!ui.selection.length) return
  if (join && ui.selection.length<2) return toast('Select at least two objects.')
  edit(m=>{
    const id=D.nextName(m.objects,'bundle','set-')
    for (const o of m.objects) if (ui.selection.includes(o.id)) {
      if (join) o.bundle=id
      else delete o.bundle
    }
  })
}
function selectRoom(en) {
  const group=scene.entries.filter(e=>(e.p.layer!=='props'||e.o.onRoof||e.o.cutaway) && e.group===en.group)
  if (group.some(e=>locks.has(e.p.layer))) return toast('Unlock the room layers first.')
  ui.cut=false
  selectMode('select',group.map(e=>e.o.id))
}
function readSets() {
  const raw=read('sets')
  if (raw) {
    const sets=JSON.parse(raw)
    if (!Array.isArray(sets) || sets.some(s=>typeof s?.label!=='string'||!Array.isArray(s.items))) throw Error('Invalid set data')
    return sets
  }
  return []
}
function saveSet() {
  const items=members().map(e=>e.o)
  show('Save a reusable set','<label>Set name<input type="text" id="setName" maxlength="32" placeholder="Pump and tool bench"></label>'+
    '<p>'+items.length+' objects. Keep the layout, footprints and links in this browser.</p><button id="storeSet">Save set</button>')
  $('setName').focus()
  $('setName').onkeydown=e=>{if (e.key==='Enter') $('storeSet').click()}
  on('storeSet',()=>{
    const label=$('setName').value.trim()
    if (!label) return $('setName').focus()
    try {
      const sets=readSets()
      sets.push({label,items})
      localStorage.setItem(prefix+'sets',JSON.stringify(sets))
      $('dialog').close()
      toast('Stored in Reusable sets.')
    } catch {showStorageError()}
  })
}
function showStorageError() {
  $('dialog').close()
  toast('Set library unavailable. Your current document is intact.',true)
}
function openSets() {
  let sets
  try {sets=readSets()} catch {return showStorageError()}
  show('Reusable sets',sets.map(({label,items},i)=>'<div class="row"><button data-set="'+i+'">'+icon('sets')+escape(label)+
    '<small>'+items.length+' objects</small></button><button data-remove="'+i+'" aria-label="Remove set">'+icon('delete')+
    '</button></div>').join('') || '<p>Select pieces on the map, then choose Save set. Sets are local to this browser.</p>')
  for (const el of $('body').querySelectorAll('[data-set]')) el.onclick=()=>{
    $('dialog').close()
    // Center in the visible part of this map, independent of the source document.
    paste(sets[el.dataset.set].items,W.ground(view.cam,{x:canvas.clientWidth/2,y:canvas.clientHeight/2}))
  }
  for (const el of $('body').querySelectorAll('[data-remove]')) el.onclick=()=>{
    if (!confirm('Remove this reusable set from this browser?')) return
    try {
      sets.splice(Number(el.dataset.remove),1)
      localStorage.setItem(prefix+'sets',JSON.stringify(sets))
      $('dialog').close()
      openSets()
    } catch {showStorageError()}
  }
}
function property(event) {
  const input=event.target,key=input.dataset.field
  if (!key) return
  const value=input.type==='checkbox'?input.checked:input.type==='number'?input.valueAsNumber:input.value.trim()
  if (!input.validity.valid || (input.type==='number' && !Number.isFinite(value))) {
    toast('Choose a whole number within the field limits.',true);inspector();return
  }
  if ((key==='room'||key==='group') && value && !/^[a-z][a-z0-9-]*$/.test(value)) {
    toast('Use lowercase room names with numbers or dashes.',true);inspector();return
  }
  if (key==='room'||key==='cutWalls') {ui[key]=value;render();return}
  edit(m=>{
    if (key==='title') { m.title=value;return }
    const items=m.objects.filter(obj=>ui.selection.includes(obj.id))
    const o=items.find(obj=>obj.id===ui.selected)
    if (key==='x'||key==='y') {
      const d=value-o[key]
      for (const member of items) member[key]+=d
    } else if (key==='group') {
      for (const item of items) if (kit.reg.get(item.proto).layer!=='props'||item.onRoof||item.cutaway) item.group=value||'bay'
    } else if (key==='onRoof'||key==='cutaway') {
      for(const item of items){
        if(items.length>1&&kit.reg.get(item.proto).layer!=='walls')continue
        item[key]=value
        if(value)item.group ||= scene.roofCells.get(W.address(m,item))||ui.room||'bay'
      }
      if(key==='onRoof'&&value)ui.cut=false
    } else if (key==='dx'||key==='dy') {
      if(selected().loose)D.keepFrame(o,selected())
      o.offset ||= [0,0]
      o.offset[key==='dx'?0:1]=value
    } else if (key==='rx'||key==='ry') {
      o.solid=selected().solid
      o.sight=selected().sight
      o.foot=o.foot|| (selected().p.foot.length?[...selected().p.foot]:[20,12])
      o.foot[key==='rx'?0:1]=value
      o.slope=selected().slope
    } else if (key==='slope') o.slope=value/100
    else {
      if(o.channels&&['solid','sight'].includes(key))delete o.channels[key==='solid'?'move':'sight']
      if(key==='scale')D.keepFrame(o,selected())
      o[key]=value
    }
  })
}

function pointsForBrush(action) {
  const p=brush()
  if(p.layer==='props'&&ui.scatter)return B.scatter(scene,p.id,action?.world||mouse,mouse,ui.seed,ui.scatterCount,ui.spacing)
  if (p.layer==='walls') return D.wallRun(scene,p,action?.world||mouse,mouse,mouse.free,view.cam.zoom)
  if (p.layer==='roof') return [...(action?.roof || D.sweep(doc,mouse,mouse,ui.size,W.ROOF)).values()]
  return [D.place(scene,p,mouse,mouse.free,view.cam.zoom)]
}

function beginSelect(e) {
  ui.tune=!!$('shape')?.open
  if (ui.tune && selected()?.p.layer==='props') {
    const {rect:r}=selected()
    if (mouse.x>=r.x && mouse.x<=r.x+r.w && mouse.y>=r.y && mouse.y<=r.y+r.h) {
      drag.pin=selected()
      return
    }
    ui.tune=false
  }
  const hit=pick(D.layerView(scene,new Set([...locks,...hidden])),kit.art,mouse,ui.cut)
  if (!hit) {
    drag.boxStart=e.shiftKey?[...ui.selection]:[]
    choose(e.shiftKey?ui.selection:unavailable('terrain')?null:W.address(doc,mouse))
    return
  }
  const id=hit.o.id
  const linked=hit.o.bundle && !(e.ctrlKey||e.metaKey)
  const grouping=linked?scene.entries.filter(a=>a.o.bundle===hit.o.bundle):[hit]
  if (grouping.some(a=>D.barred(scene,a,locks)||D.barred(scene,a,hidden))) {
    toast('A group member is locked. Ctrl-click to pick one piece.',true)
    return
  }
  const ids=grouping.map(a=>a.o.id)
  if (e.shiftKey) {
    const next=new Set(ui.selection)
    for (const key of ids) ui.selection.includes(id)?next.delete(key):next.add(key)
    choose([...next])
    return
  }
  if (e.ctrlKey || e.metaKey || !ui.selection.includes(id)) choose(ids)
  drag.entry=hit
}

function start(e) {
  if (!scene || drag || e.button>1) return
  canvas.focus()
  const point=view.local(e)
  mouse={...W.ground(view.cam,point),free:e.altKey||!ui.snap}
  const pan=space || e.button===1 || ui.mode==='pan'
  if (!pan && !inside(mouse)) return
  if (!pan && ui.mode==='paint' && unavailable(brush().layer)) return toast('That layer is locked.',true)
  e.preventDefault()
  if(!pan&&desk.handlePoint(mouse,e))return
  canvas.setPointerCapture(e.pointerId)
  drag={id:e.pointerId,point,world:mouse,last:mouse,cam:{...view.cam},pan}
  if (pan) return render()
  if (ui.mode==='select') {
    beginSelect(e)
    update()
  } else if (ui.mode==='paint') {
    if (brush().layer==='terrain') drag.stroke=new Map()
    if (brush().layer==='roof') drag.roof=new Map()
    move(e)
  }
  render()
}
function move(e) {
  if (!scene || drag && drag.id!==e.pointerId) return
  const point=view.local(e)
  mouse={...W.ground(view.cam,point),free:e.altKey||!ui.snap}
  if (drag) {
    const dx=point.x-drag.point.x,dy=point.y-drag.point.y
    if (drag.pan) {
      view.cam.x=drag.cam.x+dx
      view.cam.y=drag.cam.y+dy
    } else if (inside(mouse)) {
      if (drag.stroke||drag.roof) {
        const z=drag.roof?W.ROOF:0
        if(ui.tool!=='brush')(drag.roof||drag.stroke).clear()
        const floor=p=>({x:p.x,y:p.y+z})
        const sweep=ui.tool==='brush'?D.sweep(doc,drag.last,mouse,ui.size,z):
          B.area(doc,ui.tool,[floor(drag.world),floor(mouse)],ui.size)
        for (const [k,p] of sweep) {
          if (drag.roof) drag.roof.set(k,p)
          else drag.stroke.set(k,ui.brush)
        }
        drag.last=mouse
      }
      if (drag.pin) {
        try {drag.moving=[D.recenter(drag.pin,mouse)]} catch {drag.moving=null}
      } else if (Math.hypot(dx,dy)>3) {
        if (drag.boxStart) drag.marquee=true
        if (drag.entry) {
          const o=drag.entry.o
          const desired={x:o.x+mouse.x-drag.world.x,y:o.y+mouse.y-drag.world.y}
          drag.moving=D.move(scene,members(),drag.entry,desired,e.altKey,view.cam.zoom)
        }
      }
    }
  }
  const hex=W.hexAt(doc,mouse)
  $('coords').textContent='X '+Math.round(mouse.x)+'   Y '+Math.round(mouse.y)+'   ·   Hex '+hex.col+', '+hex.row+'   ·   Tile '+W.address(doc,mouse)
  render()
}
function boxSelect(action) {
  const a=action.world,b=mouse, ids=new Set(action.boxStart)
  const between=(a,n,b)=>n>=Math.min(a,b)&&n<=Math.max(a,b)
  const included=new Set()
  for (const e of scene.entries) {
    const {p,anchor,o}=e
    if (D.barred(scene,e,locks)||D.barred(scene,e,hidden)||ui.cut&&p.layer==='roof') continue
    if (!between(a.x,anchor.x,b.x)||!between(a.y,anchor.y-(p.layer==='roof'?W.heightOfRoof(doc):0),b.y)) continue
    if (o.bundle) included.add(o.bundle)
    else ids.add(o.id)
  }
  const blocked=new Set(scene.entries.filter(e=>D.barred(scene,e,locks)||D.barred(scene,e,hidden)).map(e=>e.o.bundle))
  for (const e of scene.entries) if (included.has(e.o.bundle) && !blocked.has(e.o.bundle)) ids.add(e.o.id)
  choose([...ids])
  update()
}
function finish(e) {
  if (!drag || drag.id!==e.pointerId) return
  move(e)
  const action=drag
  drag=null
  if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId)
  if (action.pan) {mouse=W.ground(view.cam,view.local(e));return render()}
  if (action.stroke) {
    edit(m=>Object.assign(m.terrain,Object.fromEntries(action.stroke)),null)
  } else if (inside(mouse)) {
    if (action.marquee) boxSelect(action)
    else if (action.moving) {
      const replacements=new Map(action.moving.map(o=>[o.id,o]))
      edit(m=>m.objects=m.objects.map(o=>replacements.get(o.id)||o))
    } else if (ui.mode==='paint') {
      const points=pointsForBrush(action)
      edit(m=>D.stamps(m,kit.reg,brush(),points,defaults()),null)
    } else if (ui.mode==='spawn') {
      const {col,row}=W.hexAt(doc,mouse)
      if (row<0 || col<0 || W.hex(doc,col,row).x>doc.width-42 || W.hex(doc,col,row).y>doc.height-36) {
        toast('Choose a hex inside the marked floor.',true)
        return
      }
      if (scene.denied.some(c=>c.row===row && c.col===col)) return toast('A solid object occupies that hex.',true)
      ui.mode='select'
      edit(m=>m.spawn=[col,row],null)
    }
  }
  render()
}

async function save() {
  try {
    const data=snapshot()
    X.validate(root,base)
    if(archived(root)){
      if(!vault)throw Error('Local archive unavailable.')
      const capture=root
      try{await vault.flush('saved',data,doc.id)}
      catch(e){toast(e.message,true);return}
      if(root===capture){
        saveWhenOpened=saved=data
        backup()
        update()
        toast('Regional project saved. Export for a file copy.')
      }
      return
    }
    const previous=localStorage.getItem(saveKey())
    if (previous && previous!==data) {
      if (previous!==saveWhenOpened && !confirm('Another tab has saved this map. Back it up and replace it?')) return
      localStorage.setItem(prefix+slot(root,'previous.'+root.id),previous)
    }
    localStorage.setItem(saveKey(),data)
    saveWhenOpened=saved=data
    backup()
    update()
    toast('Saved in this browser. Export for a file copy.')
  } catch {toast('Local save unavailable. Use Export to keep your work.',true)}
}
function download() {
  const a=document.createElement('a')
  const url=URL.createObjectURL(new Blob([X.encode(root,base)],{type:'application/json'}))
  a.href=url
  a.download=(root.m01===1?'frontier-m01':root.charter===1?'frontier-f06':root.edition===5?'frontier-f05':root.id)+'.json'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(url),5000)
}
function show(title,html) {
  if($('dialog').open)$('dialog').close()
  $('dialogTitle').textContent=title
  $('body').innerHTML=html
  $('dialog').showModal()
}
function read(key) {
  if(key==='project.saved.frontier'&&vault?.get('saved'))return vault.get('saved')
  try {return localStorage.getItem(prefix+key)} catch {return null}
}
function replace(next,baseline,active) {
  if (dirty() && !confirm('Switch maps? Your current draft will be kept in Open → Recovery.')) return
  if (dirty()) {
    if(archived(root)&&vault){
      const prior=root,stamp=snapshot()
      vault.flush('recovery',stamp,doc.id).then(()=>{
        if(root===prior&&snapshot()===stamp)applyReplacement(next,baseline,active)
      }).catch(e=>toast(e.message+' Export the project first.',true))
      return
    }
    try {localStorage.setItem(prefix+slot(root,'recovery'),snapshot())}
    catch {if (!confirm('Draft storage unavailable. Switch without a recovery copy?')) return}
  }
  applyReplacement(next,baseline,active)
}
function applyReplacement(next,baseline,active){
  $('dialog').close()
  load(next,baseline,active)
  $('toast').hidden=true
  backup()
}
function open() {
  const files=[], recovery=[]
  for(const book of archives.values())for(const {key,text,page} of book.entries()){
    if(key==='draft'&&archived(root)&&book===vault)continue
    try{
      const list=key==='saved'?files:recovery
      list.push({doc:X.decode(text,base),page,key})
    }catch{ /* Preserve unreadable archives in place. */ }
  }
  try {
    for (const k of Object.keys(localStorage).filter(k=>k.startsWith(prefix)).sort()) {
      const key=k.slice(prefix.length)
      const tail=key.replace(/^project\./,'')
      const list=tail.startsWith('saved.')?files:tail==='recovery'||tail.startsWith('previous.')||tail==='draft'&&key!==slot(root,'draft')?recovery:null
      if (!list) continue
      try {list.push({doc:X.decode(localStorage.getItem(k),base),key})} catch { /* Leave invalid slots untouched. */ }
    }
  } catch { /* Import and samples stay available when storage is disabled. */ }
  const buttons=(arr,attr)=>arr.map(({doc:m,key},i)=>'<button data-'+attr+'="'+i+'">'+icon('save')+escape(m.title)+
    '<small>'+(attr==='file'?escape(m.id):key.endsWith('draft')||key.endsWith('recovery')?'Draft':'Prior save')+'</small></button>').join('')
  show('Maps and projects','<button id="importBtn">'+icon('open')+'Import a JSON file</button>'+
    desk.samples()+'<h3>Mile Nine</h3>'+[...samples].map(([id,map],i)=>'<button id="'+(i===0?'sampleMap':id)+'">'+icon('props')+
    escape(map.title)+'<small>'+['F01','F02-A','F02-B'][i]+'</small></button>').join('')+
    '<h3>Local saves</h3>'+(buttons(files,'file') || '<p>Use Save to keep a copy in this browser.</p>')+
    (recovery.length?'<h3>Recovery</h3>'+buttons(recovery,'restore'):''))
  desk.bindSamples()
  on('importBtn',()=>{$('dialog').close();$('import').click()})
  for (const btn of $('body').querySelectorAll('[data-file]')) btn.onclick=()=>{
    const {doc:file,page}=files[Number(btn.dataset.file)]
    replace(file,JSON.stringify(file),page)
  }
  for (const btn of $('body').querySelectorAll('[data-restore]')) btn.onclick=()=>{
    const {doc:file,page}=recovery[Number(btn.dataset.restore)]
    replace(file,read(savedSlot(file))||'',page)
  }
  for (const [id,sample] of samples) on(sample===source?'sampleMap':id,()=>replace(structuredClone(sample),JSON.stringify(sample)))
}
async function importFile() {
  const file=$('import').files?.[0]
  if (!file) return
  $('import').value=''
  try {
    if (file.size>(bound?X.REGIONAL_BYTES:X.MAX_BYTES)) throw Error('File too large for this edition')
    const loaded=X.decode(await file.text(),base)
    if(!!loaded.m01!==bound&&regional(loaded))throw Error('Please open the matching regional edition first.')
    if(loaded.survey===1&&!archives.has(loaded.id))archives.set(loaded.id,await archive(loaded.id))
    replace(loaded,read(savedSlot(loaded)) || '')
  } catch(e) { toast('Cannot open this map. '+e.message,true) }
}
function create() {
  const next=W.newLocation(kit.reg)
  next.id='yard-'+Date.now().toString(36)
  replace(next,'')
}
function help() {
  const keys=[['Select and move','V'],['Place last piece','B'],['Find a piece','/'],['Free placement','Alt + drag'],
    ['Sample piece / ground','E then click / Shift click'],['Inspect / turn / focus','I / T / Z'],
    ['Finish polygon / remove vertex','Enter / Backspace'],['Cycle physical layers','F7'],
    ['Pan','Space + drag'],['Fit / actual size','F / 1'],['Set start','S'],['Grid / cutaway / collision','G / R / C'],
    ['Add or remove / single member','Shift / Ctrl click'],['Group / ungroup','Ctrl G / Shift Ctrl G'],
    ['Copy / paste at pointer','Ctrl C / Ctrl V'],['Paths and sight','P'],['Regional desk and image export','F4'],
    ['Duplicate / delete','Ctrl D / Del'],['Undo / redo','Ctrl Z / Shift Ctrl Z'],['Save in browser','Ctrl S'],
    ['Open / export file','Ctrl O / Shift Ctrl S'],['Play or return','F5']]
  if(!$('compare').hidden)keys.push(['Compare this floor with its unedited source','Hold F8'])
  show('Mapper shortcuts',keys.map(([title,combo])=>'<div class="line">'+title+'<kbd>'+combo+'</kbd></div>').join('')+
    '<p>Scroll to zoom about the pointer. F5 plays a temporary copy. In the separate game, F6 saves a journey and F7 opens its slots.</p>')
}
function toggle(k) {
  ui[k]=!ui[k]
  if (k==='cut' && ui.cut && (members().some(e=>e.p.layer==='roof')||(ui.mode==='paint'&&brush().layer==='roof'))) {
    selectMode('select')
  } else update()
}

async function play() {
  if (!$('session').hidden || $('play').disabled) return
  desk.builder.leave()
  try {
    if(!bound||dirty())backup()
    space=false
    drag=null
    mouse=null
    $('session').hidden=false
    $('starting').hidden=false
    $('playing').textContent=doc.title+'  ·  Playtest'
    const {mount}=await import('./play.mjs')
    const setup=regional(root)?(await import('./frontier/rehearsal.mjs')).rehearsal:undefined
    // One in-memory record shared only by this invocation of F5.
    const vertical=root.maps?.some(m=>m.exits?.some(e=>e.vertical))
    // Surface-only LOC02 studies need the same temporary save path as the
    // vertical studies. Never fall back to the game's quick slot for them.
    const fieldStudy=!root.charter&&!root.m01&&root.location?.version===2&&
      root.location.spec?.recipe?.startsWith('study/')&&root.maps?.every(m=>m.survey&&!m.survey.source)
    const records=vertical||fieldStudy?await import('./saves.mjs'):null
    let slot
    const studySlot=records?async(s,save)=>{
      if(!$('starting').hidden||$('session').hidden)return
      try{
        if(save){
          const text=JSON.stringify(records.snapshot(s))
          records.decodeSave(text,root,kit.reg)
          slot=text
          s.api.warn('Preview saved. Shift+F7 to resume.')
        }else if(slot){
          const restored=records.decodeSave(slot,root,kit.reg)
          $('starting').hidden=false
          s.retire()
          await launch(restored)
        }else s.api.warn('Save this preview with F6 first.')
      }catch(e){
        if(!$('starting').hidden){back();toast(e.message,true)}
        else s.api.warn(e.message)
      }
    }:undefined
    await launch()
    async function launch(restore){
      if (!$('session').hidden) await mount($('host'),structuredClone(root),kit,back,doc.id,{setup,restore,studySlot,
        change:(s,z)=>{$('playing').textContent=z.title+'  ·  Playtest'}
      })
      const frame=$('host').querySelector('iframe')
      if (frame) {
        const menu=$('gait')
        let previous=menu.value
        const change=()=>{
          if (frame.contentWindow.setPreviewGait(menu.value)) previous=menu.value
          else {menu.value=previous;toast('Change gait while standing still.')}
          frame.contentWindow.focus()
        }
        menu.onchange=change
        change()
      }
      $('starting').hidden=true
    }
  } catch(e) {back();toast('Playtest failed. '+e.message,true)}
}
function back() {
  $('gait').onchange=null
  $('host').replaceChildren()
  kit.retain([])
  $('session').hidden=true
  canvas.focus()
  render()
}
function keydown(e) {
  const k=e.key.toLowerCase()
  if ($('dialog').open || !scene) return
  if(desk.builder.key(e))return
  if(k==='f8'&&$('session').hidden&&!$('compare').hidden){
    e.preventDefault()
    if(!e.repeat&&!drag&&visual)reference.press(doc.survey)
    return
  }
  if(reference.active){
    if(k==='escape')reference.release()
    return
  }
  if (k==='f5') {
    e.preventDefault()
    if (!e.repeat) $('session').hidden?play():back()
    return
  }
  if (!$('session').hidden) return
  if (drag && k!=='escape') return
  const field=e.target.matches('input,select,textarea')
  if (field && (k==='enter'||k==='escape')) {
    if (k==='escape' && e.target.closest('#info')) inspector()
    else e.target.blur()
    canvas.focus()
    return
  }
  const ctrl=e.metaKey||e.ctrlKey
  if (field && !(ctrl && ['s','o'].includes(k))) return
  if (ctrl) {
    if (!['d','s','o','y','z','c','v','g'].includes(k)) return
    e.preventDefault()
    if (field) e.target.blur()
    if (k==='s') return e.shiftKey?download():save()
    if (k==='o') return open()
    if (k==='d') return duplicate()
    if (k==='g') return link(!e.shiftKey)
    if (k==='c') return copySelection()
    if (k==='v') return paste(clipboard,mouse)
    return k==='z'&&!e.shiftKey?history(undo,redo):history(redo,undo)
  }
  if (e.repeat) return
  if(desk.key(k,e))return
  if (k===' ') {e.preventDefault(); space=true;render();return}
  const actions={
    p:'paths',v:'clear',escape:'clear',delete:'delete',backspace:'delete',g:'grid',r:'roof',c:'collision',
    f:'fit','1':'percent','+':'in','=':'in','-':'out','?':'help'
  }
  if (Object.hasOwn(actions,k)) { e.preventDefault();$(actions[k])?.click();return }
  if (k==='/') {e.preventDefault();$('search').focus();$('search').select()}
  if (k==='h') selectMode('pan')
  if (k==='s') selectMode('spawn')
  if (k==='b') selectMode('paint')
}
function bind() {
  for (const el of document.querySelectorAll('[data-icon]')) el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon))
  for (const el of $('modes').children) el.onclick=()=>selectMode(el.dataset.mode)
  $('groups').onclick=e=>{
    const group=e.target.closest('[data-group]')?.dataset.group
    if (group) {ui.group=group;list()}
  }
  $('cards').onclick=e=>{
    const id=e.target.closest('[data-proto]')?.dataset.proto
    if (id) activate(id)
  }
  $('search').oninput=list
  $('family').onchange=()=>{list();canvas.focus()}
  $('layers').onclick=e=>{
    const eye=e.target.closest('[data-hide]')?.dataset.hide
    if(eye){
      if(hidden.has(eye))hidden.delete(eye)
      else hidden.add(eye)
      choose(null);if(visual)visual=display(scene);canvas.focus();update();return
    }
    const layer=e.target.closest('[data-lock]')?.dataset.lock
    if (!layer) return
    if (locks.has(layer)) locks.delete(layer)
    else locks.add(layer)
    if (members().some(e=>D.barred(scene,e,locks))) choose(null)
    canvas.focus()
    update()
  }
  $('info').onchange=property
  $('import').onchange=importFile
  for (const [id,fn] of Object.entries({
    sets:openSets,paths:()=>toggle('paths'),new:create,open,save,export:download,help,back,play,clear:()=>selectMode('select'),
    undo:()=>history(undo,redo),redo:()=>history(redo,undo),dismiss:()=>$('dialog').close(),
    grid:()=>toggle('grid'),roof:()=>toggle('cut'),collision:()=>toggle('debug'),
    in:()=>{view.zoom(view.cam.zoom*1.2);render()},out:()=>{view.zoom(view.cam.zoom/1.2);render()},
    percent:()=>{view.zoom(1);render()},fit:()=>{view.fit(doc);render()}
  })) on(id,fn)
  const compare=$('compare')
  compare.onpointerdown=e=>{
    if(e.button!==0||drag||!visual)return
    e.preventDefault()
    compare.setPointerCapture(e.pointerId)
    reference.press(doc.survey)
  }
  compare.onpointerup=compare.onlostpointercapture=compare.onpointercancel=reference.release
  window.addEventListener('pointerdown',e=>{
    if(reference.active&&e.target!==compare){
      e.stopPropagation()
      e.preventDefault()
      reference.release()
    }
  },true)
  canvas.onpointerdown=start
  canvas.onpointermove=move
  canvas.onpointerup=finish
  canvas.onpointerleave=()=>{mouse=null;render()}
  canvas.onpointercancel=()=>{drag=null;render()}
  canvas.oncontextmenu=e=>{e.preventDefault();selectMode('select')}
  canvas.addEventListener('wheel',e=>{
    e.preventDefault()
    if(reference.active)return
    const local=view.local(e)
    view.zoom(view.cam.zoom*Math.exp(-W.clamp(e.deltaY,-220,220)*.0018),local)
    mouse={...W.ground(view.cam,local),free:e.altKey||!ui.snap}
    render()
  },{passive:false})
  window.addEventListener('keydown',keydown)
  window.addEventListener('keyup',e=>{
    if(e.key==='F8')reference.release()
    if(e.key===' '){space=false;render()}
  })
  window.addEventListener('blur',()=>{reference.release();space=false;drag=null;mouse=null;render()})
  new ResizeObserver(()=>{view.fit(doc);render()}).observe(canvas)
}

async function init() {
  const [assets,file]=await Promise.all([loadKit({lazy:true,survey:!!site||bound||references}),fetch('./mile-nine.json')])
  kit=assets
  identify(kit.reg)
  base=kit.reg
  source=W.decode(await file.text(),kit.reg)
  view=viewport(canvas,kit.art)
  samples.set(source.id,source)
  if (kit.reg.has('pump')) {
    for (const suffix of ['a','b']) {
      const response=await fetch('./mile-nine-'+suffix+'.json')
      const map=W.decode(await response.text(),kit.reg)
      samples.set(map.id,map)
    }
  }
  let next=structuredClone(samples.get('mile-nine-b') || source)
  desk=workspace({
    state:()=>({root,base,doc,ui,kit,scene,view,canvas,mouse,hidden,locks,selection:members()}),
    allowLocation,applyLocation,edit,switchPage,render,toast,update,activate,selectMode,replace,show,list,escape,read,dirty,save,
    prior:()=>vault?.get('previous'),original:()=>saved,unlockPage:()=>undo.at(-1),display:()=>visual
  })
  if(site){
    const {readSite}=await import('./survey/load.mjs')
    const original=await readSite(site)
    vault=await archive(site)
    archives.set(site,vault)
    const file=vault.get('draft')||vault.get('saved')||original
    next=X.decode(file,base)
    const key=params.get('level')||vault.revision('draft')?.page||next.entry
    const page=X.page(next,key)||X.page(next)
    await kit.prepare([...X.manifest(page,base).pieces,ui.brush])
    load(next,vault.get('saved')||original,page.id)
    bind()
    desk.tab('project')
    $('loading').hidden=true
    return
  }
  for(const variant of bound?['m01']:[false,true,'f06'])try{archives.set(variant,await archive(variant))}
  catch{toast('Regional archive unavailable. Save to a JSON file.',true)}
  const requested=new URL(location.href).searchParams.get('edit')
  const target=bound?'@m01':['f06','f05','frontier'].includes(requested)?'@'+requested:read('active')
  const rebuild=bound?'m01':target==='@f06'?'f06':target==='@f05'
  const large=target==='@frontier'||!!rebuild
  vault=archives.get(rebuild)
  let active=large?vault?.revision('draft')?.page:read('active')
  let recovery=large?vault?.get('draft'):read(active?'project.draft':'draft')
  if(large&&!recovery&&kit.reg.has('team-ox')){
    const {project}=await import('./frontier/world.mjs')
    next=(await project(base,null,rebuild)).root
    active=bound?'citizens':rebuild==='f06'?'reno':rebuild?'fork':'meter'
  }
  if (recovery) {
    try {next=X.decode(recovery,base)}
    catch {
      try {localStorage.setItem(prefix+'unreadable.'+Date.now(),recovery)} catch {}
      toast('Unreadable draft. Open a local save or import a map.',true)
    }
  }
  const chosen=bound&&params.get('map')
  if(chosen){
    X.ensure(next.m01&&X.page(next,chosen),'This page is missing in the current project.')
    active=chosen
  }
  const baseline=read(savedSlot(next)) || (regional(next)&&!recovery?JSON.stringify(next):samples.has(next.id)?JSON.stringify(samples.get(next.id)):'')
  const map=X.page(next,active)||X.page(next)
  await kit.prepare([...X.manifest(map,base).pieces,ui.brush])
  load(next,baseline,active||undefined)
  bind()
  if(large&&regional(root))desk.tab('project')
  $('loading').hidden=true
  if (recovery && dirty()) toast('Restored your local draft.')
  if(chosen&&params.get('rehearse')==='1')await play()
}
init().catch(e=>{$('loading').textContent='Cannot start the mapper. '+e.message})
