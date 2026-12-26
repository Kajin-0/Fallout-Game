import * as W from './world.mjs'
import {stamp} from './rotations.mjs'
import {activities} from './content.mjs'
import {$,esc,on,row,btn,num,area,value,number,select,confirmForm,close,toggle} from './forms.mjs'

// A day is circular. Its last assignment carries through midnight. Stop
// cells are always picked from the compiled walk graph, never screen space.
export function roster(api,a,point){
  const {doc,scene}=api.state()
  const slots=a.shifts||[]
  const links=doc.actors.filter(t=>t!==a)
  const detail=t=>stamp(t.at)+' · '+(t.when?'◆ ':'')+t.kind+'   '+(t.cell?'('+t.cell.join(', ')+')':'↻')
  const rows=slots.map((t,i)=>row(btn('shift'+i,detail(t)),btn('moveShift'+i,'Move','',t.cell?'':'disabled'),
    btn('forget'+i,'Remove'))).join('')
  const list=links.map((t,i)=>toggle('friend'+i,esc(t.name),a.friends?.includes(t.id))).join('')
  const body='<div class="wide"><section class="rotations"><h3>Daily round</h3>'+
    rows+row(btn('newStop','+ Place stop','affirm'),a.patrol?.length?btn('onPatrol','+ Resume patrol'):'')+
    '<p>Each stop lasts until the next, across midnight. Pick the time to edit a stop. Shops only trade on work shifts. Choose Patrol on the map to trace a route. ◆ marks a conditional stop.</p></section>'+
    '<section><h3>Local ties</h3>'+toggle('onWatch','Takes reports',doc.watchIds?.includes(a.id))+
    '<p>Whose death does this person take to heart? This link works one way.</p>'+list+'</section></div>'
  const back=()=>roster(api,a,point)
  const live=m=>m.actors.find(b=>b.id===a.id)
  function saveLinks(m){
    const who=live(m)
    const keys=links.filter((t,i)=>$('friend'+i).checked).map(t=>t.id)
    if(keys.length)who.friends=keys
    else delete who.friends
    const guards=new Set(m.watchIds)
    if($('onWatch').checked)guards.add(a.id)
    else guards.delete(a.id)
    if(guards.size)m.watchIds=[...guards]
    else delete m.watchIds
  }
  confirmForm(api,a.name+'   /   Daily round',body,'Apply ties',()=>api.edit(saveLinks))
  for(const check of $('body').querySelectorAll('input[type=checkbox]'))check.onchange=()=>{
    for(const b of $('body').querySelectorAll('.rotations button'))b.disabled=true
    $('commitForm').textContent='Apply ties before editing stops'
  }
  function commit(stop,i){
    const next=slots.filter((_,n)=>i!==n)
    if(stop){
      if(next.some(t=>t.at===stop.at))throw Error('Choose a different minute for each stop.')
      next.push(stop)
    }
    return api.edit(m=>{
      const t=live(m)
      if(next.length)t.shifts=next.sort((a,b)=>a.at-b.at)
      else delete t.shifts
    })
  }
  function specify(cell,i){
    const old=slots[i]
    const at=old?.at??((slots.at(-1)?.at??180)+180)%1440
    const kinds=cell?activities.filter(k=>k!=='patrol'):['patrol']
    const fields=row(num('stopH','Hour',Math.floor(at/60),0,23),num('stopM','Minute',at%60,0,59),
      select('activity','Task',kinds,old?.kind||kinds[0]))+
      (cell?select('atPost','Facing at '+cell.join(', '),['NE','E','SE','SW','W','NW'].map((v,i)=>[i,v]),old?.dir??a.dir??2)+
      area('shiftLine','Greeting on arrival',old?.line,2):'<p>Follow the marked patrol until the next assignment.</p>')+
      area('shiftWhen','Only when · condition JSON, blank for daily',old?.when?JSON.stringify(old.when):'',2)
    confirmForm(api,a.name+'   /   Assignment',fields,'Save stop',()=>{
      const t={at:60*number('stopH')+number('stopM'),kind:value('activity')}
      if(value('shiftWhen').trim())t.when=JSON.parse(value('shiftWhen'))
      if(cell)Object.assign(t,{cell,dir:Number(value('atPost')),line:value('shiftLine')})
      return commit(t,i)
    })
    on('cancelForm',back)
  }
  function place(i){
    close()
    point('Choose a stop for '+a.name+' · Esc cancels',c=>{
      if(c===scene.start||doc.exits?.some(e=>e.cell[0]===c.col&&e.cell[1]===c.row)||
          !W.route(scene.at(a),c)&&c!==scene.at(a)){
        api.toast('Pick a clear stop connected to the resident’s home.',true)
        return false
      }
      specify([c.col,c.row],i)
    })
  }
  on('newStop',()=>place(-1))
  on('onPatrol',()=>specify(null,-1))
  slots.forEach((t,i)=>{
    on('shift'+i,()=>specify(t.cell,i))
    on('moveShift'+i,()=>place(i))
    on('forget'+i,()=>{if(commit(null,i)!==false)close()})
  })
}
