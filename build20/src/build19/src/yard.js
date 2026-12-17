// This actor participates only in the depth-sorted paint list. No marker or occupied cell.
const walker19={skin:'Peasant',lo:740,hi:906,feet:491,scale:.91};
function resetWalker19(){
 const t=walker19;
 Object.assign(t,{x:t.lo,dir:1,phase:0,pose:0,row:2,pause:.42});
}
function walkYard19(dt){
 const t=walker19;
 if(inBattle()||modal.open||gate18||state.room||reduced||gridOn)return;
 if(t.pause>0){
  t.pause=Math.max(0,t.pause-dt);
  if(t.pause===0)t.row=t.dir>0?1:4;
  return;
 }
 // Eight 80 ms poses per crossing. Clamp the final stride before reversing.
 t.row=t.dir>0?1:4;
 t.pose=1+Math.min(7,Math.floor(t.phase*8));
 t.phase=Math.min(1,t.phase+dt/.64);
 t.x=t.lo+(t.hi-t.lo)*(t.dir>0?t.phase:1-t.phase);
 if(t.phase>=1){
  t.pose=0;t.phase=0;t.dir*=-1;t.row=t.dir===1?2:3;
  t.pause=t.dir===1?2.45:1.88;
 }
}
function paintWalker19(){
 const t=walker19;
 drawCast(t.skin,t.row,t.pose,t.x,t.feet,armorSize*t.scale);
}
