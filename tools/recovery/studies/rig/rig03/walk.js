'use strict';
// The project owns the clock, player.phase, heading, contact sounds and AP.
// Round away only binary floating point noise at the 80 ms boundaries.
function exposure03(phase){return 1+(Math.floor(phase*8+1e-10)%8)}
// At an exact hex boundary the simulation has consumed the old cell but has
// no fraction of the next one left to advance. Read the committed next facing
// for this exposure. Keep the field's zigzag rule without mutating the player.
function bearing03(p,queue){
 const at=(a)=>a&&Math.hypot(p.x-a.x,p.y-a.y)<1e-7;
 if(p.moving&&queue.length){
   const i=at(queue[0])?1:at(p.cell)?0:-1;
   if(i>=0&&queue[i]){
     const c=i?queue[0]:p.cell;
     const dx=queue[i].x-c.x,dy=queue[i].y-c.y;
     const lateral=queue.at(-1).x-c.x;
     let dir=p.dir;
     if(!dy||Math.abs(lateral)>42||!p.row||Math.sign(dy)!==p.row||queue.length-i===1&&p.step===-1)
       dir=Math.sign(dy?lateral:dx)||Math.sign(dx)||dir;
     return dir>0?1+Math.sign(dy):4-Math.sign(dy);
   }
 }
 return p.dir>0?1+p.row:4-p.row;
}
// A new click changes route.at(-1) immediately, while advance() finishes
// the already accepted edge. Keep that edge's first displayed direction.
// The underlying heading, movement, cost, arrival and sounds stay untouched.
const committed03=new WeakMap();
function facing03(p,queue){
 const row=bearing03(p,queue);
 if(!p.moving||!queue.length){committed03.delete(p);return row}
 const next=Math.hypot(p.x-queue[0].x,p.y-queue[0].y)<1e-7;
 const from=next?queue[0]:p.cell,to=queue[next?1:0];
 if(!to){committed03.delete(p);return row}
 const prior=committed03.get(p);
 if(prior&&from===prior.from&&to===prior.to)return prior.row;
 committed03.set(p,{from,to,row});return row;
}
if(typeof module==='object')module.exports={exposure03,bearing03,facing03};
if(typeof window==='object')window.PumpRig=(()=>{
 const dirs=['NE','E','SE','SW','W','NW'],bank={},stats={misses:0,failed:[],cells:0,rgba:0};
 let id='',active='played',last=null;
 const key=(row,n)=>row*8+n-1;
 const entry=(name,row,n)=>bank[name]?.[key(row,n)];
 const isWalk=(n)=>n>=1&&n<=8;
 async function prime(){
   for(const [name,src] of Object.entries(walkImages)){
     const img=new Image();img.src=src;await img.decode();
     if(img.naturalWidth!==2560||img.naturalHeight!==1632)throw Error('Walk sheet dimensions');
     const poses=[];
     // Copy every frame from a full native-resolution decode. A later draw on a
     // 96 px actor cannot sample a neighbor, even at a fractional destination.
     for(let j=0;j<48;j++){
       const tile=document.createElement('canvas');tile.width=320;tile.height=272;
       const g=tile.getContext('2d');g.imageSmoothingEnabled=false;
       g.drawImage(img,-320*(j%8),-272*Math.floor(j/8));
       poses.push(tile);stats.cells++;stats.rgba+=320*272*4;
     }
     bank[name]=poses;img.removeAttribute('src');delete walkImages[name];
   }
 }
 function draw(g,row,n,x,y,h){
   if(!isWalk(n)||active==='v9')return false;
   const tile=entry(active,row,n);
   if(!tile){stats.misses++;throw Error('Missing drawing '+active+' '+dirs[row]+n)}
   const z=h/202;
   g.drawImage(tile,x-160*z,y-261*z,320*z,272*z);return true;
 }
 function record(row,n){
   const name=isWalk(n)?active:'v9';
   id=name+'/'+dirs[row]+'/'+n;
   last={row,n,name,phase:player.phase,ms:player.phase*640};
 }
 // Keep the isolated Rig 02 encounter spacing. Only the foe approaches.
 function gap(a,b){
   if(!a||!b||!b.near.includes(a))return 0;
   return Math.sign(b.x-a.x)*(armorSize*(b.y===a.y?.63:.35)-Math.abs(b.x-a.x));
 }
 function enemyShift(){
   const c=state.combat;
   if(!c?.active)return 0;
   const a=c.action,f=c.foe.cell,p=player.cell;
   const mix=(x,y,u)=>x+(y-x)*Math.max(0,Math.min(1,u));
   if(a?.kind==='scuttle')return mix(gap(p,a.from),gap(p,a.to),a.t/a.span);
   if(player.moving&&route.length){
     const to=route[0];
     return mix(gap(p,f),gap(to,f),dist(player.x-p.x,player.y-p.y)/dist(to.x-p.x,to.y-p.y));
   }
   return gap(p,f);
 }
 function select(name){
   if(name!=='v9'&&!bank[name])throw Error('Unknown sheet');
   active=name;
 }
 return {draw,record,prime,enemyShift,heroShift:()=>0,stats,select,dirs,entry,
    sheets:()=>Object.keys(bank),sheet:()=>active,snapshot:()=>({...last,id,chosen:'armor',misses:stats.misses})};
})();
