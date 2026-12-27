'use strict';
// Optional pages use the native animal PPM, origins and half-density shadows.
// The combat ledger owns all timing. No saved state or private timer.
function registeredAnimals(bank){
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
  const page=pages[name];
  if(!page)return;
  const rows=bank[name].rows;
  let pose,key=0;
  if(t.dead&&rows.Back){
   pose='Back';
  }else{
   const a=state.combat.action;
   if(!rows.Dodge||t.dead||reduced||t.ko||t.hitT>0||a?.target!==t||!unarmed(a.kind)||
       a.mode?.weapon||a.pending?.hit!==false||a.pending.fumble||a.wall)return;
   // Enter the duck one key before the existing contact, then recover
   // within the same action. The supplied strip has no exposure times.
   const time=a.t-a.wind+.062;
   if(time<0||time>=.323)return;
   pose='Dodge';
   key=time<.062?0:time<.127?1:time<.201?2:3;
  }
  const layers=rows[pose][key][t.dir??1];
  if(layers)return {page,layers};
 }
 return {load,frame};
}
