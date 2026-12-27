// A transaction over the actual routes document. Finger moves only draw
// drafts. Validation runs against the same surface as game and importer.
import {chart,width,height,step,cols,point,xy,track,landTypes} from './frontier/country.mjs'
import {course,station,obstacle} from './frontier/bearing.mjs'
import {validateRoutes,terrain} from './frontier/roads.mjs'
import {radius} from './frontier/explore.mjs'
import {span} from './frontier/almanac.mjs'
import {printMap} from './frontier/survey.mjs'
import {brush,paint,nearest,segment,draftLog} from './chart-tools.mjs'
import {ensure} from './project.mjs'
import {validId} from './world.mjs'
import {$,btn,on,row,value,toggle,select,num,number,area,input,close} from './forms.mjs'

const modes={ground:'Paint',site:'Sites',zone:'Districts',measure:'Test walk'}
const small=text=>'<small>'+text+'</small>'
const usable=t=>!t.hidden||t.find
const via=(p,q=[24,24,896,576])=>[Math.min(q[2],Math.max(q[0],p[0])),Math.min(q[3],Math.max(q[1],p[1]))]
export function countryDesk({api,board,shelf,label,panel}){
  const {root}=api.state()
  const edit=shelf.cartography??={log:draftLog(root.routes),mode:'ground',site:'city',zone:0,
    surface:'sage',size:1,origin:'city',probe:[742,344],mesh:false}
  const {log}=edit,book=()=>log.routes,spec=()=>book().country
  const available=()=>Object.entries(book().sites)
  const place=()=>book().sites[edit.site]
  const district=()=>spec().regions[edit.zone]
  const modesRow=Object.entries(modes).map(([k,v])=>btn('mode-'+k,v,'','data-nib="'+k+'"')).join('')
  board.innerHTML='<div id="drawing">'+
    '<section id="nibs">'+label('Northern survey')+'<div id="nibModes">'+modesRow+'</div><div id="nibFields"></div>'+
    '<div id="paperIssue" role="status"></div></section>'+
    '<section id="print">'+row('<strong id="inkName"></strong>',toggle('mesh','Grid',edit.mesh),
      btn('rewind','Undo'),btn('repeatStroke','Redo'))+
      '<canvas id="easel" width="1380" height="900" aria-label="Regional map. Edit walking surfaces, places or districts."></canvas>'+
      '<div id="readingBar" aria-live="polite"></div></section></div>'+
    row('<small id="draftCount"></small>',btn('cancelField','Discard draft'),btn('applyField','Apply geography','affirm'))
  const canvas=$('easel'),ctx=canvas.getContext('2d')
  const proof=document.createElement('canvas')
  let stop,latest=null,hover,painting,ready=false,frame=0,drag
  function issue(text,bad=false){
    const el=$('paperIssue')
    el.className=bad?'error':''
    el.textContent=text
  }
  const stage=fn=>{
    try{fn()}catch(e){issue(e.message,true)}
  }
  const save=(fn,note,options={})=>stage(()=>{
    log.change(fn)
    reset(options)
    validate(note)
  })
  function validate(note=''){
    try{
      validateRoutes({...root,routes:book()})
      issue(note||'All built landings and roads are open.')
      $('applyField').disabled=false
      return true
    }catch(e){
      issue(e.message,true)
      $('applyField').disabled=true
      return false
    }
  }
  function fields(){
    for(const b of $('nibModes').children)b.setAttribute('aria-pressed',b.dataset.nib===edit.mode)
    const box=$('nibFields')
    if(edit.mode==='ground'){
      const button=(k,v)=>btn('paint-'+k,'<i style="--soil:'+v.paint+'"></i>'+v.label+
        small(v.rate?v.rate+' m':'Stop'),'','data-land="'+k+'" aria-pressed="'+(edit.surface===k)+'"')
      box.innerHTML=select('nibSize','Brush · cells',[[0,'1 × 1'],[1,'3 × 3'],[2,'5 × 5'],[4,'9 × 9']],edit.size)+
        '<div id="groundRows">'+Object.entries(landTypes).map(([id,def])=>button(id,def)).join('')+
        btn('eraser','Restore ground','','data-land="" aria-pressed="'+(!edit.surface)+'"')+'</div>'+
        small('Drag to paint. Shift-click samples ink. Rates are daylight minutes per survey unit on bare ground. Blue water and rock faces block passage.')
      $('nibSize').onchange=()=>{edit.size=Number(value('nibSize'));redraw()}
      $('groundRows').onclick=e=>{
        const b=e.target.closest('[data-land]')
        if(b){edit.surface=b.dataset.land;fields();redraw()}
      }
    }else if(edit.mode==='site'){
      if(!place())edit.site='city'
      const s=place()
      box.innerHTML=select('paperSite','Place',available().map(([k,v])=>[k,(v.map?'':'× ')+v.title]),edit.site)+
        input('paperName','Name',s.title)+row(num('paperX','East',s.x,24,896),num('paperY','From top',s.y,24,576))+
        row(num('paperRadius','Discovery radius',radius(s),4,60),toggle('paperBelow','Label below',s.side==='below'||edit.site==='wells'&&s.side==null))+
        area('paperHint','On approach',s.hint,2)+btn('siteFields','Set details')+
        small(s.map?'Click bare ground to move the pin, or drag it. The ring shows first sight. Opens '+label(s.map)+'.':'Plan only. This marker has no playable arrival.')+
        '<details><summary>Link a new field landing</summary><div id="siteLink"></div></details>'
      const choices=root.maps.filter(m=>m.elevation>=0&&!m.trail&&!available().some(([,s])=>s.map===m.id))
      $('siteLink').innerHTML=choices.length?input('siteId','Unique ID','')+
        select('fieldMap','Existing surface map',choices.map(m=>[m.id,m.title]))+
        btn('makeLanding','Plant at last point')+small('Adds an unlisted approach. Check that the chosen entrance can be reached without bypassing a gate.'):
        small('Build a new surface page first.')
      $('paperSite').onchange=()=>{edit.site=value('paperSite');fields();redraw()}
      on('siteFields',()=>save(r=>{
        Object.assign(r.sites[edit.site],{x:number('paperX'),y:number('paperY'),title:value('paperName'),
          hint:value('paperHint'),radius:number('paperRadius'),side:$('paperBelow').checked?'below':'above'})
      },'Name and sight range staged.'))
      on('makeLanding',()=>save(r=>{
        const key=value('siteId'),map=value('fieldMap'),page=choices.find(m=>m.id===map)
        ensure(validId(key)&&!Object.hasOwn(r.sites,key),'Choose a new lowercase ID.')
        const [x,y]=via(edit.probe)
        r.sites[key]={map,title:page.title.slice(0,40),x,y,find:true,hidden:true,radius:22,hint:'A track leads off the line.'}
        edit.site=key
      },'Landing linked. Click to set its position.'))
    }else if(edit.mode==='zone'){
      const all=spec().regions
      if(!district())edit.zone=Math.max(0,all.length-1)
      const z=district()
      box.innerHTML=(z?select('paperZone','Encounter district',all.map((d,i)=>[i,d.label]),edit.zone)+
        input('zoneLabel','Name',z.label)+
        row(select('zoneRoad','Off-track deck',Object.entries(terrain).map(([k,v])=>[k,v.name]),z.kind),num('zoneRisk','Risk ± points',z.risk,-12,18))+
        btn('zoneFields','Set district')+small('Drag a corner. Click by an edge to add a corner. Alt-click a corner to remove it. Later districts take priority on shared ground.'):'')+
        input('zoneId','New district ID','')+btn('zoneAdd','Frame last point')+small('Use the Test walk cursor to set the point first. New districts start with a neutral risk adjustment.')
      if(z)$('paperZone').onchange=()=>{edit.zone=Number(value('paperZone'));fields();redraw()}
      on('zoneFields',()=>save(r=>Object.assign(r.country.regions[edit.zone],
        {label:value('zoneLabel'),risk:number('zoneRisk'),kind:value('zoneRoad')}),'District terms staged.'))
      on('zoneAdd',()=>save(r=>{
        const id=value('zoneId')
        ensure(validId(id)&&!all.some(z=>z.id===id)&&all.length<40,'Choose a unique ID for one of up to 40 districts.')
        const [x,y]=via(edit.probe,[69,60,851,540])
        edit.zone=r.country.regions.length
        r.country.regions.push({id,label:id,kind:'range',risk:0,points:[[x-50,y-40],[x+50,y-40],[x+50,y+40],[x-50,y+40]]})
      },'Move the corners to fit the boundary.'))
    }else{
      box.innerHTML=select('walkFrom','Leave from',available().filter(([,s])=>s.map&&usable(s)).map(([k,v])=>[k,v.title]),edit.origin)+
        row(num('walkHour','Departure hour',edit.hour??9,0,23),btn('measure','Price path'))+
        label('Click a destination')+'<div id="walkData"></div>'+
        small('Same terrain, daylight and obstacle checks as a free walk in the game. This estimate excludes stops, warrants and watch credit.')
      $('walkFrom').onchange=()=>{edit.origin=value('walkFrom');redraw()}
      on('measure',()=>stage(()=>{edit.hour=number('walkHour');redraw()}))
    }
  }
  function path(points,color,w=1.4,fill=null){
    if(!points?.length)return
    ctx.beginPath()
    for(const [x,y] of points)ctx.lineTo(x,y)
    ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke()
    if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill()}
  }
  function dot(x,y,r,color,border='#112523'){
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2)
    ctx.fillStyle=color;ctx.fill()
    ctx.lineWidth=1.6;ctx.strokeStyle=border;ctx.stroke()
  }
  function redraw(){
    if(!frame)frame=requestAnimationFrame(draw)
  }
  function draw(){
    frame=0
    if(!canvas.isConnected)return
    const r=book(),table=chart(r),selected=edit.mode==='site'
    const ref=hover||edit.probe,where=table.at(ref)
    const text=where?station(ref)+'  /  '+where.label+'  /  '+(where.area?.label||'Open ground')+
      (where.road?'  /  '+terrain[where.road.edge.kind].name:''):'Beyond the survey'
    $('readingBar').textContent=text
    $('inkName').textContent=modes[edit.mode]+' · 1 cell = 8 units'
    ctx.setTransform(1.5,0,0,1.5,0,0)
    const tiles=(spots,tint)=>{
      for(const i of spots){
        const x=i%cols*step,y=Math.floor(i/cols)*step
        ctx.fillStyle=tint||table.cells[i].paint;ctx.fillRect(x,y,step+.4,step+.4)
      }
    }
    if(ready)ctx.drawImage(proof,0,0,width,height)
    else tiles(table.cells.keys())
    ctx.lineJoin='round'
    if(edit.mesh){
      ctx.fillStyle='#162a2b66'
      for(let j=0;j<width;j+=step)ctx.fillRect(j,0,.7,height)
      for(let j=0;j<height;j+=step)ctx.fillRect(0,j,width,.7)
    }
    if(edit.mode==='ground'&&hover){
      const spots=brush(hover,hover,edit.size)
      if(painting)tiles(painting,landTypes[edit.surface]?.paint||'#adcabd')
      ctx.globalAlpha=.46;tiles(spots,'#f2fbd5');ctx.globalAlpha=1
    }
    for(const l of r.links){
      if(!r.sites[l.a].map||!r.sites[l.b].map)continue
      const points=track(r,l)
      path(points,'#261f15bc',4)
      path(points,'#ecd39c',1.4)
    }
    const marks=available().filter(([,s])=>s.map||selected)
    ctx.textAlign='center';ctx.font='600 15px system-ui'
    for(const [id,s] of marks){
      const here=selected&&edit.site===id
      const [x,y]=here&&drag?.kind==='pin'?drag.at:xy(s)
      if(here&&s.map)dot(x,y,radius(s),'#ffcc591b','#ffe09b')
      dot(x,y,here?7:4,here?'#fbc468':s.map?'#d6e4c3':'#b39074')
      if(edit.mode==='zone'&&!here||edit.mode==='ground'&&edit.mesh)continue
      const sign=s.side==='below'||!s.side&&id==='wells'||s.y<50?1:-1
      const tx=Math.max(62,Math.min(851,x)),ty=y+sign*20+4
      ctx.lineWidth=3.6;ctx.strokeStyle='#212321ce';ctx.fillStyle=here?'#ffda84':s.map?'#ffeeca':'#c9bca6'
      ctx.strokeText(s.title,tx,ty,128);ctx.fillText(s.title,tx,ty,128)
    }
    if(edit.mode==='zone'){
      spec().regions.forEach((z,i)=>{
        const active=edit.zone===i
        const ps=z.points.map((p,k)=>active&&drag?.index===k?drag.at:p)
        path([...ps,ps[0]],active?'#ffd48e':'#caefdba9',active?2.8:1.1,active?'#ffce781e':'#2f807a14')
        if(active)ps.forEach(([x,y])=>dot(x,y,5,'#ffce78'))
        const x=ps.reduce((a,p)=>a+p[0],0)/ps.length,y=ps.reduce((a,p)=>a+p[1],0)/ps.length
        ctx.lineWidth=3;ctx.strokeStyle='#211a16';ctx.fillStyle=active?'#ffda84':'#f4f3cd'
        ctx.strokeText(z.label,x,y,172);ctx.fillText(z.label,x,y,172)
      })
    }
    if(edit.mode==='measure'){
      const target=edit.probe,start=xy(r.sites[edit.origin])
      const route=course(r,start,target,(edit.hour??9)*60)
      if(route){
        path(route.points,'#1b242a',6);path(route.points,'#ffd582',3)
        const found=available().filter(([k,s])=>s.map&&k!==edit.origin&&usable(s)&&route.pieces.some(t=>{
          const [x,y]=t.p,[dx,dy]=[t.q[0]-x,t.q[1]-y]
          const u=Math.max(0,Math.min(1,((s.x-x)*dx+(s.y-y)*dy)/(dx*dx+dy*dy||1)))
          return Math.hypot(x+u*dx-s.x,y+u*dy-s.y)<=radius(s)
        })).map(([,s])=>s.title)
        $('walkData').textContent=span(route.minutes)+' · '+route.risk+'% base watch risk\n'+
          Math.round(route.length)+' units · '+Math.round(route.road)+' on track\n'+(found.join(', ')||'No sightings')
      }else $('walkData').textContent=obstacle(r,target)||'No walk · try another point.'
    }
    dot(...edit.probe,5,'#233d39','#ffe096')
  }
  function reset({ink=false}={}){
    fields()
    const [back,next]=log.actions
    $('rewind').disabled=!back;$('repeatStroke').disabled=!next
    $('draftCount').textContent=back+' staged changes · Apply as one undo step. Save the project to play.'
    if(ink||!latest){
      stop?.()
      latest=spec()
      ready=false;canvas.dataset.printed='no'
      stop=printMap(proof,book(),()=>{ready=true;canvas.dataset.printed='yes';redraw()})
    }
    redraw()
  }
  function history(next){
    log.step(next)
    if(!book().sites[edit.origin])edit.origin='city'
    reset({ink:true});validate()
  }
  shelf.cleanup=()=>{stop?.();cancelAnimationFrame(frame)}
  $('mesh').onchange=()=>{edit.mesh=$('mesh').checked;redraw()}
  $('nibModes').onclick=e=>{
    const k=e.target.closest('[data-nib]')?.dataset.nib
    if(k){edit.mode=k;fields();redraw()}
  }
  on('rewind',()=>history(false))
  on('repeatStroke',()=>history(true))
  on('applyField',()=>stage(()=>{
    if(!validate())return
    ensure(api.edit((_,r)=>{r.routes=structuredClone(book())}),$('toast').textContent)
    close();api.toast('Geography applied. Save the project before setting out.')
  }))
  on('cancelField',()=>{delete shelf.cartography;panel('country')})

  const hit=e=>{
    const rect=canvas.getBoundingClientRect()
    return [Math.round((e.clientX-rect.left)*width/rect.width),Math.round((e.clientY-rect.top)*height/rect.height)]
  }
  function shift(e){
    const p=hit(e),at=point(p)?p:null
    hover=at
    if(!drag)return redraw()
    if(drag.kind==='paint'){
      if(!at)return
      for(const i of brush(drag.at,at,edit.size))painting.add(i)
      drag.at=at
    }else drag.at=via(p,drag.kind==='pin'?undefined:[0,0,width,height])
    redraw()
  }
  canvas.onpointerdown=e=>{
    if(e.button!==0||drag)return
    const p=hit(e)
    if(edit.mode!=='zone'&&!point(p))return
    e.preventDefault()
    edit.probe=via(p)
    if(edit.mode==='ground'){
      if(e.shiftKey){
        edit.surface=chart(book()).at(p).id
        fields();redraw();return
      }
      painting=brush(p,p,edit.size)
      drag={kind:'paint',at:p}
    }
    if(edit.mode==='site'){
      const marks=available(),i=nearest(marks.map(([,s])=>xy(s)),p,14)
      if(i>=0)edit.site=marks[i][0]
      drag={kind:'pin',at:i>=0?xy(place()):via(p),down:p}
    }
    if(edit.mode==='zone'){
      const ps=district()?.points
      if(!ps)return
      const index=nearest(ps,p,15)
      if(index!==-1&&e.altKey){
        if(ps.length>3)save(r=>r.country.regions[edit.zone].points.splice(index,1),'Corner removed.')
        else issue('A boundary needs three corners.',true)
        return
      }
      if(index===-1){
        const slot=segment(ps,p)
        save(r=>r.country.regions[edit.zone].points.splice(slot+1,0,p),'Corner added.')
        return
      }
      drag={kind:'corner',index,at:p}
    }
    if(drag)canvas.setPointerCapture(e.pointerId)
    redraw()
  }
  canvas.onpointermove=shift
  canvas.onpointerleave=()=>{hover=null;redraw()}
  canvas.onpointercancel=()=>{drag=null;painting=null;redraw()}
  canvas.onpointerup=e=>{
    if(!drag)return
    if(!drag.down||Math.hypot(...hit(e).map((x,i)=>x-drag.down[i]))>=2)shift(e)
    const job=drag,spots=painting
    drag=painting=null
    if(job.kind==='paint')save(r=>paint(r,spots,edit.surface),edit.surface?'Ground painted.':'Base ground restored.',{ink:true})
    if(job.kind==='pin')save(r=>{
      const [x,y]=job.at
      Object.assign(r.sites[edit.site],{x,y})
    },'Pin selected. The tinted ring is its sight range.')
    if(job.kind==='corner')save(r=>{r.country.regions[edit.zone].points[job.index]=job.at},'Boundary staged.')
  }
  reset();validate()
}
