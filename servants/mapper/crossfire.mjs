// Allegiance belongs to this group of travellers, never the outfit or
// global faction. The player's red targets remain distinct from initiative.
import {inLane} from './tactics.mjs'
const alive=t=>t&&!t.dead&&!t.downed&&t.hp>0
const able=t=>alive(t)&&!t.withdrawn
export function fieldSides(session){
  const {api,area,map}=session
  const specs=new Map(map.actors.map(a=>[a.id,a]))
  const spec=t=>specs.get(t?.id)
  const roster=()=>api.present().filter(t=>spec(t))
  const lane=(a,b,channel)=>session.zone.mapper.trace(a,b,channel)
  const near=(a,b,max)=>api.distance(a,b)<=max&&!lane(a,b,'sight')
  function sees(t,b){
    return near(t,b,t.blind?1.5:Math.max(7,(t.perception||5)+5))
  }
  const rivals=(a,b)=>!!spec(a)?.opposed&&spec(a).opposed===spec(b)?.side
  const enemy=(a,b)=>b===api.player||b===api.partner()?a.hostile&&!a.watch:rivals(a,b)
  function active(t,present=roster()){
    return able(t)&&(t.hostile&&!t.watch||present.some(u=>able(u)&&rivals(t,u)))
  }
  function queue(){
    const all=roster()
    return all.filter(t=>active(t,all))
  }
  // An audible shot is not identification. A local witness must be
  // capable of seeing the assault. No surviving witness leaves this map
  // to file a warrant or accuse a story faction.
  function provoke(t){
    if(!spec(t)||t.dead)return
    if(!t.hostile&&(!spec(t).opposed||spec(t).charge))t.assaulted=true
    t.hostile=true;t.watch=false;delete t.withdrawn
    api.sync(t)
  }
  function witness(targets,source){
    if(source!==api.player&&source!==api.partner())return
    const all=roster()
    for(const v of targets){
      if(!spec(v))continue
      if(alive(v)&&!v.hostile)provoke(v)
      for(const t of all){
        if(!able(t)||t.ko||t.stun||t.blind||!near(t,v,10)||!near(t,source,12))continue
        if(spec(t).side===spec(v).side&&t!==v){t.hostile=true;t.watch=false;api.sync(t)}
        else if(rivals(t,v))t.aided=true
      }
    }
  }
  function begin(){
    if(area.flags.volley||!map.actors.some(a=>a.opposed))return false
    const fighters=queue()
    if(!fighters.length)return false
    if(!api.observe())return false
    area.flags.volley=true
    return true
  }
  function talk(t){
    if(!spec(t)||t.hostile||t.dead)return false
    const enemies=roster().filter(u=>rivals(t,u))
    const guarded=spec(t).charge
    const line=t.withdrawn?'“I’m through. Let me walk.”':enemies.some(able)?
      (guarded?'“Get down! They can see us from the road.”':'“Clear my line!”'):
      guarded?(t.aided?'“You kept me off the manifest. They charge double for a body.”':'“I’ll count what’s left when the dust settles.”'):
      enemies.some(u=>u.dead)?'“That’s it. Nobody else needs to die here.”':'“We’re moving on.”'
    api.show(map.title,t.name,line,[['Step away.',()=>api.hide()]],'dialogue',undefined,t)
    return true
  }
  function legal(a,b,w,from=a){
    if(!able(a)||!enemy(a,b)||!(b===api.player?api.state.hp>0:alive(b))||
       lane(from,b,w?.capacity?'shot':'interact')||lane(from,b,'sight'))return false
    const dx=Math.hypot(from.x-b.x,from.y-b.y)
    if(!w)return a.isRat||a.isDog?(from.cell||from).near.includes(b.cell):dx<=148
    if(Math.max(1,Math.round(dx/84))>w.range)return false
    if(!w.capacity)return true
    const other=[...roster(),api.player,api.partner()]
    return !other.some(t=>t&&t!==a&&t!==b&&!t.dead&&!t.downed&&inLane(from,b,t,a.weapon==='smg10'?72:32,a.weapon==='smg10'?96:0))
  }
  function choose(a,w,ap,attacks){
    const targets=roster().filter(t=>alive(t)&&rivals(a,t))
    if(a.hostile&&!a.watch){
      targets.push(api.player)
      if(alive(api.partner()))targets.push(api.partner())
    }
    const visible=targets.filter(t=>sees(a,t)).sort((u,v)=>api.distance(a,u)-api.distance(a,v))
    const cost=w?5:3
    if(!spec(a).charge&&ap>=cost&&attacks<2){
      const target=visible.find(t=>legal(a,t,w))
      if(target)return {target,cost}
    }
    if(!visible.length||attacks||ap<(a.slow?2:1))return
    const target=visible[0],flee=spec(a).charge
    const value=p=>api.distance(p,target)*(flee?-1:1)
    const step=a.cell.near.filter(p=>api.freeCell(p,a)&&!lane(a,p,'move')).sort((u,v)=>value(u)-value(v))[0]
    if(step&&value(step)<value(a)&&(!w?.capacity||!legal(a,target,w)))return {step,cost:a.slow?2:1}
  }
  return {spec,active,queue,provoke,witness,begin,talk,legal,choose}
}
