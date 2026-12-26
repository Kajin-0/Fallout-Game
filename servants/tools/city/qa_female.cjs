'use strict';
// Controlled encounter positions. The game chooses its own path and punch.
// Run from servants with a modular or packed file, optionally followed by an MP4 path.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const {resolve,basename}=require('node:path');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const file=resolve(process.argv[2]), movie=process.argv[3];
const packed=basename(file)!=='index.html';

async function main(){
  const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--allow-file-access-from-files','--disable-dev-shm-usage']});
  try{
    const page=await b.newPage({offline:true,viewport:{width:1440,height:900}});
    const errors=[],url=pathToFileURL(file).href;
    page.on('pageerror',e=>errors.push(e.message.slice(0,170)));
    page.on('request',r=>{
      const s=r.url();
      if(/^https?:/.test(s)||(packed&&s.startsWith('file:')&&s!==url))errors.push(s.slice(0,170));
    });
    await page.goto(url,{timeout:100000});
    await page.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:60000});
    const boot=await page.evaluate(packed=>{
      const raf=requestAnimationFrame;
      window.requestAnimationFrame=fn=>fn===frame?0:raf(fn);
      window.verifyMotion=(ok,msg)=>{if(!ok)throw Error(msg)};
      const skin='Vault13Female';
      const active=cityFrames[skin];
      verifyMotion(active.walk.length===8 && active.punch.length===9,'action lengths');
      verifyMotion(cityPages[skin].startsWith(packed?'data:image/webp':'art/city/'),'atlas location');
      window.encounter=async function(dir){
        hide();restart();hide();setYardMode16('move',true);
        travelToZone('outerCourtyard');
        await $('#plate').decode();
        const [dx,dy]=[[42,-32],[84,0],[42,32],[-42,32],[-84,0],[-42,-32]][dir];
        const lines=[];
        for(const cell of activeGrid()){
          const line=[cell];
          while(line.length<5){
            const a=line.at(-1), next=a.near.find(v=>v.x===a.x+dx&&v.y===a.y+dy);
            if(!next)break;
            line.push(next);
          }
          if(line.length===5)lines.push(line);
        }
        const cost=l=>dist(l[2].x-1000,l[2].y-435);
        const line=lines.sort((a,b)=>cost(a)-cost(b))[0];
        const c=state.combat,t=getNpcCombatant('caravanMira');
        verifyMotion(t.skin===skin&&!t.weapon&&t.flee,'binding');
        Object.assign(t,{x:line[0].x,y:line[0].y,cell:line[0],dir,moved:true,hostile:true});
        syncNpcVisual(t);
        Object.assign(player,{cell:line[4],x:line[4].x,y:line[4].y,dir:-Math.sign(dx),row:-Math.sign(dy)});
        fit();
        verifyMotion(startCombat(false,t),'combat start');
        Object.assign(c,{turn:'enemy',enemyAP:6,attacks:0,activeEnemy:t,enemyQueue:[t],ap:0});
        setYardMode16('move',true);
        renderVitals();renderSlot();renderScene16(.01);
        return t;
      };
      const audioCount=Object.keys(window.LAST_DRAW_BAKED_SFX||{}).length+Object.keys(window.LAST_DRAW_BAKED_EXTRAS32||{}).length;
      if(packed)verifyMotion(audioCount>0,'private effects');
      return {audioCount,districtCount:Object.keys(SERVANTS_ZONES).length};
    },packed);
    await page.waitForTimeout(120);
    const results=[];
    for(let dir=0;dir<6;dir++){
      const result=await page.evaluate(async dir=>{
        const t=await encounter(dir), c=state.combat, hp=state.hp;
        const oldImpact=makeImpact, blit=ctx.drawImage;
        const seen={walk:new Set(),punch:new Set()},order=[], contacts=[];
        let previous,atlas,draws=0,checks=0,r,finished=false;
        try{
          makeImpact=a=>{
            if(a.attacker===t)contacts.push([a.t,cityCast.sample(t)[1]]);
            return oldImpact(a);
          };
          ctx.drawImage=function(img,...args){
            if(r&&args.length===8&&args.slice(0,4).every((v,j)=>v===r[j])&&
               ((atlas && img===atlas) || (!atlas && img.src===new URL(cityPages[t.skin],location.href).href))) {atlas=img;draws++}
            return blit.call(this,img,...args);
          };
          npcEnemyAction(t);
          for(let i=0;i<140;i++){
            const a=c.action;
            if(a?.kind==='npcPunch'){
              // The shared enemy pacing pass lengthened unarmed turns.
              verifyMotion(a.wind===.26&&a.span===.76,'punch clock');
            }
            if(a?.kind==='npcPunch'&&!a.contact){
              // Guarantee a non-lethal hit to measure the one damage event.
              a.pending={hit:true,damage:2};a.reaction='hit1';
            }
            const [clip,k]=cityCast.sample(t);
            if(seen[clip]){
              verifyMotion(t.dir===dir,'wrong heading '+dir+'/'+t.dir);
              if(!seen[clip].has(k)){
                r=cityFrames[t.skin][clip][k][dir][0];
                const old=draws;
                renderScene16(1/60);
                verifyMotion(draws===old+1,'world blit '+[dir,clip,k,draws,old]);
                checks++;r=null;
              }
              seen[clip].add(k);
              if(clip==='punch'&&previous!==k)order.push(k);
              if(clip==='punch'){
                previous=k;
                verifyMotion(state.hp===hp-(k>=3?2:0),'damage timing');
              }
            }else if(clip==='idle'&&previous===8){finished=true;break}
            now+=1/60;battleTick(1/60);
          }
          verifyMotion(finished&&order.join()==='0,1,2,3,4,5,6,7,8','punch sequence '+order);
          verifyMotion(seen.walk.size===8,'stride '+[...seen.walk]);
          verifyMotion(contacts.length===1&&contacts[0][1]===3&&state.hp===hp-2&&!t.attackPose&&!t.movingPose,'contact');
          verifyMotion(contacts[0][0]>=.26&&contacts[0][0]<.26+1/60,'impact tick');
          return {dir,checks,walk:[...seen.walk],punch:order,contacts,idle:finished};
        }finally{makeImpact=oldImpact;ctx.drawImage=blit}
      },dir);
      results.push(result);
    }
    if(movie)await footage(page);
    if(errors.length)throw Error(errors.join(', '));
    console.log(JSON.stringify({file:basename(file),...boot,results,errors}));
  }finally{await b.close()}
}

async function footage(page){
  const ff=spawn(process.env.FFMPEG||'ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate','30','-vcodec','mjpeg',
    '-i','-','-an','-vcodec','libx264','-preset','veryfast','-threads','2','-crf','15','-pix_fmt','yuv420p','-movflags','+faststart',movie],
    {stdio:['pipe','inherit','inherit']});
  const done=once(ff,'close');
  try{
    for(const d of [1,2,5,4]){
      await page.evaluate(async d=>{await encounter(d)},d);
      for(let i=0;i<65;i++){
        await page.evaluate(i=>{
          if(i===8)npcEnemyAction(state.combat.activeEnemy);
          const dt=1/30;
          now+=dt;
          if(i>=8)battleTick(dt);
          tickFloats16(dt);renderScene16(dt);
        },i);
        const jpg=await page.screenshot({type:'jpeg',quality:95});
        if(!ff.stdin.write(jpg))await once(ff.stdin,'drain');
      }
    }
  }finally{
    ff.stdin.end();
  }
  if((await done)[0])throw Error('encoder');
}
main().catch(e=>{console.error(e.stack.slice(0,1100));process.exitCode=1});
