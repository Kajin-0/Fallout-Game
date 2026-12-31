// Original resolution NPCs. Only the private M01 overlay contains pixels.
// Sampling is read-only. The engine owns contact, damage, turns and time.
import {passengerWalk} from './passenger.mjs'
export const facing=['NE','E','SE','SW','W','NW']
const classes={
  pistol:'Pistol',pistol223:'Pistol',plasmaPistol:'Pistol',
  huntingRifle:'Rifle',combatShotgun:'Rifle',laserRifle:'Rifle',smg10:'SMG',
  spear:'Spear',throwingSpear:'Spear',sharpenedSpear:'Spear',ripper:'Knife',
  m60:'Heavy',flamer:'Heavy',vindicatorMinigun:'Minigun',rocketLauncher:'Rocket'
}
export const weaponClass=id=>Object.hasOwn(classes,id)?classes[id]:null
const clamp=v=>Math.max(0,Math.min(1,v))

// Shot and Shot2 are raise and lower strips. Shot3 is the discharge.
// Keep every pose in order, including duplicates, on the action's own clock.
export function strike(t,a,group,clips){
  const pre=a.t<a.wind,u=clamp(a.t/a.wind),v=clamp((a.t-a.wind)/(a.span-a.wind))
  if(t.skin==='FireGecko'&&group==='Heavy'){
    const f=clips.Flame
    if(!f)return ['Idle',0]
    const cue=f[2]/f[1]
    return ['Flame',pre?cue*u:cue+(1-cue)*v]
  }
  if(['Body','Spear','Knife'].includes(group)){
    const key=group==='Body'?'Punch':'Thrust'
    const clip=clips[key],cue=clip?clip[2]/clip[1]:0
    return [key,pre?cue*u:cue+(1-cue)*v]
  }
  // A raised launcher still has two preparation cells before ignition.
  // Share windup among all pre-contact keys. Other shots fire on key zero.
  const launch=group==='Rocket'?clips.Launch:null
  const cue=launch?.[2]||0
  if(cue&&clips.Shot){
    const lift=clips.Shot[1],at=(lift+cue)*u
    if(pre)return at<lift?['Shot',at/lift]:['Launch',(at-lift)/launch[1]]
    if(v<.65)return ['Launch',(cue+(launch[1]-cue)*v/.65)/launch[1]]
  }
  if(pre&&clips.Shot)return ['Shot',u]
  if(v>=.65&&clips.Shot2)return ['Shot2',(v-.65)/.35]
  const key=a.weapon==='flamer'?'Flame':group==='Rocket'?'Launch':
    ['smg10','m60','vindicatorMinigun','combatShotgun'].includes(a.weapon)?'Burst':'Shot3'
  return [key,v/.65]
}

export function selectPose(t,a,groups,time,reduced){
  const acting=a?.attacker===t&&!a.waitedForImpact
  const down=t.dead||t.prone||t.downed||t.ko>0||t.resting
  const armed=weaponClass(acting&&a.weapon||t.weapon)
  const group=armed&&groups[armed]?armed:'Body'
  const body=groups.Body.clips
  if(!reduced&&acting&&a.kind==='npcStand'){
    return ['Body',t.faceDown&&body.RiseFront?'RiseFront':'Rise',a.t/a.span]
  }
  if(down){
    if(!reduced&&t.dead&&t.fallT!=null&&t.fallT<.34&&body.Fall)
      return ['Body',t.faceDown&&body.FallFront?'FallFront':'Fall',t.fallT/.34]
    return ['Body',t.faceDown&&body.DownFront?'DownFront':'Down',0]
  }
  if(!reduced){
    if(acting&&a.kind==='wait'&&a.putAway){
      const u=a.t/a.span,previous=weaponClass(a.putAway)
      if(u<.5&&groups[previous])return [previous,'Unequip',2*u]
      return [group,'Equip',2*u-1]
    }
    if((a?.target===t||a?.mark===t)&&a.pending?.hit===false&&!t.hitT)
      return [group,'Dodge',a.t/a.span]
    if(t.hitT>0)return ['Body','Hit',1-t.hitT/.28]
    if(acting&&(a.kind==='npcShoot'||a.kind==='npcPunch')){
      if(t.skin==='FireGecko'&&groups.Heavy?.clips.Flame)
        return ['Heavy',...strike(t,a,'Heavy',groups.Heavy.clips)]
      return [group,...strike(t,a,group,groups[group].clips)]
    }
    if(acting&&a.kind==='npcMove'){
      if(t.breaking&&body.Run)return ['Body','Run',a.t/a.span]
      return [group,'Walk',a.t/a.span]
    }
    if(t.movingPose&&t.breaking&&body.Run)
      return ['Body','Run',((t.movingPose-1)%8)/8]
    if(t.movingPose)return [group,'Walk',((t.movingPose-1)%8)/8]
  }
  // A brief work pose at the assigned post. Never manufacture a use
  // event, inventory change or action timer from this ambient gesture.
  if(!reduced&&!a&&t.atPost&&body.Use&&(time%8)<1.2)return ['Body','Use',time%8/1.2]
  return [group,'Idle',reduced?0:(globalThis.fieldFidgets?.phase(t,1.9)||0)]
}

export function frame(group,name,dir,phase){
  const clip=group?.clips[name]
  if(!clip)return
  const [block,uniform,contact,frames,edges]=clip
  // 102/7 is wrapped over five rows. Never read the next direction
  // as padding or discard its extra SE key.
  const offset=edges?edges[dir]:dir*uniform
  const count=edges?edges[dir+1]-offset:uniform
  const key=Math.min(count-1,Math.floor(clamp(phase)*count))
  const cell=frames[offset+key]
  if(cell)return {name,block,key,contact,cell}
}

// FX03 owns world travel, fall duration and the paid stand clock. Interpolate
// neither pins nor phases here. During a slide the final drop exposure holds.
function recovery109(t,f,reaction){
  if(t.dead || t.death || t.terminalPose)return
  const active=reaction?.family==='sheet'
  const fall=active && reaction.phase==='fall'
  const flat=active ? reaction.phase==='down' : f.name==='DownFront'||f.name==='Down'
  const rise=active ? reaction.phase==='rise' : f.name==='RiseFront'||f.name==='Rise'
  if(!fall && !flat && !rise)return
  const front=active ? reaction.front : f.name.endsWith('Front')
  const name=(rise?'Stand':'Drop')+(front?'Chest':'Back')
  const last=front?18:30
  const key=rise?f.key:flat?last:Math.min(last-1,Math.floor((reaction.age+1e-7)*30))
  const phase=rise && active ? Math.max(0,reaction.age-reaction.floor)/((front?11:15)*.1) : f.u
  return {name,key,phase}
}

// A single cache per game frame. Pin only the actors and weapon classes
// on the incoming map. Evict least recently used idle groups after a move.
export function originalCast(profiles,clock,limit=32*1024*1024){
  const passenger=profiles.RoadLocal?.id===106?passengerWalk():null
  function walking(t){
    if(!passenger||t.skin!=='RoadLocal'||t.dead||t.ko||t.downed||t.prone)return
    const a=clock.action()
    const w=a?.attacker===t && a.kind==='npcMove'?a.passenger:!a?t.escape?.passenger:undefined
    return w?.arrived?undefined:w
  }
  const path='/art/originals/'
  const manifests=new Map(),cache=new Map()
  let bytes=0,pins=new Set()
  const has=skin=>Object.hasOwn(profiles,skin)
  const key=(skin,g)=>skin+'/'+g
  async function read(skin){
    if(!manifests.has(skin)){
      const response=await fetch(path+skin+'.json')
      if(!response.ok)throw Error('Missing private actor manifest '+skin)
      const data=await response.json()
      if(data.id!==profiles[skin].id||data.order.join()!=facing.join()||!data.groups.Body)
        throw Error('Unexpected private actor registration '+skin)
      manifests.set(skin,data.groups)
    }
    return manifests.get(skin)
  }
  function evict(){
    for(const [id,row] of cache){
      if(bytes<=limit)break
      if(pins.has(id))continue
      cache.delete(id)
      bytes-=row.size
    }
  }
  async function load(skin,g){
    const id=key(skin,g),old=cache.get(id)
    if(old){cache.delete(id);cache.set(id,old);return}
    const group=(await read(skin))[g]
    if(!group)return
    const images=await Promise.all(group.pages.map(async name=>{
      const im=new Image()
      im.src=path+name
      await im.decode().catch(()=>{throw Error('Cannot decode private actor page '+name)})
      return im
    }))
    if(cache.has(id))return
    const size=images.reduce((n,i)=>n+4*i.naturalWidth*i.naturalHeight,0)
    bytes+=size
    cache.set(id,{images,size})
  }
  async function prepare(actors,defer=false){
    const want=new Map()
    for(const t of actors){
      if(!has(t.skin))continue
      const groups=want.get(t.skin)||new Set(['Body'])
      const g=weaponClass(t.weapon)
      if(g)groups.add(g)
      if(t.bag?.spear)groups.add('Spear')
      if(t.skin==='FireGecko')groups.add('Heavy')
      want.set(t.skin,groups)
    }
    const next=new Set()
    for(const [skin,groups] of want){
      const available=await read(skin)
      for(const g of groups)if(available[g]){
        try{
          await load(skin,g)
          next.add(key(skin,g))
        }catch(error){
          if(g==='Body'&&!profiles[skin].overlay)throw error
          console.warn('Optional motion unavailable',skin,g,error.message)
        }
      }
    }
    // travelToZone may still paint the outgoing population while it
    // closes a modal. Release that room only after a successful landing.
    const commit=()=>{pins=next;evict()}
    if(defer)return commit
    commit()
  }
  function uses(t){
    if(!t||!has(t.skin))return false
    const p=profiles[t.skin]
    return !p.overlay||(!clock.reduced()&&p.overlay(t,clock.action())&&!!sample(t))
  }
  function fallCounts(t,front){
    if(!uses(t))return
    const body=manifests.get(t.skin)?.Body?.clips
    const rise=body?.[front?'RiseFront':'Rise']?.[1]
    if(!rise||!body[front?'DownFront':'Down'])return
    return {rise,fall:body[front?'FallFront':'Fall']?.[1]||(front?6:10)}
  }
  function reactionPose(t,body){
    const r=globalThis.impactMotion?.sample(t)
    if(r?.family!=='sheet')return
    const rise=r.front?'RiseFront':'Rise',fall=r.front?'FallFront':'Fall'
    if(r.phase==='down')return ['Body',r.front?'DownFront':'Down',0]
    if(r.phase==='rise')return ['Body',rise,(r.key+.01)/body[rise][1]]
    if(body[fall])return ['Body',fall,(r.key+.01)/body[fall][1]]
    // Start with this actor's struck pose, then descend through the
    // registered recovery in reverse. The flat key meets its own hold.
    const hit=r.front&&body.RearHit?'RearHit':'Hit'
    if(r.key<2&&body[hit])return ['Body',hit,(r.key+.01)/body[hit][1]]
    return ['Body',rise,Math.max(0,1-(r.key-1)/(r.front?4:8))]
  }
  function sample(t,pose){
    const groups=manifests.get(t.skin)
    if(!groups)return
    const [group,requested,selected]=pose||reactionPose(t,groups.Body.clips)||selectPose(t,clock.action(),groups,clock.time(),clock.reduced())
    const w=!pose&&requested==='Walk'&&group==='Body'&&walking(t)
    const phase=w?w.frame/12:selected
    const clip=!pose&&requested==='Hit'&&groups.Body.clips.RearHit&&clock.rear?.(t)
      ?'RearHit':requested
    const rest=t.dead||t.prone||t.ko||t.downed
    const d=(rest?t.downDir:null)??t.dir??2
    for(const [g,name,u] of [[group,clip,phase],[group,'Idle',0],['Body',rest?'Down':'Idle',0],['Body','Idle',0]]){
      const row=cache.get(key(t.skin,g))
      if(!row)continue
      const f=frame(groups[g],name,d,u)
      if(!f)continue
      const [page,sx,sy,w,h,ox,oy]=f.cell
      const image=row.images[page]
      if(!image)continue
      const k=clock.height()/62*(profiles[t.skin].scale||1)*(t.scale||1)
      return {...f,u,group:g,sx,sy,w,h,k,left:-ox*k,top:-oy*k,image}
    }
  }
  function draw(t,x,y,ctx,pose){
    const f=sample(t,pose)
    if(!f)return false
    const d=((t.dead||t.prone||t.ko||t.downed)?t.downDir:null)??t.dir??2
    if(!pose && t.skin==='SuperMutant' && f.group==='Body'){
      const r=recovery109(t,f,globalThis.impactMotion?.sample(t))
      if(r && globalThis.restoredCast?.draw(t,'Body',r.name,d,r.key,f.k,x,y,ctx,r.phase))return true
    }
    if(t.skin==='SuperMutant' && f.group==='Body' && f.name==='Walk' && !t.weapon && !pose){
      const a=clock.action()
      if(a?.kind==='npcMove' && a.attacker===t && a.t===0){
        const start=globalThis.toward(a.to.x-a.from.x,a.to.y-a.from.y)
        if(globalThis.restoredCast?.draw(t,f.group,f.name,start,f.key,f.k,x,y,ctx))return true
      }
    }
    const w=!pose&&walking(t)
    const view=w&&f.name==='Walk'?passenger.view(w):null
    const [dx,dy]=view?.offset??(w?passenger.offset(w):[0,0])
    if(globalThis.restoredCast?.draw(t,f.group,f.name,d,f.key,f.k,x+dx,y+dy,ctx,f.u,view))return true
    if(w){
      const [nx,ny]=passenger.offset(w,f.name==='Walk',f.k)
      x+=nx;y+=ny
    }
    const smooth=ctx.imageSmoothingEnabled
    ctx.imageSmoothingEnabled=false
    ctx.drawImage(f.image,f.sx,f.sy,f.w,f.h,Math.round(x+f.left),Math.round(y+f.top),
      Math.round(f.w*f.k),Math.round(f.h*f.k))
    ctx.imageSmoothingEnabled=smooth
    return true
  }
  function box(t){
    // A gout of flame, shadow or extended weapon is not a second target.
    const f=sample(t,['Body',t.dead||t.prone?'Down':'Idle',0])
    const w=walking(t)
    const [dx,dy]=w?passenger.offset(w):[0,0]
    if(f)return {left:f.left-3+dx,top:f.top-3+dy,w:f.w*f.k+6,h:f.h*f.k+6}
  }
  function marker(btn,t){
    const b=box(t)
    if(!b)return
    Object.assign(btn.style,{zIndex:t.dead?0:1,width:b.w+'px',height:b.h+'px',
      marginLeft:b.left+'px',marginTop:b.top+'px'})
  }
  function contains(t,x,y){
    const b=box(t)
    return b&&x>=t.x+b.left&&x<t.x+b.left+b.w&&y>=t.y+b.top&&y<t.y+b.top+b.h
  }
  // Off-field panels fit the selected source rectangle, not the world hit
  // box. Keep the original facing and reuse the normal restored/native order.
  function panel109(skin,dir,name,g,cx,cy,width,height){
    if(skin!=='SuperMutant'||profiles[skin]?.id!==109)return false
    const subject={skin,dir}
    const fit={drawImage(image,x,y,w,h){
      const k=Math.min(width/w,height/h)
      g.drawImage(image,x,y,w,h,cx-w*k/2,cy-h*k/2,w*k,h*k)
    }}
    return draw(subject,0,0,fit,['Body',name,0])
  }
  function aim(t){
    const scan=document.createElement('canvas')
    scan.width=scan.height=400
    if(panel109(t.skin,0,'Idle',scan.getContext('2d'),200,200,350,350))return scan
    const f=sample({...t,dir:0},['Body','Idle',0])
    if(f){
      const k=350/Math.max(f.w,f.h),g=scan.getContext('2d')
      g.imageSmoothingEnabled=false
      g.drawImage(f.image,f.sx,f.sy,f.w,f.h,200-f.w*k/2,200-f.h*k/2,f.w*k,f.h*k)
    }
    return scan
  }
  return {passenger,prepare,has,uses,sample,draw,fallCounts,box,marker,contains,aim,panel109,load,profile:skin=>has(skin)?profiles[skin]:null,
    stats:()=>({bytes,groups:[...cache.keys()],active:[...pins]})}
}
