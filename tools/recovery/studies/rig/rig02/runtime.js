'use strict';
// One sampler for the player, lab and contact audit. Time is in milliseconds.
// Bearings are actual one-cell offsets, independent of v9's sprite-row heuristic.
const Rig02=(()=>{
 const dirs=['NE','E','SE','SW','W','NW'],vectors=[[42,-40],[84,0],[42,40],[-42,40],[-84,0],[-42,-40]];
 const suits=['v9','armor','blue'],names=['v9 · armor','T-51b','Blue 13'];
 function bearing(a,b){
   const x=Math.sign(b.x-a.x),y=Math.sign(b.y-a.y);
   if(!x)throw Error('Non-hex motion');
   return x>0?1+y:4-y;
 }
 const key=(mode,h,inc,out,side)=>mode+String(mode==='i'||mode==='e'?148:h).padStart(3,'0')+inc+out+(mode==='i'?0:side);
 function clip(mode,h,inc,out,side,ms){
   return {mode,h,inc,out,side,ms,id:key(mode,h,inc,out,side)};
 }
 function sample(q,dt){
   const {mode,h,inc,out,side}=q;
   if(mode==='i')return {...q,ms:0,n:0,dx:0,dy:0};
   const moving=mode==='w'||mode==='s'||mode==='r';
   const t=Math.max(0,Math.min(320,q.ms)),rounded=Math.round(t/dt)*dt;
   // Every new clip begins on its incoming plate. Snap to that plate only
   // within half an exposure. Keep the root moving throughout each exposure.
   const next=mode==='r'&&rounded>=60?'w':mode;
   const target=rounded<320?clip(next,h,inc,out,side,rounded):
       moving?clip('w',h,out,out,1-side,0):clip('i',h,out,out,0,0);
   const v=vectors[out],speed=Math.hypot(...v)/320;
   const correction=moving?(rounded-t)/320*Math.max(0,1-1.55/(dt*speed)):0;
   return {...target,n:target.ms/dt,dx:correction*v[0],dy:correction*v[1]};
 }
 const idle=(h,d)=>clip('i',h,d,d,0,0);
 // Minimal RGBA memory includes in-flight decodes. Bitmap.close() releases
 // evictions immediately. Each file is a step, not an outfit or full library.
 function library(index,source,limit=64*1024*1024){
   const pool=new Map(),stats={limit,used:0,peak:0,decoded:0,evicted:0,deferred:0,misses:0,absent:[],failed:[],maxDecodeMs:0};
   function touch(id){
     const rec=pool.get(id);
     if(rec){pool.delete(id);pool.set(id,rec)}
     return rec;
   }
   function get(id){return touch(id)?.bitmap}
   function load(id){
     const rec=touch(id);
     if(rec)return rec.promise;
     const def=index[id];
     if(!def){if(!stats.absent.includes(id))stats.absent.push(id);return Promise.resolve(null)}
     const cost=def.w*def.h*def.cols*Math.ceil(def.b.length/def.cols)*4;
     for(const [key,old] of pool){
       if(stats.used+cost<=limit)break;
       if(!old.bitmap)continue;
       old.bitmap.close();stats.used-=old.cost;stats.evicted++;pool.delete(key);
     }
     if(stats.used+cost>limit){stats.deferred++;return Promise.resolve(null)}
     const item={cost,bitmap:null};
     stats.used+=cost;stats.peak=Math.max(stats.peak,stats.used);
     pool.set(id,item);
     const buf=typeof Uint8Array.fromBase64==='function'?Uint8Array.fromBase64(source[id]):Uint8Array.from(atob(source[id]),c=>c.charCodeAt(0));
     const start=performance.now();
     item.promise=createImageBitmap(new Blob([buf],{type:'image/webp'})).then(bitmap=>{
        stats.maxDecodeMs=Math.max(stats.maxDecodeMs,performance.now()-start);stats.decoded++;
        return item.bitmap=bitmap;
     }).catch(e=>{pool.delete(id);stats.used-=cost;stats.failed.push([id,String(e)]);return null});
     return item.promise;
   }
   // A rapid route selection can leave the cache full of earlier
   // in-flight decodes. Only the most recent request gets a second pass.
   // Touch the entire working set first so its oldest members survive.
   async function prepareRoute(keys,active){
     const ids=[...keys];
     const ready=()=>ids.every(id=>get(id));
     await Promise.all(ids.map(load));
     if(!active()||ready())return;
     await Promise.all([...pool.values()].map(item=>item.promise));
     if(!active())return;
     for(const id of ids)touch(id);
     await Promise.all(ids.map(load));
     if(active()&&!ready())throw Error('Could not decode the selected step');
   }
   function lookup(suit,q){
     const a=index[suit+'/'+q.id];
     let p=sample(q,a?.dt||10),id=suit+'/'+p.id,def=index[id];
     // The first frame of each gather is also the pass at the end
     // of the preceding step. Use that exact shared plate when cached.
     if(p.mode==='w'&&p.ms===0&&!pool.get(id)?.bitmap){
        const edge=suit+'/'+key('e',p.h,p.inc,p.inc,p.side);
        if(pool.get(edge)?.bitmap){id=edge;def=index[id]}
     }
     if(!def)return {p,id};
     const [x,y,w,h]=def.b[p.n];
     const u=p.n%def.cols*def.w,v=Math.floor(p.n/def.cols)*def.h;
     return {p,id,def,src:[u,v,w,h],rect:[x-160,y-261,w,h],mark:def.m[p.n],bmp:get(id)};
   }
   return {index,stats,lookup,load,get,prepareRoute,cached:()=>Array.from(pool.keys())};
 }
 const shade=typeof document==='object'?document.createElement('canvas'):null;
 if(shade){shade.width=320;shade.height=320}
 function draw(g,row,x,y,h,hex,shadow=true){
    const z=h/202,dx=x+row.p.dx,dy=y+row.p.dy+h*.055;
    const [rx,ry,w,k]=row.rect;
    const dest=[rx*z,ry*z,w*z,k*z],a=row.mark;
    g.save();g.translate(dx,dy);
    if(shadow){
      const s=shade.getContext('2d');
      s.clearRect(0,0,w,k);s.drawImage(row.bmp,...row.src,0,0,w,k);
      s.globalCompositeOperation='source-in';s.fillStyle='#180f08';s.fillRect(0,0,w,k);s.globalCompositeOperation='source-over';
      g.save();g.globalAlpha=.44;g.transform(.97,-.055,-.57,.225,-9*z,-12*z);
      g.drawImage(shade,0,0,w,k,...dest);g.restore();
      // Contact darkening travels with the shoe, including independent roll.
      for(let j=0;j<2;j++){
        const u=j*6;const [x0,y0,x1,y1,a0,a1]=a.slice(u,u+6);
        for(const t of [0,.33,.67,1]){
          const lift=(a0*(1-t)+a1*t),f=Math.max(0,1-lift/.125);
          if(!f)continue;
          g.save();g.translate(((x0-160)+(x1-x0)*t)*z,((y0-261)+(y1-y0)*t+Math.max(0,lift)*96)*z);
          g.scale(z,z*.47);
          const grad=g.createRadialGradient(0,0,0,0,0,14);
          grad.addColorStop(0,'rgba(17,9,4,'+(.48*f)+')');grad.addColorStop(1,'rgba(22,13,5,0)');
          g.fillStyle=grad;g.fillRect(-14,-14,28,28);g.restore();
        }
      }
    }
    if(hex){g.save();g.translate(-row.p.dx,-row.p.dy-h*.055);hex();g.restore()}
    g.drawImage(row.bmp,...row.src,...dest);g.restore();
 }
 return {dirs,vectors,suits,names,bearing,key,clip,sample,idle,library,draw};
})();
if(typeof module!=='undefined')module.exports=Rig02;
