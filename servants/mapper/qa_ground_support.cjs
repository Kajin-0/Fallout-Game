'use strict'
// Staged animation requests on real road actors. No new ability or
// knockdown eligibility is implied by a successful recovery sample.
const fs=require('fs')
const {boot}=require('./checks.cjs'),{district}=require('./district_driver.cjs')
const prior=process.argv[3]==='control'
const maps=[
  ['dig-0-relief','SuperMutant'],['dig-1-relief','MutantLeather'],
  ['dig-0-shift','Ghoul'],['dig-0-shift','GlowingGhoul'],
  ['talons-1','Deathclaw'],['talons-1','Baby'],
  ['convoy-0-cattle','Brahmin'],['pursuit-0','Dog'],['grain-0','Rat'],
  ['steam-1-relay','Gecko'],['steam-1-embers','FireGecko'],
  ['burrow-0-gold','GoldenGecko'],['brood-0','Radscorpion'],['brood-0','Pup']
]
async function sample([name,prior,record]){
  const skin=({Pup:'Radscorpion',Baby:'Deathclaw'})[name]||name
  const t=getZoneHumanCombatants().find(v=>v.skin===skin&&!!v.young===(name!==skin))
  if(!t)throw Error('Missing '+name)
  const a=state.combat,previous=a.action,observer=[player.x,player.y]
  const check=(ok,msg)=>{if(!ok)throw Error(name+' '+msg)}
  const sheet=window.sheetCast,bank=window.roadModels
  const canvas=document.createElement('canvas'),w=396,h=356
  canvas.width=w*6;canvas.height=h
  const g=canvas.getContext('2d',{willReadFrequently:true}),paint=g.drawImage
  const sequences={front:3,rear:6,death:4,dodge:6}
  if(name==='Gecko')sequences.stand=12
  if(t.roadDog){sequences.stand=9;sequences.back=10}
  if(t.isRat){sequences.back=5;sequences.playerMiss=4}
  if(skin==='Brahmin'){sequences.back=10;sequences.stand=9}
  if(skin==='Deathclaw'){sequences.back=9;sequences.stand=8}
  if(skin==='SuperMutant'){await sheet.load(skin,'Rocket');sequences.launch=19}
  const health=[t.hp,t.dead,state.hp,a.ap]
  const log=[],sheets=[],savedTime=now
  try{
    // Between contact poses the normal idle uses the global clock.
    // Hold that clock only for this synchronous off-screen comparison.
    now=0
    for(const [key,n] of Object.entries(sequences))for(let i=0;i<n;i++){
      g.clearRect(0,0,w*6,h)
      for(let dir=0;dir<6;dir++){
        const q={...t,x:760,y:500,dir,attackPose:null,movingPose:0,breaking:false,
          prone:false,dead:false,downed:false,hitT:0,ko:0,watch:false,escape:null}
        const at=d=>({x:q.x+90*Math.cos((d-1)*Math.PI/3),
          y:q.y+90/2.31*Math.sin((d-1)*Math.PI/3)})
        const source=at(dir+(key==='front'?0:3))
        Object.assign(player,at(dir+(key==='front'?3:0)))
        const phase=(i+.25)/n
        a.action={kind:'npcPunch',mark:q,pending:{hit:true},attacker:source,wind:.26,span:.76,t:.26+.28*phase}
        const calls=[]
        if(key==='rear'||key==='front'){
          if(prior)q.hitT=.28
          else roadImpact.flash(q,source)
          q.hitT*=1-phase
        }else if(key==='death'){
          q.dead=true;q.hp=0;q.fallT=[0,.1,.2,1][i]
          if(prior)maleMotion.settle(q,source)
          else roadImpact.settle(q,source)
          // Exercise the two fields serialized with dead actors.
          if(i===3){
            const saved=JSON.stringify({faceDown:q.faceDown,downDir:q.downDir})
            Object.assign(q,JSON.parse(saved))
          }
        }else if(key==='stand'||key==='back'){
          q.prone=true;q.downDir=dir;q.faceDown=key==='stand'
          a.action={kind:'npcStand',attacker:q,span:1,t:phase}
        }else if(key==='dodge'){
          a.action.pending.hit=false
          a.action.t=phase*.76
        }else if(key==='playerMiss'){
          const wind=.26
          a.action={kind:'punch',pending:{hit:false},target:q,attacker:player,wind,
            span:.76,t:wind+[-.04,.03,.10,.19][i]}
        }else if(key==='launch'){
          q.weapon='rocketLauncher'
          const u=i<7?(i+.25)/7*.32:i<13?.32+(i-7+.25)/6*.56*.65:.32+.56*.65+(i-13+.25)/6*.56*.35
          a.action={kind:'npcShoot',attacker:q,weapon:q.weapon,wind:.32,t:u,span:.88}
        }
        const pageName=img=>img.src?.startsWith('data:')?'inline':img.src?.split('/').pop()
        const x=dir*w+w/2,y=256
        g.drawImage=function(im,...args){calls.push([pageName(im),...args]);paint.call(this,im,...args)}
        if(t.roadDog){
          const list=[],draw=ctx.drawImage
          yardDog.enqueue(list,q)
          g.save()
          try{
            g.translate(x-q.x,y-q.y)
            ctx.drawImage=(...args)=>g.drawImage(...args)
            list[0].draw()
          }finally{ctx.drawImage=draw;g.restore()}
        }else drawHumanCombatant(q,x,y,armorSize,false,false,g)
        const f=sheet?.uses(q)?sheet.sample(q):t.isWild?roadFauna.sample(q,true):null
        const id=f?.name
        check(calls.length,key+' '+i+' '+dir+' blank')
        if(key==='playerMiss'){
          const pose=window.poseResponses.frame('Rat',q)
          check(pose?.pose==='Dodge'&&pose.key===i&&calls.at(-1)[0]==='Responses.webp','rat player dodge '+i)
        }
        if(!prior){
          if(['SuperMutant','MutantLeather','Ghoul','GlowingGhoul','Brahmin'].includes(skin)){
            if(key==='rear')check(id==='RearHit','side '+id)
            if(key==='front')check(id==='Hit','side '+id)
            if(key==='death')check(id==='DownFront','floor '+id)
            if(key==='back')check(id==='Rise','rise '+id)
            if(key==='launch'&&i===7)check(id==='Launch'&&f.key===2,'launch')
          }
          if(skin==='Deathclaw'||skin==='Gecko'){
            if(key==='rear')check(id==='rear','rear '+id)
            if(key==='dodge')check(id==='dodge','miss '+id)
            if(key==='death'&&i===3)check(id==='downFront','terminal '+id)
            if(key==='stand')check(id==='riseFront','stand '+id)
            if(skin==='Gecko'&&['death','stand'].includes(key))check(calls.at(-1)[0]==='115-3.webp','chest page')
          }
          if(t.roadDog){
            if(['death','stand','back'].includes(key))check(calls.at(-1)[0]==='104-1.webp','dog ground')
            if(key==='rear'||key==='front')check(calls.at(-1)[0]==='Trail.webp','dog hit')
          }
          if(t.isRat&&key==='back')check(calls.at(-1)[0]==='120-0.webp','rat support')
        }
        log.push({key,i,dir,id,frame:f?.key??f?.i,calls})
      }
      if(record)sheets.push([key,i,canvas.toDataURL().split(',')[1]])
    }
    check(JSON.stringify(health)===JSON.stringify([t.hp,t.dead,state.hp,a.ap]),'clock changed')
    return {log,sheets,scale:t.scale,height:armorSize,stats:bank?.stats()}
  }finally{now=savedTime;a.action=previous;[player.x,player.y]=observer}
}

boot(async({p,engine,pass,file})=>{
  const d=await district(p)
  await d.pick(/^Take /);await d.still()
  await d.ev(()=>{state.story.act1Outcome='scandal'})
  await p.evaluate(()=>frontierTrial.testWire())
  let last
  for(const [layout,skin] of maps){
    if(process.env.ONLY&&!process.env.ONLY.split(' ').includes(skin))continue
    if(last!==layout)await p.evaluate(async id=>{
      const a=frontierTrial
      if(a.field)await a.field.fromRoad(id,(await import('./project.mjs')).page(a.root,id).spawn)
      else await a.enter(id,'city')
      a.field.advance=()=>{}
    },'trail-range-'+layout)
    last=layout
    const f=await engine(p)
    const {sheets,...result}=await f.evaluate(sample,[skin,prior,!!process.env.CAPTURE])
    for(const [key,i,bytes] of sheets)
      fs.writeFileSync(file(skin+'-'+key+'-'+i+'.png'),Buffer.from(bytes,'base64'))
    fs.writeFileSync(file(skin+'.json'),JSON.stringify(result))
    pass(skin+' sampled draws',result.log.length)
  }
},'frontier.html?m01=1&dev=1')
