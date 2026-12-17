// One owner for the inventory and its exit transition. No delayed combat callbacks.
let pack18=null,gate18=null;
function armed18(){return handAction(state)==='pistol'}
// Keep the two small action thumbnails ready without touching the live HUD.
const thumbs18=new Map();
function thumb18(id){
 const skin=playerSkin(),key=skin+id;
 if(!thumbs18.has(key)){
  const v=document.createElement('canvas');v.width=316;v.height=198;
  const g=v.getContext('2d');g.imageSmoothingQuality='high';
  castFrame(g,skin,1,id==='punch'?(skin==='Vault'?113:114):125,120,177,163);
  thumbs18.set(key,v);
 }
 return thumbs18.get(key);
}
function startPack18(){
 return pack18={owner:state,ac:state.ac+(state.combat.guard||0),armed:armed18(),history:state.history.length};
}
function cancel18(){pack18?.cancel?.();pack18=null;gate18=null}
function finishPack18(entry,after){
 if(entry!==pack18||entry.owner!==state)return;
 pack18=null;
 if(state.history.length!==entry.history)latest16();
 transition18(entry.ac,entry.armed,true,after);
}
function transition18(from,was,close,after){
 const to=state.ac+(state.combat.guard||0),gear=Number(armed18())-Number(was);
 pointer=swipe=null;
 if(from!==to||gear){
  gate18={owner:state,from,value:from,to,elapsed:0,last:performance.now(),gear,after};
  if(gear)audio.play('draw18');
 }
 if(close)hide();
 // The first change can paint with the newly uncovered field.
 if(gate18&&from!==to)gate18.value+=Math.sign(to-from);
 renderVitals();renderSlot();positionFoe();if(!close)renderScene16();
 if(!gate18&&typeof after==='function')after();
}
function roll18(ms){
 const g=gate18;
 if(g.owner!==state){cancel18();return}
 if(!document.hidden&&g.last!==null)g.elapsed+=limit(ms-g.last,0,80);
 g.last=ms;
 if(document.hidden)return;
 if(g.value!==g.to&&g.elapsed>=(Math.abs(g.value-g.from)+1)*16){
  g.value+=Math.sign(g.to-g.value);
  const meter=$('#ac'),digits=String(g.value).padStart(3,'0');
  for(let i=0;i<3;i++)if(meter.children[i].textContent!==digits[i])meter.children[i].textContent=digits[i];
  meter.setAttribute('aria-label','Armor class '+g.value);
 }
 if(g.value===g.to&&(!g.gear||g.elapsed>=480)){
  gate18=null;syncAttackMode();if(g.gear)renderScene16();
  if(typeof g.after==='function')g.after();
  }else if(g.gear&&Math.floor(g.elapsed/80)!==g.drawn){
  g.drawn=Math.floor(g.elapsed/80);renderScene16();
 }
}
for(const evt of ['keydown','keyup','pointerdown','pointerup','click','dblclick','contextmenu','wheel']){
 window.addEventListener(evt,e=>{
  if(!gate18)return;
  if(e.cancelable)e.preventDefault();e.stopImmediatePropagation();
 },{capture:true,passive:false});
}
function pause18(){
 pack18?.cancel?.();swipe=null;
 if(gate18&&document.hidden)gate18.last=null;
}
window.addEventListener('blur',pause18);
document.addEventListener('visibilitychange',pause18);
function load18(){
 const n=Math.min(12-state.rounds,state.bag.ammo);
 if(n<=0)return false;
 state.rounds+=n;state.bag.ammo-=n;return true;
}
function reload18(){
 if(!armed18()||!canManage()||modal.open)return;
 if(state.rounds===12)return warn('Magazine full.');
 if(!state.bag.ammo)return warn('No 10mm rounds left.');
 if(!spend(2))return;
 startAudio();load18();audio.play('reload18');state.gunMode=0;
 update('10mm pistol loaded. '+state.bag.ammo+' rounds in reserve.');
}
function range18(){
 const f=state.combat.foe;
 const path=findPath(player.cell,f.cell);
 return path.length||Infinity;
}
function mode18(){
 const aimed=state.gunMode===1,reload=state.gunMode===2;
 return {id:'pistol',name:reload?'Reload':aimed?'Aim':'Shoot',ap:reload?2:aimed?6:5,
  aimed,reload,minDamage:8,maxDamage:14,critical:0,range:range18()};
}
function fire18(forceAim){
 if(state.gunMode===2&&!forceAim)return reload18();
 if(!state.rounds)return warn('Empty. Press R to reload.');
 if(!startCombat())return;
 if(forceAim){state.gunMode=1;renderSlot()}
 const owner=state,c=state.combat,f=c.foe,mode=mode18();
 if(mode.range>25)return warn('Out of range. Move closer.');
 if(c.ap<mode.ap)return warn('Need '+mode.ap+' AP to fire.');
 function commit(part){
  if(owner!==state||!canManage()||modal.open||!c.active||!armed18()||!state.rounds||!f.hp||!spend(mode.ap))return;
  pointer=null;hint('');
  const d=toward(f.x-player.x,f.y-player.y);
  player.dir=d<3?1:-1;player.row=d<3?d-1:4-d;
  const high=part==='tail';
  c.action={kind:'pistol',part,mode,high,t:0,wind:high?.24:.16,span:high?.72:.56,contact:false};
  previous=performance.now();frameDuel();renderSlot();
 }
 if(mode.aimed)showAim(mode,0,commit);else commit('body');
}
const high18=[325,326,327,328,329,328,327,326,325],low18=[325,326,330,331,330,332,325];
function gunPose18(name,i){
 return (name==='Idle'?306:name==='Walk'?317:300)+i;
}
function pose18(p,c,plain){
 if(gate18?.gear){
  const i=Math.min(5,Math.floor(gate18.elapsed/80));
  return gunPose18('Equip',gate18.gear>0?i:5-i);
 }
 if(!armed18())return plain;
 const a=c.action;
 if(a?.kind==='pistol'){
  const keys=a.high?high18:low18;
  return keys[Math.min(keys.length-1,Math.floor(a.t/.08+1e-8))];
 }
 if(p.moving)return gunPose18('Walk',Math.min(7,Math.floor(p.phase*8)));
 if(plain)return plain;
 const phase=Math.floor(now/.105)%69;
 return gunPose18('Idle',reduced||phase>10?0:phase);
}
function gunScale18(skin,h){return h/310*(skin==='Vault'?170/179:1)}
function gunDraw18(g,skin,row,pose,x,y,h){
 let col=pose-300;
 if(skin!=='Vault')col=pose<306?col:pose<317||pose===325?6:pose<325?pose-310:pose-311;
 const s=gunScale18(skin,h);
 g.drawImage(art.guns[skin],col*300,row*294,300,294,x-200*s,y-348*s,400*s,392*s);
}
function flashPoint18(a){
 const d=heading(player.dir,player.row),skin=playerSkin(),m=muzzle18[skin];
 const [x,y]=(a.high?m.High[3]:m.Low[2])[d];
 const s=gunScale18(skin,armorSize*(skin==='T51b'?1:.94));
 return [Math.round(player.x-facing()*duelOffset())+(x-200)*s,Math.round(player.y)+(y-348)*s];
}
function flash18(a){
 if(a?.kind!=='pistol'||!a.contact||a.t-a.wind>=.08)return;
 const [x,y]=flashPoint18(a),r=armorSize*(reduced?.039:.094);
 ctx.save();ctx.globalCompositeOperation='lighter';
 const gradient=ctx.createRadialGradient(x,y,0,x,y,r);
 gradient.addColorStop(0,'#fffad6');gradient.addColorStop(.23,'#ffa443cd');gradient.addColorStop(1,'#ff5d0400');
 ctx.fillStyle=gradient;ctx.fillRect(x-r,y-r,2*r,2*r);
 ctx.translate(x,y);ctx.rotate(.25);ctx.beginPath();ctx.fillStyle='#fff9da';
 for(let i=0;i<12;i++){const v=i%2?r*.115:r*(i%3?.56:.84);ctx.lineTo(Math.cos(i*Math.PI/6)*v,Math.sin(i*Math.PI/6)*v)}
 ctx.fill();ctx.restore();
}
