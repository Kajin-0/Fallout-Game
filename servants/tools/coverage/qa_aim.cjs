'use strict';
// Exercise the real equipped route through the local Act I launcher. Compare
// the prepared drawable with the original at full resolution. Failure of a
// speculative read must leave the ordinary draw and attack untouched.
const {field}=require('./field.cjs'),{register}=require('./qa_arsenal.cjs');
const assert=require('node:assert/strict');
function instrument(){
 const request=window.fetch,make=window.createImageBitmap;
 const draw=CanvasRenderingContext2D.prototype.drawImage;
 const blobs=new WeakMap();
 const reports=window.warming=[];
 window.fetch=async function(url,options){
  if(typeof url!=='string'||!url.includes('/art/takes/')||options?.cache!=='force-cache'){
   return request.apply(this,arguments);
  }
  const sample={file:new URL(url).pathname,rejected:!!window.failWarm,uses:0};
  reports.push(sample);
  if(sample.rejected)throw Error('Simulated optional page failure');
  const res=await request.apply(this,arguments);
  const toBlob=res.blob.bind(res);
  res.blob=async()=>{
   const data=await toBlob();blobs.set(data,sample);
   return data;
  };
  return res;
 };
 window.createImageBitmap=async function(data){
  const bitmap=await make.apply(this,arguments),owner=blobs.get(data);
  if(owner){
   owner.size=[bitmap.width,bitmap.height];
   owner.bitmap=bitmap;
   owner.peak=reports.filter(v=>v.bitmap?.width).length;
  }
  return bitmap;
 };
 CanvasRenderingContext2D.prototype.drawImage=function(source,...args){
  for(const e of reports)if(e.bitmap&&source===e.bitmap)e.uses++;
  return draw.call(this,source,...args);
 };
 window.comparePage=async n=>{
  const e=reports[n];
  if(!e.bitmap)return;
  const source=new Image();source.src=e.file;await source.decode();
  const out=document.createElement('canvas');out.width=source.naturalWidth;out.height=source.naturalHeight;
  const g=out.getContext('2d',{willReadFrequently:true});
  async function digest(img){
   g.clearRect(0,0,out.width,out.height);
   draw.call(g,img,0,0);
   const bytes=g.getImageData(0,0,out.width,out.height).data;
   return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
  }
  e.same=(await digest(source))===(await digest(e.bitmap));
  out.width=out.height=1;
 };
}
field(async({page,save})=>{
 await page.evaluate(register);
 await page.evaluate(instrument);
 const result=[];
 for(const [skin,id,fail] of [['Vault','vindicatorMinigun',false],['Metal','rocketLauncher',false],
   ['T51b','m60',false],['Vault','rocketLauncher',true],['Vault','rocketLauncher',false]]){
  const n=result.length;
  await page.evaluate(async({fail,spec})=>{
   window.failWarm=fail;
   await loadArms(spec);
   for(let i=0;i<15;i++)nextArms();
  },{fail,spec:{skin,d:1,id,mode:0,hz:25,capture:false,look:'',seed:.08,rounds:0}});
  await page.waitForFunction(i=>warming[i]?.bitmap||warming[i]?.rejected,n,{timeout:10000});
  await page.evaluate(i=>comparePage(i),n);
  const entry=await page.evaluate(i=>{
   for(let j=15;j<76;j++)nextArms();
   const {rules,frames}=endArms();
   const {bitmap,...checks}=warming[i];
   checks.retainedAfterStow=warming.filter(v=>v.bitmap?.width).length;
   return {checks,rules,poses:frames.map(v=>v[2]),reads:warming.length};
  },n);
  result.push(entry);save('pages.json',result);
  console.log(skin,id,fail,entry.checks,entry.rules.end);
  assert.equal(entry.reads,n+1);
  assert.equal(entry.rules.contact.length,1);
  assert(entry.poses.some(v=>v.includes?.('/Raise:')));
  assert.equal(entry.checks.rejected,fail);
  if(!fail){
   const [w,h]=entry.checks.size;
   assert(w*h<=9600000);
   assert(entry.checks.uses>0&&entry.checks.same);
   assert.equal(entry.checks.peak,1);
  }
  assert.equal(entry.checks.retainedAfterStow,0);
 }
 assert.deepEqual(result[3].rules,result[4].rules);
 assert.deepEqual(result[3].poses,result[4].poses);
}).catch(e=>{console.error(e);process.exitCode=1});
