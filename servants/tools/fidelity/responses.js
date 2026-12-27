'use strict';
// Optional responses share each native actor's scale, body and ground
// origins. The combat ledger owns timing. No saved state or private timer.
function registeredResponses(bank){
 const pages={};
 async function load(name,ppm){
  const spec=bank[name];
  if(!spec||spec.ppm!==ppm||pages[name])return;
  try{
   const page=await loadImage('Registered '+name,spec.src,45000,{lowPriority:true});
   if(page.naturalWidth===spec.size[0]&&page.naturalHeight===spec.size[1])pages[name]=page;
  }catch{
   // Retain the native page if an optional plate cannot be decoded.
  }
 }
 function frame(name,t){
  if(t?.roadDog){
   const extra=window.fieldMotion?.trailFrame(t);
   if(extra)return extra;
  }
  const page=pages[name];
  if(!page)return;
  const rows=bank[name].rows,a=state.combat.action;
  // City residents can reserve an escape step at contact. Until
  // their own turn they are still standing on the original hex.
  const waiting=t.escape&&t.escape.time===0&&t.x===t.escape.from.x&&t.y===t.escape.from.y;
  let pose,key=0;
  if(t.dead&&rows.Back){
   pose='Back';
  }else if(reduced||t.dead||t.ko||t.prone||t.downed||t.attackPose||
      (t.movingPose&&!waiting)||a?.target!==t){
   return;
  }else if(t.hitT>0){
   if(!rows.Hit||!a.contact||!a.result?.hit)return;
   const hit=counterReaction(true,t.dir??2,toward(player.x-t.x,player.y-t.y));
   pose=hit==='hit2'?'Hit2':'Hit';
   if(!rows[pose])return;
   const count=rows[pose].length;
   key=Math.min(count-1,Math.max(0,Math.floor((1-t.hitT/.28)*count)));
  }else{
   if(!rows.Dodge||!unarmed(a.kind)||a.mode?.weapon||a.pending?.hit!==false||
       a.pending.fumble||a.wall)return;
   // Use the same miss cue as the registered workers. Neither classic
   // strip encodes wall-clock time. The rat has the shorter four-key dip.
   const time=a.t-a.wind+(name==='Rat'?.062:.125);
   if(time<0||time>=(name==='Rat'?.323:.5))return;
   pose='Dodge';
   key=name==='Rat'?(time<.062?0:time<.127?1:time<.201?2:3):Math.floor(time*rows.Dodge.length/.5);
  }
  const layers=rows[pose][key][t.dir??1];
  if(layers)return {page,layers,pose,key};
 }
 return {load,frame};
}
