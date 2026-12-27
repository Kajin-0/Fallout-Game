'use strict';
// Equip via the real inventory drag targets. Check the rendered portrait,
// six discrete views, DnD quantities, and the first visible gate on close.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const [file,dest,actors='Vault',items='ripper,rocketLauncher,m60,flamer',looks='B']=process.argv.slice(2);
const candidate=process.env.PORTRAIT==='1',sample=process.env.PROBE==='1';
const read={candidate,rows:[],errors:[],outside:[]};
const posed={ripper:'@knife/Thrust:0',rocketLauncher:'@rocketLauncher/Idle:0',m60:'@heavy/Idle:0',flamer:'@heavy/Idle:0'};
const hash=s=>createHash('sha256').update(s).digest('hex');

function observe(){
 const raf=requestAnimationFrame.bind(window),original=castFrame,draw=drawCast;
 window.requestAnimationFrame=f=>f===frame?0:raf(f);
 castFrame=(...a)=>{
  const r=window.trial;
  if(r&&a[0].canvas.closest('.inv-portrait'))r.views.push([performance.now()-r.t,...a.slice(1)]);
  return original(...a);
 };
 drawCast=(...a)=>{
  const r=window.trial;
  if(r&&a[6]&&gate18&&a[2]!==r.gate.at(-1)?.[0])r.gate.push([a[2],gate18.elapsed,a[1],a[0]]);
  return draw(...a);
 };
 window.openBag=({skin,id,look})=>{
  window.trial=null;restart();hide();Appearance.apply(look);
  const arm=skin==='Vault'?null:skin.toLowerCase();
  if(arm)state.bag[arm]=1;
  wear(state,arm);unequip(state);state.active=0;state.bag[id]=1;renderSlot();
  if(playerSkin()!==skin)throw Error('Armor mismatch');
  const status=()=>({bag:{...state.bag},armor:state.armor,hands:[...state.hands],active:state.active,
   clock:state.clockMin,ap:state.combat.ap,hp:state.hp,ac:state.ac,look:state.appearance});
  window.trial={id,skin,look,views:[],gate:[],t:performance.now(),before:status(),status};
  openInventory();
  if(!pack18||!modal.open)throw Error('Inventory was not opened');
 };
 window.viewFrame=()=>{
  const canvas=document.querySelector('.inv-portrait canvas'),g=canvas.getContext('2d');
  const {width:w,height:h}=canvas,pixels=g.getImageData(0,0,w,h).data;
  let x0=w,x1=-1,y0=h,y1=-1,n=0;
  for(let i=0;i<w*h;i++){
   if(pixels[4*i+3]<12)continue;
   const x=i%w,y=Math.floor(i/w);
   x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);n++;
  }
  return {draw:trial.views.at(-1),rect:[x0,y0,x1,y1,n],width:w,height:h,data:canvas.toDataURL()};
 };
 window.closeBag=()=>{
  const r=window.trial;
  r.chosen=r.status();r.icon=document.querySelector('.inv-select[data-hand="0"]').innerHTML;
  document.querySelector('.inv-done').click();
  if(!gate18)throw Error('Missing hand gate');
  r.duration=gate18.duration;
  const base=gate18.last;renderScene16();
  for(let n=1;n<=28&&gate18;n++)roll18(base+n*40);
  r.done=!gate18&&!modal.open;
  r.after=r.status();window.trial=null;delete r.status;
  return r;
 };
}
async function main(){
 fs.mkdirSync(dest,{recursive:true});
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,
  args:['--allow-file-access-from-files','--disable-dev-shm-usage']});
 try{
  const url=file.startsWith('http')?new URL(file):pathToFileURL(file);
  const offline=url.protocol==='file:';
  if(!offline&&!['127.0.0.1','localhost','[::1]'].includes(url.hostname))throw Error('Use a local installation');
  const p=await browser.newPage({offline,viewport:{width:1536,height:896}});
  p.on('pageerror',e=>read.errors.push(e.message.slice(0,140)));
  await p.route(/^https?:/,r=>{
   if(!offline&&url.origin===new URL(r.request().url()).origin)return r.continue();
   read.outside.push(r.request().url().split('/')[2]);return r.abort();
  });
  await p.goto(url.href,{timeout:120000});
  await p.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:120000});
  await p.evaluate(observe);
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
  for(const skin of actors.split(','))for(let look of looks.split(','))for(const id of items.split(',')){
   if(look==='base')look='';
   const name=[skin,look||'base',id].join('-');
   await p.evaluate(v=>openBag(v),{skin,id,look});
   const source=p.locator('.inv-pack [data-loot="'+id+'"]').first(),slot=p.locator('.inv-select[data-hand="0"]');
   await source.scrollIntoViewIfNeeded();
   const a=await source.boundingBox(),b=await slot.boundingBox();
   await p.mouse.move(a.x+a.width/2,a.y+a.height/2);
   await p.mouse.down();
   await p.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:6});await p.mouse.up();
   await p.waitForFunction(id=>handAction(state)===id,id,{timeout:5000});
   if(candidate&&posed[id]&&!sample)await p.waitForFunction(k=>trial.views.at(-1)?.[3]===k,posed[id],{timeout:6000});
   const views=[];
   for(let n=0;n<6;n++){
    if(n)await p.locator('.inv-portrait').click();
    const {data,...v}=await p.evaluate(()=>viewFrame());
    views.push({...v,pixels:hash(data)});
    if(process.env.KEEP_VIEWS==='1')fs.writeFileSync(path.join(dest,name+'-'+v.draw[2]+'.png'),Buffer.from(data.split(',')[1],'base64'));
   }
   if(process.env.BAG_SHOT==='1')await p.screenshot({path:path.join(dest,name+'-bag.png')});
   const t=await p.evaluate(()=>closeBag());
   t.icon=hash(t.icon);t.sample=views;
   read.rows.push(t);
   console.log(name,views[0].draw.slice(1,4),t.gate[0]?.[0],t.views.length,t.duration);
   if(sample)continue;
   assert(t.done);assert.deepEqual(t.chosen,t.after);
   assert.deepEqual({...t.before,hands:[id,null]},t.after);
   assert.deepEqual(views.map(v=>v.draw[2]),[2,3,4,5,0,1]);
   for(const {draw,rect:[x,y,x1,y1,n],width,height} of views){
    assert.equal(draw[1],skin);assert.equal(draw.at(-1),look);
    assert(n>2500&&x>0&&y>0&&x1<width-1&&y1<height-1,name+' bounds '+[x,y,x1,y1]);
    if(posed[id]&&candidate){
     assert.equal(t.gate[0]?.[0],posed[id].split('/')[0]+'/Equip:0');
     assert.equal(draw[3],posed[id]);
     assert.deepEqual(draw.slice(4,7),[220,605,414]);
    }
   }
   const same=read.rows.find(v=>v.skin===skin&&v.look===look&&v.id!==id&&posed[id]&&posed[id]===posed[v.id]);
   if(same&&candidate){
    assert.notEqual(same.icon,t.icon);
    assert.deepEqual(same.sample.map(q=>q.pixels),views.map(q=>q.pixels));
   }
  }
  assert.deepEqual(read.errors.concat(read.outside),[]);read.complete=true;
 }finally{
  fs.writeFileSync(path.join(dest,'views.json'),JSON.stringify(read));
  await browser.close();
 }
}
main().catch(e=>{console.error(e);process.exitCode=1});
