import {dutyStatus,currentShift,tradingHours,present} from './rotations.mjs'
import {courierTake} from './buzzer.mjs'
import {latchTake} from './latch.mjs'
import {response} from './frontier/modoc/response.mjs'
// Contact is resolved only after the game finishes the walk to a legal
// approach hex. All mutation goes to the visit or the live Servants state.
import {apply,entry,matches,jobText,preflight} from './ledger.mjs'
import {page} from './project.mjs'
import {hex} from './world.mjs'

export function field(session){
  const {root,visit,api}=session
  const name=o=>o.label||session.zone.mapper.scene.ids.get(o.id)?.p.label||o.id
  const resident=id=>session.map.actors?.find(a=>a.id===id)
  const back=()=>api.hide()
  const text=(...lines)=>lines.filter(Boolean).join('\n')
  function resolveLine(id,source,key,isRoot,shut,actor){
    const d=root.dialogues[id]
    if(!d)return null
    const special=actor&&!isRoot&&session.sideLine?.(source,null,key,shut)
    const base=special||d.charter&&session.charterLine?.(id,key,source)||response(session,d,key)
    if(!base)return null
    return actor&&isRoot&&session.sideLine?.(source,base,null,shut)||base
  }
  function closure(a){
    return session.closing?.(a)||tradingHours(a,api.state.clockMin,session)||
      (a?.workPlan?.service&&dutyStatus(a,api.actor(a.id),currentShift(a,api.state.clockMin,session),session.zone.mapper.scene))
  }
  function activeChoices(line,source,actor,shut){
    return (line?.choices||[]).filter(c=>{
      if(source?.workPlan?.service&&shut&&!isExitChoice(c))return false
      if(!matches(session,c.when))return false
      if(c.trade&&(!source?.shop||shut)||c.follow&&(!actor||(api.canJoin?!api.canJoin(actor):api.state.companion)))return false
      return true
    })
  }
  const isExitChoice=c=>!(c.next||c.trade||c.follow||c.fight||c.apply||typeof c.exchange==='function')
  const unavailable=t=>!t||t.dead||t.hostile||t.downed||t.ko>0||t.hp<=0||visit.away?.[t.id]
  function talk(id,source,node,conv){
    const d=root.dialogues[id],actor=source&&resident(source.id)?api.actor(source.id):null
    if(source&&resident(source.id)&&unavailable(actor))return back()
    const isRoot=!node
    const returning=isRoot&&!!conv?.returning
    const key=node||entry(session,d)
    const title=source?.name||(source?name(source):session.map.title)
    const options=[]
    const shut=actor&&closure(source)
    const line=resolveLine(id,source,key,isRoot,shut,actor)
    if(!line)return back()
    if(actor){
      if(isRoot&&!returning)visit.seen[actor.id]=(visit.seen[actor.id]||0)+1
      session.area.memory[actor.id]=key
    }
    const visible=activeChoices(line,source,actor,shut)
    const nextConv=isRoot
      ? {rootKey:key,lastHubText:line.text,forcedExit:false}
      : {rootKey:conv?.rootKey??entry(session,d),lastHubText:conv?.lastHubText??'',forcedExit:!!conv?.forcedExit}
    const empathy=actor&&api.hasPerk?.('empathy')
    const style=tone=>empathy?'empathy-'+(tone==='good'||tone==='bad'?tone:'neutral'):''
    const interrupted=()=>actor&&(api.battle?.()||!resident(source.id)||unavailable(api.actor(source.id)))
    for(const c of visible){
      options.push([c.label,()=>{
        if(interrupted())return back()
        if(source?.workPlan?.service&&!isExitChoice(c)){
          const reason=closure(source)
          const refusal=reason||(c.apply?.heal&&api.state.hp>=api.state.maxHP?
            'You are already at full health.':preflight(session,c.apply))
          if(refusal)return talk(id,source,node,{...nextConv,returning:true,refusal})
        }
        if(!matches(session,c.when))return talk(id,source,undefined,{...nextConv,returning:true})
        if(!matches(session,c.test))return talk(id,source,c.fail,{...nextConv,forcedExit:!!(c.failForceExit||nextConv.forcedExit)})
        if(c.follow&&api.canJoin&&!api.canJoin(actor))return api.warn('No room in your party.')
        if(c.follow&&session.room&&!session.room(actor.id)){
          api.hide();api.warn('No berth. Check the wagon at a safe stop.');return
        }
        if(typeof c.exchange==='function'?!c.exchange():!apply(session,c.apply))return
        if(c.trade)return trade(source,()=>{
          if(interrupted())return back()
          // Re-evaluate eligibility, but do not re-run the choice that led
          // here. An updated opening (for example a completed task) wins.
          const resume=!isRoot&&entry(session,d)===nextConv.rootKey?key:undefined
          return talk(id,source,resume,{...nextConv,returning:true})
        })
        if(c.next){
          const forced=!!(c.apply?.alarm||c.close||c.forceExit||(actor&&(actor.dead||actor.hostile))||api.battle?.())
          return talk(id,source,c.next,{...nextConv,forcedExit:forced})
        }
        back()
        if(c.follow&&actor){
          api.join(actor,source)
          if(api.state.companion?.id===actor.id)session.enlisted?.(actor.id)
        }
        if(c.fight&&actor&&!api.battle())api.fight(actor)
      },style(c.tone),c.trade?'barter':''])
    }
    if(!options.length)options.push(['Leave.',back,style()])
    if(!isRoot&&actor&&!actor.dead&&!actor.hostile&&!api.battle?.()&&
       !nextConv.forcedExit&&!line.plate&&!line.pen&&!line.forceExit&&
       !visit.flags.signed&&!visit.away?.[actor.id]){
      const hubKey=entry(session,d)
      const alreadyBack=visible.some(c=>c.next===hubKey||c.next==='start'||c.fight)
      if(key!==hubKey&&!alreadyBack){
        const hubLine=resolveLine(id,source,hubKey,true,shut,actor)
        const hubVisible=activeChoices(hubLine,source,actor,shut)
        const hasMore=hubVisible.some(c=>{
          if(c.apply?.once&&visit.rewards[c.apply.once])return false
          return c.next?c.next!==key:(c.trade||c.follow||c.apply||typeof c.exchange==='function')
        })
        if(hasMore){
          const low=typeof api.stat==='function'&&api.stat('intelligence')<=3
          const askMore=[low?'More?':'Can I ask you something else?',()=>talk(id,source,undefined,{...nextConv,returning:true}),style()]
          let at=visible.length
          while(at>0&&isExitChoice(visible[at-1]))at--
          options.splice(at,0,askMore)
        }
      }
    }
    if(line.plate&&api.plate)return api.plate(line.plate,options)
    const timed=line.choices.some(c=>c.apply?.minutes>=1440&&matches(session,c.when))
    // Keep the speaker's first line in the classic dialogue window.
    // The work charge still shows on the response, with the watch in the transcript.
    const sameHub=returning&&conv.rootKey===key&&conv.lastHubText===line.text
    const spoken=conv?.refusal||(sameHub?'“What else?”':line.text)
    const notice=timed?'Clock before work · '+api.clock():''
    const words=timed?(session.root.charter?spoken+'\n\n'+notice:notice+'\n\n'+spoken):spoken
    const shift=actor&&currentShift(source,api.state.clockMin,session)
    const greeting=isRoot&&!returning&&actor&&(session.account?.(source)||(present(actor,shift,session.zone.mapper.scene)?shift?.line:''))
    api.show(actor?session.map.title+'  /  '+(source.role||'Local'):session.map.title,title,source?.workPlan?.service&&shut?shut:text(shut,greeting,words),options,'dialogue',undefined,actor,{id,node:key,quote:spoken,latch:latchTake(id,key,spoken),courier:courierTake(id,key,spoken)})
    if(line.pen)api.pen?.()
  }
  function trade(a,done=back){
    const shut=closure(a)
    if(shut)return api.warn(shut)
    api.barter('stall-'+a.id,api.actor(a.id),done)
  }
  function installShops(){
    const s=api.state
    s.merchants??={}
    for(const a of session.map.actors||[]){
      if(a.shop)s.merchants['stall-'+a.id]??={name:a.name,caps:a.shop.caps??0,bag:{...a.shop.bag},barter:a.shop.barter??30}
    }
  }
  // Storage is a delta, not a refill on every visit. Inspecting a dry
  // drawer does not grant a reward. Ordinary stock uses the game's pack.
  function box(o){
    const area=session.area
    const stock=containerStock(session,o)
    api.storage(o,name(o),stock,root.tokens,selection=>{
      if(session.area!==area||area.containers[o.id]!==stock)return false
      return takeStock(session,o,stock,selection)
    })
  }
  function door(o,unlock=false){
    if(unlock)o.door.locked=false
    try{
      api.door(o.id,!o.door.open)
      if(api.state.sneak&&typeof window!=='undefined'&&typeof window.skillRoll16==='function'){
        if(!window.skillRoll16('sneak',-15).ok){
          if(typeof window.stopSneak2274==='function')window.stopSneak2274()
          else{api.state.sneak=false;window.renderStatus16?.()}
          api.note(name(o)+(o.door.open?' opens.':' closes.')+' The noise breaks your Sneak.')
          return
        }
      }
      api.note(name(o)+(o.door.open?' opens.':' closes.'))
    }catch(e){api.warn(e.message)}
  }
  function interact(o,skill,bonus=0){
    const a=o.action,k=o.lock,area=session.area
    const point=session.zone.mapper.scene.ids.get(o.id)
    const tool=typeof bonus==='object'?bonus:null
    const valid=()=>session.area===area&&api.state.hp>0&&!api.battle()&&(!tool||api.state.bag[tool.id]>0)
    if(!valid())return api.warn('That action is no longer available.')
    if(o.trap&&!area.disarmed[o.id]){
      const trap=o.trap,known=area.discovered??={}
      const trip=()=>{
        if(!valid()||area.disarmed[o.id])return
        area.disarmed[o.id]=true
        known[o.id]=true
        api.note('The trap springs on '+name(o)+'!')
        api.hurt(trap.damage,true)
      }
      if(!known[o.id]){
        const detection=api.skillRoll('traps',25-(trap.level??25)+(skill==='traps'?20:0),Math.random,point)
        if(detection.ok)known[o.id]=true
        else if(skill==='traps'&&!detection.critical)return api.note('You find no sign of a trap.')
        else if(api.hasPerk?.('lightStep')&&Math.random()<.5)return api.note('Light Step. You avoid the catch and pull back.')
        else return trip()
      }
      if(skill==='traps'){
        const roll=api.skillRoll('traps',25-(trap.level??25),Math.random,point)
        api.time(1)
        if(!valid())return
        if(!roll.ok){
          if(roll.critical)return trip()
          return api.warn('The catch is still live.')
        }
        area.disarmed[o.id]=true
        api.xp(25)
        return api.note('Disarmed the trap on '+name(o)+'.')
      }
      if(skill)return api.warn(trap.hint||'You spot a wire under tension.')
      api.show('A wire runs under the catch',name(o),trap.hint||'Opening this will spring the trap.',[
        ['Pull it anyway.',()=>{back();trip()}],['Back away.',back]])
      return
    }
    if(o.door?.locked||(!o.door&&k&&!area.unlocked[o.id])){
      const isElec=!!k?.electronic
      const hasKey=!!(!skill&&k?.key&&visit.tokens[k.key])
      const explicit=tool?(isElec?tool.elecLockBonus:tool.lockBonus):bonus
      const lockMod=explicit||(!tool&&api.toolBonus?.('lockpick',0,api.state,{electronic:isElec}))||0
      let picked=false
      if(skill==='lockpick'){
        if(!k?.level||k.scripted)return api.warn(k?.hint||'This lock needs authorization.')
        if(tool&&!explicit||isElec&&!lockMod)return api.warn(isElec?'Use an electronic pick.':'That tool does not fit.')
        if(area.jammed?.[o.id]>api.state.clockMin)return api.warn('Jammed. Try again tomorrow.')
        const roll=api.skillRoll(skill,25-k.level,Math.random,point,{electronic:isElec,tool:lockMod})
        api.time(1)
        if(!valid())return
        if(!roll.ok){
          if(roll.critical)(area.jammed??={})[o.id]=(Math.floor(api.state.clockMin/1440)+1)*1440
          return api.warn(roll.critical?'The lock jams until tomorrow.':'The tumblers slip. Still locked.')
        }
        picked=true
      }
      const bashST=k?.bashST??8
      const rawSt=typeof window!=='undefined'&&typeof window.effectiveStat2274==='function'?window.effectiveStat2274('strength',api.state):(api.state?.profile?.strength??5)
      const crowBonus=(api.state?.bag?.crowbar>0||bonus==='crowbar')?2:0
      const canBash=!!(o.door?.locked&&k?.level&&!k.scripted&&!k.unbreakable&&!isElec&&(rawSt+crowBonus)>=bashST)
      if(skill==='bash'){
        if(!canBash)return api.warn('It holds firm. Needs ST '+bashST+' (or a Crowbar for +2 ST).')
        o.door.locked=false
        if(api.state.sneak){
          if(typeof window!=='undefined'&&typeof window.stopSneak2274==='function')window.stopSneak2274()
          else{api.state.sneak=false;if(typeof window!=='undefined')window.renderStatus16?.()}
        }
        api.note('You force open '+name(o)+(crowBonus?' with your Crowbar':' by brute strength')+' — the latch cracks loudly!')
        return door(o)
      }
      if(!hasKey&&!picked){
        if(!skill&&canBash){
          api.show('Locked Door',name(o),(k?.hint||'The door is bolted shut.')+' Your strength'+(crowBonus?' and Crowbar':'')+' looks enough to pry it open (loud).',[
            ['Force the door open.',()=>{back();interact(o,'bash')}],
            ['Leave it.',back]
          ])
          return
        }
        return api.warn(k?.hint||'Locked.')
      }
      if(o.door)o.door.locked=false
      else area.unlocked[o.id]=true
      if(area.jammed)delete area.jammed[o.id]
      if(picked)api.xp(25)
      api.note('Unlocked '+name(o)+(picked&&lockMod?' (tools +'+lockMod+'%).':'.'))
    }
    else if(skill==='lockpick'||skill==='bash')return api.note('Already unlocked.')
    if(o.door)return door(o)
    if(o.container)return box(o)
    if(!a)return api.note(o.examine||name(o))
    const skillMod=skill==='repair'?(tool?tool.repairBonus:bonus||api.toolBonus?.('repair')||0):0
    // Scripted tests retain their authored alternatives. Only unscripted devices roll here.
    if(a.skill&&skill===a.skill&&!a.test&&!a.dialogue&&!a.regional&&['science','repair'].includes(skill)){
      if(area.serviced?.[o.id])return api.note('Already serviced.')
      if(a.dead||!a.apply&&!a.change&&!a.target)return api.warn(a.fail||'No response.')
      const reason=preflight(session,a.apply)
      if(reason)return api.warn(reason)
      const roll=api.skillRoll(skill,0,Math.random,point,{tool:skillMod})
      api.time(1)
      if(!valid()||!roll.ok)return api.warn(a.fail||'No response.')
    }
    const testOk=a.skill&&skill===a.skill&&skillMod>0&&a.test?.skill
      ? matches(session,{...a.test,skill:Object.fromEntries(Object.entries(a.test.skill).map(([sk,req])=>[sk,sk===skill?Math.max(0,req-skillMod):req]))})
      : matches(session,a.test)
    if(a.skill&&skill!==a.skill||!testOk)return api.warn(a.fail||o.examine||'No response.')
    if(a.regional)return session.openRoad?session.openRoad(a.regional):api.note('Regional travel is available in the campaign.')
    if(a.change){
      const reason=preflight(session,a.apply)
      if(reason)return api.warn(reason)
      const m=session.zone.mapper
      try{m.changeFixture(o.id,[api.player,...m.actors()])}
      catch(e){return api.warn(e.message)}
      ;(area.fixtures??={})[o.id]=true
      api.refresh()
      api.note(a.change.after)
    }
    if(!apply(session,a.apply))return
    if(a.skill&&!a.test&&!a.dialogue&&!a.regional&&['science','repair'].includes(a.skill))(area.serviced??={})[o.id]=true
    if(a.target)door(session.zone.mapper.scene.ids.get(a.target).o,true)
    if(a.dialogue)talk(a.dialogue,o)
  }
  function use(id,item){
    if(item.kind==='actor'){
      const a=resident(id)
      if(!a)return false
      if(session.sides?.talk(api.actor(id)))return true
      if(a.dialogue)talk(a.dialogue,a)
      else if(a.shop)trade(a)
      else if(a.ai==='companion'&&(api.canJoin?api.canJoin(api.actor(id)):!api.state.companion))api.show(session.map.title,a.name,a.examine||'Room for one more?',[
        ['Come along.',()=>{back();api.join(api.actor(a.id),a)}],['Stay here.',back]],'dialogue',undefined,api.actor(a.id))
      else{
        const shift=currentShift(a,api.state.clockMin,session),t=api.actor(a.id)
        const line=session.account?.(a)||t&&present(t,shift,session.zone.mapper.scene)&&shift?.line
        if(line)api.say?.(t,line)
        api.note(line||a.examine||a.name)
      }
      return true
    }
    const o=session.zone.mapper.scene.ids.get(item.subject)?.o
    if(!o)return false
    if(o.door||o.action||o.container){
      interact(o)
      return true
    }
    return false
  }
  function useSkill(skill,key,bonus){
    const item=session.zone.zoneProps[key]
    const o=item&&session.zone.mapper.scene.ids.get(item.subject)?.o
    if(!o)return false
    if(!session.zone.mapper.closeTo(item,api.player))api.warn('No clear reach.')
    else if(o.action?.skill===skill||skill==='lockpick'&&(o.door||o.lock)||skill==='traps'&&o.trap||skill==='bash'&&o.door)interact(o,skill,bonus)
    else api.warn('That won’t help here.')
    return true
  }
  function checkExit(e){
    if(matches(session,e.when))return true
    api.warn(e.denied||'No passage.')
    return false
  }
  function triggers(){
    if(!api.free())return
    for(const t of session.map.triggers||[]){
      if(session.area.fired[t.id]||!matches(session,t.when))continue
      const p=hex(session.map,...t.cell)
      if(api.distance(api.player,p)>(t.radius??0)+.01||session.zone.mapper.trace(api.player,p,'interact'))continue
      if(apply(session,t.apply)){
        session.area.fired[t.id]=true
        if(t.dialogue)talk(t.dialogue)
      }
      break
    }
  }
  function journal(){
    const choices=Object.entries(visit.journal).map(([id,j])=>{
      const q=root.quests[id]
      return [(j.state==='done'?'✓ ':j.state==='failed'?'× ':'· ')+q.title,()=>{
        api.show('Field log  /  '+j.state,q.title,jobText(session,id),[['Back to log.',journal],['Close.',back]],'system',journal)
      }]
    })
    const items=Object.keys(visit.tokens).map(k=>root.tokens[k]+(visit.tokens[k]>1?' × '+visit.tokens[k]:''))
    const reputation=Object.entries(visit.standing).map(([k,n])=>k+' '+(n>0?'+':'')+n)
    const cp=api.state.companion
    const away=cp&&(cp.waitingZone||cp.dead&&cp.zoneId)
    const here='mapper-'+session.map.id
    const elsewhere=away&&away!==here
    const post=elsewhere&&away.startsWith('mapper-')&&page(root,away.slice(7))
    const label=(choices.length?'':'No jobs recorded.\n')+
      (items.length?'Carried separately  ·  '+items.join(', ')+'\n':'')+
      (reputation.length?'Standing  ·  '+reputation.join('    '):'')+
      (elsewhere?'\n'+cp.name+(cp.dead?' fell at ':' is waiting at ')+(post?.title||'Vault City')+'.':'')
    if(session.openRoad)choices.push(['Regional map.',()=>{back();session.openRoad()}])
    choices.push(['Survey the area.',api.map])
    if(session.wagon&&(cp||api.state.story?.marchOrder?.length))choices.push(['Make camp.',session.wagon])
    if(cp&&!elsewhere)choices.push(['Travel companion.',api.party])
    choices.push(['Rest here.',rest],['Close.',back])
    api.show('Field log  /  '+api.clock(),session.map.title,label,choices,'system')
  }
  function rest(){
    if(visit.flags['m-dark'])return api.warn('The watch is on. Return to the dry barn.')
    if(!api.canRest())return api.warn('No chance of sleep here.')
    const wait=h=>{
      back()
      const {elapsed,healed,poisonDmg,interrupted}=api.rest(60*h)
      if(typeof window!=='undefined')window.renderVitals?.()
      if(interrupted)return api.warn('Your injuries interrupt your rest. '+api.clock())
      api.note('Rested '+(elapsed/60)+'h.'+(healed?' Recovered '+healed+' HP.':'')+(poisonDmg?' Suffered '+poisonDmg+' poison dmg.':'')+' '+api.clock())
    }
    api.show('Rest  /  '+api.clock(),session.map.title,'Wait without leaving the area.',[
      ['One hour.',()=>wait(1)],['Four hours.',()=>wait(4)],['Eight hours.',()=>wait(8)],['Back.',journal]],'system',journal)
  }
  const seenDeaths=()=>{
    for(const a of session.map.actors||[]){
      const live=api.actor(a.id)
      if(!live?.dead||visit.deaths[a.id])continue
      visit.deaths[a.id]=true
      if(!a.onDeath)continue
      if(a.onDeath.quest?.state==='failed'&&visit.journal[a.onDeath.quest.id]?.state!=='open')continue
      apply(session,a.onDeath)
    }
  }
  return {talk,use,useSkill,interact,journal,checkExit,installShops,triggers,seenDeaths}
}

// The menu owns neither the saved inventory nor the pickup consequences.
// A null selection means every remaining stack, including off-screen rows.
export function containerStock(session,o){
  const spec=o.contents||{}
  return session.area.containers[o.id]??={bag:{...spec.bag},tokens:{...spec.tokens},caps:spec.caps||0,opened:false}
}

export function takeStock(session,o,stock,selection){
  const delta={bag:{},tokens:{},caps:0}
  if(selection){
    const {kind,key,n}=selection
    if(!Number.isSafeInteger(n)||n<1)return false
    if(kind==='caps'){
      if(n>stock.caps)return false
      delta.caps=n
    }else{
      if(!['tokens','bag'].includes(kind)||!Object.hasOwn(stock[kind],key)||n>stock[kind][key])return false
      delta[kind][key]=n
    }
  }else{
    Object.assign(delta.bag,stock.bag)
    Object.assign(delta.tokens,stock.tokens)
    delta.caps=stock.caps
  }
  if(!delta.caps&&![...Object.values(delta.bag),...Object.values(delta.tokens)].some(n=>n>0))return false
  // All quantities are positive. Keep the authored effect's preflight
  // ahead of the goods, so the chest cannot pay its own prerequisite.
  if(!stock.opened&&!apply(session,o.contents?.apply))return false
  stock.opened=true
  apply(session,delta)
  stock.caps-=delta.caps
  for(const kind of ['bag','tokens'])for(const [key,n] of Object.entries(delta[kind])){
    stock[kind][key]-=n
    if(!stock[kind][key])delete stock[kind][key]
  }
  return true
}
