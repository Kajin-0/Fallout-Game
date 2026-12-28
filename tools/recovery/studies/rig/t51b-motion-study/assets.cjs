const fs=require('node:fs');
const sheets=require('./offsets.json'), stands=require('./stance-measures.json');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const paths={art:'references/Male_t51b_walk_trans(1).png',model:'T51b_ref.webp'};
const reg={...sheets, views:require('./views.json').views, box:require('./audit.json').main, stands};
async function assets(){
 for(const d of reg.headings){
   const url=paths[d+'-stand']='plates/'+d+'-stand.png';
   const im=await loadImage(url),a=createCanvas(400,340).getContext('2d');
   a.drawImage(im,0,0);
   const pixels=a.getImageData(0,0,400,340).data;
   let t=340,l=400,r=0;
   for(let i=0;i<400*340;i++)if(pixels[i*4+3]>=128){let x=i%400;t=Math.min(t,Math.floor(i/400));l=Math.min(x,l);r=Math.max(x,r)}
   Object.assign(stands[d],{x:(l+r+1)/2,y:t,h:stands[d].projectedRigHeight});
   for(let k=0;k<32;k++)paths[d+'-'+k]='plates/'+d+'-'+String(k).padStart(2,'0')+'.png';
 }
 return {paths,reg};
}
module.exports={assets};
