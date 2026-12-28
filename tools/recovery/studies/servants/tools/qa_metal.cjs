'use strict';
// Compare browser composites at source resolution, before presentation filtering.
// Each revision uses its own projected leg regions when crop sizes differ.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const [base,build,regions,out,baselineRegions=regions]=process.argv.slice(2);
const samples=JSON.parse(fs.readFileSync(regions));
const original=JSON.parse(fs.readFileSync(baselineRegions));
assert.deepEqual(original.map(r=>r.slice(0,2)),samples.map(r=>r.slice(0,2)));
async function audit(b,file,rows){
 const p=await b.newPage({offline:true,viewport:{width:1440,height:900}});
 try{
  await p.goto(pathToFileURL(file).href,{timeout:120000});
  await p.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:90000});
  return await p.evaluate(rows=>{
   const counts={},example=[],cases=[];
   function snapshot(skin,d,pose,id){
    let cv;
    castFrame({drawImage(img,...args){
     if(args.length===4){
      if(!(img instanceof HTMLCanvasElement))throw Error('expected identity composite');
      cv=img;
     }else{
      const [x,y,w,h]=args;
      cv=document.createElement('canvas');cv.width=w+24;cv.height=h+24;
      cv.getContext('2d').drawImage(img,x,y,w,h,12,12,w,h);
     }
    }},skin,d,pose,0,0,310,id);
    const w=cv.width-24,h=cv.height-24;
    return {cv,w,h,a:new Uint32Array(cv.getContext('2d').getImageData(12,12,w,h).data.buffer)};
   }
   for(const [pose,d,w,h,runs] of rows){
    const src=snapshot('Metal',d,pose,'');
    if(src.w!==w||src.h!==h)throw Error('mismatched crop '+pose+' '+d);
    let n=0,delta=0;
    for(let j=0;j<runs.length;j+=2)n+=runs[j+1]-runs[j];
    if(pose===0&&d===2)example.push(src.cv.toDataURL());
    for(const id of 'ABCD'){
     const t=snapshot('Metal',d,pose,id);
     if(pose===0&&d===2)example.push(t.cv.toDataURL());
     let changed=0;
     for(let j=0;j<runs.length;j+=2)for(let k=runs[j];k<runs[j+1];k++)changed+=Number(t.a[k]!==src.a[k]);
     const c=counts[id]??={tested:0,changed:0,cells:0};
     c.tested+=n;c.changed+=changed;c.cells++;delta+=changed;
    }
    cases.push([pose,d,n,delta]);
   }
   return {counts,example,cases};
  },rows);
 }finally{await p.close()}
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-dev-shm-usage','--allow-file-access-from-files']});
 try{
  const data={};
  for(const [key,file] of [['before',base],['after',build]]){
   const r=data[key]=await audit(b,file,key==='before'?original:samples);
   console.log(key,r.counts,r.cases.filter(t=>t[3]>0).slice(0,8));
   r.example.forEach((img,i)=>fs.writeFileSync(path.join(out,'metal-'+key+i+'.png'),Buffer.from(img.split(',')[1],'base64')));
   delete r.example;
   fs.writeFileSync(path.join(out,'metal.json'),JSON.stringify(data,null,1));
  }
  for(const id of 'ABCD'){
   assert(data.before.counts[id].changed>0);
   assert.equal(data.after.counts[id].changed,0);
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
