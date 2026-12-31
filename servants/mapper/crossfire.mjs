import {beltGuns} from './content.mjs'
// Allegiance belongs to this group of travellers, never the outfit or
// global faction. The player's red targets remain distinct from initiative.
import {originalRoster} from './original_roster.mjs'
import {decide} from './road_tactics.mjs'
import {hex,HEX} from './world.mjs'
import {inLane} from './tactics.mjs'
const alive=t=>t&&!t.dead&&!t.downed&&t.hp>0
const able=t=>alive(t)&&!t.withdrawn
export function fieldSides(session){
  const {api,area,map}=session
  const exits=map.trailEnds?.map(c=>hex(map,...c))||[]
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
  function alert(t){
    // A sentry cannot wake a camp through a solid bank. A successful
    // approach in Sneak still applies individually to every observer.
    for(const u of roster()){
      if(u!==t&&u.hostile&&u.watch&&spec(u).side===spec(t).side&&
        near(u,t,7)&&sees(u,api.player)&&(!api.state.sneak||
          globalThis.fo2WithinPerception2274?.(u,api.player)))u.watch=false
    }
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
    t.hostile=true;t.watch=false;delete t.withdrawn;delete t.breaking
    api.sync(t)
  }
  function witness(targets,source){
    if(source!==api.player&&source!==api.partner())return
    const all=roster()
    for(const v of targets){
      if(!spec(v))continue
      if(alive(v)&&!v.hostile)provoke(v)
      for(const t of all){
        if(!alive(t)||t.withdrawn&&!spec(t).charge||t.ko||t.stun||t.blind||!near(t,v,10)||!near(t,source,12))continue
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
    if(!spec(t)||t.hostile||t.dead||t.faction==='creature')return false
    if(spec(t).bystander){
      api.show(map.title,t.name,spec(t).examine,[['Step away.',()=>api.hide()]],'dialogue',undefined,t)
      return true
    }
    const enemies=roster().filter(u=>rivals(t,u))
    const guarded=spec(t).charge
    const line=t.withdrawn&&!guarded?'“I’m through. Let me walk.”':enemies.some(able)?
      (guarded?'“Get down! They can see us from the road.”':'“Clear my line!”'):
      guarded?(t.aided?'“You kept me off the manifest. They charge double for a body.”':'“I’ll count what’s left when the dust settles.”'):
      enemies.some(u=>u.dead)?'“That’s it. Nobody else needs to die here.”':'“We’re moving on.”'
    api.show(map.title,t.name,line,[['Step away.',()=>api.hide()]],'dialogue',undefined,t)
    return true
  }
  function legal(a,b,w,from=a,party){
    if(!able(a)||!enemy(a,b)||!(b===api.player?api.state.hp>0:alive(b))||
       lane(from,b,w?.capacity?'shot':'interact')||lane(from,b,'sight'))return false
    const gap=api.distance(from,b)
    if(!w){
      const reach=originalRoster[a.skin]?.range
      if(reach){
        if(api.distance(from,b)>reach||lane(from,b,'shot'))return false
        const other=party||[...roster(),api.player,api.partner()]
        return !other.some(t=>t&&t!==a&&t!==b&&!t.dead&&!t.downed&&inLane(from,b,t))
      }
      const cell=from.cell||from
      return gap<=1&&(!cell.near||!b.cell||from.multiHex||b.multiHex||cell.near.includes(b.cell))
    }
    if(gap>w.range)return false
    if(!w.capacity)return true
    const other=party||[...roster(),api.player,api.partner()]
    // The launcher uses the same odd-row rings as rocketHex. Reject
    // backwash and bystanders even if a nearby wall might shield them.
    if(a.weapon==='rocketLauncher'){
      const threatened=p=>{
        const r=Math.round((p.y-b.y)/HEX.dy),q=Math.round((p.x-b.x)/HEX.dx-r/2)
        return Math.max(Math.abs(q),Math.abs(r),Math.abs(q+r))<=w.aoe
      }
      if(threatened(from)||other.some(t=>t&&t!==a&&!t.dead&&!enemy(a,t)&&
        (threatened(t)||inLane(from,b,t,HEX.dx*1.5,HEX.dx*3))))return false
    }
    const wide=a.weapon==='smg10'||w.burstOnly||beltGuns.includes(a.weapon)
    return a.reckless||!other.some(t=>t&&t!==a&&t!==b&&!t.dead&&!t.downed&&inLane(from,b,t,wide?72:32,wide?96:0))
  }
  function canLocate(a){
    return a.hostile&&!a.watch&&(sees(a,api.player)||alive(api.partner())&&sees(a,api.partner()))||
      roster().some(t=>able(t)&&rivals(a,t)&&sees(a,t))
  }
  function choose(a,w,ap,attacks){
    const all=roster(),partner=api.partner()
    const targets=all.filter(t=>able(t)&&rivals(a,t))
    if(a.hostile&&!a.watch){
      targets.push(api.player)
      if(alive(partner))targets.push(partner)
    }
    const visible=targets.filter(t=>sees(a,t))
    // Rooted attackers have no approach, morale step or pursuit memory.
    if(originalRoster[a.skin]?.rooted){
      const target=visible.find(t=>legal(a,t,w))
      return target&&ap>=3&&attacks<2?{target,cost:3}:undefined
    }
    // A disappearing target leaves a last seen cell for one round.
    // Never shoot a remembered position or chase through the whole map.
    const c=api.state.combat
    if(c&&visible.length){
      const t=visible[0]
      a.investigate={x:t.x,y:t.y,round:c.round,who:t.id||'@player'}
    }else if(c&&!a.blind&&!a.breaking&&!spec(a).charge){
      const p=a.investigate,price=globalThis.moveStepCost2274?.(a)??(a.slow?4:1)
      if(p&&p.round<=c.round&&p.round+1>=c.round&&ap>=price){
        const gap=q=>api.distance(q,p)
        const step=a.cell.near.filter(q=>gap(q)<gap(a)&&api.freeCell(q,a)&&!lane(a,q,'move'))
          .sort((u,v)=>gap(u)-gap(v))[0]
        if(step)return {step,cost:price}
      }
    }
    const party=[...all,api.player,partner]
    return decide({a,weapon:w,ap,attacks,all,visible,spec,distance:api.distance,cover:api.cover,
      blocked:lane,free:q=>api.freeCell(q,a),edge:q=>exits.some(e=>api.distance(q,e)<2.4),
      legal:(p,t)=>legal(a,t,w,p,party)})
  }
  function withdraw(t){
    t.withdrawn=true;t.hostile=false;t.watch=false
    api.sync(t)
    api.note(t.name+(spec(t).charge?' takes cover.':t.faction==='creature'?' breaks away.':' yields the road.'))
  }
  return {spec,canLocate,active,alert,queue,provoke,witness,begin,talk,legal,choose,withdraw}
}
