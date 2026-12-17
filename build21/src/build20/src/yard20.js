// Exploration actions own their clock until the last recovery key.
// Keep the route, combat checkpoint and equipped hand independent of the prop.
let motion20=null;
function syncDose20(){
 const t=targets.dose,hidden=!!(state.room||state.tookDose);
 $('#dose20').hidden=hidden;
 t.marker.hidden=hidden;
 t.marker.style.display=hidden?'none':'';
}
function collect20(){
 if(state.tookDose)return;
 state.tookDose=true;
 state.bag.shot=(state.bag.shot||0)+1;
 syncDose20();hint('');audio.play('pickup');
 update('Picked up a Stimpak.');
}
function interact20(id,commit){
 if(motion20||state.room||inBattle()||state.ending||modal.open||!ready||gate18)return;
 const pickup=id==='dose',t=targets[id];
 if(pickup){
  if(state.tookDose||!t.cell.near.includes(player.cell))return;
  player.dir=Math.sign(t.cell.x-player.x);player.row=Math.sign(t.cell.y-player.y);
 }else{
  if(player.cell!==t.cell)return;
  player.dir=id==='pump'?-1:1;player.row=id==='pump'?0:-1;
 }
 closeYardMenu16();clearTimeout(yardHold16);pointer=swipe=null;
 field.classList.remove('shift-peek');shiftPeek16=false;clearSight();hint('');
 const armed=armed18();
 motion20={id,owner:state,commit,contact:false,clock:0,...reach20(id),frames:pickup?9:11,
  first:pickup?400:409,at:pickup?4:5,lead:armed?.48:0,pose:armed?305:pickup?400:409};
 previous=performance.now();
 step20(0);
 syncAttackMode();renderScene16();
}
function yardAction20(id){
 if(!state.room){
  if(id==='dose')return interact20(id,collect20);
  // When a method has to be chosen, play the reach for that choice.
  if(id==='pump'&&state.key&&!state.primed){
   player.dir=-1;player.row=0;
   return interact(id);
  }
  if(id==='pump'||id==='console')return interact20(id,()=>interact(id));
 }
 interact(id);
}
function wheel20(commit){
 if(state.room||player.cell!==targets.pump.cell)return commit();
 hide();interact20('pump',commit);
}
function step20(dt){
 const m=motion20;
 if(m.owner!==state||inBattle()||state.room){motion20=null;return}
 m.clock+=dt;
 const elapsed=m.clock-m.step;
 if(elapsed<0)return stride20(m,m.clock/m.step);
 m.offset=1;
 if(m.lead&&!m.stowed){m.stowed=true;audio.play('draw18')}
 const t=elapsed-m.lead;
 if(t<0){m.pose=305-Math.min(5,Math.floor(elapsed/.08));return}
 const frame=Math.floor(t*11+1e-7);
 if(frame<m.frames){
  m.pose=m.first+frame;
  if(!m.contact&&frame>=m.at){
   m.contact=true;
   m.commit();
  }
  return;
 }
 const tail=t-m.frames/11;
 if(tail<m.lead&&m.lead){
  if(!m.drawing){m.drawing=true;audio.play('draw18')}
  m.pose=300+Math.max(0,Math.min(5,Math.floor(tail/.08)));return;
 }
 if(tail<m.lead+m.step)return stride20(m,1-(tail-m.lead)/m.step);
 motion20=null;syncAttackMode();renderScene16();
 if(m.present)m.present();
}
// Extend the approach at small display sizes and the recessed keyboard.
// Finish this walk before the reach so there is no foot slide during Use.
function reach20(id){
 const p=armorSize/214;
 const c=targets.dose.cell;
 const [dx,dy]=id==='dose'?[(c.x-player.x)*(1-p),(c.y-player.y)*(1-.8*p)]:
  id==='pump'?[-42*(1-p),-103*(1-p)]:[23+43*(1-p),-7-161*(1-p)];
 const length=dist(dx,dy);
 return length<10?{dx:0,dy:0,step:0}:{dx,dy,step:limit(length/265,.17,.64)};
}
function stride20(m,u){
 m.offset=limit(u,0,1);
 const phase=m.offset*Math.min(.999,m.step/.64),i=Math.floor(phase*8);
 m.pose=m.lead?gunPose18('Walk',i):1+(playerSkin()==='T51b'?i:Math.floor(phase*16));
}
function footing20(x,y){
 const m=motion20;
 return m?[x+m.dx*m.offset,y+m.dy*m.offset]:[x,y];
}
function drawHands20(g,skin,row,pose,x,y,h){
 const s=h/310,cell=skin==='T51b'?312:294;
 g.drawImage(art.interactions[skin],(pose-400)*300,row*cell,300,cell,x-200*s,y-348*s,400*s,cell*s/0.75);
}
