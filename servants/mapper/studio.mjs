import * as W from './world.mjs'
import * as X from './project.mjs'
import * as D from './drafting.mjs'
import * as B from './construction.mjs'
import {locationBuilder} from './location-builder.mjs'
import {buildingTool} from './building-tool.mjs'
import {inspectBuilding} from './architecture.mjs'
import {recommended} from './piece-use.mjs'
import {collection} from './frontier/districts/blocks.mjs'
import * as Fit from './fit-out.mjs'
import {projectBrowser} from './workbench.mjs'
import {author} from './author.mjs'
import {reference} from './underlay.mjs'
import {icon} from './icons.mjs'
import {channels} from './spatial.mjs'
import {hues} from './lighting.mjs'
import {path,pick,drawPiece} from './render.mjs'
import {inspect,physics} from './atlas.mjs'
import {$,esc,on,row,btn,input,num,toggle,value,number,select,options,confirmForm,slug} from './forms.mjs'

const deskKey='servants.mapper.workspace.v1'
const panes=['assets','project','build','field']
const idNow=()=>Date.now().toString(36)
function preferences(){
  try{return JSON.parse(localStorage.getItem(deskKey))||{}}catch{return {}}
}
function findID(list,name){
  const taken=new Set(list.map(o=>o.id))
  let id=name
  for(let i=2;taken.has(id);i++)id=name+'-'+i
  return id
}
const el=(key,label,cls='')=>'<button data-'+key+' class="'+cls+'">'+label+'</button>'
function buttons(sel,fn){for(const e of document.querySelectorAll(sel))e.onclick=()=>fn(e.dataset,e)}

export function workspace(api){
  const {state,toast,edit,update,selectMode}=api
  const ui=state().ui,prefs=preferences()
  let recovered,observer,terms,reading=false
  let pane='assets',sets=[],pending,query='',pictures=new Map()
  const favorites=new Set(Array.isArray(prefs.favorites)?prefs.favorites:[])
  const recent=Array.isArray(prefs.recent)?prefs.recent:[]
  const guide=reference(api)
  const writing=author(api,{begin,center,refresh})
  const builder=locationBuilder(api)
  const desk={builder,studies:()=>recovered?.loaded(),favorites,recent,tab,reset,brush,refresh,handlePoint,key,preview,remember,samples,bindSamples}
  const item=()=>state().selection[0]
  const selectedID=()=>item()?.p.id||state().doc.terrain[ui.selected]||ui.brush
  const showPiece=id=>inspect(api,id,desk).catch(e=>toast(e.message,true))
  const bench=page=>projectBrowser(api,{studies:desk.studies,center,showPiece,entries:writing.entries,person:id=>{
    tab('field');writing.focus(id)
  }},page)
  const local=()=>X.isProject(state().root)
  const locked=k=>state().locks.has(k)||state().hidden.has(k)
  Object.assign(ui,{tool:'brush',points:[],mask:'move',job:null,scatter:false,seed:2274,spacing:108,scatterCount:5,
    tags:prefs.tags!==false,snap:prefs.snap!==false})
  $('mask').innerHTML=options(channels.map(k=>[k,'Mask · '+k]),'move')
  $('mask').onchange=()=>{ui.mask=value('mask');api.render();$('field').focus()}
  $('desks').onclick=e=>{const k=e.target.closest('[data-desk]')?.dataset.desk;if(k)tab(k)}
  $('cards').oncontextmenu=e=>{
    const p=e.target.closest('[data-proto]')
    if(p){e.preventDefault();showPiece(p.dataset.proto)}
  }
  on('inspectAsset',()=>showPiece(selectedID()))
  function remember(){
    try{localStorage.setItem(deskKey,JSON.stringify({recent,favorites:[...favorites],tags:ui.tags,snap:ui.snap}))}
    catch{toast('Browser preferences unavailable.',true)}
  }
  function reset(changed=false){
    if(changed)guide.clear()
    pending=null;ui.job=null;ui.points=[];ui.tool='brush';ui.scatter=false;query=''
    if(pane==='field'&&!local())pane='assets'
  }
  function brush(id){
    const i=recent.indexOf(id)
    if(i!==-1)recent.splice(i,1)
    recent.unshift(id);recent.length=Math.min(30,recent.length)
    ui.points=[];ui.tool='brush';ui.scatter=false;remember()
  }
  function tab(k){
    if(!panes.includes(k))return
    pane=k
    if(ui.mode==='construct')selectMode('select')
    else refresh()
    $('studio').scrollTop=0
    $('field').focus()
  }
  function begin(job){
    ui.job=job
    selectMode('construct')
    $('field').focus()
  }
  function center(point,zoom){
    const {view:{cam},canvas}=state()
    cam.zoom=zoom||Math.max(cam.zoom,.85)
    cam.x=canvas.clientWidth/2-point.x*cam.zoom
    cam.y=canvas.clientHeight/2-point.y*cam.zoom
    api.render()
  }
  function focusPieces(){
    const {selection:list,canvas}=state()
    if(!list.length)return
    const rects=list.map(e=>e.rect)
    const l=Math.min(...rects.map(r=>r.x)),r=Math.max(...rects.map(r=>r.x+r.w))
    const t=Math.min(...rects.map(r=>r.y)),b=Math.max(...rects.map(r=>r.y+r.h))
    center({x:(l+r)/2,y:(t+b)/2},W.clamp(Math.min((canvas.clientWidth-90)/(r-l),(canvas.clientHeight-136)/(b-t)),.14,2))
  }
  function startProject(){
    const {doc}=state()
    confirmForm(api,'Build a world',input('projectName','Project name','New settlement')+input('projectId','Stable ID','settlement-'+idNow())+
      toggle('includeMap','Start with a copy of '+esc(doc.title),true)+
      '<p>Maps remain editable. This copy uses separate local saves and independent physics.</p>','Create project',()=>{
        const {doc,kit,base}=state()
        const map=$('includeMap').checked?doc:W.newLocation(kit.reg)
        const root=X.create(value('projectId'),value('projectName'),map)
        X.validate(root,base)
        api.replace(root,'')
      })
  }
  function newMap(){
    const {root}=state()
    confirmForm(api,'Add a map',input('newTitle','Name','New district')+input('newId','Stable map ID',findID(root.maps,'district'))+
      row(num('widthM','Width',1970,640),num('heightM','Height',1200,480,2560),num('levelM','Level',0,-16,16))+
      '<p>Negative levels are underground. Add an exit to link this map to the others.</p>','Add map',()=>{
        const id=value('newId')
        return edit((m,r)=>X.addMap(r,state().kit.reg,id,value('newTitle'),number('widthM'),number('heightM'),number('levelM')),null,id)
      })
  }
  function lampSettings(entry){
    const o=entry.o,l=o.lamp||{},source=l.source||[.5,.3],beam=l.beam||[0,35]
    const plain=entry.p.layer==='props'&&!entry.solid&&!entry.flags.sight&&!o.channels&&!o.footprints&&
      !o.onRoof&&!o.door&&!o.container&&!o.action&&!o.examine
    confirmForm(api,'Light · '+(o.label||entry.p.label),
      row(toggle('emitLight','Local light',!!o.lamp),select('hueL','Tint',Object.keys(hues),l.color))+
      row(num('rL','Radius',l.radius||200,32,1024),num('powerL','Strength %',Math.round((l.strength||.8)*100),1,100))+
      row(num('uL','Bulb X %',100*source[0],0,100,'any'),num('vL','Bulb Y %',100*source[1],0,100,'any'))+
      row(input('needL','Light on with flag',l.enable),input('fuseL','Local outage flag',l.outage))+
      row(toggle('safeL','Independent of map power',l.backup),toggle('beamL','Directional beam',!!l.beam))+
      row(num('dirL','Direction °',beam[0],-360,360,'any'),num('arcL','Spread °',beam[1],2,180,'any'))+
      (plain?row(input('revealL','Decoration flag',o.effectFlag||o.effectUnless),
        toggle('invertL','Hide when set',!!o.effectUnless)):'')+
      '<p>Bulb from top left. Aim clockwise from east. Radius up to 560, or 1024 for a beam. Preview switches in F4 → Image.</p>',
      'Apply light',()=>edit(m=>{
        const part=m.objects.find(v=>o.id===v.id)
        if(plain){
          delete part.effectFlag
          delete part.effectUnless
          if(value('revealL'))Object.assign(part,{[$('invertL').checked?'effectUnless':'effectFlag']:value('revealL'),solid:false,sight:false})
        }
        if(!$('emitLight').checked){delete part.lamp;return}
        part.lamp={color:value('hueL'),strength:number('powerL')/100,radius:number('rL'),source:[number('uL')/100,number('vL')/100]}
        if($('beamL').checked)part.lamp.beam=[number('dirL'),number('arcL')]
        if(value('needL'))part.lamp.enable=value('needL')
        if($('safeL').checked)part.lamp.backup=true
        if(value('fuseL'))part.lamp.outage=value('fuseL')
        m.lighting=true
      }))
  }
  function worldSettings(){
    const {root,doc}=state()
    confirmForm(api,'World settings',input('projName','Project',root.title)+
      row(select('entryM','Game begins in',root.maps.map(m=>[m.id,m.title]),root.entry),num('revisionM','Revision',root.revision,1,9999))+
      input('currentName','Map',doc.title)+row(num('zM','Map level',doc.elevation||0,-16,16),toggle('noBoundary','Clear boundary',false))+
      row(toggle('indoorM','Indoor light',doc.indoor),toggle('lightingM','Local lighting',doc.lighting??doc.objects.some(o=>o.lamp)))+
      row(toggle('roofShelterM','Block outdoor wind under roof tiles',doc.roofShelter??!!doc.survey))+
      row(input('powerM','Map outage flag',doc.outage),input('watchM','Night cover flag',doc.watch))+
      '<p>During a night watch, the named flag gives cover in darkness outside active beams. Leave blank for ordinary lighting.</p>'+
      '<p>Change the revision to start a separate set of play saves. Preserve stable map and person IDs when editing a running campaign.</p>',
      'Save settings',()=>edit((m,r)=>{
        r.title=value('projName');r.entry=value('entryM');r.revision=number('revisionM')
        m.title=value('currentName');m.elevation=number('zM')
        if($('noBoundary').checked)delete m.boundary
        m.indoor=$('indoorM').checked;m.lighting=$('lightingM').checked
        m.roofShelter=$('roofShelterM').checked
        if(value('powerM'))m.outage=value('powerM')
        else delete m.outage
        if(value('watchM'))m.watch=value('watchM')
        else delete m.watch
      }))
  }
  function exitDialog(exit){
    const {root,doc}=state()
    if(locked('exits'))return toast('Show and unlock Exits first.',true)
    if(exit){
      const dest=X.landing(root,exit)
      if(doc.district){
        const fixture=exit.host&&doc.objects.find(o=>o.counter===exit.host)
        api.show('District crossing · '+exit.label,'<p>'+esc(doc.title)+' → '+esc(dest?.map.title||exit.to)+'</p>'+
          '<p>'+(fixture?'Act I checks access at the bound scenery. Select the object to reposition it.':'Move the entrance and its return landing together. Existing checks, cost and permissions apply.')+'</p>'+
          row(btn('visitExit','Show destination'),btn('moveExit',fixture?'Select surface':'Move here','affirm')))
        on('visitExit',()=>{if(dest){$('dialog').close();api.switchPage(dest.map.id);center(dest.point)}})
        on('moveExit',()=>{
          $('dialog').close()
          if(fixture){selectMode('select',fixture.id);focusPieces();return}
          begin({type:'move-exit',id:exit.id,hint:'Place the crossing · '+exit.label})
        })
        return
      }
      api.show('Crossing · '+exit.label,'<p>'+esc(doc.title)+'  '+exit.cell.join(', ')+' → '+
        esc(dest?.map.title||exit.to)+'  '+(dest?dest.cell.join(', '):'Missing destination')+'</p>'+
        row(btn('visitExit','Show destination','affirm'),btn('moveExit','Move here'))+
        input('labelExit','Local name',exit.label)+row(num('minutesExit','Minutes',exit.minutes??2,0,1440),toggle('walkExit','Step to cross',exit.step))+
        row(btn('writeExit','Update','affirm'),btn('removeExit','Unlink both','danger')))
      on('visitExit',()=>{
        if(!dest)return
        $('dialog').close();api.switchPage(dest.map.id);center(dest.point)
      })
      on('moveExit',()=>{
        $('dialog').close();begin({type:'move-exit',id:exit.id,hint:'Pick a new free arrival hex for '+exit.label})
      })
      on('writeExit',()=>{
        if(edit(m=>Object.assign(m.exits.find(e=>e.id===exit.id),{label:value('labelExit'),minutes:number('minutesExit'),step:$('walkExit').checked})))$('dialog').close()
      })
      on('removeExit',()=>{if(edit((m,r)=>X.unlink(r,m,exit.id)))$('dialog').close()})
      return
    }
    if(root.maps.length<2)return toast('Add a second map first.',true)
    confirmForm(api,'Link two maps',select('toMap','Destination',root.maps.filter(m=>m.id!==doc.id).map(m=>[m.id,m.title]))+
      input('forward','Outbound label','')+input('return','Return label','')+row(num('minutes','Travel minutes',2,0,1440),toggle('step','Step to cross',false))+
      '<p>Pick a clear hex on this map. The destination opens for the return pin. Both ends are one undo step.</p>',
      'Place first end',()=>{
        const dest=X.page(root,value('toMap'))
        const a={map:doc.id,id:findID(doc.exits||[],'to-'+dest.id.slice(0,42)),label:value('forward')}
        const b={map:dest.id,id:findID(dest.exits||[],'to-'+doc.id.slice(0,42)),label:value('return')}
        begin({type:'exit',a,b,settings:{minutes:number('minutes'),step:$('step').checked},hint:'Outbound · choose a floor hex in '+doc.title})
      })
  }
  function putExit(job,cell){
    const {doc,scene}=state()
    if(!cell||doc.actors?.some(a=>scene.at(a)===cell)||doc.exits?.some(e=>e.id!==job.id&&e.cell[0]===cell.col&&e.cell[1]===cell.row))
      return toast('Choose an unoccupied hex outside an existing exit.',true)
    const uv=[cell.col,cell.row]
    if(job.type==='move-exit'){
      if(doc.district&&cell===scene.start)return toast('Keep the start clear.',true)
      if(edit(m=>{
        const mark=m.exits.find(e=>e.id===job.id)
        mark.cell=uv
        if(m.district)mark.moved=true
      }))selectMode('select')
    }else if(!job.a.cell){
      job.a.cell=uv
      api.switchPage(job.b.map)
      begin({...job,hint:'Return · choose the landing hex in '+state().doc.title})
    }else{
      job.b.cell=uv
      if(edit((m,r)=>X.link(r,job.a,job.b,job.settings))){
        selectMode('select');toast('Linked both ends. Choose an exit to inspect the landing.')
      }
    }
  }
  function report(){bench('audit')}
  function tree(){
    const {scene,hidden,doc}=state()
    const q=query.trim().toLowerCase()
    const list=scene.entries.filter(({o,p})=>(o.id+' '+(o.label||p.label)+' '+p.id+' '+(o.bundle||'')+' '+(o.group||'')+' '+p.layer).toLowerCase().includes(q))
    const body=$('tree')
    body.innerHTML=list.slice(0,160).map(({o,p})=>
      '<button data-find="'+o.id+'" class="'+(hidden.has(p.layer)?'dim':'')+'" aria-pressed="'+ui.selection.includes(o.id)+'"><img src="kit/'+p.thumb+'" alt="">'+
      '<span>'+esc(o.label||o.id)+'</span><small>'+esc(o.group||p.layer)+'</small></button>').join('')+
      (list.length>160?'<p>Showing 160 of '+list.length+'. Narrow the search.</p>':!list.length?'<p>No matching pieces.</p>':'')
    buttons('#tree [data-find]',({find})=>{
      const e=scene.ids.get(find)
      if(locked(e.p.layer)||locked(D.contents(scene,e)))return toast('Show and unlock '+D.contents(scene,e)+'.',true)
      if(e.p.layer==='roof')ui.cut=false
      selectMode('select',find);focusPieces()
    })
  }
  function world(){
    const {doc,root}=state()
    const html=local()?'<article><div class="line"><h2>'+esc(root.title)+'</h2>'+btn('settings','Settings','tiny')+'</div>'+
      btn('worldDesk','Regional desk · F4','jump affirm')+
      (root.maps.length>6?'<input type="search" id="filterMaps" placeholder="Search '+root.maps.length+' maps" aria-label="Search maps">':'')+
      '<div id="pages" class="level-list">'+root.maps.map(m=>'<button data-map="'+m.id+'" title="'+esc(m.title)+'" aria-pressed="'+(m.id===doc.id)+'">'+
        '<span>'+esc(m.title)+'</span><small>'+(m.id===root.entry?'◆ ':'')+'L'+(m.elevation||0)+'</small></button>').join('')+'</div>'+
      (doc.district?'<p>Act I · move crossings and posts without changing access rules.</p>':root.districtPilot?'<p>Intake scenery · Act I owns people, exits and interactions. F5 to test the current district.</p>':row(btn('addMap','+ Map'),btn('linkMaps','+ Exit')))+
      select('previewHour','Light preview',[['','Unlit workspace'],['7','07 · Morning'],['12','12 · Day'],['19','19 · Dusk'],['22','22 · Night']],ui.hour??'')+ (root.districtPilot?'':btn('visitSaved','Play saved project ↗','jump'))+'</article><article><div class="line"><h3>Exits</h3>'+btn('checkWorld','Validate','tiny')+'</div>'+
      ((doc.exits||[]).map(e=>el('exit="'+e.id+'"',icon('path')+'<span>'+esc(e.label)+'</span><small>'+e.cell.join(',')+'</small>','jump')).join('')||
      '<p>Link a pair of walkable hexes in two maps.</p>')+'</article>':
      '<article><h2>Connected maps</h2><p>Turn this map into a project to add neighboring districts, levels, residents and travel.</p>'+
      row(btn('startProject','Start project','affirm'))+'</article>'
    $('studio').innerHTML=html+
      '<article><div class="line"><h3>Scene</h3><span class="tag">'+doc.objects.length+' pieces</span></div>'+
      '<input type="search" id="findPiece" placeholder="ID, group, room or layer" value="'+esc(query)+'" aria-label="Find in scene">'+
      row(btn('locate','Frame selection'),btn('showTags',ui.tags?'Hide pins':'Pins'))+'<div id="tree"></div></article>'
    $('studio').insertAdjacentHTML('beforeend',guide.panel())
    guide.bind(refresh)
    if($('filterMaps')){
      const pages=[...$('pages').children],active=pages.find(b=>b.dataset.map===doc.id)
      if(active)$('pages').scrollTop=active.offsetTop-48
      $('filterMaps').oninput=e=>{
        const q=e.target.value.toLowerCase().trim()
        pages.forEach((b,i)=>{
          const m=root.maps[i]
          b.hidden=![m.id,m.site,m.title,m.title.startsWith('Trail')?'wilderness':''].join(' ').toLowerCase().includes(q)
        })
      }
    }
    on('worldDesk',()=>bench())
    on('startProject',startProject);on('addMap',newMap);on('linkMaps',()=>exitDialog());on('checkWorld',report)
    if($('visitSaved'))on('visitSaved',()=>{
      if(api.dirty()||!api.read('project.saved.'+root.id))return toast('Save this project first. F5 previews unsaved edits here.')
      window.open(root.id==='frontier'?'frontier.html?local=1'+(root.m01===1?'&m01=1':root.charter===1?'&f06=1':root.edition===5?'&f05=1':''):'game.html?local='+root.id,'_blank','noopener')
    })
    if($('previewHour'))$('previewHour').onchange=()=>{ui.hour=value('previewHour');api.render()}
    on('settings',worldSettings);on('locate',focusPieces)
    on('showTags',()=>{ui.tags=!ui.tags;remember();update()})
    buttons('[data-map]',({map})=>api.switchPage(map))
    buttons('[data-exit]',({exit})=>exitDialog(doc.exits.find(e=>e.id===exit)))
    $('findPiece').oninput=e=>{query=e.target.value;tree()};tree()
  }
  function miniature(d,canvas){
    const {kit}=state()
    const entries=d.objects.map(o=>W.describePlacement(o,kit.reg)).filter(e=>e.p.layer!=='roof').sort((a,b)=>a.anchor.y-b.anchor.y)
    if(!entries.length)return
    const l=Math.min(...entries.map(e=>e.rect.x)),r=Math.max(...entries.map(e=>e.rect.x+e.rect.w))
    const t=Math.min(...entries.map(e=>e.rect.y)),b=Math.max(...entries.map(e=>e.rect.y+e.rect.h))
    const g=canvas.getContext('2d'),scale=Math.min(190/(r-l),126/(b-t))
    g.translate((200-(r+l)*scale)/2,(136-(t+b)*scale)/2)
    g.scale(scale,scale)
    for(const e of entries)drawPiece(g,e,kit.art,e.o.cutaway?.91:0)
  }
  function parts(d,reg){
    return [...new Set([...d.objects.flatMap(o=>o.door?[o.proto,W.leafId(o,reg.get(o.proto))]:[o.proto]),
      ...(d.floor||[]).map(t=>t[2])])]
  }
  async function beginAssembly(d,placeGroup){
    const {kit}=state()
    try{
      const ids=parts(d,kit.reg)
      kit.pin('tool',ids)
      await kit.prepare(ids)
      kit.prune()
      ui.cut=true
      begin({type:'assembly',blueprint:d,placeGroup,hint:'Place '+d.name+' · '+(d.study?.support||'floor pin snaps to a tile corner')})
    }catch(e){toast(e.message,true)}
  }
  function customRoom(){
    const {kit}=state()
    const by=layer=>[...kit.reg.values()].filter(p=>p.layer===layer).map(p=>[p.id,p.label])
    confirmForm(api,'Construct a room',
      input('roomName','Name','Service room')+
      select('shape','Footprint',Object.entries(B.plans))+
      row(num('spanU','Width · U',4,2,14),num('spanV','Depth · V',4,2,14))+
      row(select('style','Walls',B.materials.filter(id=>kit.reg.has('stonework')||!['cast','forged'].includes(id))),select('doorSide','Entry',['front','back','left','right','none']))+
      row(select('flooring','Floor',by('terrain'),'cement'),select('roofing','Roof',[['','Open'],...by('roof')],'rib'))+
      (kit.reg.has('striped-cot')?select('furnishings','Contents',[['','Empty shell'],...Object.entries(Fit.furnishings).map(([id,[title,u,v]])=>[id,title+' · '+u+' × '+v])]):'')+
      row(toggle('glaze','Back window',false),toggle('initial','Door open',false))+
      '<p>Two near walls cut away with the roof. Use Ctrl-click for a single panel. A closed room needs a doorway before play.</p>',
      'Pick floor pin',()=>{
        const width=number('spanU'),depth=number('spanV'),side=value('doorSide')
        const shape=value('shape')
        if(shape!=='square'&&$('furnishings')?.value)throw Error('Furnish a shaped room individually after placement to keep the throat clear.')
        const openings=side==='none'?[]:[{side,open:$('initial').checked}]
        if($('glaze').checked)openings.push({side:side==='back'?'front':'back',window:true})
        const d=B.room(kit.reg,{id:slug(value('roomName')),name:value('roomName'),style:value('style'),
          floor:value('flooring'),roof:value('roofing'),width,depth,shape,openings,
          items:Fit.fit($('furnishings')?.value,width,depth,side)})
        return beginAssembly(d)
      })
  }
  function saveTemplate(){
    const {selection,root,doc,kit}=state()
    if(!selection.length)return toast('Select a group or a set of pieces on the map.',true)
    if(!local())return startProject()
    const proto=selection[0].o.prefab?.source
    const old=root.assemblies?.find(a=>a.id===proto)
    confirmForm(api,'Make an editable assembly',input('assemblyName','Name',old?.name||'New assembly')+
      toggle('captureFloor','Include the floor under roof tiles',true)+(old?toggle('redefine','Update this library entry for future placements',true):'')+
      '<p>Each placement has its own identities. Edit a copy and capture it again to change the pattern. Existing placements stay in place.</p>',
      'Save to project',()=>{
        const name=value('assemblyName')
        const id=$('redefine')?.checked?old.id:findID(sets,slug(name))
        const part=B.capture(doc,selection.map(e=>e.o),id,name,$('captureFloor').checked,kit.reg)
        pictures.delete(id)
        return edit((m,r)=>{r.assemblies=[...(r.assemblies||[]).filter(a=>a.id!==id),part]})
      })
  }
  function planRoad(){
    const {kit}=state()
    const roads=Object.entries(Fit.sections).filter(([,shape])=>shape.slice(1).flat().every(id=>kit.reg.has(id)))
    const paints=[['','As designed'],...[...kit.reg.values()].filter(p=>p.layer==='terrain'&&!p.legacyIssue).map(p=>[p.id,p.label+' · '+p.id])]
    confirmForm(api,'Lay out a street',
      row(select('surface','Cross section',roads.map(([k,v])=>[k,v[0]])),select('lead','First axis',[['auto','Longer side'],['u','U · uphill'],['v','V · downhill']]))+
      row(select('centerLine','Center',paints),select('shoulder','Shoulders',paints))+
      '<p>Click your turns. Enter lays the road. Backspace removes a point and Esc cancels. Roofed rooms keep their floors.</p>',
      'Pick a starting tile',async()=>{
        const spec={kind:value('surface'),first:value('lead'),center:value('centerLine'),shoulder:value('shoulder')}
        const ids=[...Fit.sections[spec.kind].slice(1).flat(),spec.center,spec.shoulder].filter(Boolean)
        kit.pin('tool',ids)
        await kit.prepare(ids)
        begin({type:'street',spec,hint:'Mark turns · Enter to lay surface · Backspace to step back'})
      })
  }
  async function recoverExamples(){
    if(reading)return
    const {base}=state()
    reading=true
    try{
      const source=await import('./source-shelf.mjs')
      recovered=source.library(base)
      terms=source.terms
    }catch(e){toast(e.message,true)
    }finally{
      reading=false
      if(pane==='build')build()
    }
  }
  function build(){
    observer?.disconnect()
    const {root,kit}=state()
    const stock=[...(kit.reg.has('pump')?B.library(kit.reg):[]),...Fit.extended(kit.reg),...collection(kit.reg).map(d=>({...d,objects:d.objects.filter(o=>recommended(o.proto))}))]
    const saved=root.assemblies||[]
    const local=kit.reg.has('sv-s287-37')
    const sources=recovered?.sets.filter(a=>!saved.some(d=>d.id===a.id))||[]
    sets=[...saved,...sources,...stock.filter(d=>d.objects.every(o=>recommended(o.proto)))]
    const environment=local&&new URL(location.href).searchParams.has('references')
    const tools=['Terrain','Cluster','Fill','Path','Transition','Region']
    const active=ui.job?.type==='environment'
    const section=environment?'<article id="envDesk"><h2>Environment</h2>'+
      row(btn('environment','Groups…'),btn('composeLand','Landscape…'))+
      '<div id="envTools">'+tools.map(name=>'<button data-env="'+name.toLowerCase()+'" aria-pressed="'+
        (active&&ui.job.tool===name.toLowerCase())+'">'+name+'</button>').join('')+'</div>'+
      '<div id="envControls"></div></article>':''
    const presets=environment&&api.allowLocation()
    $('studio').innerHTML=(presets?'<article id="builder"></article>':'')+section+'<article><h2>Construction</h2>'+row(btn('newRoom','+ Room','affirm'),btn('capture','Capture'))+
      btn('generateBuilding','Generate building…','affirm')+
      row(btn('street','+ Road'),btn('boundary','Boundary'),btn('checkWorld','Check'))+
      '<p>Place whole rooms on the floor grid. Ctrl-click to edit an individual part.</p>'+
      (!local?'<a href="?references=1" target="_blank" rel="noopener">Open a yard with installed survey art</a>':
        !recovered?btn('recoverRooms',reading?'Reading floors…':'Recover original assemblies'):
        '<p>Original floors · '+sources.length+' verified groups · source facing only. Shift-click a group to inspect.</p>'+
        recovered.rowTools())+
      '<p id="groupNote" aria-live="polite"></p></article>'+
      '<article><div class="line"><h3>Assemblies</h3><span class="tag">'+sets.length+' patterns</span></div><input type="search" id="patternQ" placeholder="Room, material or object" aria-label="Find assemblies"><div id="prefabs">'+
      sets.map(d=>'<button data-set-id="'+d.id+'" aria-pressed="'+(ui.job?.blueprint?.id===d.id)+'"><canvas width="0" height="0" style="aspect-ratio:200/136"></canvas><span>'+
        esc(d.name)+(d.family?'<small>'+esc(d.family)+'</small>':'')+'</span></button>').join('')+'</div></article>'
    if(presets)builder.mount($('builder'))
    if($('recoverRooms'))on('recoverRooms',recoverExamples)
    if(environment){
      for(const el of $('envTools').children)el.onclick=async()=>{
        try{
          const {start}=await import('./environment/desk.mjs')
          start(api,begin,el.dataset.env)
        }catch(e){toast(e.message,true)}
      }
      if(active)ui.job.mount()
    }
    on('environment',async()=>{
      try{(await import('./environment/tool.mjs')).chooseEnvironment(api,beginAssembly)}
      catch(e){toast(e.message,true)}
    })
    on('composeLand',async()=>{
      try{(await import('./environment/panel.mjs')).landscape(api)}
      catch(e){toast(e.message,true)}
    })
    on('street',planRoad)
    const labels=sets.map(a=>a.study?terms(a,kit.reg):[a.name,a.id,a.family,...parts(a,kit.reg)].join(' ').toLowerCase())
    const buttons=[...$('prefabs').children]
    function search(text,list){
      const words=text.trim().toLowerCase().replace(/pid[ :-]?(?=\d)/g,'pid-').split(/\s+/)
      buttons.forEach((b,i)=>{b.hidden=!!(list&&!list.includes(sets[i].id))||!words.every(w=>labels[i].includes(w))})
    }
    if(recovered)recovered.bind(api,search)
    else $('patternQ').oninput=e=>search(e.target.value)
    on('generateBuilding',()=>buildingTool(api,kit,beginAssembly))
    on('newRoom',customRoom);on('capture',saveTemplate);on('checkWorld',report)
    on('boundary',()=>begin({type:'boundary',hint:'Mark a convex boundary · Enter closes · Backspace removes last'}))
    const visible=new Set(),pendingTiles=new Set()
    const wanted=b=>b.isConnected&&!b.hidden&&visible.has(b)
    async function paint(button){
      const a=setsByID.get(button.dataset.setId),{id}=a
      const target=button.firstElementChild
      const stamp=JSON.stringify([a,root.prototypes])
      let tile=pictures.get(id)?.stamp===stamp&&pictures.get(id).tile
      if(!tile){
        const d=a.study?await recovered.resolve(a.study):a
        if(!wanted(button))return
        await kit.prepare(parts(d,kit.reg))
        if(!wanted(button))return
        tile=document.createElement('canvas')
        tile.width=200;tile.height=136
        miniature(d,tile)
        if(pictures.size>=40)pictures.delete(pictures.keys().next().value)
        pictures.set(id,{stamp,tile})
      }
      target.width=200;target.height=136
      target.getContext('2d').drawImage(tile,0,0)
    }
    const setsByID=new Map(sets.map(a=>[a.id,a]))
    // Rapid scrolling must not fan out into dozens of pending floor
    // reads. Discard departed rows before decoding or allocating a canvas.
    let running=0,scheduled=false
    function request(){
      if(!scheduled&&running<2&&pendingTiles.size){
        scheduled=true
        requestAnimationFrame(drain)
      }
    }
    function drain(){
      scheduled=false
      for(const b of pendingTiles){
        pendingTiles.delete(b)
        if(!wanted(b))continue
        running++
        paint(b).catch(e=>{
          if(!wanted(b))return
          b.title=e.message
          b.lastElementChild.textContent='Unavailable · '+setsByID.get(b.dataset.setId).name
        }).finally(()=>{running--;request()})
        break
      }
      request()
    }
    observer=new IntersectionObserver(records=>{
      for(const {target,isIntersecting} of records){
        if(isIntersecting){
          visible.add(target)
          pendingTiles.add(target)
        }else{
          visible.delete(target)
          pendingTiles.delete(target)
          target.firstElementChild.width=target.firstElementChild.height=0
        }
      }
      request()
    },{rootMargin:'60px'})
    buttons.forEach((button,i)=>{
      const d=sets[i],s=d.study
      if(s){
        button.title=s.site.toUpperCase()+' · level '+s.level+' · '+s.count+' parts · '+s.support
        button.onfocus=button.onmouseenter=()=>recovered.choose(s)
      }
      button.onclick=async event=>{
        try{
          if(s&&event.shiftKey){
            recovered.choose(s)
            await recovered.context(api,s)
            return
          }
          const actual=s?await recovered.resolve(s):d
          if(!button.isConnected)return
          if(s){recovered.choose(s);recovered.used(s)}
          await beginAssembly(actual)
        }catch(e){toast(e.message,true)}
      }
      observer.observe(button)
    })
  }
  function shapeTools(p){
    return '<h3>Stroke</h3><div class="toolrow">'+Object.entries({brush:'Brush',line:'Road',rectangle:'Box',polygon:'Polygon',fill:'Flood'}).map(([k,v])=>
      '<button data-tool="'+k+'" aria-pressed="'+(ui.tool===k)+'">'+v+'</button>').join('')+'</div>'+
      (ui.tool==='polygon'?'<p>Pick corners. Enter closes. Backspace steps back. Esc cancels.</p>':'')+
      (['line','brush'].includes(ui.tool)?row(num('strokeSize','Width · 1 to 13 (odd)',ui.size,1,13,2)):'')+
      (p.layer==='roof'?'<p>Roof strokes use the raised plane. The footprint follows the panels at floor level.</p>':'')
  }
  function details(){
    const {doc,selection,kit}=state()
    const first=item()
    const p=kit.reg.get(selectedID())
    let html=''
    if(first&&selection.length===1){
      const menu=[...kit.reg.values()].filter(x=>x.axis&&x.axis===p.axis&&(x.opening||x.tags.includes('window')||x.tags.includes('fence')))
      html+=row(btn('viewAsset','Inspect'),btn('framePiece','Frame','', 'title="Zoom to selection (Z)"'),
        p.views?btn('rotatePart',icon('turn'),'','title="Alternate registered view (T)" aria-label="Change orientation"'):'')
      if(p.layer!=='roof')html+=row(btn('physical','Physical layers'+(p.opening?' · Door':'')),local()?btn('lampSettings',first.o.lamp?'Light ●':'Light'):'')
      if(menu.length)html+='<details><summary>Insert opening or fence</summary>'+select('insertType','Panel',menu.map(k=>[k.id,k.label+' · '+k.span]))+
        row(btn('insert','Replace along wall','affirm'))+'<p>Fit an exact span from this joint. Doors start closed.</p></details>'
    }else if(selection.length)html+=row(btn('framePiece','Frame'),btn('capturePart','Assembly'))
    else if(ui.mode==='paint'){
      if(p.layer==='terrain'||p.layer==='roof')html+=shapeTools(p)
      if(p.layer==='props'){
        html+=toggle('scatter','Seeded patch',ui.scatter)
        if(ui.scatter)html+=row(num('seed','Seed',ui.seed,0,999999),num('scatterCount','Count',ui.scatterCount,1,30))+
          num('spacing','Spacing',ui.spacing,48,500)+'<p>Drag a radius. Crowded or occupied sites are skipped.</p>'
      }
      if(p.layer==='props'||p.layer==='walls')html+=toggle('snapSetting','Snap placement · Alt frees a gesture',ui.snap)
      html+=row(btn('viewAsset','Inspect source'),btn('favPiece',favorites.has(p.id)?'★ Saved':'☆ Save'))
    }else if(ui.mode==='construct'&&ui.job?.type!=='environment'){
      html+='<h3>'+esc(ui.job?.blueprint?.name||'Placement')+'</h3><p>'+esc(ui.job?.hint)+'</p>'+row(btn('cancelJob','Cancel'))
    }else if(local())html+=row(btn('settingsHere','Level '+(doc.elevation||0)),btn('auditHere','Validate'))
    $('details').hidden=!html
    $('details').innerHTML=html
    on('auditHere',report);on('settingsHere',worldSettings)
    on('viewAsset',()=>showPiece(p.id));on('physical',()=>physics(api,first));on('lampSettings',()=>lampSettings(first))
    on('framePiece',focusPieces);on('capturePart',saveTemplate)
    on('cancelJob',()=>selectMode('select'))
    on('favPiece',()=>{if(favorites.has(p.id))favorites.delete(p.id);else favorites.add(p.id);remember();api.list();details()})
    on('rotatePart',rotate)
    on('insert',()=>edit(m=>B.insertPanel(m,kit.reg,first.o.id,value('insertType'),true)))
    buttons('[data-tool]',({tool})=>{ui.tool=tool;ui.points=[];update();$('field').focus()})
    $('details').onchange=e=>{
      const id=e.target.id
      try{
        if(id==='strokeSize')ui.size=number(id)
        if(['seed','scatterCount','spacing'].includes(id))ui[id]=number(id)
        if(id==='scatter')ui.scatter=e.target.checked
        if(id==='snapSetting'){ui.snap=e.target.checked;remember()}
        if(id==='insertType')return
        update()
      }catch(err){toast(err.message,true)}
    }
  }
  function rotate(){
    const {kit}=state()
    const o=item()?.o
    if(o&&ui.selection.length===1)edit(m=>{
      const at=m.objects.findIndex(x=>x.id===o.id)
      m.objects[at]=W.turn(m.objects[at],kit.reg)
    })
  }
  function handlePoint(mouse,e){
    const {scene,kit,doc}=state()
    const job=ui.job
    if(ui.mode==='paint'&&ui.tool==='polygon'){
      ui.points.push({...mouse,y:mouse.y+(kit.reg.get(ui.brush).layer==='roof'?W.heightOfRoof(doc):0)})
      api.render();return true
    }
    if(!job)return pane==='field'&&local()&&ui.mode==='select'&&writing.hit(mouse)
    if(job.type==='assembly'){
      const ids=[]
      const ok=edit(m=>{
        if(job.blueprint.objects.some(o=>o.door))m.spatial=1
        const placed=(job.placeGroup||B.instance)(m,kit.reg,job.blueprint,mouse)
        if(job.blueprint.plan)inspectBuilding(m,kit.reg,job.blueprint,placed)
        ids.push(...placed.ids.values())
      },ids)
      if(ok)selectMode('select',ids)
    }else if(job.type==='street'){
      if(ui.points.length<64)ui.points.push({x:mouse.x,y:mouse.y})
      else toast('Finish this road before adding more turns.')
      api.render()
    }else if(job.type==='boundary'){ui.points.push({x:Math.round(mouse.x),y:Math.round(mouse.y)});api.render()}
    else if(job.type==='move-exit'||job.type==='exit')putExit(job,scene.at(mouse))
    else if(job.type==='pick'){
      const entry=e.shiftKey?null:pick(D.layerView(scene,state().hidden),kit.art,mouse,ui.cut)
      const id=entry?.p.id||doc.terrain[W.address(doc,mouse)]
      if(id){api.activate(id);tab('assets')}
    }else if(job.click)job.click(mouse,e)
    return true
  }
  function finishPolygon(){
    const {doc,kit}=state()
    if(ui.job?.type==='street'){
      const {tiles,skip}=Fit.gradeRoad(doc,kit.reg,ui.points,ui.job.spec)
      if(!tiles.size)return toast('Choose two road points outside the buildings.',true)
      if(edit(m=>{for(const [k,id] of tiles)m.terrain[k]=id},null)){
        selectMode('select')
        toast('Laid '+tiles.size+' tiles. Protected '+skip.size+' under roofs.')
      }
      return
    }
    if(ui.points.length<3)return toast('Pick at least three corners.',true)
    if(ui.job?.type==='boundary'){
      if(edit(m=>m.boundary=ui.points.map(p=>[p.x,p.y])))selectMode('select')
      return
    }
    const tiles=B.area(doc,'polygon',ui.points)
    if(edit(m=>{
      if(kit.reg.get(ui.brush).layer==='roof')B.cover(m,kit.reg,tiles,ui.brush,ui.room||'bay')
      else for(const [k] of tiles)m.terrain[k]=ui.brush
    },null)){ui.points=[];api.render()}
  }
  function key(k,e){
    if(ui.job?.type==='environment'&&ui.job.key(k,e))return true
    if(ui.points.length&&['backspace','enter','escape'].includes(k)){
      e.preventDefault()
      if(k==='enter')finishPolygon()
      if(k==='backspace')ui.points.pop()
      if(k==='escape')selectMode('select')
      api.render();return true
    }
    if(k==='f4'){e.preventDefault();bench()}
    else if(k==='i')showPiece(selectedID())
    else if(k==='z')focusPieces()
    else if(k==='t')rotate()
    else if(k==='e')begin({type:'pick',hint:'Pick an asset · Shift samples the ground'})
    else if(k==='f7'){
      e.preventDefault()
      const list=['',...channels]
      ui.mask=list[(list.indexOf(ui.debug?ui.mask:'')+1)%list.length]
      ui.debug=!!ui.mask
      if(!ui.mask)ui.mask='move'
      update()
    }else return false
    return true
  }
  function preview(opts,mouse,drag){
    const {doc,kit,hidden,scene}=state()
    if(local()&&ui.hour)opts.previewHour=Number(ui.hour)
    const p=kit.reg.get(ui.brush)
    const job=ui.job
    const street=job?.type==='street'
    const boundary=job?.type==='boundary'||street
    const points=[...ui.points]
    if(points.length&&mouse)points.push({...mouse,y:mouse.y+(!boundary&&p.layer==='roof'?W.heightOfRoof(doc):0)})
    if(street&&points.length>1){
      const {tiles,steps}=Fit.gradeRoad(doc,kit.reg,points,job.spec)
      opts.stroke=tiles
      points.splice(0,points.length,...steps.map(([u,v])=>W.project(doc,u+.5,v+.5)))
    }
    if(!boundary&&ui.tool==='polygon'&&ui.mode==='paint'&&points.length){
      const region=points.length>2?B.area(doc,'polygon',points):new Map()
      if(p.layer==='terrain'){opts.stroke=new Map([...region.keys()].map(k=>[k,p.id]));delete opts.hoverTile}
      else opts.ghosts=[...region.values()].map(a=>W.describePlacement({...a,proto:p.id},kit.reg,doc))
    }
    if(job?.type==='assembly'&&mouse){
      const d=job.blueprint,[u,v]=W.unproject(doc,mouse).map(Math.round),a=W.project(doc,u,v)
      opts.ghosts=B.assemblyParts(doc,kit.reg,d).filter(o=>kit.reg.get(o.proto).layer!=='roof'&&!o.cutaway)
        .map(o=>W.describePlacement({...o,x:o.x+a.x,y:o.y+a.y},kit.reg,doc)).sort((a,b)=>a.anchor.y-b.anchor.y)
      opts.stroke=new Map((d.floor||[]).map(([i,j,k])=>[[i+u,j+v].join(','),k]))
    }
    if(job?.type==='environment'&&job.display(opts,mouse))return
    opts.overlay=(g,z)=>{
      guide.paint(g)
      const labels=[]
      const label=(pos,name,color,size=6)=>{
        if(doc.survey&&z<.15)size*=.56
        const x=pos.x,y=pos.y
        g.save()
        g.translate(x,y);g.scale(1/z,1/z)
        g.fillStyle='#10221ddd';g.strokeStyle=color;g.lineWidth=1.5
        g.beginPath();g.arc(0,0,size,0,2*Math.PI);g.fill();g.stroke()
        g.fillStyle=color;g.fillRect(-1.5,-1.5,3,3)
        if(name){
          g.font='bold 11px system-ui'
          const w=g.measureText(name).width
          const tag={x:x*z,y:y*z-size,w:w*.5+7}
          if(doc.survey&&labels.some(r=>Math.abs(r.x-tag.x)<r.w+tag.w&&Math.abs(r.y-tag.y)<20)){
            g.restore();return
          }
          labels.push(tag)
          g.fillStyle='#141d20ee';g.fillRect(-w*.5-5,-size-23,w+10,18)
          g.fillStyle=color;g.textAlign='center';g.fillText(name,0,-size-10)
        }
        g.restore()
      }
      if((ui.tags||pane==='project')&&!hidden.has('exits'))
        for(const e of doc.exits||[])label(W.hex(doc,...e.cell),e.label,'#ffda94')
      if(!hidden.has('people'))for(const a of doc.actors||[]){
        if(!ui.cut&&scene.roofCells.has(W.address(doc,a)))continue
        label(a,ui.tags||pane==='field'?a.name:'',a.hostile||a.ai==='hostile'?'#ff9f89':'#91ebd6',8)
      }
      if(job&&mouse&&['exit','move-exit'].includes(job.type))label(W.hexAt(doc,mouse),'',scene.at(mouse)?'#adf8de':'#f6887b',11)
      if(points.length){
        const guide=boundary?points:points.map(pnt=>W.project(doc,...W.unproject(doc,pnt).map(Math.round),p.layer==='roof'?W.ROOF:0))
        g.lineWidth=2/z;g.strokeStyle='#ffdd90'
        if(street){g.beginPath();for(const a of guide)g.lineTo(a.x,a.y)}
        else path(g,guide)
        g.stroke()
        for(const a of guide)label(a,'','#ffdd90',4)
      }
      if(doc.boundary&&(pane==='build'||ui.debug)){path(g,doc.boundary.map(([x,y])=>({x,y})));g.strokeStyle='#ffd791';g.stroke()}
      if(pane==='field'&&local())writing.draw(g,z,label)
      job?.overlay?.(g,z,mouse,label)
    }
  }
  let lastJob
  function refresh(){
    if(pane!=='build')builder.leave()
    if(lastJob!==ui.job)lastJob?.dispose?.()
    lastJob=ui.job
    observer?.disconnect()
    $('mask').hidden=!ui.debug
    $('mask').value=ui.mask
    $('command').hidden=!ui.job&&!ui.points.length
    $('command').textContent=ui.job?.hint||'Polygon · Enter closes the shape'
    $('shelf').hidden=pane!=='assets';$('studio').hidden=pane==='assets'
    for(const b of $('desks').children)b.setAttribute('aria-pressed',b.dataset.desk===pane)
    const scroll=$('studio').scrollTop
    if(pane==='project')world()
    if(pane==='build')build()
    if(pane==='field')people()
    $('studio').scrollTop=scroll
    details()
  }
  function people(){
    if(local())return writing.panel()
    const {doc}=state()
    $('studio').innerHTML='<article><h2>Residents</h2><p>'+esc(doc.title)+'</p>'+
      '<p>People and jobs travel with the project.</p>'+row(btn('startProject','Start project','affirm'))+'</article>'
    on('startProject',startProject)
  }
  function samples(){
    return '<h3>Connected maps</h3>'+(state().kit.reg.has('tied-track')?btn('rebuild-sample',icon('sets')+'F05 · Four towns<small>Editable campaign</small>'):'')+
      (state().kit.reg.has('team-ox')?btn('frontier-sample',icon('sets')+'The Northern Frontier<small>Regional campaign</small>')+
      btn('openVillage',icon('props')+'Latchwater<small>Seeded example</small>')+
      (state().kit.reg.has('oilcloth')?btn('openApron',icon('sets')+'Intake apron<small>Act I scenery pilot</small>'):''):'')+btn('dry-wells',icon('props')+'Dry Wells<small>Four sites</small>')+
      btn('openProject',icon('sets')+'Start a project')+
      (state().kit.reg.has('bound-storage-tank')?'<h3>Street studies</h3>'+
        btn('study-wicket',icon('props')+'Pass window<small>Vault City · isolated</small>')+
        btn('study-forebay',icon('props')+'The changeover<small>Gecko · isolated</small>')+
        (state().kit.reg.has('tied-track')?
          btn('study-den',icon('props')+'One long pull<small>The Den · isolated</small>')+
          btn('study-klamath',icon('props')+'Green weight<small>Klamath · isolated</small>')+
          btn('study-hills',icon('props')+'The spring shift<small>Broken Hills · isolated</small>')+
          btn('study-reno',icon('props')+'Preliminary bouts<small>New Reno · isolated</small>'):''):'')
  }
  function bindSamples(){
    on('openProject',startProject)
    for(const key of ['wicket','forebay','den','klamath','hills','reno'])on('study-'+key,async()=>{
      try{
        const studies=['wicket','forebay'].includes(key)?await import('./frontier/landmarks.mjs'):
          await import('./frontier/districts/studies.mjs')
        const root=studies[key](state().base)
        if($('dialog').open)api.replace(root,JSON.stringify(root))
      }catch(e){toast(e.message,true)}
    })
    on('openApron',async()=>{
      try{
        const {apronProject}=await import('./frontier/apron.mjs')
        const root=apronProject(state().base)
        if($('dialog').open)api.replace(root,JSON.stringify(root))
      }catch(e){toast(e.message,true)}
    })
    on('openVillage',()=>{
      confirmForm(api,'Lay out Latchwater',num('villageSeed','Seed',227404,0,4294967295)+
        '<p>Build the market, terrace and farm as three connected documents. Export a saved edition before replacing its local slot with a different seed.</p>',
        'Create village',async()=>{
          const {village}=await import('./village.mjs')
          const root=village(state().base,number('villageSeed'))
          api.replace(root,JSON.stringify(root))
        })
    })
    for(const sample of ['frontier-sample','rebuild-sample'])on(sample,async()=>{
      const button=$(sample),rebuild=sample==='rebuild-sample'
      button.disabled=true
      try{
        const {project}=await import('./frontier/world.mjs')
        const {root}=await project(state().base,null,rebuild)
        if(button.isConnected&&$('dialog').open)api.replace(root,JSON.stringify(root),rebuild?'fork':'meter')
      }catch(e){toast(e.message,true)}
      finally{button.disabled=false}
    })
    on('dry-wells',async()=>{
      const button=$('dry-wells')
      button.disabled=true
      try{
        const file=await fetch('./dry-wells.json')
        if(!file.ok)throw Error('Dry Wells is missing from this installation.')
        const project=X.decode(await file.text(),state().base)
        if(button.isConnected&&$('dialog').open)api.replace(project,JSON.stringify(project))
      }catch(e){toast(e.message,true)}
      finally{button.disabled=false}
    })
  }
  return desk
}
