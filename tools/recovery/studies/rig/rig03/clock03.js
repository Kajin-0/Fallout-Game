()=>{
 let ms=20000,events=[],count=0,hero=false;
 Object.defineProperty(performance,'now',{configurable:true,value:()=>ms});
 const play=audio.play.bind(audio),unit0=unit,draw=ctx.drawImage.bind(ctx);
 unit=(p,n)=>{hero=!n;unit0(p,n);hero=false};
 ctx.drawImage=(...a)=>{if(hero&&ctx.globalAlpha===1)count++;return draw(...a)};
 audio.play=(id,side)=>{events.push([id,side,ms,player.phase]);return play(id,side)};
 function clear(h){restart();setSize(h);previous=ms;ms+=70;yardFrame(ms);events=[]}
 function run(rate,duration,turn){
   const start=ms,frames=[];let changed=false;
   for(let i=1;i<=Math.ceil(rate*duration/1000);i++){
     ms=start+i*1000/rate;
     if(turn&&!changed&&ms-start>=420){navigate(nearest(495,591));changed=true}
     count=0;yardFrame(ms);
     const item=PumpRig.snapshot();
     frames.push([ms-start,player.phase,item.id,count,PumpRig.stats.misses,player.x,player.y,player.moving,state.combat.ap]);
   }
   return {frames,events:events.splice(0),state:{cell:[player.cell.x,player.cell.y],combat:inBattle(),ap:state.combat.ap}};
 }
 window.probe03={clear,run};
}
