// Detached proposals never enter project history, autosave or F5 until Apply.
import {capabilities,specification,version,defaults,siteOptions} from './location-spec.mjs'
import {eras,atEra,latest} from './loc02/eras.mjs'
import {conditions,conditionSet} from './loc02/conditions.mjs'
import {purposes,uses} from './loc02/programs.mjs'
import {block,districts,layouts,choices,profiles,landscape,building,settlement,facility} from './location-brief.mjs'
import {frameField,suitability,routes,landings} from './loc02/preview.mjs'
import * as X from './project.mjs'
import {compilePlay} from './world.mjs'
import {panel,workbench,lensesPanel,diagnosisPanel} from './loc02/author.mjs'
import {advance} from './loc02/actions.mjs'
import {lens,highlight,spot,explain} from './loc02/lens.mjs'
import {artwork,pick} from './render.mjs'
import {viewport} from './viewport.mjs'

const $=id=>document.getElementById(id)
const store='servants.mapper.v1.references.location'
const presets=[...capabilities,...choices]
const selected=id=>presets.find(c=>c.recipe===id)
const options=()=>[...new Set(presets.map(c=>c.group))].map(group=>
  '<optgroup label="'+group+'">'+presets.filter(c=>c.group===group).map(c=>
    '<option value="'+c.recipe+'">'+c.label+'</option>').join('')+'</optgroup>').join('')
function audit(root,base,signal){
  return new Promise((resolve,reject)=>{
    const worker=new Worker(new URL('./survey-worker.mjs',import.meta.url),{type:'module'})
    function finish(error,data){
      signal.removeEventListener('abort',cancel)
      worker.terminate()
      if(error)reject(Error(error))
      else resolve(data)
    }
    const cancel=()=>finish('Cancelled')
    signal.addEventListener('abort',cancel)
    worker.onmessage=({data})=>finish(data.error,data.data)
    worker.onerror=()=>finish('Survey check failed.')
    try{worker.postMessage({root,base})}catch(e){finish(e.message)}
  })
}

export function locationBuilder(api){
  const {state,render}=api
  let opened=false,cell,job,proposal,service,note='',drag,click,diagnosis
  let recipe='terrain/road',seed='227404',site=defaults()
  let era=latest,stage='streets',condition=conditionSet()
  let purpose='saloon',profile='rocky_valley',time='day',dressing='0',exclude=[]
  let layout='',bunks=0,stockPen=false
  const custom=()=>recipe===block.recipe
  const isField=()=>recipe===landscape.recipe
  const isTown=()=>recipe.startsWith('town/')
  const scope=()=>{
    if(!isTown())return selected(recipe)
    const cap=settlement.stages.find(s=>s.id===stage)
    return cap.eras?{...cap,maps:atEra(era).maps}:cap
  }
  const isParcel=()=>recipe===building.recipe
  const isFacility=()=>recipe===facility.recipe
  const isStudy=()=>recipe.startsWith('study/')
  const shared=()=>isField()||isTown()||isParcel()||isFacility()||isStudy()
  function load(data){
    const spec=specification(JSON.parse(data))
    recipe=spec.recipe
    stage=spec.stage||'streets'
    era=spec.era||latest
    layout=spec.layout||''
    bunks=spec.bunks||0
    stockPen=!!spec.stockPen
    condition=conditionSet(spec.conditions)
    purpose=spec.purpose||'saloon'
    profile=spec.profile||'rocky_valley'
    time=spec.time||'day'
    dressing=String(spec.dressing||0)
    exclude=spec.exclude||[]
    site=spec.site||defaults()
    seed=String(spec.seed)
  }
  try{load(localStorage.getItem(store))}catch{}
  const current=()=>{
    if(!/^(0|[1-9]\d*)$/.test(seed))throw Error('Use whole decimal digits without leading zeroes.')
    const growth=layout&&(scope().surface||scope().population||custom())?{layout}:{}
    if(custom())return specification({version:2,recipe,seed:Number(seed),time,profile,purpose,conditions:condition,bunks,stockPen,...growth})
    if(isFacility()||isStudy())return specification({version:2,recipe,seed:Number(seed),time,...growth})
    if(isParcel())return specification({version:2,recipe,seed:Number(seed),purpose,time})
    if(shared()){
      if(!/^(0|[1-9]\d*)$/.test(dressing))throw Error('Use decimal digits for dressing.')
      if(isTown())return specification({version:2,recipe,stage,...growth,seed:Number(seed),time,dressing:Number(dressing),
        ...(scope().eras&&{era}),...(scope().conditions&&{conditions:condition})})
      return specification({version:2,recipe,profile,seed:Number(seed),time,dressing:Number(dressing),exclude})
    }
    return specification({version,recipe,seed:Number(seed),...(recipe.startsWith('site/')?{site}:{})})
  }
  function reflect(text=note){
    note=text
    if(!cell?.isConnected)return
    const busy=!!job,ready=!!proposal
    const cap=scope(),count=cap.maps
    const problem=!service?'Checking local editor…':!service.enabled?'Start serve.py with --editor --builder.':
      (workflow.on()?state().root.location.spec.stage!=='streets':cap.library)&&!service.library?'This preset needs --library with the reviewed P10 manifest.':''
    $('locStatus').textContent=text||problem||(workflow.on()?
      state().root.maps.length+' maps · Edit this project · Undo available on apply':
      count+' map'+(count===1?'':'s')+' · New detached project')
    $('locPreview').hidden=ready||busy
    $('locReroll').hidden=!ready
    $('locApply').hidden=!ready
    $('locReject').hidden=!busy&&!ready
    $('locReject').textContent=busy?'Cancel':'Reject'
    $('locPreview').disabled=!!problem
    $('locFloor').hidden=!ready||cap.maps===1
    $('locCut').hidden=!ready||isField()
    $('locCut').setAttribute('aria-pressed',!!proposal?.cut)
    for(const node of cell.querySelectorAll('select,input,button[data-spec]'))node.disabled=busy
    $('locLandscape').hidden=!shared()
    $('locStage').parentElement.hidden=!isTown()
    $('locStage').value=stage
    $('locEra').parentElement.hidden=!cap.eras
    $('locEra').value=era
    $('locCondition').hidden=!cap.conditions
    for(const k of Object.keys(conditions))$('locCond-'+k).value=condition[k]
    $('locDevelopment').parentElement.hidden=!custom()&&!cap.population&&!cap.surface
    $('locDevelopment').options[0].hidden=custom()
    $('locDevelopment').value=layout
    $('locPurpose').parentElement.hidden=!isParcel()&&!custom()
    $('locPurpose').value=purpose
    $('locQuarters').hidden=!custom()
    $('locBunks').value=String(bunks)
    $('locStockPen').value=stockPen?'yes':'no'
    $('locDress').parentElement.hidden=isParcel()||isFacility()||isStudy()
    $('locProfile').parentElement.hidden=!isField()&&!custom()
    for(const o of $('locProfile').options)o.hidden=custom()&&!districts.includes(o.value)
    $('locPlan').textContent=proposal?.manifest?.flights?'Landings':isTown()||isStudy()?'Streets':'Suitability'
    $('locProfile').value=profile
    $('locWeather').value=time
    $('locDress').value=dressing
    $('locPlan').hidden=!ready||!shared()||isParcel()||!!proposal?.edit||!!proposal?.rows
    $('locPlan').setAttribute('aria-pressed',!!proposal?.heat)
    $('locExclude').textContent=exclude.length+' protected areas · Clear'
    $('locExclude').hidden=!isField()||!exclude.length
    $('locSite').hidden=!recipe.startsWith('site/')
    for(const k in siteOptions)$('loc-'+k).value=site[k]
    $('locPreset').value=recipe
    $('locSeed').value=seed
    workflow.reflect({busy,proposal,town:isTown()||isStudy(),diagnosis})
  }
  function isolate(locked){
    document.body.classList.toggle('location-preview',locked)
    for(const node of document.querySelectorAll('.mainbar,#inspector,#tools,#desks,#zoom,#studio>article:not(#builder)'))
      node.inert=locked
  }
  function cancel(message=''){
    diagnosis=null
    job?.abort()
    job=null
    if(proposal){
      proposal=null
      drag=null
      isolate(false)
      render()
    }
    state().kit.retain([],'builder')
    reflect(message)
  }
  function frame(){
    const {map,scene,visual,view,cut}=proposal
    const {canvas}=state()
    const size=canvas.clientWidth+'x'+canvas.clientHeight
    if(size!==proposal.size){
      view.fit(map)
      if((proposal.edit||shared())&&map.streetBounds)frameField(view,canvas,map,map.streetBounds)
      else if(proposal.edit||isTown()||isFacility()||isStudy()){
        const points=Object.keys(map.terrain).map(s=>s.split(',').map(Number))
        const col=i=>points.map(p=>p[i])
        frameField(view,canvas,map,[Math.min(...col(0)),Math.min(...col(1)),Math.max(...col(0)),Math.max(...col(1))])
      }else if(isField()||isParcel())frameField(view,canvas,map,proposal.manifest.bounds)
      proposal.size=size
    }
    // A jump can precede the first animation frame after switching floors.
    // Resolve framing first so it cannot erase the requested close-up.
    if(proposal.center&&proposal.pin){
      spot(view,canvas,proposal.pin,proposal.center)
      proposal.center=0
    }
    const layer=proposal.paint||(!proposal.heat?null:proposal.manifest?.flights?landings(map,proposal.manifest):
      isTown()||isStudy()?routes(map,proposal.manifest.districts.find(d=>d.map===map.id)):
      suitability(map,proposal.fields,proposal.manifest.roads))
    const overlay=proposal.pin?(g,z)=>{layer?.(g,z);highlight(g,z,proposal.pin)}:layer
    view.render({scene,visual,cut,selection:[],overlay,
      previewHour:proposal.overlay==='light'?22:proposal.edit||shared()?proposal.root.hero.hour:undefined})
  }
  function show(index){
    const {root,registry,report}=proposal,{kit}=state()
    const map=root.maps[index],scene=compilePlay(map,registry)
    Object.assign(proposal,{index,map,scene,visual:artwork(scene,kit.art),size:null,pin:null,center:0})
    if(!map.streetBounds&&proposal.overlay==='suitability')proposal.overlay='view'
    proposal.paint=lens(proposal)
    describe()
    render()
  }
  function describe(){
    const {report,map,index}=proposal
    if(proposal.incident)return reflect([proposal.incident.message,proposal.incident.hint,'Showing unchanged '+map.title].join('\n'))
    const r=report.maps[index],crew=proposal.manifest?.labor?.wards.find(w=>w.id===map.id)
    const evidence=proposal.evidence
    reflect([map.title,r.reachable+' reachable · '+map.objects.length+' pieces',
      ...(evidence?['Edit · '+evidence.action.op+' · '+evidence.changes.total+' changed · '+
        evidence.manual.total+' retained edits · '+evidence.locks.length+' protections']:[]),
      ...(!proposal.edit&&isParcel()?[proposal.manifest.unit.d.form+' · '+proposal.manifest.check.rooms+
        ' closed regions · '+proposal.manifest.check.doors+' doors']:[]),
      ...(crew?[crew.jobs.length+' people · '+crew.coverage.posts+' posts · '+crew.beds.length+' beds'+
        (proposal.heat?' · Blue bed · Pink post':'')]:[]),
      ...(proposal.manifest?.flights&&proposal.heat?['Amber operator · White return · Mint companion · Pink work face']:[]),
      ...(!proposal.edit&&isFacility()?[r.exits+' links · '+map.objects.filter(o=>o.door).length+' doors · depth '+map.elevation]:[]),
      ...(!proposal.edit&&isField()?[proposal.heat?'Green fit · Red excluded · Ivory public · Amber freight · Mint lot':
        proposal.manifest.stats.groups+' groups · '+proposal.manifest.roads.lot.choices+' viable lots']:[]),
      ...(!proposal.edit&&isStudy()?[proposal.manifest.walk]:[]),
      ...(proposal.edit||isTown()?[proposal.heat&&!proposal.manifest?.flights?'Gold haul route · Mint lots and alleys · Gold dots at doors':
        r.exits+' links · '+map.objects.filter(o=>o.door).length+' doors · '+(proposal.spec.era||proposal.spec.stage)]:[]),
      ...report.warnings].join('\n'))
  }
async function preview(rank=false,reuse=null){
    const {root,doc,locks,hidden}=state()
    const edit=workflow.on()
    cancel()
    if(!edit&&api.dirty())return reflect('Save the current draft first. Your edits stay in its own slot.')
    if(locks.size||hidden.size)return reflect('Show and unlock layers before previewing. Planning protections stay in force.')
    const request=job=new AbortController(),{signal}=request
    try{
      const spec=edit?specification(root.location.spec):current()
      const action=edit?workflow.order():rank?'rank':null
      const command=edit?{version:1,action,project:root}:rank?{version:1,action,spec}:spec
      reflect(rank?'Checking three towns in seed order…':edit?'Checking the saved basis and your edits…':'Generating '+selected(recipe).label+'…')
      let result=reuse?.set
      if(!result){
        const reply=await fetch(action?'./location-revise':'./location-preview',{method:'POST',signal,
          headers:{'Content-Type':'application/json'},body:JSON.stringify(command)})
        if(!reply.ok)throw Error(reply.status===429?'Editor busy. Try again after the other preview.':
          reply.status===413?'Draft too large. Export it and use the command line.':
          'Request refused. Check the project, editor library and specification.')
        const answer=await reply.json()
        result=action?answer:{choices:[answer]}
      }
      if(signal.aborted)return
      const {choices,incident,rows,evidence}=result
      const pick=reuse?.index||0
      const {base,canvas,kit}=state()
      diagnosis=incident||evidence||null
      if(!choices.length&&!incident?.focus){
        job=null
        reflect(incident?[incident.message,incident.hint].join('\n'):rows.map(r=>'Refused '+r.seed+' · '+r.hard.join(' ')).join('\n'))
        return
      }
      let next,fields,manifest,echo
      if(incident){
        next=root
        echo=spec
        manifest={districts:[]}
      }else{
        const choice=choices[pick]
        ;({spec:echo,manifest,fields}=choice)
        const digest=async text=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))),
          i=>i.toString(16).padStart(2,'0')).join('')
        const expected=rank?{...spec,seed:echo.seed}:edit?advance(spec,action.op):spec
        if(await digest(choice.text)!==choice.sha256||JSON.stringify(specification(echo))!==JSON.stringify(expected)||
           rank&&(!rows.some(r=>r.seed===echo.seed&&r.sha256===choice.sha256)||echo.seed<spec.seed||echo.seed>spec.seed+2)||
           edit&&(evidence.before!==await digest(X.encode(root,base))||evidence.after!==choice.sha256||
             JSON.stringify(action)!==JSON.stringify(evidence.action)))throw Error('Mismatched preview. Discarded.')
        if(signal.aborted)return
        next=X.decode(choice.text,base)
        const count=edit?echo.stage==='history'?atEra(echo.era).maps:settlement.stages.find(s=>s.id===echo.stage).maps:scope().maps
        if(!X.isProject(next)||next.m01||next.survey||next.charter||next.routes||next.maps.length!==count||
           edit&&next.id!==root.id||next.maps.some(m=>!m.survey||m.survey.source))
          throw Error('Expected a detached survey draft.')
      }
      reflect('Checking entrances, floors and access…')
      const report=await audit(next,base,signal)
      if(signal.aborted)return
      if(report.errors.length)throw Error(report.errors[0])
      const registry=X.registry(base,next)
      const ids=[...new Set(next.maps.flatMap(m=>X.manifest(m,registry).pieces))]
      kit.retain(ids,'builder')
      reflect('Preparing '+ids.length+' registered pieces…')
      await kit.prepare(ids)
      if(signal.aborted)return
      if(state().root!==root||state().doc!==doc||!edit&&api.dirty()||!cell?.isConnected||
         locks.size||hidden.size||!$('session').hidden)throw Error('Draft changed. Preview again.')
      job=null
      proposal={spec:echo,root:next,origin:root,registry,report,manifest,fields,view:viewport(canvas,kit.art),
        cut:false,evidence,edit,rows,pick,choices,incident,overlay:evidence?.changes.total?'delta':'view'}
      isolate(true)
      const target=incident?.focus?.map||action?.map||edit&&doc.id||next.entry
      show(Math.max(0,next.maps.findIndex(m=>m.id===target)))
      if(incident)where(true)
    }catch(e){if(!signal.aborted)cancel(e.message)}
  }
  function display(overlay){
    proposal.overlay=overlay
    proposal.paint=lens(proposal)
    proposal.heat=overlay==='routes'
    describe()
    render()
  }
  function find(id){
    try{
      const p=explain(proposal,id)
      proposal.pin=p
      proposal.center=.95
      reflect()
      render()
    }catch(e){$('locWhy').textContent=e.message}
  }
  function where(overview=false){
    const hit=diagnosis?.focus
    if(!hit||!proposal)return
    const {root}=proposal
    const i=root.maps.findIndex(m=>m.id===hit.map)
    if(i<0)return
    if(i!==proposal.index)show(i)
    const [x,y]=hit.xy
    proposal.pin={x,y,id:hit.id,error:true,summary:[hit.kind+' · '+hit.id]}
    proposal.cut=true
    if(!overview)proposal.center=.8
    reflect()
    render()
  }
  function download(){
    const a=document.createElement('a')
    a.download='location-diagnosis.json'
    a.href=URL.createObjectURL(new Blob([JSON.stringify(diagnosis,null,2)+'\n'],{type:'application/json'}))
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),5000)
  }
  const workflow=panel(api,{cancel,where,display,find,download,compare:()=>preview(true),
    choose:index=>preview(true,{index,set:{rows:proposal.rows,choices:proposal.choices}})})
  function mount(host){
    cell=host
    cell.innerHTML='<details'+(opened?' open':'')+'><summary id="locTitle">Location Builder</summary>'+
      workbench+'<div id="locNew"><label>Preset<select id="locPreset">'+options()+'</select></label>'+
      '<div id="locLandscape" hidden><label>Development<select id="locDevelopment"><option value="">Classic layout</option>'+
      layouts.map(k=>'<option value="'+k+'">'+(k==='settled'?'Settled · more yards':'Loose · more clearings')+'</option>').join('')+
      '</select></label><label>Stage<select id="locStage">'+
      settlement.stages.map(s=>'<option value="'+s.id+'">'+s.label+'</option>').join('')+
      '</select></label><label>Era<select id="locEra">'+
      eras.map(s=>'<option value="'+s.id+'">'+s.label+'</option>').join('')+
      '</select></label><details id="locCondition" hidden><summary>Block conditions</summary>'+
        Object.entries(conditions).map(([key,options])=>'<label>'+key[0].toUpperCase()+key.slice(1)+'<select id="locCond-'+key+'">'+
          options.map(v=>'<option value="'+v+'">'+v+'</option>').join('')+'</select></label>').join('')+
      '</details><div id="locQuarters" hidden><label>Extra beds<select id="locBunks">'+
        Array.from({length:15},(_,n)=>'<option value="'+n+'">'+(n||'None')+'</option>').join('')+
      '</select></label><label>Stock pen<select id="locStockPen"><option value="no">None</option>'+
        '<option value="yes">Required</option></select></label></div><label>Use<select id="locPurpose">'+
        purposes.map(id=>'<option value="'+id+'">'+uses[id][0]+'</option>').join('')+
      '</select></label><label>Landform<select id="locProfile">'+
        profiles.map(p=>'<option value="'+p.id+'">'+p.family+' · '+p.label+'</option>').join('')+
      '</select></label><div class="row"><label>Start<select id="locWeather"><option value="day">Day</option>'+
        '<option value="night">Night</option></select></label>'+
        '<label>Dressing<input id="locDress" inputmode="numeric" maxlength="10"></label></div>'+
        '<button id="locExclude" hidden></button></div>'+
      '<div id="locSite" hidden>'+Object.entries(siteOptions).map(([key,choices])=>
        '<label>'+({brief:'Building',upkeep:'Upkeep',time:'Start'})[key]+'<select id="loc-'+key+'">'+
        Object.entries(choices).map(([value,label])=>'<option value="'+value+'">'+label+'</option>').join('')+'</select></label>'
      ).join('')+'</div>'+
      '<label>Seed<input id="locSeed" inputmode="numeric" maxlength="10"></label></div>'+
      '<div class="row"><button id="locPreview" class="affirm">Preview</button>'+
      '<button id="locReroll">Reroll</button><button id="locApply" class="affirm">Apply</button>'+
      '<button id="locReject"></button></div>'+
      '<div class="row"><button id="locPlan" hidden>Suitability</button><button id="locCut">Cutaway</button><button id="locFloor">Switch floor</button></div>'+
      lensesPanel+'<p id="locStatus" role="status"></p>'+diagnosisPanel+
      '<div id="locSpecs" class="row"><button data-spec id="locLoad">Load spec</button><button data-spec id="locSave">Save spec</button></div>'+
      '<input id="locFile" type="file" accept=".json" hidden></details>'
    workflow.mount()
    cell.firstChild.ontoggle=e=>{
      if(!host.isConnected)return
      opened=e.target.open
      if(!opened)cancel()
    }
    $('locPreset').onchange=e=>{
      recipe=e.target.value
      seed=String(selected(recipe).seed)
      layout=custom()||selected(recipe).surface?'settled':''
      if(custom()){bunks=0;stockPen=false;profile='terraces';purpose='workshop';condition=conditionSet()}
      cancel()
    }
    for(const k in siteOptions)$('loc-'+k).onchange=e=>{site[k]=e.target.value;cancel()}
    $('locDevelopment').onchange=e=>{layout=e.target.value;cancel()}
    $('locEra').onchange=e=>{era=e.target.value;cancel()}
    $('locStage').onchange=e=>{stage=e.target.value;cancel()}
    for(const k of Object.keys(conditions))$('locCond-'+k).onchange=e=>{condition[k]=e.target.value;cancel()}
    $('locBunks').onchange=e=>{bunks=Number(e.target.value);cancel()}
    $('locStockPen').onchange=e=>{stockPen=e.target.value==='yes';cancel()}
    $('locPurpose').onchange=e=>{purpose=e.target.value;cancel()}
    $('locProfile').onchange=e=>{profile=e.target.value;cancel()}
    $('locWeather').onchange=e=>{time=e.target.value;cancel()}
    $('locDress').oninput=e=>{dressing=e.target.value;cancel()}
    $('locExclude').onclick=()=>{exclude=[];cancel()}
    $('locPlan').onclick=()=>{if(proposal.spec.recipe==='town/mine'||isStudy())return display(proposal.heat?'view':'routes');proposal.heat=!proposal.heat;describe();render()}
    $('locSeed').oninput=e=>{seed=e.target.value;cancel()}
    $('locPreview').onclick=()=>preview()
    $('locReject').onclick=()=>cancel('Draft unchanged.')
    $('locReroll').onclick=()=>{seed=String((Number(seed)+1)>>>0);preview()}
    $('locFloor').onclick=()=>show((proposal.index+1)%proposal.root.maps.length)
    $('locCut').onclick=()=>{proposal.cut=!proposal.cut;reflect();render()}
    $('locApply').onclick=()=>{
      const {root,origin,incident,evidence,edit,map}=proposal
      if(incident||evidence?.action.op==='inspect')return
      if(api.applyLocation(root,origin,edit?map.id:null))cancel('Applied. Undo restores your previous draft.')
    }
    $('locSave').onclick=()=>{
      try{
        const text=JSON.stringify(current(),null,2)+'\n',link=document.createElement('a')
        link.href=URL.createObjectURL(new Blob([text],{type:'application/json'}))
        link.download=recipe.replace('/','-')+'-'+seed+'.location.json'
        link.click()
        setTimeout(()=>URL.revokeObjectURL(link.href),5000)
        localStorage.setItem(store,text)
        api.toast('Specification exported and remembered here.')
      }catch(e){api.toast(e.message,true)}
    }
    $('locLoad').onclick=()=>$('locFile').click()
    $('locFile').onchange=async e=>{
      const input=e.target,file=input.files[0]
      input.value=''
      if(!file)return
      try{
        if(file.size>512)throw Error('Choose a small location specification.')
        const text=await file.text()
        if(!host.isConnected)return
        load(text)
        cancel()
      }catch(e){api.toast(e.message,true)}
    }
    reflect()
    if(!service)fetch('./location-support').then(r=>r.json()).catch(()=>({enabled:false})).then(info=>{
      service=info
      reflect()
    })
  }
  function key(e){
    if(e.key==='Escape'&&(proposal||job)){e.preventDefault();cancel();return true}
    if(!proposal)return false
    if(!cell.contains(e.target)||e.ctrlKey||e.metaKey||e.key==='F5')e.preventDefault()
    return true
  }
  // Reuse the actual map canvas, with private camera and independent pins.
  const canvas=state().canvas
  for(const type of ['pointerdown','pointerup','pointercancel','pointermove','contextmenu','wheel'])
    canvas.addEventListener(type,e=>{
      if(!proposal)return
      e.preventDefault()
      e.stopImmediatePropagation()
      const {view}=proposal
      if(type==='wheel')view.zoom(view.cam.zoom*Math.exp(-Math.sign(e.deltaY)*.18),view.local(e))
      if(type==='pointerdown'){click=view.local(e);drag=e.pointerId;canvas.setPointerCapture(drag)}
      if(type==='pointermove'&&drag===e.pointerId){view.cam.x+=e.movementX;view.cam.y+=e.movementY}
      if(type==='pointerup'&&click&&drag===e.pointerId&&(proposal.spec.recipe==='town/mine'||isStudy())){
        const mouse=view.local(e),{x,y,zoom}=view.cam
        if(Math.hypot(mouse.x-click.x,mouse.y-click.y)<4){
          const p={x:(mouse.x-x)/zoom,y:(mouse.y-y)/zoom}
          const item=pick(proposal.scene,state().kit.art,p,proposal.cut)
          if(item)find(item.o.id)
        }
      }
      if(type==='pointerup'||type==='pointercancel')drag=click=null
      render()
    },{capture:true,passive:false})
  return {mount,key,draw(){if(!proposal)return false;frame();return true},
    leave(){if(job||proposal)cancel('Draft changed. Preview again.')}}
}
