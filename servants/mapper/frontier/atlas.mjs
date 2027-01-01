import {compulsory,encounterRate} from './detection.mjs'
import {$,esc} from '../forms.mjs'
import {roadCard} from './range.mjs'
import * as R from './roads.mjs'
import * as A from './almanac.mjs'
import {printMap,plot} from './survey.mjs'
import {traffic,signal} from './traffic.mjs'
import {service,settle} from './pickets.mjs'
import {lanes} from './streets.mjs'
import {needle} from './needle.mjs'
import {xy,distance,chart} from './country.mjs'
import {position,station} from './bearing.mjs'
import * as Walk from './explore.mjs'

export function atlas(app,dev){
  const dialog=$('road'),leaf=$('route')
  const ledger=()=>app.active.road
  const standing=()=>app.field?.visit.standing||app.active.field?.visit.standing
  const state=()=>app.live.state
  const atlas=()=>app.root.routes
  const roads=()=>Walk.away(ledger())?[]:R.links(atlas(),ledger().at)
    .filter(l=>ledger().known[l.b]&&atlas().sites[l.b]?.map).map(l=>l.b)
  const known=()=>Object.keys(atlas().sites).filter(id=>atlas().sites[id].map&&ledger().known[id]&&
    (id!==ledger().at||Walk.away(ledger())))
  function permitted(){
    const r=ledger()
    return dialog.open&&!loading&&!notes&&!app.slotsOpen()&&!R.currentCall(r)&&r.trip?.mode!=='freight'&&!app.locked()
  }
  const cursor=needle(app,permitted,depart)
  const warm=()=>printMap($('relief'),atlas())
  let notes=false,atCounter=false,mode='foot',pick='',running=false,loading=false,mark
  const div=(line,cls='hint')=>'<div class="'+cls+'">'+esc(line)+'</div>'
  const action=(id,text,cls='northAction',off=false)=>'<button id="'+id+'" class="'+cls+'"'+(off?' disabled':'')+'>'+esc(text)+'</button>'
  function bind(id,fn){if($(id))$(id).onclick=fn}
  function roadUsers(at){
    const tray=$('traffic'),options=$('signals'),r=ledger(),s=state()
    if(!tray)return
    const near=traffic(atlas(),r,s.clockMin,at).filter(v=>app.root.encounters?.some(c=>c.id===v.id))
    const keys=near.map(v=>v.id).join('.')
    if(tray.dataset.keys!==keys){
      tray.dataset.keys=keys
      tray.innerHTML=near.map(v=>'<g><title>'+esc(v.label)+'</title><path class="leader"/>'+
        '<g class="convoy '+v.id+'"><circle r="10"/>'+
        (v.id==='caravan'?'<path d="M-6 -4H4V2H-6ZM4 0H8M-3 4v2M3 4v2"/>':
          '<path d="M-5 0L0 -4L5 0 M-5 5L0 1L5 5"/>')+'</g></g>').join('')
    }
    // Keep the signal off the player and every revealed place name. The
    // hairline always touches the crew's true position, including at stops.
    const pins=near.length?[...$('survey').querySelectorAll('.pin')].map(pin=>{
      const label=pin.querySelector('text')
      const {e:x,f:y}=pin.transform.baseVal.getItem(0).matrix
      return {x,y,base:y+Number(label.getAttribute('y')),w:label.textContent.length*4.7}
    }):[]
    const occupied=[at]
    if(r.trip?.walk)occupied.push(r.trip.walk.goal)
    near.forEach((v,i)=>{
      const group=tray.children[i]
      const direction=v.id==='caravan'?-1:1
      const choices=[[0,0],[30,0],[27,-23],[27,23],[51,0],[50,-26],[50,28],[-30,0],[0,-39],[0,39]]
      const [u,dy]=choices.find(([u,v0])=>{
        const x=v.at[0]+u*direction,y=v.at[1]+v0
        return x>16&&y>16&&x<904&&y<584&&occupied.every(q=>distance(q,[x,y])>=26)&&
          pins.every(p=>Math.hypot(x-p.x,y-p.y)>=19&&(Math.abs(x-p.x)>p.w+12||Math.abs(y-p.base+6)>21))
      })||choices[1]
      const dx=u*direction
      occupied.push([v.at[0]+dx,v.at[1]+dy])
      group.setAttribute('transform','translate('+v.at+')')
      group.querySelector('.leader').setAttribute('d','M0 0l'+dx+' '+dy)
      group.lastElementChild.setAttribute('transform','translate('+dx+' '+dy+')')
    })
    if(options){
      const ids=near.map(v=>v.id+v.hail).join('.')
      if(options.dataset.ids===ids)return
      options.dataset.ids=ids
      options.innerHTML=near.map(v=>v.hail?action('hail-'+v.id,'Signal · '+v.label):div(v.label+' in sight','small')).join('')
      for(const v of near)if(v.hail)bind('hail-'+v.id,()=>{
        if(permitted()&&signal(app.root,r,s,v.id))pause()
      })
    }
  }
  function head(){
    const r=ledger(),s=state(),t=r.trip
    $('dispatch').textContent='Upper 95  /  '+R.status(s,r)+'  /  $'+s.caps
    $('calendar').textContent=A.watch(r,s.clockMin)
    $('wire').textContent=A.bulletin(r,s.clockMin)
    const latest=r.history.at(-1)
    $('wireNews').textContent=latest?.line||''
    const ratio=t?t.done/t.minutes:0
    if(t&&$('miles')){
      $('miles').value=ratio
      $('remaining').textContent=A.span(t.minutes-t.done)+' left · '+Math.floor(ratio*100)+'%'
    }
    const p=mark?.()
    if(p){
      roadUsers(p)
      $('coords').textContent=station(p)
      $('location').textContent='▲ '+(chart(atlas()).at(p)?.label||'Survey')
      cursor.paint()
    }
  }
  function depart(goal,to=''){
    if(!permitted())return
    const r=ledger(),s=state()
    try{
      const q=Walk.preview(atlas(),r,s,goal,to)
      if(q.expires){
        if(running)pause()
        if(!confirm('This route takes '+A.span(q.minutes)+'. Your appeal will expire before arrival. Walk anyway?'))return
      }
      Walk.launchWalk(atlas(),r,s,goal,to)
      app.checkpoint()
      cursor.clear()
      run()
    }catch(e){$('wireNews').textContent=e.message}
  }
  function select(id){
    if(!known().includes(id)||loading)return
    if(ledger().trip)return depart(xy(atlas().sites[id]),id)
    pick=id;if(!atCounter)mode='foot';notes=false;leaf.scrollTop=0;draw()
  }
  function list(ids,tickets=false){
    const sites=atlas().sites,r=ledger()
    return ids.map(id=>'<button class="post" data-post="'+id+'" aria-pressed="'+(pick===id)+'">'+
      esc(sites[id].title)+' <span>'+(tickets?A.span(R.quote(atlas(),r,state(),id).minutes):
        r.visits[id]?'Visited':r.survey.seen[id]?'Sighted':'Report')+'</span></button>').join('')
  }
  function picket(){
    if(running||loading)return ''
    const post=service(atlas(),ledger(),state())
    if(!post)return ''
    const {line,record,options,wanted}=post
    const head='<small>'+esc(line.title)+'</small>'
    if(record.duty)return head+div(line.hint,'small')
    return '<section class="picket">'+head+div(line.text,'hint')+
      div(line.danger+(wanted?' No stamps on a warrant.':'')+' Go on free, or take their protection.','small')+
      options.map(id=>action('duty-'+id,line.choices[id].label,'northAction',state().caps<(line.choices[id].cost||0))).join('')+'</section>'
  }
  function takeDuty(){
    const post=service(atlas(),ledger(),state())
    if(!post||running)return
    for(const key of post.options)bind('duty-'+key,()=>{
      settle(atlas(),ledger(),state(),standing(),key,app.advance)
      app.live.refresh();app.checkpoint();draw()
    })
  }
  function knownStreets(){
    if(app.locked())return
    const streets=lanes(ledger(),app.field)
    if(!streets.length)return
    const ui=document.createElement('details')
    ui.id='localWalks'
    const label=document.createElement('summary')
    label.textContent='Walk to a visited district'
    ui.append(label)
    for(const e of streets){
      const b=document.createElement('button')
      b.className='northAction'
      b.dataset.lane=e.id
      b.textContent=e.label+' · '+(e.minutes??2)+' min after walk'
      b.onclick=()=>{
        if(app.locked()||!lanes(ledger(),app.field).includes(e))return draw()
        dismiss()
        app.live.street(e.id)
      }
      ui.append(b)
    }
    leaf.querySelector('small').after(ui)
  }
  function walkPanel(stop){
    const routes=atlas(),r=ledger(),p=position(routes,r)
    const rest=r.survey.camp,site=routes.sites[pick],cell=chart(routes).at(p)
    const title=rest?cell.label:routes.sites[r.at].title
    let fare=''
    if(site&&!stop){
      try{
        const q=Walk.preview(routes,r,state(),xy(site),pick)
        fare='<h3>'+esc(site.title)+'</h3>'+div(site.hint)+
          div(A.span(q.minutes)+' · on foot · arrival '+A.hour(q.arrival),'ticket')+
          action('go','Walk to '+site.title,'depart')
      }catch(e){fare=div(e.message,'warning')}
    }
    leaf.innerHTML='<small>Current position</small><h3>'+esc(title)+'</h3>'+
      div(stop||'Click open ground to walk, or pick a destination below.',stop?'warning':'hint')+
      (rest?picket()+campButton():'')+fare+(rest?'':app.townActions?.()||'')+
      (roads().length?'<small>Freight line</small>'+list(roads(),true):'')+
      '<small>Overland</small>'+list(known().filter(k=>!roads().includes(k)))
    bind('go',()=>depart(xy(site),pick))
    bindCamp()
    app.bindTown?.(act)
  }
  function campButton(){
    const r=ledger()
    return app.camp&&!r.survey.local&&(r.survey.camp||r.trip?.done)?action('goOutside','Explore this ground','northAction'):''
  }
  function bindCamp(){
    bind('goOutside',()=>act(app.camp))
  }
  function draw(){
    const focused=dialog.open&&dialog.contains(document.activeElement)?document.activeElement:null
    const r=ledger(),t=r.trip,sites=atlas().sites,s=state()
    const targets=known(),posts=roads(),call=R.currentCall(r)
    if(!targets.includes(pick))pick=posts[0]||''
    const line=t?t.to:pick,place=sites[line]
    mark=plot($('survey'),atlas(),r,line,call||t?.mode==='freight'||notes?[]:targets)
    const underway=t&&call?.state!=='at'
    if(underway&&!loading&&!compulsory(call)){
      // No lookup on hover, no request for a hidden encounter. A pause
      // can finish preparing a disclosed stop without advancing the ledger.
      const known=call?roadCard(app.root,call):!t.calls.some(c=>c.state==='ahead')&&sites[t.to]
      if(known?.map)app.prepareRoad(known.map)
    }
    $('returnMap').disabled=Walk.underGlass(r)||loading
    $('roadLog').textContent=notes?'Itinerary':'Road book'
    $('roadLog').disabled=$('roadSlots').disabled=loading
    const from=sites[r.at]
    if(notes){
      const c=A.calendar(r,s.clockMin)
      const orders=app.orders?.()||''
      leaf.innerHTML='<small>Dispatches · newest first</small><h3>Road book</h3>'+
        div('Border vote in '+r.base+' days. Clearance appeal expires in '+r.deadline+' days.','small')+
        div('Overland travel and town jobs share the same clock. Wait or scout below.','small')+
        (!t&&!app.locked()?action('roadWait','Wait 6 hours here')+action('scout','Scout the next leg · 1 hour','northAction',!!r.events.scout):'')+
        orders+'<div class="notes">'+r.history.slice().reverse().map(x=>'<p><small>Day '+
          Math.max(1,1+Math.floor((x.at-r.filed)/A.DAY))+' · '+A.hour(x.at)+'</small>'+esc(x.line)+'</p>').join('')+'</div>'+
        (dev?action('dayAdvance','Development · advance 24 hours'):'')
      bind('roadWait',()=>wait(360));bind('scout',()=>{r.events.scout=true;wait(60)})
      bind('dayAdvance',()=>wait(1440))
      app.bindOrders?.(draw)
    }else if(t){
      const goal=place?.title||chart(atlas()).at(t.walk.goal).label
      const walk=t.mode==='foot'
      const id=walk&&!running&&r.survey.beacon
      const sight=id&&!call?'<small>Sighted</small>'+list([id])+div(sites[id].hint,'small'):''
      leaf.innerHTML='<small>'+esc(t.walk?'On foot · '+station(t.walk.goal):from.title+'  →')+'</small><h3>'+esc(goal)+'</h3>'+
        div(t.walk?'Cross-country · '+A.hour(s.clockMin+t.minutes-t.done)+' arrival':R.terrain[t.kind].name+' · '+(walk?'on foot':'in the freight wagon'))+
        '<progress max="1" value="0" id="miles"></progress><div id="remaining" class="ticket"></div>'+
        (loading?div('Making the crossing…'):call?app.advisory(call):
          sight+picket()+action('resumeTrip',running?'Pause':'Resume trip','depart')+action('coverMiles','To the next stop')+
          (t.walk?'<div id="signals"></div>':'')+
          (walk?div('Click another point to change course. Space pauses your walk.','small')+
            action('halt','End walk here','northAction',!t.done&&!t.walk)+(!running?campButton():'')+
            (!running?'<small>Known places</small>'+list(targets.filter(other=>other!==id)):''):
            div('The wagon stays on the freight line. Pause to save.','small')))
      bind('resumeTrip',()=>{if(running)pause();else run()})
      bind('coverMiles',()=>{running=false;move(t.minutes)})
      bind('halt',()=>{
        Walk.halt(atlas(),r);pick='';pause()
      })
      bindCamp()
      if(call&&!loading)app.actions(call,act)
    }else if(!posts.includes(pick)){
      walkPanel(app.locked())
    }else{
      const q=pick&&R.quote(atlas(),r,s,pick,mode,standing())
      const fare=pick&&R.quote(atlas(),r,s,pick,'freight').fare
      const stop=app.locked(),extra=app.townActions?.()||''
      const leg=k=>'<button class="method" data-mode="'+k+'" aria-pressed="'+(mode===k)+'">'+
        (k==='foot'?'On foot<span>Free':'Caravan<span>$'+fare)+'</span></button>'
      leaf.innerHTML='<small>From '+esc(from.title)+'</small>'+
        div('Click open ground to walk, or choose a road.','small')+
        '<div>'+list(posts,true)+'</div>'+
        (q?'<h3>'+esc(place.title)+'</h3>'+div(place.hint)+
          '<div class="fare">'+leg('foot')+leg('freight')+'</div><div class="ticket">'+
          esc(R.terrain[q.kind].name)+(q.pass?' · '+esc(({artie:'wagon pass',sneed:'tunnel',cass:'dispatch pass',ferry:'ferry'})[q.pass]):'')+
          '<br>'+A.span(q.minutes)+' · arrival '+A.hour(q.arrival)+(q.night?' · night start':'')+
          '<br>Road trouble '+Math.round(100*encounterRate(state(),q.risk)/101)+'%'+(r.events.scout?' · scouted':'')+
          (q.credit?' · '+(q.credit>0?'friendly locals watching':'hostile locals'):'')+
          (q.expires?div('The appeal will expire on this trip.','warning'):'')+'</div>'+
          (stop?div(stop,'warning'):action('go',s.caps<q.fare?'Not enough caps':'Set out for '+place.title,'depart',s.caps<q.fare))
        :div(stop||'Ask around for the next stretch of open road.'))+extra+(targets.length>posts.length?'<small>Overland</small>'+list(targets.filter(id=>!posts.includes(id))):'')
      bind('go',()=>{Walk.ticket(atlas(),r,s,pick,mode,app.deal,standing());app.live.refresh();app.checkpoint();run()})
      app.bindTown?.(act)
    }
    if(!notes&&!loading){
      if(!t&&!r.survey.camp)knownStreets()
      takeDuty()
    }
    head()
    // Booking, clicking Pause and redrawing an SVG route all replace
    // their controls. Keep tab order at the same action when possible.
    if(focused&&!focused.isConnected){
      const {id,dataset}=focused
      const next=id&&$(id)||[...dialog.querySelectorAll('button')].find(b=>
        dataset.post&&b.dataset.post===dataset.post||dataset.mode&&b.dataset.mode===dataset.mode)
      if(next&&!next.disabled)next.focus({preventScroll:true})
      else dialog.focus({preventScroll:true})
    }
  }
  function wait(n){
    app.advance(n)
    if(state().hp<=0)return dismiss()
    A.announce(ledger(),state().clockMin,n===60?'You watch the freight traffic for an hour to scout the road ahead.':'Waited '+A.span(n)+' at '+app.current()+'.')
    app.checkpoint();draw()
  }
  dialog.addEventListener('click',e=>{
    const key=e.target.closest('[data-post]')?.dataset.post
    const transport=e.target.closest('[data-mode]')?.dataset.mode
    if(key)select(key)
    if(transport){mode=transport;draw()}
  })
  // Some browsers focus the body if a button disappears during a click.
  // The modal chart still owns the shortcuts until it yields to Records.
  window.addEventListener('keydown',e=>{
    if(!dialog.open||app.slotsOpen()||loading||e.defaultPrevented||cursor.key(e)||e.repeat)return
    if(e.key==='Enter'&&e.target.dataset?.post){e.preventDefault();select(e.target.dataset.post)}
    if(['F2','F6','F7',' '].includes(e.key)){
      if(e.key===' '&&!running){
        if(ledger().trip&&!R.currentCall(ledger())&&!notes&&e.target.tagName!=='BUTTON'){e.preventDefault();run()}
        return
      }
      e.preventDefault()
      if(e.key==='F2')close()
      else if(e.key==='F6'){
        pause()
        const error=app.quick()
        $('wireNews').textContent=error||'Quick save · '+A.watch(ledger(),state().clockMin)
      }
      else if(e.key==='F7')slots()
      else pause()
    }
  })
  // One clock increment per tick. Pausing, saving or changing tabs never
  // spends time for a road the player has not travelled.
  let generation=0
  function run(){
    running=true;draw()
    const id=++generation
    let last=performance.now(),fraction=0
    function frame(now){
      if(!running||generation!==id||!dialog.open)return
      if(document.hidden||app.slotsOpen())return pause()
      if(now-last>=40){
        const trip=ledger().trip
        const delta=fraction+(now-last)*(trip.walk ? .17:trip.minutes/5000)
        fraction=delta-Math.floor(delta)
        last=now
        if(delta>=1)move(Math.min(trip.minutes,Math.floor(delta)))
      }
      if(running)requestAnimationFrame(frame)
    }
    requestAnimationFrame(frame)
  }
  function move(n){
    const r=ledger()
    const first=Object.keys(r.survey.lines||{}).length,known=r.survey.cuts
    const found=Walk.advance(app.root,r,state(),n,app.advance,app.live.skill('outdoorsman'),standing(),true,app.live.stat('luck'))
    if(state().hp<=0)return dismiss()
    head()
    if(R.currentCall(r))return encounter(R.currentCall(r))
    if(r.trip.done===r.trip.minutes){
      if(r.trip.to)return act(()=>app.land(r.trip.to))
      Walk.arrive(atlas(),r,state().clockMin)
      pick=found[0]||''
      pause()
    }else if(found.length||r.survey.cuts!==known||Object.keys(r.survey.lines||{}).length>first){
      if(r.trip.walk)pause()
      else draw()
    }
  }
  function encounter(call){
    running=false
    app.contact(call)
    app.checkpoint()
    // Persist the minute, receipt and ticket together before the async
    // crossing. A cold restart at this point re-enters the same map.
    app.auto()
    if(compulsory(call))return act(()=>app.enterCall(call))
    draw()
  }
  function pause(){
    running=false;app.checkpoint()
    if(dialog.open)draw()
  }
  function slots(){if(!loading){pause();app.menu()}}
  async function act(fn){
    if(loading)return
    loading=true;running=false;draw()
    try{
      const stay=await fn()
      app.checkpoint()
      if(stay!=='map')dismiss()
    }catch(e){
      // A failed city handoff can restore a fresh frame and close the
      // chart. Keep the compulsory ticket locked and offer only retry.
      if(!dialog.open&&compulsory(R.currentCall(ledger())))dialog.showModal()
      app.flash(e.message);$('wireNews').textContent=e.message
      console.error(e)
    }finally{
      loading=false
      if(dialog.open){draw();dialog.focus()}
    }
  }
  function show(method){
    if(dialog.open||loading||!app.free())return
    Walk.chartParty(atlas(),ledger())
    atCounter=method==='freight'
    notes=false;pick='';mode=atCounter?'freight':'foot';leaf.scrollTop=0
    const call=R.currentCall(ledger())
    if(call?.state==='warned'){
      dialog.showModal()
      encounter(call)
    }else{
      draw()
      dialog.showModal()
    }
    if($('returnMap').disabled)dialog.querySelector('button:enabled')?.focus()
  }
  function dismiss(){
    running=false;generation++
    cursor.clear()
    dialog.close();app.focus()
  }
  function close(){
    if(loading)return
    if(notes){notes=false;draw();return}
    if(Walk.underGlass(ledger())){pause();return}
    dismiss()
  }
  dialog.oncancel=e=>{e.preventDefault();close()}
  $('returnMap').onclick=close
  $('roadSlots').onclick=slots
  $('roadLog').onclick=()=>{notes=!notes;leaf.scrollTop=0;pause()}
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&running)pause()})
  return {show,warm,dismiss,draw,get open(){return dialog.open}}
}
