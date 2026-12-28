'use strict';
// Confirm the existing four appearance banks, orientation, body layer,
// edge safety and registrations on the actual draw path, at game scale.
const assert=require('node:assert/strict'),{field}=require('../coverage/field.cjs');
field(async({page,save,still,args})=>{
 const prior=args[0]==='old';
 const seen=[];
 for(const id of ['A','B','C','D']){
  const result=await page.evaluate(({id,prior})=>{
   restart();hide();setSize(148);
   const actor='Peasant',table=identityIndex[actor],chosen=[
    0,'free/Run:2','free/Run:9','body/Chest:6','body/Back:5',
    'body/Supine:0','body/Forward:4','body/Prone:0','body/RiseChest:6','body/RiseBack:10'
   ];
   const count=['free/Run','body/Back','body/Forward','body/Supine','body/Prone',
     'body/Pool','body/RiseChest','body/RiseBack','body/Chest'];
   const keys=count.flatMap(k=>Array.from({length:k==='free/Run'?20:humanFrames[actor][k].length},(_,i)=>k+':'+i));
   const canvas=document.createElement('canvas'),g=canvas.getContext('2d',{willReadFrequently:true});
   const w=306,h=216,p=256,ox=153,oy=164;
   canvas.width=w*6;canvas.height=h*chosen.length;
   const sample=document.createElement('canvas');
   sample.width=p;sample.height=p;
   const ctx=sample.getContext('2d',{willReadFrequently:true});
   g.fillStyle='#5b5046';g.fillRect(0,0,canvas.width,canvas.height);
   let drawings=0,selected=0,minimum=1e9;
   for(const pose of [0,...keys]){
    const names=table[pose],row=chosen.indexOf(pose);
    if((prior&&pose!==0)!==!names)throw Error('Wrong registration '+pose);
    for(let d=0;d<6;d++){
     if(names&&pose!==0){
      if(names[d*2]!==identityIndex.Jacket[pose][d*2])throw Error('Wrong angle');
      if(Appearance.target(ctx,id,actor,d,pose)===ctx)throw Error('Missing stencil');
      selected++;
     }
     ctx.clearRect(0,0,p,p);
     castFrame(ctx,actor,d,pose,p/2,171,148,id);
     const rgba=ctx.getImageData(0,0,p,p).data;
     let opaque=0;
     for(let j=3;j<rgba.length;j+=4)if(rgba[j]>100)opaque++;
     if(opaque<700)throw Error('Missing body '+pose);
     minimum=Math.min(minimum,opaque);
     if(row>=0){
      const x=d*w,y=row*h;
      g.drawImage(sample,x+ox-p/2,y+oy-171);
      g.fillStyle='#e2cfad';g.font='14px monospace';
      g.fillText(id+'  '+String(pose)+'  '+['NE','E','SE','SW','W','NW'][d],x+12,y+h-10);
     }
     drawings++;
    }
   }
   return {id,minimum,drawings,selected,image:canvas.toDataURL('image/png').split(',')[1]};
  },{id,prior});
  const {image,...stats}=result;
  still('looks',seen.length,image);seen.push(stats);save('results.json',seen);console.log(stats);
  assert.equal(stats.drawings,522);assert.equal(stats.selected,prior?0:516);
 }
}).catch(e=>{console.error(e);process.exitCode=1});
