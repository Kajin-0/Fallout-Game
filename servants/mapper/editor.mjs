import * as W from './world.mjs'
import {artwork,loadKit,pick} from './render.mjs'
import {viewport} from './viewport.mjs'
import {icon} from './icons.mjs'

const $=id=>document.getElementById(id)
const canvas=$('field')
const prefix='servants.mapper.v1.'
const categories={all:'All',terrain:'Terrain',walls:'Walls',props:'Props',roof:'Roof'}
const ui={grid:false,cut:true,debug:false,mode:'select',selected:null,brush:'oil',group:'all'}
const undo=[], redo=[]
let kit,view,source,doc,scene,visual,saved='',drag,mouse,space=false,scheduled=false,messageTimer
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const on=(id,fn)=>$(id).addEventListener('click',fn)
const inside=p=>p && p.x>=0 && p.x<doc.width && p.y>=0 && p.y<doc.height
const selected=()=>scene.ids.get(ui.selected)
const brush=()=>kit.reg.get(ui.brush)
const saveKey=()=>prefix+'saved.'+doc.id
const snapshot=()=>JSON.stringify(doc)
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
    const opts={scene,visual,...ui,debug:ui.debug||ui.mode==='spawn'}
    if (drag?.stroke) opts.stroke=drag.stroke
    if (drag?.moving) opts.ghost=W.describe(drag.moving,kit.reg)
    if (inside(mouse) && !space && !drag?.pan) {
      if (ui.mode==='paint') {
        const p=brush()
        if (p.layer==='terrain') opts.hoverTile={cell:W.address(doc,mouse),id:p.id}
        else opts.ghost=W.describe({proto:p.id,...W.snap(doc,p,mouse,mouse.free)},kit.reg)
      }
      if (ui.mode==='spawn') opts.spawn=W.hexAt(doc,mouse)
    }
    view.render(opts)
    $('percent').textContent=Math.round(view.cam.zoom*100)+'%'
    canvas.style.cursor=drag?.pan?'grabbing':space||ui.mode==='pan'?'grab':ui.mode==='select'?'default':'crosshair'
  })
}

function selectMode(mode,selection=null) {
  ui.mode=mode
  ui.selected=selection
  drag=null
  if (mode==='paint' && brush().layer==='roof') ui.cut=false
  update()
}

function list() {
  const words=$('search').value.toLowerCase().trim().split(/\s+/)
  const pieces=kit.catalog.pieces.filter(p=>{
    const term=[p.id,p.label,p.layer,...p.tags].join(' ').toLowerCase()
    return (ui.group==='all'||p.layer===ui.group) && words.every(w=>term.includes(w))
  })
  $('count').textContent=pieces.length
  $('groups').innerHTML=Object.entries(categories).map(([id,title])=>
    '<button data-group="'+id+'" aria-pressed="'+(id===ui.group)+'">'+title+'</button>').join('')
  $('cards').innerHTML=pieces.map(p=>
    '<button data-proto="'+p.id+'" title="'+escape(p.label)+' · '+categories[p.layer]+'" aria-pressed="false">'+
    '<img src="kit/'+p.thumb+'" alt="" draggable="false"><span>'+escape(p.label)+'</span></button>'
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
function inspector() {
  const en=selected(), at=ui.selected?.includes(',') && ui.selected
  let html='<div class="block">'
  if (en) {
    const {o,p}=en
    const [dx,dy]=o.offset||[0,0]
    html+=preview(p,o.id)+'<label>Name<input data-field="label" type="text" maxlength="48" value="'+escape(o.label||p.label)+'"></label>'+
      '<div class="row">'+number('x','Floor X',o.x,-160,doc.width+160)+number('y','Floor Y',o.y,-72,doc.height+72)+'</div>'+
      '<div class="row">'+number('dx','Art offset X',dx,-128,128)+number('dy','Art offset Y',dy,-128,128)+'</div></div>'+
      '<div class="block"><h3>Properties</h3>'
    if (p.layer!=='roof') html+=check('solid','Blocks movement',en.solid)+check('sight','Blocks sight',en.sight)
    if (p.layer==='props') html+=check('container','Parts container',o.container)
    if (p.layer==='walls') html+=check('cutaway','Cut away on entry',o.cutaway)
    if (p.layer!=='props') html+='<label>Room group<input data-field="group" type="text" maxlength="40" value="'+escape(en.group)+'"></label>'
    html+='<div class="row"><button id="duplicate">'+icon('copy')+'Duplicate</button>'+
      '<button class="danger" id="delete" title="Delete (Del)">'+icon('delete')+'Delete</button></div>'
  } else if (at && doc.terrain[at]) {
    const p=kit.reg.get(doc.terrain[at])
    html+=preview(p,'Tile  '+at)+'<p>Ground stays beneath the objects above it. Choose another terrain tile to paint.</p>'+
      '<div class="row"><button id="sample">'+icon('paint')+'Use as brush</button></div>'
  } else if (ui.mode==='paint') {
    const p=brush(), file=kit.catalog.sources[p.source].file.split('/').at(-1)
    html+=preview(p,categories[p.layer])+'<p>'+escape(p.tags.join(' · '))+'</p>'+
      '<p>'+(p.layer==='terrain'?'Drag across the ground to paint a strip.':p.layer==='roof'?'Place above the floor. Press R to cut away the roof.':
        'Click to place. Hold Alt for free placement. Press V to move an object.')+'</p>'+
      '<p class="note">'+escape(file)+'<br>'+p.pixels.join(' × ')+' px · '+p.id+'</p>'
  } else {
    html+='<h3>Map settings</h3><label>Map title<input type="text" data-field="title" maxlength="64" value="'+escape(doc.title)+'"></label>'+
      '<div class="line"><span>Player start</span><small>Hex '+doc.spawn.join(', ')+'</small></div>'+
      '<div class="row"><button id="changeStart">'+icon('pin')+'Set start on map</button></div></div>'+
      '<div class="block"><h3>Editing</h3><p>Pick a piece from the library to place it. Select an object to inspect or drag it. The gold hex marks your start.</p>'
  }
  $('info').innerHTML=html+'</div>'
  if (en) {on('delete',remove);on('duplicate',duplicate)}
  if ($('sample')) on('sample',()=>activate(doc.terrain[at]))
  if ($('changeStart')) on('changeStart',()=>selectMode('spawn'))
}
function update() {
  const active=brush()
  $('mapTitle').textContent=doc.title
  $('dimensions').textContent=doc.width+' × '+doc.height
  document.title=doc.title+' · World Mapper'
  $('status').textContent=dirty()?'Unsaved changes':read('saved.'+doc.id)===saved?'Saved locally':'Original sample'
  $('status').classList.toggle('dirty',dirty())
  $('undo').disabled=!undo.length
  $('redo').disabled=!redo.length
  $('play').disabled=!(scene.start && scene.cells.length>1)
  for (const el of $('modes').children) el.setAttribute('aria-pressed',el.dataset.mode===ui.mode)
  for (const [id,k] of [['grid','grid'],['roof','cut'],['collision','debug']]) $(id).setAttribute('aria-pressed',ui[k])
  $('context').innerHTML=icon(({select:'pointer',paint:'paint',spawn:'pin',pan:'hand'})[ui.mode])+
    escape(({select:'Select   ·   Click to inspect or drag to move',paint:'Place   ·   '+active.label+'   ·   Esc to finish',
      spawn:'Set start   ·   Choose an open hex',pan:'Pan   ·   Drag to move the view'})[ui.mode])
  $('snap').textContent=ui.mode==='paint'?({terrain:'Tile brush',walls:'Wall corners',roof:'Roof tiles',props:'Hex snap'})[active.layer]:'Floor plane'
  $('hint').textContent='Space + drag   Pan     ·     Wheel   Zoom     ·     F   Fit     ·     ?   Shortcuts'
  const counts={terrain:Object.keys(doc.terrain).length,walls:0,props:0,roof:0}
  for (const {p} of scene.entries) counts[p.layer]++
  $('layers').innerHTML=Object.entries(counts).map(([k,v])=>'<div class="line">'+icon(k)+categories[k]+
    '<div class="spacer"></div><span class="number">'+v+'</span></div>').join('')
  $('check').classList.toggle('bad',$('play').disabled)
  $('check').innerHTML=$('play').disabled?icon('warning')+'Move the blocked start':icon('check')+scene.cells.length+' reachable hexes'
  markBrush()
  inspector()
  render()
}

function backup() {
  try { localStorage.setItem(prefix+'draft',snapshot()) }
  catch { toast('Draft unavailable. Export JSON to keep this map.',true) }
}
function install(next) {
  const compiled=W.compile(next,kit.reg)
  const picture=artwork(compiled,kit.art)
  doc=next
  scene=compiled
  visual=picture
}
function load(next,baseline) {
  install(next)
  undo.length=redo.length=0
  saved=baseline
  view.fit(doc)
  ui.cut=true
  mouse=null
  selectMode('select')
}
function edit(change,select=ui.selected) {
  try {
    const next=structuredClone(doc)
    change(next)
    const prev=snapshot()
    if (JSON.stringify(next)!==prev) {
      install(next)
      undo.push({text:prev,selected:ui.selected})
      if (undo.length>60) undo.shift()
      redo.length=0
      backup()
    }
    ui.selected=select
    update()
  } catch(e) {toast(e.message,true);update()}
}
function history(from,to) {
  if (!from.length) return
  const prev=from.pop()
  to.push({text:snapshot(),selected:ui.selected})
  install(W.decode(prev.text,kit.reg))
  backup()
  selectMode('select',prev.selected)
}
function activate(id) {
  ui.brush=id
  mouse=null
  selectMode('paint')
}
function remove() {
  const e=selected()
  if (!e) return
  ui.mode='select'
  edit(m=>m.objects=m.objects.filter(o=>o.id!==e.o.id),null)
}
function duplicate() {
  const e=selected()
  if (!e) return
  const {o,p}=e
  const off=p.layer==='props'?[84,0]:p.axis==='v'?W.V:W.U
  const fresh={...o,...W.instance(doc,o.proto,{x:o.x+off[0],y:o.y+off[1]})}
  ui.mode='select'
  edit(m=>m.objects.push(fresh),fresh.id)
}
function property(event) {
  const input=event.target,key=input.dataset.field
  if (!key) return
  const value=input.type==='checkbox'?input.checked:input.type==='number'?input.valueAsNumber:input.value.trim()
  if (!input.validity.valid || (input.type==='number' && !Number.isFinite(value))) {
    toast('Choose a whole number within the field limits.',true);inspector();return
  }
  edit(m=>{
    if (key==='title') { m.title=value;return }
    const o=m.objects.find(obj=>obj.id===ui.selected)
    if (key==='dx'||key==='dy') {
      o.offset ||= [0,0]
      o.offset[key==='dx'?0:1]=value
    } else o[key]=value
  })
}

function paint() {
  const p=brush()
  if (p.layer==='terrain') {
    const cell=W.address(doc,mouse)
    edit(m=>m.terrain[cell]=p.id,cell)
  } else {
    const obj=W.instance(doc,p.id,W.snap(doc,p,mouse,mouse.free))
    if (doc.objects.some(o=>o.x===obj.x && o.y===obj.y && (o.proto===obj.proto ||
        (p.layer==='roof' && kit.reg.get(o.proto).layer==='roof')))) {
      toast('This piece is already here.');return
    }
    edit(m=>m.objects.push(obj),obj.id)
  }
}
function start(e) {
  if (!scene || drag || e.button>1) return
  canvas.focus()
  const point=view.local(e)
  mouse={...W.ground(view.cam,point),free:e.altKey}
  const pan=space || e.button===1 || ui.mode==='pan'
  if (!pan && !inside(mouse)) return
  e.preventDefault()
  canvas.setPointerCapture(e.pointerId)
  drag={id:e.pointerId,point,world:mouse,cam:{...view.cam},pan}
  if (pan) return render()
  if (ui.mode==='select') {
    drag.entry=pick(scene,kit.art,mouse,ui.cut)
    ui.selected=drag.entry?.o.id ?? W.address(doc,mouse)
    update()
  } else if (ui.mode==='paint' && brush().layer==='terrain') {
    drag.stroke=new Map([[W.address(doc,mouse),ui.brush]])
  }
  render()
}

function move(e) {
  if (!scene || drag && drag.id!==e.pointerId) return
  const point=view.local(e)
  mouse={...W.ground(view.cam,point),free:e.altKey}
  if (drag) {
    const dx=point.x-drag.point.x,dy=point.y-drag.point.y
    if (drag.pan) {
      view.cam.x=drag.cam.x+dx
      view.cam.y=drag.cam.y+dy
    } else if (inside(mouse)) {
      if (drag.stroke) drag.stroke.set(W.address(doc,mouse),ui.brush)
      if (drag.entry && Math.hypot(dx,dy)>3) {
        const {o,p}=drag.entry
        const desired={x:o.x+mouse.x-drag.world.x,y:o.y+mouse.y-drag.world.y}
        const at=p.layer==='roof'?W.project(doc,...W.unproject(doc,desired).map(Math.round)):W.snap(doc,p,desired,e.altKey)
        drag.moving={...o,...at}
      }
    }
  }
  const hex=W.hexAt(doc,mouse)
  $('coords').textContent='X '+Math.round(mouse.x)+'   Y '+Math.round(mouse.y)+'   ·   Hex '+hex.col+', '+hex.row+'   ·   Tile '+W.address(doc,mouse)
  render()
}
function finish(e) {
  if (!drag || drag.id!==e.pointerId) return
  move(e)
  const action=drag
  drag=null
  if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId)
  if (action.pan) {mouse=W.ground(view.cam,view.local(e));return render()}
  if (action.stroke) {
    edit(m=>Object.assign(m.terrain,Object.fromEntries(action.stroke)),[...action.stroke.keys()].at(-1))
  } else if (inside(mouse)) {
    if (action.moving) {
      const next=action.moving
      edit(m=>Object.assign(m.objects.find(o=>o.id===next.id),next))
    } else if (ui.mode==='paint') paint()
    else if (ui.mode==='spawn') {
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

function save() {
  try {
    const data=snapshot()
    W.validate(doc,kit.reg)
    localStorage.setItem(saveKey(),data)
    saved=data
    backup()
    update()
    toast('Saved in this browser. Export for a file copy.')
  } catch {toast('Local save unavailable. Use Export to keep your work.',true)}
}
function download() {
  const a=document.createElement('a')
  const url=URL.createObjectURL(new Blob([W.encode(doc,kit.reg)],{type:'application/json'}))
  a.href=url
  a.download=doc.id+'.json'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(url),5000)
}
function show(title,html) {
  $('dialogTitle').textContent=title
  $('body').innerHTML=html
  $('dialog').showModal()
}
function read(key) {
  try {return localStorage.getItem(prefix+key)} catch {return null}
}
function replace(next,baseline) {
  if (dirty() && !confirm('Replace the current unsaved edits?')) return
  $('dialog').close()
  load(next,baseline)
  $('toast').hidden=true
  backup()
}
function open() {
  const files=[]
  try {
    for (const k of Object.keys(localStorage).filter(k=>k.startsWith(prefix+'saved.'))) {
      const raw=localStorage.getItem(k)
      try {files.push(W.decode(raw,kit.reg))} catch { /* Ignore damaged slots. */ }
    }
  } catch { /* File import and sample remain available. */ }
  show('Open a map','<button id="importBtn">'+icon('open')+'Import a JSON file</button>'+
    '<h3>Local saves</h3>'+(files.map((m,i)=>'<button data-file="'+i+'">'+icon('save')+escape(m.title)+
      '<small>'+escape(m.id)+'</small></button>').join('') || '<p>Use Save to keep a copy in this browser.</p>')+
    '<h3>Original sample</h3><button id="sampleMap">'+icon('props')+'Mile Nine Workshop</button>')
  on('importBtn',()=>{$('dialog').close();$('import').click()})
  for (const btn of $('body').querySelectorAll('[data-file]')) btn.onclick=()=>{
    const file=files[Number(btn.dataset.file)]
    replace(file,JSON.stringify(file))
  }
  on('sampleMap',()=>replace(structuredClone(source),JSON.stringify(source)))
}
async function importFile() {
  const file=$('import').files?.[0]
  if (!file) return
  $('import').value=''
  try {
    if (file.size>2_000_000) throw Error('Map file exceeds 2 MB')
    const loaded=W.decode(await file.text(),kit.reg)
    replace(loaded,read('saved.'+loaded.id) || '')
  } catch(e) { toast('Cannot open this map. '+e.message,true) }
}
function create() {
  const next=W.blank(kit.reg)
  next.id='yard-'+Date.now().toString(36)
  replace(next,'')
}
function help() {
  const keys=[['Select and move','V'],['Place last piece','B'],['Find a piece','/'],['Free placement','Alt + drag'],
    ['Pan','Space + drag'],['Fit / actual size','F / 1'],['Set start','S'],['Grid / cutaway / collision','G / R / C'],
    ['Duplicate / delete','Ctrl D / Del'],['Undo / redo','Ctrl Z / Shift Ctrl Z'],['Save in browser','Ctrl S'],
    ['Open / export file','Ctrl O / Shift Ctrl S'],['Play or return','F5']]
  show('Mapper shortcuts',keys.map(([title,combo])=>'<div class="line">'+title+'<kbd>'+combo+'</kbd></div>').join('')+
    '<p>Scroll to zoom about the pointer. Terrain uses its own grid. Props snap to the movement hexes. Use the inspector for exact offsets.</p>')
}
function toggle(k) {
  ui[k]=!ui[k]
  if (k==='cut' && ui.cut && (selected()?.p.layer==='roof'||(ui.mode==='paint'&&brush().layer==='roof'))) {
    selectMode('select')
  } else update()
}

async function play() {
  if (!$('session').hidden || $('play').disabled) return
  try {
    backup()
    space=false
    drag=null
    mouse=null
    $('session').hidden=false
    $('starting').hidden=false
    $('playing').textContent=doc.title+'  ·  Playtest'
    const {mount}=await import('./play.mjs')
    if (!$('session').hidden) await mount($('host'),structuredClone(doc),kit,back)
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
  } catch(e) {back();toast('Playtest failed. '+e.message,true)}
}
function back() {
  $('gait').onchange=null
  $('host').replaceChildren()
  $('session').hidden=true
  canvas.focus()
  render()
}
function keydown(e) {
  const k=e.key.toLowerCase()
  if ($('dialog').open || !scene) return
  if (k==='f5') {
    e.preventDefault()
    if (!e.repeat) $('session').hidden?play():back()
    return
  }
  if (!$('session').hidden) return
  const field=e.target.matches('input,select')
  if (field && (k==='enter'||k==='escape')) {
    if (k==='escape' && e.target.closest('#info')) inspector()
    else e.target.blur()
    canvas.focus()
    return
  }
  const ctrl=e.metaKey||e.ctrlKey
  if (field && !(ctrl && ['s','o'].includes(k))) return
  if (ctrl) {
    if (!['d','s','o','y','z'].includes(k)) return
    e.preventDefault()
    if (field) e.target.blur()
    if (k==='s') return e.shiftKey?download():save()
    if (k==='o') return open()
    if (k==='d') return duplicate()
    return k==='z'&&!e.shiftKey?history(undo,redo):history(redo,undo)
  }
  if (e.repeat) return
  if (k===' ') {e.preventDefault(); space=true;render();return}
  const actions={
    v:'clear',escape:'clear',delete:'delete',backspace:'delete',g:'grid',r:'roof',c:'collision',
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
  $('info').onchange=property
  $('import').onchange=importFile
  for (const [id,fn] of Object.entries({
    new:create,open,save,export:download,help,back,play,clear:()=>selectMode('select'),
    undo:()=>history(undo,redo),redo:()=>history(redo,undo),dismiss:()=>$('dialog').close(),
    grid:()=>toggle('grid'),roof:()=>toggle('cut'),collision:()=>toggle('debug'),
    in:()=>{view.zoom(view.cam.zoom*1.2);render()},out:()=>{view.zoom(view.cam.zoom/1.2);render()},
    percent:()=>{view.zoom(1);render()},fit:()=>{view.fit(doc);render()}
  })) on(id,fn)
  canvas.onpointerdown=start
  canvas.onpointermove=move
  canvas.onpointerup=finish
  canvas.onpointerleave=()=>{mouse=null;render()}
  canvas.onpointercancel=()=>{drag=null;render()}
  canvas.oncontextmenu=e=>{e.preventDefault();selectMode('select')}
  canvas.addEventListener('wheel',e=>{
    e.preventDefault()
    const local=view.local(e)
    view.zoom(view.cam.zoom*Math.exp(-W.clamp(e.deltaY,-220,220)*.0018),local)
    mouse={...W.ground(view.cam,local),free:e.altKey}
    render()
  },{passive:false})
  window.addEventListener('keydown',keydown)
  window.addEventListener('keyup',e=>{if(e.key===' '){space=false;render()}})
  window.addEventListener('blur',()=>{space=false;drag=null;mouse=null;render()})
  new ResizeObserver(()=>{view.fit(doc);render()}).observe(canvas)
}

async function init() {
  const [assets,file]=await Promise.all([loadKit(),fetch('./mile-nine.json')])
  kit=assets
  source=W.decode(await file.text(),kit.reg)
  view=viewport(canvas,kit.art)
  let next=structuredClone(source)
  const recovery=read('draft')
  if (recovery) {
    try {next=W.decode(recovery,kit.reg)}
    catch {toast('Unreadable draft. Open a local save or import a map.',true)}
  }
  const baseline=read('saved.'+next.id) || (next.id===source.id?JSON.stringify(source):'')
  load(next,baseline)
  bind()
  list()
  $('loading').hidden=true
  if (recovery && dirty()) toast('Restored your local draft.')
}
init().catch(e=>{$('loading').textContent='Cannot start the mapper. '+e.message})
