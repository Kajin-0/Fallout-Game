'use strict';
// Compare only changed groups in the cold control and the packed game. Read
// the actual image objects returned by the loader, including an eviction.
const {field}=require('./field.cjs');
const fs=require('node:fs'),assert=require('node:assert/strict');

function install(){
 const load=loadImage,requests=[];
 loadImage=function(name,src){
  if(name.startsWith('Registered '))requests.push(src);
  return load(...arguments);
 };
 window.areaCheck=async({tag,keys,capture})=>{
  const [actor,family]=tag.split('/');
  const id=({heavy:'m60',minigun:'vindicatorMinigun',knife:'ripper'})[family]||family;
  requests.length=0;
  const start=performance.now();
  await actorTakes.prepare(actor,id);
  const ms=performance.now()-start;
  const sheet=document.createElement('canvas');
  sheet.width=832;sheet.height=680;
  const g=sheet.getContext('2d',{willReadFrequently:true});
  const layers=[],screen=[],views=[];
  const file=capture?document.createElement('canvas'):null;
  if(file){file.width=384;file.height=308}
  async function fingerprint(x,y,w,h){
   const pixels=g.getImageData(x,y,w,h).data;
   let occupied=0;
   for(let i=3;i<pixels.length;i+=4)if(pixels[i])occupied++;
   if(!occupied)throw Error('Empty actor '+tag);
   const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',pixels));
   return Array.from(hash,x=>x.toString(16).padStart(2,'0')).join('');
  }
  function clear(x,y){
   g.resetTransform();g.clearRect(0,0,sheet.width,sheet.height);
   g.translate(x,y);
  }
  // Sample all six headings. Compare the composited figure and each
  // accessory at 1:1. Separately report scaled presentation differences
  // so browser resampling of repositioned shadows remains visible.
  for(const [action,[count]] of Object.entries(keys)){
   const rows=[];
   for(let d=0;d<6;d++){
    const pose='@'+action+':'+Math.round((count-1)*d/5);
    const identity=actor==='T51b'||d<2?'':'ABCD'[d-2];
    clear(416,470);
    castFrame(g,actor,d,pose,0,0,actor==='Vault'?348.75:232.5,identity);
    const hashes=[await fingerprint(0,0,sheet.width,sheet.height)];
    for(const [index,group] of [[1,'shadows'],[2,'lights']]){
     const tile=humanLayers[actor][group][pose]?.[d];
     if(!tile&&index===2)continue;
     clear(416,470);
     if(!tile||!actorTakes.draw(g,actor,d,pose,0,0,232.5/tile[7],index))throw Error('Missing '+group+' '+pose);
     hashes.push(await fingerprint(0,0,sheet.width,sheet.height));
    }
    rows.push([d,pose,identity,...hashes]);
    clear(192,202);
    if(!actorTakes.draw(g,actor,d,pose,0,0,148,1))throw Error('Missing shadow '+pose);
    castFrame(g,actor,d,pose,0,0,148,identity);
    actorTakes.discharge(g,actor,d,pose,148);
    screen.push(await fingerprint(0,0,384,308));
    if(file){
     const output=file.getContext('2d');
     output.clearRect(0,0,384,308);
     output.drawImage(sheet,0,0);
     views.push(file.toDataURL('image/png').split(',')[1]);
    }
   }
   layers.push(rows);
  }
  return {tag,layers,screen,views,ms,requests:[...requests]};
 };
}
field(async({page,save,args,still})=>{
 const {groups}=JSON.parse(fs.readFileSync(args[0]));
 const control=args[1]&&JSON.parse(fs.readFileSync(args[1]));
 const all=[];
 await page.evaluate(install);
 const tests=Object.entries(groups);
 assert(tests.length>4);
 for(const [tag,keys] of [...tests,tests[0]]){
  const row=await page.evaluate(o=>areaCheck(o),{tag,keys,capture:process.env.REVIEW_FRAMES==='1'});
  for(const [i,image] of row.views.entries())still('set'+all.length,i,image);
  delete row.views;
  all.push(row);save('page-checks.json',all);
  assert(row.requests.length>0,tag);
  assert.equal(new Set(row.requests).size,row.requests.length);
  if(control){
   for(const path of new Set(Object.values(keys).map(v=>v[1])))assert(row.requests.includes(path),path);
   const prior=control[all.length-1];
   assert.equal(prior.tag,tag);
   assert(row.requests.length<prior.requests.length,tag);
   assert.deepEqual(row.layers,prior.layers,tag);
   assert.equal(row.screen.length,prior.screen.length);
   const changed=row.screen.filter((sha,j)=>sha!==prior.screen[j]).length;
   if(changed)console.log(tag,changed,'scaled composites differ. Check native and display separately.');
  }
  console.log(row.tag,row.requests.length,Math.round(row.ms),row.layers.length);
 }
 assert.deepEqual(all[0].layers,all.at(-1).layers);
 assert.deepEqual(all[0].screen,all.at(-1).screen);
 if(control)assert.equal(all.length,control.length);
}).catch(e=>{console.error(e);process.exitCode=1});
