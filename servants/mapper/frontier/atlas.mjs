import {$,esc} from '../forms.mjs'
import * as R from './roads.mjs'
import * as A from './almanac.mjs'
import {survey,plot} from './survey.mjs'

export function atlas(app,dev){
  const dialog=$('road'),leaf=$('route')
  const ledger=()=>app.active.road
  const standing=()=>app.field?.visit.standing||app.active.field?.visit.standing
  const state=()=>app.live.state
  const atlas=()=>app.root.routes
  const choices=()=>R.links(atlas(),ledger().at).filter(l=>ledger().known[l.b]&&atlas().sites[l.b]?.map).map(l=>l.b)
  let notes=false,mode='foot',pick='',running=false,drawn=false,loading=false,mark
  const div=(line,cls='hint')=>'<div class="'+cls+'">'+esc(line)+'</div>'
  const action=(id,text,cls='northAction',off=false)=>'<button id="'+id+'" class="'+cls+'"'+(off?' disabled':'')+'>'+esc(text)+'</button>'
  function bind(id,fn){if($(id))$(id).onclick=fn}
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
    mark?.(ratio)
  }
  function select(id){
    if(!choices().includes(id)||ledger().trip||loading)return
    pick=id;notes=false;draw()
  }
  function draw(){
    const focused=dialog.open&&dialog.contains(document.activeElement)?document.activeElement:null
    const r=ledger(),t=r.trip,sites=atlas().sites,s=state()
    const targets=choices()
    if(!targets.includes(pick))pick=targets[0]
    const line=t?.to||pick,place=sites[line]
    if(!drawn){survey($('relief'));drawn=true}
    mark=plot($('survey'),atlas(),r,line,t?[]:targets,dev)
    const call=R.currentCall(r)
    const underway=t&&call?.state!=='at'
    if(underway&&!loading){
      // No lookup on hover, no request for a hidden encounter. A pause
      // can finish preparing a disclosed stop without advancing the ledger.
      const known=call?app.root.encounters.find(c=>c.id===call.id):!t.calls.some(c=>c.state==='ahead')&&sites[t.to]
      if(known?.map)app.prepareRoad(known.map)
    }
    $('returnMap').disabled=!!underway||loading
    $('roadLog').textContent=notes?'Itinerary':'Road book'
    $('roadLog').disabled=$('roadSlots').disabled=loading
    const from=sites[r.at]
    if(notes){
      const c=A.calendar(r,s.clockMin)
      const orders=app.orders?.()||''
      leaf.innerHTML='<small>Dispatches · newest first</small><h3>Road book</h3>'+
        div('Border vote after '+r.base+' days. Appeal expires after '+r.deadline+'.','small')+
        div('Travel and work count against the same clock. Wait for another shift below.','small')+
        (!t&&!app.locked()?action('roadWait','Wait 6 hours here')+action('scout','Scout the next leg · 1 hour','northAction',!!r.events.scout):'')+
        orders+'<div class="notes">'+r.history.slice().reverse().map(x=>'<p><small>Day '+
          Math.max(1,1+Math.floor((x.at-r.filed)/A.DAY))+' · '+A.hour(x.at)+'</small>'+esc(x.line)+'</p>').join('')+'</div>'+
        (dev?action('dayAdvance','Development · advance 24 hours'):'')
      bind('roadWait',()=>wait(360));bind('scout',()=>{r.events.scout=true;wait(60)})
      bind('dayAdvance',()=>wait(1440))
      app.bindOrders?.(draw)
    }else if(t){
      leaf.innerHTML='<small>'+esc(from.title)+' &nbsp; →</small><h3>'+esc(place.title)+'</h3>'+
        div(R.terrain[t.kind].name+' · '+(t.mode==='foot'?'on foot':'in the freight wagon'))+
        '<progress max="1" value="0" id="miles"></progress><div id="remaining" class="ticket"></div>'+
        (loading?div('Making the crossing…'):call?app.advisory(call):
          action('resumeTrip',running?'Pause':'Resume trip','depart')+action('coverMiles','To the next stop')+
          div('Pause to save. The same stretch of road will be waiting.','small'))
      bind('resumeTrip',()=>{if(running)pause();else run()})
      bind('coverMiles',()=>{running=false;move(t.minutes)})
      if(call&&!loading)app.actions(call,act)
    }else{
      const q=pick&&R.quote(atlas(),r,s,pick,mode,standing())
      const fare=pick&&R.quote(atlas(),r,s,pick,'freight').fare
      const stop=app.locked(),extra=app.townActions?.()||''
      const leg=k=>'<button class="method" data-mode="'+k+'" aria-pressed="'+(mode===k)+'">'+
        (k==='foot'?'On foot<span>Free':'Caravan<span>$'+fare)+'</span></button>'
      leaf.innerHTML='<small>From '+esc(from.title)+'</small>'+
        '<div>'+targets.map(id=>'<button class="post" data-post="'+id+'" aria-pressed="'+(line===id)+'">'+
          esc(sites[id].title)+' <span>'+A.span(R.quote(atlas(),r,s,id).minutes)+'</span></button>').join('')+'</div>'+
        (q?'<h3>'+esc(place.title)+'</h3>'+div(place.hint)+
          '<div class="fare">'+leg('foot')+leg('freight')+'</div><div class="ticket">'+
          esc(R.terrain[q.kind].name)+(q.pass?' · '+esc(({artie:'wagon pass',sneed:'tunnel',cass:'dispatch pass',ferry:'ferry'})[q.pass]):'')+
          '<br>'+A.span(q.minutes)+' · arrival '+A.hour(q.arrival)+(q.night?' · night start':'')+
          '<br>Road trouble '+q.risk+'%'+(r.events.scout?' · scouted':'')+
          (q.credit?' · '+(q.credit>0?'neighbors on watch':'bad blood'):'')+
          (app.outlook()?'<br>'+esc(app.outlook()):'')+
          (q.expires?div('The appeal will expire on this trip.','warning'):'')+'</div>'+
          (stop?div(stop,'warning'):action('go',s.caps<q.fare?'Not enough caps':'Set out for '+place.title,'depart',s.caps<q.fare))
        :div(stop||'Ask around for the next stretch of open road.'))+extra
      bind('go',()=>{R.book(atlas(),r,s,pick,mode,app.deal,standing());app.live.refresh();app.checkpoint();run()})
      app.bindTown?.(act)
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
    A.announce(ledger(),state().clockMin,n===60?'You watch the freight traffic for an hour.':'Passed '+A.span(n)+' at '+app.current()+'.')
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
    if(!dialog.open||e.repeat||app.slotsOpen()||loading||e.defaultPrevented)return
    if(e.key==='Enter'&&e.target.dataset?.post){e.preventDefault();select(e.target.dataset.post)}
    if(['F2','F6','F7',' '].includes(e.key)){
      if(e.key===' '&&!running)return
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
    let last=performance.now()
    function frame(now){
      if(!running||generation!==id||!dialog.open)return
      if(document.hidden||app.slotsOpen())return pause()
      if(now-last>=80){
        last=now
        move(Math.max(1,Math.ceil(ledger().trip.minutes/62)))
      }
      if(running)requestAnimationFrame(frame)
    }
    requestAnimationFrame(frame)
  }
  function move(n){
    const r=ledger()
    R.advance(r,state(),n,app.advance)
    head()
    if(R.currentCall(r))return pause()
    if(r.trip.done===r.trip.minutes)return act(()=>app.land(r.trip.to))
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
      app.flash(e.message);$('wireNews').textContent=e.message
      console.error(e)
    }finally{
      loading=false
      if(dialog.open){draw();dialog.focus()}
    }
  }
  function show(){
    if(dialog.open||loading||!app.free())return
    notes=false;pick='';mode='foot'
    draw()
    dialog.showModal()
    if($('returnMap').disabled)dialog.querySelector('button:enabled')?.focus()
  }
  function dismiss(){
    running=false;generation++
    dialog.close();app.focus()
  }
  function close(){
    if(loading)return
    if(notes){notes=false;draw();return}
    if(ledger().trip&&R.currentCall(ledger())?.state!=='at'){pause();return}
    dismiss()
  }
  dialog.oncancel=e=>{e.preventDefault();close()}
  $('returnMap').onclick=close
  $('roadSlots').onclick=slots
  $('roadLog').onclick=()=>{notes=!notes;leaf.scrollTop=0;pause()}
  return {show,dismiss,draw,get open(){return dialog.open}}
}
