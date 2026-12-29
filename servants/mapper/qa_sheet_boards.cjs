'use strict'
// Development evidence from the installed pages. No actor or item is
// added to the playthrough. Use a separate cache per actor.
const fs=require('node:fs')
const {boot}=require('./checks.cjs'),{district}=require('./district_driver.cjs')
async function render(skin){
  const {originalCast,facing}=await import('/mapper/sheets.mjs')
  const {originalRoster}=await import('/mapper/original_roster.mjs')
  const profile=originalRoster[skin]
  const notify=(ok,text)=>{if(!ok)throw Error(skin+' '+text)}
  const {groups}=await (await fetch('/art/originals/'+skin+'.json')).json()
  const bank=originalCast(originalRoster,{height:()=>armorSize,time:()=>0,action:()=>null,reduced:()=>false})
  const t={skin,x:500,y:200,scale:.95}
  const samples=[],rows=[]
  await bank.prepare([t])
  const cell=document.createElement('canvas'),g=cell.getContext('2d')
  cell.width=cell.height=512
  const labels=['Idle','Walk','Punch','Hit','Fall','Rise','Down']
  for(const [key,group] of Object.entries(groups)){
    await bank.load(skin,key)
    let count=0
    for(const [name,[block,n,cue]] of Object.entries(group.clips)){
      const stats={group:key,name,block,n,cue,ink:[],span:[]}
      samples.push(stats)
      const show=key==='Body'?labels.includes(name):['Thrust','Shot3','Burst','Launch','Flame'].includes(name)
      if(show)rows.push([key,name,(cue??Math.floor(n/2))/n])
      for(let dir=0;dir<6;dir++){
        t.dir=dir
        const anchor=[]
        for(let j=0;j<n;j++){
          const u=(j+.1)/n,pose=[key,name,u]
          const f=bank.sample(t,pose)
          notify(f?.name===name&&f.group===key&&f.key===j&&f.sx+f.w<=f.image.naturalWidth&&
            f.sy+f.h<=f.image.naturalHeight,name+' '+dir+' '+j)
          if(j===0)g.clearRect(0,0,512,512)
          notify(bank.draw(t,256,256,g,pose),name)
          if(j===0){
            const data=g.getImageData(0,0,512,512).data
            let pixels=0
            for(let a=3;a<data.length;a+=4)if(data[a])pixels++
            notify(pixels>25,'blank '+name)
            stats.ink.push(pixels)
          }
          anchor.push([f.left,f.top,(f.h*f.k+f.top)])
          count++
        }
        const y=anchor.map(q=>q[2])
        stats.span.push(+(Math.max(...y)-Math.min(...y)).toFixed(1))
        if(!profile.overlay&&key==='Body'&&['Idle','Down'].includes(name)){
          const actor={...t,dead:name==='Down',fallT:1}
          const b=bank.box(actor)
          notify(b.top<0&&b.top+b.h>=0&&bank.contains(actor,t.x+b.left+b.w/2,t.y+b.top+b.h/2)&&
            !bank.contains(actor,t.x+b.left-1,t.y),'box '+name+' '+dir)
          notify(bank.sample(actor).name===name,'rest '+dir)
        }
      }
    }
    notify(count,key)
  }
  const canvas=document.createElement('canvas')
  canvas.width=1440;canvas.height=42+rows.length*152
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#494641';ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.font='18px monospace';ctx.fillStyle='#ffd98c';ctx.fillText(profile.id+' '+skin,7,25)
  for(const [i,[group,name,u]] of rows.entries()){
    const y=i*152+148
    ctx.fillStyle='#d1c5a9';ctx.fillText(group,8,y-60);ctx.fillText(name,8,y-36)
    for(let d=0;d<6;d++){
      const x=232+d*216
      ctx.fillStyle='#a8987c';ctx.fillRect(x-12,y,24,1)
      if(!i)ctx.fillText(facing[d],x-10,25)
      const a={...t,dir:d}
      const p=[group,name,u],f=bank.sample(a,p)
      ctx.save()
      ctx.translate(x,y)
      const k=Math.min(1,104/Math.max(-f.left,f.w*f.k+f.left),102/-f.top,41/(f.h*f.k+f.top||1))
      const fit=k>0?k:1
      ctx.scale(fit,fit)
      bank.draw(a,0,0,ctx,p)
      ctx.restore()
    }
  }
  return {board:canvas.toDataURL(),samples,bytes:bank.stats().bytes}
}
boot(async({p,pass,file})=>{
  const d=await district(p)
  await d.pick(/^Take /);await d.still()
  const list=await d.ev(async()=>Object.keys((await import('/mapper/original_roster.mjs')).originalRoster))
  const audit={}
  for(const skin of list){
    const {board,samples,bytes}=await d.f.evaluate(render,skin)
    fs.writeFileSync(file(skin+'.png'),Buffer.from(board.split(',')[1],'base64'))
    audit[skin]=samples
    pass(skin,{clips:samples.length,draws:samples.reduce((n,s)=>n+6*s.n,0),bytes})
  }
  fs.writeFileSync(file('audit.json'),JSON.stringify(audit))
},'frontier.html?m01=1')
