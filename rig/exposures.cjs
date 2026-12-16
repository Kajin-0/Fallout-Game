'use strict';
const sharp=require('sharp'),path=require('node:path');
const {headings,plates}=require('./guides.cjs');
async function read(file){
 const {data,info:{width:w,height:h,channels}}=await sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 if(channels!==4)throw Error('RGBA required');
 return {w,h,data};
}
function regions(im,threshold=140){
 const {w,h,data}=im,len=w*h,queue=new Int32Array(len);
 const label=new Uint16Array(len);let id=0;
 const result=[];
 for(let j=0;j<len;j++){
   if(label[j]||data[4*j+3]<threshold)continue;
   let l=w,r=-1,t=h,b=-1;
   id++;label[j]=id;queue[0]=j;let n=1;
   for(let z=0;z<n;z++){
     let u=queue[z],x=u%w,y=(u-x)/w;
     l=Math.min(x,l);r=Math.max(x,r);t=Math.min(y,t);b=Math.max(y,b);
     for(let yy=Math.max(y-1,0);yy<=Math.min(y+1,h-1);yy++)for(let xx=Math.max(x-1,0);xx<=Math.min(x+1,w-1);xx++){
       const v=yy*w+xx;
       if(!label[v]&&data[4*v+3]>=threshold){queue[n++]=v;label[v]=id}
     }
   }
   if(n>1300)result.push({l,r,t,b,id,n,w:r-l+1,h:b-t+1,xc:(l+r)/2,yc:(t+b)/2});
 }
 im.label=label;
 return result.sort((a,b)=>a.yc-b.yc);
}
function rows(regions,cols){
 const list=[];
 for(let i=0;i<regions.length;i+=cols)list.push(...regions.slice(i,i+cols).sort((a,b)=>a.xc-b.xc));
 return list;
}
function extract(im,box){
 const {w,h,t,l,id}=box,buf=Buffer.alloc(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   let off=(y+t)*im.w+l+x,k=(y*w+x)*4;
   if(im.label[off]!==id)continue;
   im.data.copy(buf,k,off*4,off*4+4);
 }
 return {w,h,data:buf};
}
function measure(tile){
 const {w,h,data}=tile;
 function band(a,b){
   let l=w,r=0;
   for(let y=Math.floor(h*a);y<Math.ceil(h*b);y++)for(let x=0;x<w;x++)if(data[4*(y*w+x)+3]>160){l=Math.min(l,x);r=Math.max(r,x)}
   return {l,r,w:r-l+1,c:(l+r)/2};
 }
 // A long dark red horizontal run on the leather waist seal.
 const runs=[];
 for(let y=Math.floor(.32*h);y<.61*h;y++){
   let sum=0,n=0;
   for(let x=0;x<w;x++){
     const i=4*(y*w+x),R=data[i],G=data[i+1],B=data[i+2];
     if(data[i+3]>160&&R>1.22*G&&R>1.21*B&&R>19&&R<138){sum+=x;n++}
   }
   runs.push({n,x:sum/Math.max(n,1),y});
 }
 let best=runs.sort((a,b)=>b.n-a.n)[0];
 const core=runs.filter(r=>r.n>=best.n*.46&&Math.abs(r.y-best.y)<h*.031);
 const center=k=>core.reduce((s,r)=>s+r.n*r[k],0)/Math.max(1,core.reduce((s,r)=>s+r.n,0));
 return {belt:{x:center('x'),y:center('y'),support:best.n},shoulder:band(.095,.295),cap:band(.012,.046),base:band(.955,1)};
}
async function get(key){
 const im=await read(path.join(__dirname,'illustrations',key+'.png'));
 const [d,plate]=key.split('-'),row=headings.indexOf(d);
 const figures=rows(regions(im),plate==='march'?5:4);
 if(figures.length!==20)throw Error(key+' found '+figures.length+' poses '+figures.map(z=>[z.n,z.l,z.t,z.r,z.b].join(',')).join(' '));
 return figures.map((box,i)=>{
   const offset=plates[plate][i],id=1+38*row+offset;
   const tile=extract(im,box),m=measure(tile);
   return {id,box,tile,m,offset,row,i,key,plate};
 });
}
module.exports={read,regions,extract,measure,get};
if(require.main===module)(async()=>{
for(const d of headings)for(const name in plates){
 const key=d+'-'+name;
 try{
  const p=await get(key);
  console.log(key,'belt',p.map(({tile,m})=>Math.round(100*m.belt.y/tile.h)+(m.belt.support<10?'?':'')).join(' '),
   'upper',p.slice(0,9).map(({tile,m})=>Math.round(100*m.shoulder.w/tile.h)).join(' '));
 }catch(e){console.log(String(e))}
}})();
