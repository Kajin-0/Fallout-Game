'use strict';
// Test the actual canvas passes. No frame data or forced positions ship in the game.
const start=require('../../build22/browser.cjs'),path=require('node:path');
const file=path.resolve(process.argv[2]||'index.html');
start(file,process.env.TMPDIR||'/tmp',async({p,ev})=>{
  await ev(()=>{const raf=requestAnimationFrame;window.requestAnimationFrame=f=>f===frame?0:raf(f)});
  await p.waitForTimeout(120);
  const result=await ev(async()=>{
    const checks=[];
    function check(ok,label){if(!ok)throw Error(label);checks.push(label)}
    function scene(zone){
      restart();hide();setYardMode16('move',true);
      travelToZone(zone);hide();tracked='';renderScene16(.04);
    }
    scene('stacksTenements');
    const t=getNpcCombatant('scrapRat');
    const proto=CanvasRenderingContext2D.prototype,old=proto.fillRect;
    let inks=[],poses=[],live=[],hexes=[];
    const hex=drawHex,cast=castFrame;
    try{
      proto.fillRect=function(...args){
        if(this.globalCompositeOperation==='source-in'&&this.canvas.width===512)inks.push(this.fillStyle);
        return old.apply(this,args);
      };
      castFrame=function(g,skin,row,pose,x,y,h,id){
        if(g!==ctx&&g.canvas.width===512)poses.push([skin,row,pose].join('/'));
        if(g===ctx)live.push([skin,row,pose].join('/'));
        return cast.apply(this,arguments);
      };
      drawHex=function(pt,style){if(style==='active')hexes.push([pt.x,pt.y]);return hex(pt,style)};
      tracked='zactor:scrapRat';renderScene16(.04);
      check(inks.includes('#ffdc39'),'neutral rat yellow');
      inks=[];t.hostile=true;renderScene16(.04);
      check(inks.includes('#ff3029')&&!inks.includes('#ffdc39'),'hostile rat red under pointer');
      inks=[];tracked='';setYardMode16('attack',true);renderScene16(.04);
      check(inks.includes('#ff3029'),'engaged rat red off pointer');
      scene('outerCourtyard');
      const a=SERVANTS_ZONES.outerCourtyard.zoneActors.find(v=>v.id==='yardRes1');
      const resident=getNpcCombatant(a.id);
      tracked='zactor:'+a.id;
      const sampled=[];
      for(const k of [1,3,5,7]){
        poses=[];live=[];a._movingPose=k;renderScene16(.03);
        const expected=[resident.skin,resident.dir,k].join('/');
        check(poses.includes(expected)&&live.includes(expected),'matched patrol frame '+k);
        sampled.push(poses.join());
      }
      check(new Set(sampled).size===4,'hover tracks movement');
      const roof=SERVANTS_ZONES.outerCourtyard.buildings[0];
      const [l,u,r,b]=roof.roofRect;
      tracked='';pointer=null;worldMouse16={x:l+80,y:u+55};field.classList.add('pointing');
      hexes=[];renderScene16(.03);
      check(hexes.some(([x,y])=>x===l+80&&y===u+55),'red hex over roof');
      const ox=resident.x,oy=resident.y;
      resident.moved=true;resident.x=(l+r)/2;resident.y=b+5;
      a._movingPose=6;live=[];renderScene16(.05);
      check(live.includes([resident.skin,resident.dir,6].join('/')),'exterior actor visible');
      resident.x=ox;resident.y=oy;
      recruitCompanion2274('bex');inks=[];setYardMode16('attack',true);renderScene16(.05);
      check(inks.includes('#69ff65'),'companion green');
    }finally{proto.fillRect=old;castFrame=cast;drawHex=hex}
    scene('outerCourtyard');
    for(const [min,cls] of [[390,'dawn21'],[720,''],[1110,'dusk21'],[1200,'night21'],[1400,'night21']]){
      state.clockMin=min;syncSky21();check(document.querySelector('#sky21').className===cls,'lighting '+min);
    }
    state.clockMin=1439;state.story.travelSeconds=4.95;tickDistrictClock(.08);
    check(state.clockMin===1440&&state.story.day===2,'travel midnight rollover');
    const before=state.clockMin;
    for(let i=0;i<90;i++)advance(.08);
    check(state.clockMin===before,'no idle deadline drain');
    advanceClock21(60);
    check(reduced||document.querySelector('#clockCurtain21')?.getAnimations().length===1,'time transition');
    // A busy browser may schedule the first animation frame late.
    const fade=document.querySelector('#clockCurtain21')?.getAnimations()[0];
    if(fade){
      check(fade.effect.getTiming().duration===740,'time transition duration');
      await Promise.race([fade.finished,new Promise(r=>setTimeout(r,5000))]);
    }
    check(!document.querySelector('#clockCurtain21')?.getAnimations().length,'transition finished');
    travelToZone('vcSpittoon');syncSky21();
    check(ACTIVE_ZONE_ID==='vcSpittoon'&&!$('#sky21').className,'indoor light');
    const stats=combatPages.stats();
    check(stats.bytes<=stats.budget,'combat bitmap budget');
    return checks;
  });
  console.log('PASS',result.length,JSON.stringify(result));
}).catch(e=>{console.error(e);process.exitCode=1});
