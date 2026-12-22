'use strict';
// Run with an isolated Chrome context. An optional third argument records the real game.
const fs=require('node:fs'), path=require('node:path'), {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const {spawn}=require('node:child_process'), {once}=require('node:events');
const file=path.resolve(process.argv[2]), movie=process.argv[3];
const packed=path.basename(file)!=='index.html';

async function test() {
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,
    args:['--allow-file-access-from-files','--disable-dev-shm-usage']});
  try {
    const p=await browser.newPage({offline:true,viewport:{width:1440,height:900}});
    const errors=[], url=pathToFileURL(file).href;
    p.on('pageerror',e=>errors.push(e.stack.slice(0,360)));
    p.on('request',r=>{
      const name=r.url();
      if (/^https?:/.test(name) || (packed && name.startsWith('file:') && name!==url)) errors.push(name.slice(0,160));
    });
    await p.goto(url,{timeout:100000});
    await p.waitForFunction(()=>typeof ready!=='undefined' && ready,null,{timeout:60000});
    await p.evaluate(()=>{
      const raf=requestAnimationFrame;
      window.requestAnimationFrame=callback=>callback===frame?0:raf(callback);
      window.goYard=async()=>{
        hide();restart();hide();setYardMode16('move',true);
        if(!travelToZone('outerCourtyard')) throw Error('courtyard');
        await $('#plate').decode();
        for(let i=0;i<10;i++)renderScene16(.1);
      };
    });
    await p.waitForTimeout(120);
    const result=await p.evaluate(async packed=>{
      const check=(v,msg)=>{if(!v)throw Error(msg)};
      const list=()=>{const l=[];yardDog.enqueue(l);return l};
      const distance=(p,q)=>dist(p.x-q.x,p.y-q.y);
      const snap=()=>JSON.stringify(state.dog);
      const step=()=>{now+=1/40;advance(1/40)};
      check(!state.dog&&!list().length,'unexpected spawn at gate');
      await goYard();
      check(list().length===1 && !state.npcCombat['outerCourtyard:yardDog'] &&
        document.querySelectorAll('[data-zone-prop="yardDog"]').length===1 &&
        resolveTargetById('zactor:yardDog')===state.dog,'one target, same dog');
      const blit=ctx.drawImage, d=state.dog, initial={...d}, order=[], ids=new Set();
      let sheet,draws=0;
      try {
        ctx.drawImage=function(img,x,y,w,h,...a) {
          check(w>0&&h>0&&x>=0&&y>=0&&x+w<=img.width&&y+h<=img.height,'crop');
          if (!sheet)sheet=img;
          check(sheet===img,'unexpected texture');
          ids.add([x,y].join());draws++;
          blit.call(this,img,x,y,w,h,...a);
        };
        for (const clip of ['walk','run','idle']) for(let dir=0;dir<6;dir++) for(let key=0;key<8;key++){
          Object.assign(d,{clip,dir,phase:key/8});
          const [g,i]=yardDog.sample(d);
          check(g===clip&&i===key,'key');
          list()[0].draw();
        }
        check(draws===288&&ids.size===288,'duplicate address');
        check(packed?sheet.src.startsWith('data:image/webp'):sheet.src.endsWith('/art/dog.webp'),'atlas URL');
      } finally {ctx.drawImage=blit;Object.assign(d,initial)}
      const original=unit;
      try {
        unit=(a,...args)=>{if(a===player)order.push('player');return original(a,...args)};
        ctx.drawImage=function(img,...a){if(img===sheet)order.push('dog');return blit.call(this,img,...a)};
        for(const offset of [-16,16]){
          order.length=0;
          Object.assign(d,{x:player.x,y:player.y+offset});
          renderScene16(.05);
          check(order.join(' ')===(offset<0?'dog dog player':'player dog dog'),'layer '+order);
        }
      }finally{unit=original;ctx.drawImage=blit;Object.assign(d,initial)}
      const directions=new Set(), modes=[], keys=new Set();
      let stopped, snapshot, min=Infinity, mid, ticks=0;
      // Allow up to 45 s for the detour around the new freight and moving residents.
      for(let n=0;n<1800;n++){
        const before={...d};
        step();ticks++;
        check(!window.isLosBlocked(before.x,before.y,d.x,d.y),'crossed wall');
        check(distance(player,d)>57,'player collision');
        for (const a of Object.values(state.npcCombat)) if(a.zoneId===ACTIVE_ZONE_ID&&!a.dead) {
          min=Math.min(min,distance(a,d));
          check(distance(a,d)>48,'NPC collision');
        }
        if(modes.at(-1)!==d.clip)modes.push(d.clip);
        if(d.step){
          const {x,y,dx,dy}=d.step;
          check(activeNearest(x-dx,y-dy).near.includes(activeNearest(x,y)),'off graph');
          directions.add(d.dir);
          keys.add(d.clip+yardDog.sample(d)[1]);
          if(d.clip==='run'&&!mid&&d.step.t>.25) {
            check(saveSlot21(2),'mid-run save');mid=snap();
            for(let k=0;k<5;k++)step();
            snapshot=snap();
          }
        }
        if(n%32===0)renderScene16(.025);
        if(d.stop===1&&n>700&&d.clip==='idle')stopped=true;
      }
      check(stopped&&directions.size===6&&keys.size===16&&modes.join().includes('walk,run,walk,idle'),'route '+modes);
      check(loadSlot21(2)&&snap()===mid,'load pose');
      for(let k=0;k<5;k++)step();
      check(snap()===snapshot,'deterministic continuation');
      const saved=snap();
      travelToZone('vcSpittoon');
      for(let k=0;k<30;k++)step();
      check(!list().length&&saved===snap(),'offstage movement');
      travelToZone('outerCourtyard');
      check(saved===snap()&&list().length===1,'return');
      startCombat(false);
      for(let k=0;k<20;k++)step();
      check(inBattle()&&snap()===saved&&yardDog.sample(state.dog)[0]==='idle','battle pause');
      const legacy=readSlot21(2);
      delete legacy.state.dog;localStorage.setItem(SAVE_PREFIX21+2,JSON.stringify(legacy));
      check(loadSlot21(2)&&list().length===1&&state.dog.clip==='idle','legacy');
      for(const size of [96,214,148]){
        setSize(size);
        const before=snap();renderScene16(.1);
        check(snap()===before,'draw mutated route');
      }
      const dest=activeNearest(state.dog.x,state.dog.y);
      navigate(dest);
      check(player.moving,'approach');
      let separation=Infinity;
      for(let k=0;k<90 && player.moving;k++){
        step();separation=Math.min(separation,distance(player,state.dog));
      }
      check(player.cell===dest&&separation>40,'yield '+separation);
      const zones=Object.keys(SERVANTS_ZONES);
      for(const zone of zones){
        travelToZone(zone,null,true);
        check(list().length===(zone==='outerCourtyard'?1:0),'spawn in '+zone);
      }
      return {atlas:[sheet.width,sheet.height],draws,keys:keys.size,headings:directions.size,ticks,modes,
        minNpcDistance:min,minApproachDistance:separation,zones:zones.length,save:true,legacy:true,depth:true,combatPause:true};
    },packed);
    if(movie)await film(p);
    if(errors.length)throw Error(errors.join('\n'));
    console.log(JSON.stringify({file:path.basename(file),packed,...result,errors}));
  } finally {await browser.close()}
}

async function film(p) {
  const ff=spawn(process.env.FFMPEG||'ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','24',
    '-vcodec','mjpeg','-i','-','-an','-vcodec','libx264','-threads','2','-preset','veryfast','-crf','16',
    '-pix_fmt','yuv420p','-movflags','+faststart',movie],{stdio:['pipe','inherit','inherit']});
  const done=once(ff,'close');
  try {
    await p.evaluate(()=>goYard());
    const clips=new Set();
    for(let i=0;i<264;i++){
      const clip=await p.evaluate(i=>{
        if(i===58)navigate(activeNearest(1251,562));
        if(i===182)navigate(activeNearest(999,562));
        now+=1/24;advance(1/24);battleTick(1/24);tickFloats16(1/24);renderScene16(1/24);
        return state.dog.clip;
      },i);
      clips.add(clip);
      const jpg=await p.screenshot({type:'jpeg',quality:94});
      if(!ff.stdin.write(jpg))await once(ff.stdin,'drain');
    }
    if(clips.size!==3)throw Error('footage lacks a gait');
  } finally {
    ff.stdin.end();
    if((await done)[0])throw Error('ffmpeg failed');
  }
}

test().catch(e=>{console.error(e.stack.slice(0,1600));process.exitCode=1});
