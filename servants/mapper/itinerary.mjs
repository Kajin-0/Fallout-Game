import * as R from './frontier/roads.mjs'
import {outdoors} from './frontier/camps.mjs'
import {checkSurvey} from './frontier/explore.mjs'
import {station,position} from './frontier/bearing.mjs'
import {landTypes} from './frontier/country.mjs'
import {span,hour,calendar,docket} from './frontier/almanac.mjs'
import {newRoad,format,version,readCampaign,limit} from './frontier/records.mjs'
import {inspectStops} from './frontier/stops.mjs'
import {deal} from './frontier/deck.mjs'
import {survey} from './frontier/survey.mjs'
import {ensure,page as get} from './project.mjs'
import {esc,$,on,row,btn,select,close,value,num,number,input,area,toggle} from './forms.mjs'

const types=Object.entries(R.terrain).map(([k,t])=>[k,t.name])
const name=(sites,l)=>sites[l.a].title+' — '+sites[l.b].title
const pad=(html='')=>'<div id="deskNote" role="status">'+html+'</div>'
const checked=k=>$(k).checked
function tryCall(f){
  try{$('deskNote').textContent='';return f()}
  catch(e){$('deskNote').textContent=e.message}
}
function tally(deck,q,r,s,id){
  const samples=256,table=new Map()
  for(let i=0;i<samples;i++){
    const marks=deal(deck,{...q,id},{...r,seed:r.seed+i},s)
    for(const m of marks)table.set(m.id,(table.get(m.id)||0)+1)
  }
  return [...table].sort((a,b)=>b[1]-a[1])
}
export function forecast(root,links,i,{freight=false,late=false,pass=false,wanted=false,seed=227404}={}){
  const l=links[i],s={clockMin:late?1275:570,story:{act1Outcome:wanted?'bell':'reformist'}}
  const r=newRoad(seed)
  docket(r,s);r.at=l.a
  if(pass){
    r.events[l.pass==='ferry'?'cass':l.pass]=true
    if(l.pass==='sneed')r.events.sneed=true
  }
  const q=R.quote({links,sites:root.routes.sites},r,s,l.b,freight?'freight':'foot')
  const marks=deal(root.encounters,{...q,id:1},r,s)
  return {q,marks,hits:tally(root.encounters,q,r,s,1)}
}
// File inspection does not import or populate a live slot. Apply the
// document and route checks. Only the game validates gear and district data.
export function summary(data,root){
  const a=readCampaign(data)
  ensure(a.format===format&&a.version===version&&a.project===root.id&&a.revision===root.revision,'Choose a campaign export for this regional project.')
  R.inspect(a.road,a,root.routes)
  checkSurvey(a,root)
  inspectStops(root,a)
  const r=a.road,s=a.state,v=a.field?.visit
  ensure(!v||get(root,v.here)&&v.minute===s.clockMin,'Visit address or time mismatch.')
  const sets=[]
  const add=(group,entries,map)=>Object.entries(entries||{}).forEach(([id,body])=>sets.push({group,id,body,map}))
  add('Road',{clock:s.clockMin,claim:calendar(r,s.clockMin),travel:r.trip||'At rest',receipts:r.visits,orders:r.orders,outages:r.relays})
  if(r.survey)add('Survey',{at:station(position(root.routes,r)),seen:r.survey.seen,minutes:r.survey.walked,
    visited:[...r.survey.fog].filter(k=>k==='2').length,marks:r.survey.hooks})
  add('Road events',r.events)
  add('City history',s.story)
  add('Inventory',s.bag)
  add('Journal',v?.journal)
  add('Local flags',v?.flags)
  add('Faction',v?.standing)
  for(const [id,part] of Object.entries(v?.regions||{}))add(get(root,id)?.title||id,part,id)
  return {place:r.at,phase:a.location,minute:s.clockMin,sets,field:a.field,
    ground:{drops:s.drops,traps:s.traps,companion:s.companion}}
}
export function districtDesk(panel,tools){
  const {api,board,jump,split,label,problem,rows,pre,pick}=tools
  const {root}=api.state(),{sites,links}=root.routes
  function commit(change,note){
    if(!api.edit((_,r)=>change(r)))throw Error($('toast').textContent)
    close()
    api.toast(note+' Undo reverts the full change.')
  }
  if(panel==='book'){
    outdoors(root,api.state().kit.reg)
    board.innerHTML=split(label('Read a local campaign export')+
      '<input type="file" id="reader" accept=".json,application/json">'+
      '<p>Read only. Route and time checks run here. Load in the game to verify equipment, districts and actors.</p>'+
      '<div id="record"></div>'+pick('recordQ','Scene, flag, event or item')+
      '<div id="entries" class="scroll"></div>','<div id="showEntry"></div>')
    const {shelf}=tools,reader=$('reader')
    const clear=()=>{
      $('entries').innerHTML=$('record').innerHTML=$('showEntry').innerHTML=''
      $('recordQ').oninput=null
      tools.preview(null)
      delete shelf.info
    }
    const show=info=>{
      shelf.info=info
      const visited=Object.keys(info.field?.visit?.regions||{}).length
      $('record').innerHTML=label(info.place+' · '+info.phase+' · '+hour(info.minute)+' · '+info.sets.length+' records')+
        row(btn('showLights','Preview this map with saved flags'),btn('forgetFile','Clear'))+
        (visited?btn('reviewVisit','Inspect '+visited+' visited '+(visited===1?'map':'maps'),'affirm'):'')+
        '<div id="inspectProblem"></div>'
      on('forgetFile',()=>{clear();reader.value='';$('recordQ').value=''})
      on('showLights',()=>tools.preview(info))
      on('reviewVisit',async()=>{
        try{
          const {visitDesk}=await import('./visit-desk.mjs')
          if(reader.isConnected&&info===shelf.info)await visitDesk(info,tools)
        }catch(e){if(reader.isConnected&&shelf.info===info)$('inspectProblem').innerHTML=problem(e)}
      })
      function filter(){
        const q=value('recordQ').toLowerCase()
        rows(info.sets.filter(x=>[x.group,x.id,x.map,JSON.stringify(x.body)].join(' ').toLowerCase().includes(q)),
          $('entries'),r=>{
            $('showEntry').innerHTML=r?label(r.group)+'<h2>'+esc(r.id)+'</h2>'+pre(r.body)+(r.map&&root.maps.some(m=>m.id===r.map)?btn('seeMap','View source map'):''):'<p>No match.</p>'
            on('seeMap',()=>jump(r))
          },r=>'<span>'+esc(r.id)+'<small>'+esc(r.group)+'</small></span>')
      }
      $('recordQ').oninput=filter;filter()
    }
    if(shelf.info)show(shelf.info)
    reader.onchange=async()=>{
      const file=$('reader').files[0]
      if(!file)return
      clear()
      const same=()=>reader.isConnected&&reader.files[0]===file
      try{
        if(file.size>limit*4)throw Error('This file is too large for the game.')
        const info=summary(await file.text(),root)
        if(same())show(info)
      }catch(e){if(same())$('record').innerHTML=problem(e)}
    }
    return
  }
  if(panel==='stops'){
    board.innerHTML=split(pick('stopQ','Story, habitat or road')+'<div id="stops" class="scroll"></div>','<div id="detailsBox"></div>')
    function selectCard(c){
      const slot=$('detailsBox')
      if(!c){slot.innerHTML='<p>Nothing on this road.</p>';return}
      const m=get(root,c.map)
      slot.innerHTML=label(c.land+(c.cross?' · foot only':' · road')+' · seed '+c.seed+' · '+m.actors.length+' actors')+
        row(btn('inspectStop','Go to map'),btn('findStop','Find people and fixtures'))+
        input('cardTitle','Report',c.title)+area('cardHint','Seen from the road',c.hint,3)+
        row(num('weight','Relative weight',c.weight,1,100),toggle('danger','Threat on approach',c.danger))+
        (c.cross?select('period','Light on arrival',[['','Any hour'],['sun','Daylight'],['night','Dark']],c.period)+
          label('Ground underfoot')+'<div class="pairs">'+Object.entries(landTypes).filter(([,v])=>v.rate).map(([k,v])=>
            toggle('land-'+k,v.label,c.cross.includes(k))).join('')+'</div>':'')+
        label('Eligible road or district')+'<div class="pairs">'+types.map(([k,v])=>toggle('type-'+k,v,c.kinds.includes(k))).join('')+'</div>'+
        '<p>Weight affects random draws. A summons can force an inspection, courier or bounty. An armed meeting can still be bypassed with scouting or a caravan.</p>'+
        pad()+row(btn('writeCard','Apply encounter','affirm'))
      on('inspectStop',()=>jump({map:m.id}))
      on('findStop',async()=>{
        await tools.panel('uses')
        $('within').value=m.id;$('within').dispatchEvent(new Event('change'))
      })
      on('writeCard',()=>tryCall(()=>commit(r=>{
        const out=r.encounters.find(t=>t.id===c.id)
        if(c.cross){
          out.period=value('period')
          out.cross=Object.keys(landTypes).filter(k=>$('land-'+k)?.checked)
        }
        Object.assign(out,{hint:value('cardHint'),title:value('cardTitle'),weight:number('weight'),danger:checked('danger'),
          kinds:types.filter(([k])=>checked('type-'+k)).map(([k])=>k)})
      },'Road reports updated.')))
    }
    const render=()=>{
      const q=value('stopQ').toLowerCase()
      rows(root.encounters.filter(c=>[c.id,c.title,c.land,c.kinds,c.cross,c.period,c.hint].join(' ').toLowerCase().includes(q)),$('stops'),selectCard,
        c=>'<span>'+esc(c.title)+'<small>'+esc(c.land+' · '+c.id+(c.cross?' · walking':''))+'</small></span><small>'+esc(c.danger?'! ':'')+'×'+c.weight+'</small>')
    }
    $('stopQ').oninput=render;render()
    return
  }
  // Road edits stay isolated until Apply. The map uses the same 920 × 600
  // paper scale, clock, shortcut, delay and booking calculations as play.
  board.innerHTML=split(select('leg','Travel link',[...links.map((l,i)=>[i,name(sites,l)]),['new','+ New connection']])+
    '<div id="detailsBox"></div>'+pad()+row(btn('commitLeg','Apply road','affirm')),label('Regional paper · all stops including plans')+
    '<canvas id="sketch" width="1380" height="900" aria-label="Click to place a bend"></canvas>'+
    row(btn('undoPoint','Remove last bend'),btn('straighten','Straighten'))+
    '<p>Click the chart to add bends. Select either endpoint below to inspect the arrival. Crosses mark unbuilt routes.</p>'+
    '<div class="row" id="toSite"></div><div id="estimate"></div>')
  const c=$('sketch'),g=c.getContext('2d'),paper=document.createElement('canvas')
  survey(paper,root.routes)
  let edge,added,i
  function line(l,hot){
    g.lineWidth=hot?4:1.7;g.strokeStyle=hot?'#ebffe2':'#181c1abd'
    g.setLineDash(!sites[l.a].map||!sites[l.b].map?[6,4]:[])
    const path=R.line(root.routes,l)
    g.beginPath()
    for(const [x,y] of path)g.lineTo(x,y)
    g.stroke();g.setLineDash([])
    if(hot)for(const [x,y] of l.via){g.fillStyle='#fcbd83';g.fillRect(x-4,y-4,8,8)}
  }
  function draw(){
    g.save();g.drawImage(paper,0,0);g.scale(1.5,1.5)
    links.forEach((l,k)=>{if(k!==i)line(l,false)})
    line(edge,true)
    g.textAlign='center';g.font='600 16px system-ui'
    for(const [id,s] of Object.entries(sites)){
      const hot=id===edge.a||id===edge.b
      const {x,y}=s
      g.fillStyle=hot?'#ffdc96':'#f2e2b6'
      g.lineWidth=4;g.strokeStyle='#1c2524'
      g.beginPath();g.arc(x,y,hot?7:5,0,Math.PI*2);g.stroke();g.fill()
      const t=(s.map?'':'× ')+s.title
      const ty=y+(id==='wells'&&!s.side||s.side==='below'||y<50?29:-16)
      g.strokeText(t,x,ty);g.fillText(t,x,ty)
    }
    g.restore()
    $('toSite').innerHTML=[edge.a,edge.b].map((k,j)=>btn('site'+j,esc(sites[k].title),'',sites[k].map?'':'disabled')).join('')
    ;[edge.a,edge.b].forEach((k,j)=>on('site'+j,()=>jump({map:sites[k].map})))
  }
  function fields(){
    edge.kind=value('ground')
    edge.pass=value('cut')
    edge.minutes=number('duration')
    if(added){edge.a=value('endA');edge.b=value('endB')}
    draw()
    ensure(edge.a!==edge.b,'Choose two different stops.')
    ensure(!added||!R.links(root.routes,edge.a).some(l=>l.b===edge.b),'These stops already share a road.')
  }
  function recalc(){
    $('estimate').innerHTML=''
    tryCall(()=>{
      fields()
      const draft=links.slice()
      draft[i]=edge
      const {q,marks,hits}=forecast(root,draft,i,{freight:checked('freight'),late:checked('night'),pass:checked('passHeld'),wanted:checked('pursuit'),seed:number('dealSeed')})
      const sign=m=>root.encounters.find(e=>e.id===m.id)?.title
      const road=sites[edge.a].map&&sites[edge.b].map
      $('estimate').innerHTML='<strong>'+span(q.minutes)+' · $'+q.fare+' · '+q.risk+'% risk</strong>'+
        '<p>'+(road?'':'Unbuilt endpoint · planning only<br>')+'First leg · '+esc(marks.map(sign).join(' / ')||'Clear road')+'</p>'+
        '<p>256 adjacent seeds · '+esc(hits.map(([key,n])=>key+' '+n).join(' · '))+'</p>'
    })
  }
  function selectLeg(){
    added=value('leg')==='new'
    i=added?links.length:Number(value('leg'))
    const arrivals=Object.entries(sites).filter(([,v])=>v.map).map(([k,s])=>[k,s.title])
    const first=arrivals.flatMap(([a])=>arrivals.map(([b])=>[a,b])).find(([a,b])=>a!==b&&!R.links(root.routes,a).some(l=>l.b===b))
    edge=added?{a:first?.[0]||'city',b:first?.[1]||'gecko',minutes:1440,via:[],kind:'flats',pass:''}:structuredClone(links[i])
    const box=$('detailsBox')
    box.innerHTML=(added?row(select('endA','From',arrivals,edge.a),select('endB','To',arrivals,edge.b)):'')+
      row(select('ground','Road surface',types,edge.kind),num('duration','Minutes',edge.minutes,60,20160))+
      select('cut','Earned shortcut',[['','None'],['sneed','Pipe key · 50%'],['artie','Stock road · 35%'],['cass','Freight · 50%'],['ferry','Ferry · 40%']],edge.pass)+
      label('Simulate a departure')+num('dealSeed','First seed',227404,0,4294967039)+
      '<div class="pairs">'+toggle('freight','Buy a seat',false)+toggle('night','After dark',false)+toggle('passHeld','Pass earned',false)+toggle('pursuit','Wanted',false)+'</div>'+
      '<p>Preview only. Local play starts from your manual project save. Finish active trips before replacing their roads.</p>'
    box.oninput=recalc;recalc()
  }
  c.onclick=e=>{
    if(edge.via.length===24)return
    const box=c.getBoundingClientRect()
    edge.via.push([[e.clientX-box.left,box.width,920],[e.clientY-box.top,box.height,600]].map(([u,d,n])=>Math.max(24,Math.min(n-24,Math.round(u/d*n)))))
    recalc()
  }
  on('undoPoint',()=>{edge.via.pop();recalc()})
  on('straighten',()=>{edge.via=[];recalc()})
  $('leg').onchange=selectLeg
  on('commitLeg',()=>tryCall(()=>{
    fields()
    commit(r=>{r.routes.links[i]=edge},'Road updated.')
  }))
  selectLeg()
}
