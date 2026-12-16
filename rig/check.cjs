'use strict';
// Read the shipping WebP textures back from disk. Test the silhouette at the
// final alpha threshold, so these checks cover the actual in-game artwork.
const assert=require('node:assert/strict'),sharp=require('sharp'),path=require('node:path');
const fs=require('node:fs'),crypto=require('node:crypto');
const {headings}=require('./guides.cjs');
const {read,regions,measure,extract}=require('./exposures.cjs');
const round=n=>Math.round(n*1000)/1000;
const median=a=>{const b=a.slice().sort((x,y)=>x-y);return (b[3]+b[4])/2};
const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const study=[],sample=[0,1,4,7,35];
async function examine(d){
 const file=path.join(__dirname,'../dist/art/courier-'+d+'.webp');
 const decoded=await read(file);
 const cells=[],guardEnds=[];
 for(let offset=0;offset<38;offset++){
   const data=Buffer.alloc(448*336*4);
   for(let j=0;j<336;j++){
     const i=4*((336*Math.floor(offset/8)+j)*decoded.w+448*(offset%8));
     decoded.data.copy(data,j*448*4,i,i+448*4);
   }
   if(offset===9||offset===18||offset===35){
     const alpha=Buffer.alloc(448*336);
     for(let i=0;i<alpha.length;i++)alpha[i]=data[i*4+3];
     guardEnds.push(alpha);
   }
   const im={w:448,h:336,data};
   const [box,...rest]=regions(im,150);
   assert.ok(box&&rest.length===0,d+' '+offset+' must have one principal silhouette');
   assert.ok(box.l>0&&box.r<447&&box.t>0&&box.b<335);
   if(offset<=8||offset===35){
     const tile=extract(im,box),features=measure(tile);
     const belt=round(features.belt.y/tile.h),upper=round(features.shoulder.w/tile.h);
     cells.push({offset,crown:box.t,height:tile.h,belt,upper});
     if(d==='se'&&sample.includes(offset)){
       const input=await sharp(data,{raw:{width:448,height:336,channels:4}})
        .extract({left:137,top:48,width:174,height:252}).png().toBuffer();
       study.push({input,left:14+sample.indexOf(offset)*188,top:36});
     }
   }
 }
 const walk=cells.slice(1,9);
 const guardMatches=guardEnds.slice(0,2).filter(mask=>mask.equals(guardEnds[2])).length;
 assert.equal(guardMatches,2,d+' guard must match both ends of the punch');
 const q={d,guardMatches,sha256:hash(file),medianUpper:round(median(walk.map(c=>c.upper))),walk,
  idle:cells[0],guard:cells[9]};
 console.log(d,q.medianUpper,Math.min(...walk.map(c=>c.belt)),Math.max(...walk.map(c=>c.belt)));
 return q;
}
async function run(){
 const results=[];
 for(const d of headings)results.push(await examine(d));
 const titles=['Original idle','Walk  ·  1','Walk  ·  4','Walk  ·  7','Guard'];
 const labels=titles.map((name,i)=>'<text text-anchor="middle" x="'+(101+188*i)+'" y="26">'+name+'</text>').join('');
 const board=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="954" height="294">
 <rect width="954" height="294" fill="#2e2e32"/>
 <path d="M15 48H939 M15 141H939 M15 272H939" stroke="#908b80" stroke-width=".65" stroke-dasharray="4 5" opacity=".55"/>
 <g font-family="DejaVu Sans" font-size="15" fill="#e5e0d4">${labels}</g>
 </svg>`);
 await sharp(board).composite(study).png().toFile(path.join(__dirname,'Courier_proportions.png'));
 fs.writeFileSync(path.join(__dirname,'measurements.json'),JSON.stringify(results,null,2)+'\n');
}
run().catch(e=>{console.error(e);process.exitCode=1});
