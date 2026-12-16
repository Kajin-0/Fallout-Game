'use strict';
// Registration is offline. Every pose gets its own painted exposure and projected
// Blender landmarks. The game only samples completed exposures at a fixed scale.
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp');
const {headings,plates}=require('./guides.cjs');
const {read,regions,measure,extract,get}=require('./exposures.cjs');
const marks=require('./anchors.json');
const source=path.resolve(process.env.OUTPUT||'build');
const out=path.resolve(process.env.PAINT||'paint');
const filename=id=>String(id).padStart(4,'0')+'.png';
const limit=(v,l,h)=>Math.min(h,Math.max(l,v));
const raw=(width,height)=>({raw:{width,height,channels:4}});
const blank=()=>sharp({create:{width:448,height:336,channels:4,background:'#0000'}});
async function reference(){
 // Share the portrait mask with the inventory. Use the original artwork on
 // the first screen, retaining the near boot, the asymmetry and the visor.
 const field=fs.readFileSync(path.join(__dirname,'../dist/field.js'),'utf8');
 const leg=field.match(/const leg='([^']+)'/)[1];
 const face=field.match(/const masks=\[\s*'([^']+)'/)[1];
 const gap=field.match(/Path2D\(masks\[i\]\+'([^']+)'/)[1];
 const input=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="2048"><path d="'+face+leg+gap+'" fill-rule="evenodd"/></svg>');
 const layer=await sharp(path.join(__dirname,'../dist/art/T-51b.webp')).ensureAlpha().composite([{input,blend:'dest-in'}]).png().toBuffer();
 const crop=await sharp(layer).extract({left:549,top:301,width:869,height:1583}).resize({height:226}).png().toBuffer();
 return blank().composite([{input:crop,left:162,top:62}]).png().toBuffer();
}
// The walk plate has a separate reference width for each projected angle.
// The reference waist is 39.6% down the SE idle silhouette. Allow the
// projected height to change through the step, lunge and turning kick.
const widthRatios=[.484,.326,.494,.487,.308,.475];
async function render(p){
 const {id,offset,row,tile,m}=p;
 if(id===77)return reference();
 const frame=await read(path.join(source,filename(id)));
 const fig=regions(frame,160).sort((a,b)=>b.n-a.n)[0];
 const sketch=measure(extract(frame,fig));
 const pose=marks[id-1];
 const side=row===1||row===4,back=row===0||row===5;
 const walk=offset<=8;
 const down=offset===37,kick=offset>=19&&offset<=34,drive=offset>=12&&offset<=16;
 const high=kick&&offset>=23&&offset<=30;
 const h=fig.h,top=fig.t;
 const y=pose.belt[1]+(back?4:side?4:3);
 // Constrain the waist using the ground plane and the articulated pelvis.
 const waist=limit(Math.round(y-top),Math.floor(h*(down?.32:drive?.35:.376)),Math.ceil(h*(down?.61:high?.49:.455)));
 const leather=limit(Math.round(m.belt.y),Math.round(tile.h*(down?.48:.4)),Math.round(tile.h*(down?.57:.55)));
 let scale= (side?[.932,.93]:back?[.883,.854]:[.853,.887])[p.plate==='pivot'?1:0];
 if(row===5&&p.plate==="march")scale-=.044;
 if(row===3)scale-=.032;
 if(high)scale+=.062;
 if(down)scale+=.04;
 let width=Math.round(tile.w*scale*h/tile.h);
 if(walk){
   let factor=widthRatios[row]*h/m.shoulder.w;
   if(side&&offset)factor=limit(factor,.90*h/tile.h,.974*h/tile.h);
   width=Math.round(tile.w*factor);
 }
 const xscale=width/tile.w;
 // Projected helmet alignment is independent of the extended striking limb.
 // Blend the midline and crown estimates for occlusion on high kicks.
 const capX=fig.l+sketch.cap.c-m.cap.c*xscale;
 const center=fig.xc-(width-1)/2;
 const mid=fig.l+sketch.shoulder.c-m.shoulder.c*xscale;
 let left=Math.round(walk&&!side?mid:walk?capX*.8+center*.2:capX*.58+center*.42);
 // During the sweep the standing boot stays on the planted ankle. Ignore
 // the raised leg when positioning the actor across the point of contact.
 if(high)left=Math.round(fig.l+sketch.base.c-m.base.c*xscale);
 // In NW contact the painting projects the far leg through the rear of
 // the casting. On that frame it is occluded by the torso in the rig.
 if(id===217){
   const seam=[ [62,91],[74,94],[80,99],[91,103],[100,103],[109,101],[121,99] ];
   for(let k=1;k<seam.length;k++){
     const [y0,x0]=seam[k-1],[y1,x1]=seam[k];
     for(let j=y0;j<y1;j++){
       const edge=Math.round(x0+(x1-x0)*(j-y0)/(y1-y0));
       tile.data.fill(0,4*(j*tile.w+edge),4*(j+1)*tile.w);
     }
   }
 }
 // Separate helmet, trunk, leg and boot sampling ranges to preserve the
 // original helmet dome, treads and belt line. Each input is an independent
 // full-body exposure, with no interpolation between different poses.
 const cap=Math.round(tile.h*.19),foot=Math.round(tile.h*.875);
 const bands=down?[[0,0],[tile.h,h]]:[[0,0],[cap,Math.round(h*.184)],[leather,waist],[foot,Math.round(h*.87)],[tile.h,h]];
 const src=sharp(tile.data,raw(tile.w,tile.h));
 const images=await Promise.all(bands.slice(1).map(async ([sy,dy],j)=>{
   const [ay,by]=bands[j];
   const input=await src.clone().extract({left:0,top:ay,width:tile.w,height:sy-ay})
     .resize(width,dy-by,{fit:'fill',kernel:sharp.kernel.lanczos3}).png().toBuffer();
   return {input,left,top:top+by};
 }));
 if(left<=0||left+width>=448||top<=0||top+h>=336)throw Error('Exposure outside bounds '+id);
 return blank().composite(images).png().toBuffer();
}
async function run(){
 fs.mkdirSync(out,{recursive:true});
 const done=new Set();
 for(const d of headings)for(const name in plates){
   for(const p of await get(d+'-'+name)){
     if(done.has(p.id))continue;
     const image=await render(p);
     fs.writeFileSync(path.join(out,filename(p.id)),image);
     done.add(p.id);
   }
 }
 if(done.size!==228)throw Error('Incomplete exposure list');
 console.log(done.size+' exposures registered');
}
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1});
