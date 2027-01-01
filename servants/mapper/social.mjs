// Incident memory belongs to an observer in one visited area. It contains
// only facts that actor could know, never a live path or a world-wide alarm.
import {stamp} from './rotations.mjs'
import {integer,object} from './content.mjs'

const ranks={pocket:1,assault:2,killing:3}
const living=t=>t&&!t.dead&&!t.downed&&t.hp>0&&!t.ko&&!t.stun
const armed=t=>t.weapon||t.brawler
const human=t=>t?.isNpc&&!t.isDog&&!t.isRat&&t.faction!=='creature'
const valid=(v,names)=>names.includes(v)
export function validReports(r,map,now){
  if(r===undefined)return true
  const names=(map.actors||[]).map(a=>a.id)
  return object(r)&&Object.entries(r).every(([id,m])=>{
    if(!valid(id,names)||!object(m))return false
    if(!Object.keys(m).every(k=>['shut','lost','alarm','account','returning'].includes(k)))return false
    const h=m.alarm,c=m.account
    return (m.shut===undefined||integer(m.shut,0,now+240))&&
      (m.returning===undefined||typeof m.returning==='boolean')&&
      (m.lost===undefined||m.lost!==id&&valid(m.lost,names))&&
      (h===undefined||object(h)&&Number.isFinite(h.x)&&Number.isFinite(h.y)&&
        h.x>=0&&h.y>=0&&h.x<=map.width&&h.y<=map.height&&integer(h.at,0,now))&&
      (c===undefined||object(c)&&valid(c.id,names)&&Object.hasOwn(ranks,c.kind)&&integer(c.at,0,now)&&
        (c.sent===undefined||valid(c.sent,names)))
  })
}
export function neighbors(session){
  const {api,visit}=session
  const enabled=()=>session.root.routes||session.map.watchIds||session.map.actors?.some(a=>a.friends?.length)
  const now=()=>api.state.clockMin
  const spec=id=>session.map.actors?.find(a=>a.id===id)
  const get=id=>session.area.reports?.[id]
  const record=id=>((session.area.reports??={})[id]??={})
  const watch=t=>!!session.map.watchIds?.includes(t.id)
  const close=(a,b,n)=>api.distance(a,b)<=n&&!session.zone.mapper.trace(a,b,'sight')
  function shutter(a,hours){
    if(!a?.shop)return
    const m=record(a.id)
    m.shut=Math.max(m.shut||0,now()+60*hours)
  }
  function loss(a,t,v){
    if(!a?.friends?.includes(v.id)||get(a.id)?.lost)return
    record(a.id).lost=v.id
    shutter(a,4)
    if(!api.battle())api.say(t,v.name+'? Hey. Come on.')
  }
  function identify(w,v,kind){
    const a=spec(w.id)
    if(!a||!spec(v.id))return
    const m=record(a.id)
    if(watch(w)||a.ai==='investigate')delete m.alarm
    if(kind==='killing')loss(a,w,v)
    if(m.account&&ranks[m.account.kind]>ranks[kind])return
    if(m.account?.id===v.id&&m.account.kind===kind&&m.account.at===now())return
    m.account={id:v.id,kind,at:now()}
    if(watch(w))m.account.sent=w.id
    shutter(a,w===v?2:1)
  }
  function observe(w,{direct,heard,loud,where,visible,seen}){
    if(!enabled()||!human(w))return
    const a=spec(w.id)
    if(!a)return
    for(const v of visible)if(v.dead)loss(a,w,v)
    const known=seen.find(v=>v.dead&&a.friends?.includes(v.id))||seen.find(v=>v.dead)||(direct?w:seen[0])
    if(known)return identify(w,known,known.dead?'killing':'assault')
    if(!heard||!loud)return
    // The sound of a wall strike is a reason to check a corner. It
    // carries no ID, no accusation and no faction or merchant penalty.
    if((watch(w)||a.ai==='investigate')&&where){
      const at=session.zone.mapper.scene.at(where)
      if(at)record(w.id).alarm={x:at.x,y:at.y,at:now()}
    }
  }
  // Resolve the game's existing witness set here, before its district
  // politics. An unobserved victim can report later if still alive.
  function charges(reports){
    if(!enabled())return false
    const fines=new Map()
    let karma=0
    for(const v of reports){
      const before=v.reported||0,degree=v.dead?2:1
      if(before>=degree||!spec(v.id))continue
      v.reported=degree
      const side=v.faction||'neutral'
      const cost=(degree===2?3:1)-(before?1:0)
      fines.set(side,Math.max(fines.get(side)||0,cost))
      karma=Math.max(karma,(degree===2?25:5)-(before?5:0))
    }
    if(karma)api.karma(-karma)
    for(const [k,n] of fines){
      visit.standing[k]=Math.max(-100,(visit.standing[k]||0)-n)
      api.note('Word gets around. '+k+' standing −'+n+'.')
    }
    return true
  }
  function stolen(t,fights){
    if(!enabled()||!t||!spec(t.id))return false
    const last=get(t.id)?.account
    identify(t,t,'pocket')
    for(const a of session.map.actors||[]){
      const w=api.actor(a.id)
      if(!w||w===t||!living(w)||!human(w)||!(watch(w)||w.faction===t.faction||a.friends?.includes(t.id)))continue
      if(!w.blind&&close(w,t,10)&&close(w,api.player,10))identify(w,t,'pocket')
      else if((watch(w)||a.ai==='investigate')&&api.distance(w,t)<=4)
        observe(w,{direct:false,heard:true,loud:true,where:t,visible:[],seen:[]})
    }
    if(last?.kind!=='pocket'||last.at!==now()){
      visit.standing[t.faction]=Math.max(-100,(visit.standing[t.faction]||0)-1)
      api.karma(-1)
    }
    if(fights)api.fight(t)
    return true
  }
  function account(a){
    const m=get(a?.id)
    if(!m)return ''
    const c=m.account,who=spec(c?.id)
    if(c&&who){
      const follow=c.sent&&c.sent!==a.id?' '+spec(c.sent).name+' knows too.':''
      if(c.kind==='pocket')return '“You keep those hands where I can see them.”'+follow
      if(c.kind==='killing')return '“I watched you kill '+who.name+'.”'+follow
      return (c.id===a.id?'“I haven’t forgotten what you did to me.”':'“I saw you go for '+who.name+'.”')+follow
    }
    if(m.lost)return '“I keep thinking I ought to set a place for '+spec(m.lost).name+'.”'
    if(m.alarm&&now()-m.alarm.at<12)return '“Heard something. Couldn’t see who.”'
    return ''
  }
  function closing(a){
    const till=get(a?.id)?.shut
    if(!a?.shop||!(till>now()))return ''
    return 'Shutters down. Back '+(Math.floor(till/1440)>Math.floor(now()/1440)?'tomorrow ':'')+'at '+stamp(till%1440)+'.'
  }
  function opinion(a){
    const c=get(a?.id)?.account
    return c?-Math.min(5,ranks[c.kind]+(a.friends?.includes(c.id)?2:0)):0
  }
  function watches(active){
    if(!enabled())return
    const m=session.zone.mapper
    const people=session.map.actors||[]
    const present=a=>a&&active(a)&&!visit.away[a.id]
    const sentries=(session.map.watchIds||[]).map(spec).filter(present).map(a=>api.actor(a.id)).filter(living)
    for(const a of people){
      if(!present(a)||!get(a.id)&&!a.friends?.length)continue
      const t=api.actor(a.id)
      if(!living(t)||t.prone||t.escape||t.resting)continue
      if(!get(a.id)?.lost&&!t.blind)for(const id of a.friends||[]){
        if(!visit.deaths[id]||!present(spec(id)))continue
        const v=api.actor(id)
        if(v?.dead&&close(t,v,5)){loss(a,t,v);break}
      }
      const r=get(a.id)
      if(!r)continue
      if(t.investigate?.social)delete t.investigate
      if(t.hostile)continue
      const c=r.account
      const seek=point=>{
        t.investigate={x:point.x,y:point.y,social:true}
        if(!a.shifts?.length&&!a.patrol?.length)r.returning=true
      }
      if(c&&!c.sent&&now()-c.at<=45&&sentries.length){
        const guards=sentries.filter(u=>u!==t).sort((u,v)=>api.distance(t,u)-api.distance(t,v))
        const guard=guards[0]
        if(guard&&close(t,guard,2.5)&&!m.trace(t,guard,'sound')){
          c.sent=guard.id
          const v=api.actor(c.id)
          // Seeing a survivor hurt never proves what later killed them.
          if(c.kind!=='pocket'&&v&&(!v.dead||c.kind==='killing'))charges([v])
          api.say(t,c.kind==='pocket'?'That’s the thief.':'The one I told you about.')
          if(armed(guard)){
            guard.watch=true;guard.hostile=true;api.sync(guard)
          }
        }else if(guard){
          seek(guard)
          continue
        }
      }
      if(r.alarm){
        if(now()-r.alarm.at>12||close(t,r.alarm,1.5)){
          delete r.alarm
          api.say(t,'Nothing here now.')
        }else{
          seek(r.alarm)
          continue
        }
      }
      if(r.returning){
        if(m.scene.at(a)===m.scene.at(t))delete r.returning
        else t.investigate={x:a.x,y:a.y,social:true,home:true}
      }
    }
  }
  let undo
  function remember(){
    undo={standing:structuredClone(visit.standing),reports:structuredClone(session.area.reports)}
  }
  function rollback(){
    if(!undo)return
    visit.standing=undo.standing
    if(undo.reports)session.area.reports=undo.reports
    else delete session.area.reports
    undo=null
  }
  return {watch,observe,charges,stolen,account,closing,opinion,watches,remember,rollback}
}
