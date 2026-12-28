'use strict';
// Feed actual repeated keydowns, Shift held across clicks and mid-route
// reversals. Keep the original pointer, battle and locomotion controllers.
const assert=require('node:assert/strict'),fs=require('node:fs');
const run=require('../../build22/browser.cjs');
const [file,directory,version]=process.argv.slice(2);
const former=version==='--parent';
fs.mkdirSync(directory,{recursive:true});
function rig(){
 const raf=window.requestAnimationFrame.bind(window);
 window.requestAnimationFrame=f=>f===frame?0:raf(f);
 const draw=drawCast;
 let clock=50000,last=null;
 drawCast=(...args)=>{
   if(args[6])last={skin:args[0],row:args[1],pose:args[2],appearance:state.appearance};
   return draw(...args);
 };
 window.begin22=(skin)=>{
   restart();
   if(skin){state.bag[skin]=1;if(!wear(state,skin))throw Error(skin)}
   Object.assign(state.bag,{pistol223:1,huntingRifle:1});
   equip(state,'pistol223',0);equip(state,'huntingRifle',1);
   state.active=0;lastClick16.t=-1000;renderSlot();renderScene16();
   return [maleMotion.held(),player.x,player.y];
 };
 window.to22=x=>{
   const b=field.getBoundingClientRect();
   return [b.left+offsetX+x*sceneScale,b.top+offsetY+640*sceneScale];
 };
 window.drive22=([n,step,finish])=>{
   const output=[];
   for(let i=0;i<n;i++){
     if(i===0)previous=clock;
     if(gate18&&Math.abs(gate18.last-clock)>100)gate18.last=clock;
     clock+=step;last=null;frame(clock);
     if(!last)renderScene16();
     output.push({...last,armed:maleMotion.held(),gear:!!gate18,run:player.running,moving:player.moving,
        modal:modal.open,room:state.room,x:+player.x.toFixed(3),y:+player.y.toFixed(3)});
     if(finish&&!player.moving)break;
   }
   return output;
 };
}
run(file,directory,async({p,ev,key,snap})=>{
 await ev(rig);await p.waitForTimeout(60);
 let tests=0;
 const trace={};
 for(const [armor,id]of [[null,'Vault'],['jacket','Jacket'],['metal','Metal'],['leather','Leather'],['combat','Combat']]){
   const frames=trace[id]=[];
   const drive=async(n,dt=25,finish=false)=>{
     const group=await ev(arg=>drive22(arg),[n,dt,finish]);
     for(const r of group){
       assert.equal(r.skin,id);assert(!r.modal);
       assert(Number.isFinite(r.x)&&Number.isFinite(r.y));
       assert.equal(typeof r.pose,'string');
       assert(r.pose.startsWith('huntingRifle/')||r.pose.startsWith('pistol/')||(former&&r.pose.startsWith('pistol223/')),r.pose);
       frames.push(r);
     }
     return group;
   };
   const click=async x=>{const xy=await ev(x=>to22(x),x);await p.mouse.move(...xy);await p.mouse.click(...xy)};
   assert.deepEqual(await ev(x=>begin22(x),armor),['pistol223',747,640]);
   // First press switches hands. Further press events for the same
   // physical hold must not consume another action, even after recovery.
   await p.keyboard.down('b');
   for(let k=0;k<4;k++){
     await p.keyboard.down('b');
     const g=await drive(8);
     assert(g.every(r=>r.gear&&r.armed==='huntingRifle'));
   }
   await key('i');await key('Escape');
   const swap=await drive(15);
   assert(!swap.at(-1).gear);
   await p.keyboard.down('b');await p.keyboard.up('b');
   const end=(await drive(2)).at(-1);
   assert(!end.gear&&end.armed==='huntingRifle');
   for(const w of ['pistol','huntingRifle'])assert(frames.some(r=>r.pose.startsWith(w+'/Equip')||(former&&w==='pistol'&&r.pose.startsWith('pistol223/Equip'))));
   tests++;
   await p.keyboard.down('Shift');
   await click(579);
   let t=await drive(6);
   assert(t.every(r=>r.run&&r.moving&&r.pose.includes('/Run:')));
   await key('b');
   await click(915);
   await p.keyboard.down('Shift');
   t=await drive(38,25,true);assert(t.slice(0,-1).every(r=>r.run&&r.pose.includes('/Run:')));
   assert(!t.at(-1).moving&&t.at(-1).x===915);
   assert(t.every(r=>r.armed==='huntingRifle'));
   await p.keyboard.up('Shift');
   tests++;
   // A click in the armed gather reverses only the elapsed part of the
   // catch. An immediate turn during the next catch must also stay armed.
   await drive(3,40);
   await click(831);
   const back=await drive(24,25,true);
   assert.equal(back.at(-1).x,831);
   await drive(2,35);
   await click(915);
   const out=await drive(24,25,true);
   assert.equal(out.at(-1).x,915);
   for(const list of [back,out]){
     assert(list[0].moving&&!list[0].run);
     assert(list.every(r=>r.armed==='huntingRifle'&&r.pose.startsWith('huntingRifle/')));
     if(!former)assert(/Stop|Catch/.test(list[0].pose),JSON.stringify(list));
     assert(list.some(r=>/Walk|Stride/.test(r.pose)));
   }
   tests+=2;
   await key('b');
   const returning=await drive(32,40);
   assert(!returning.at(-1).gear);
   assert.equal(returning.at(-1).armed,'pistol223');
   assert(/pistol(223)?\/Idle:/.test(returning.at(-1).pose)||!former&&/pistol\/Sweep:/.test(returning.at(-1).pose));
   if(id==='Jacket')await snap('sidearm');
   tests++;
 }
 fs.writeFileSync(directory+'/held.json',JSON.stringify(trace));
 console.log('PASS',tests,'held input, redirection, swap and reversal cases',Object.values(trace).flat().length,'frames');
}).catch(e=>{console.error(e.stack.slice(0,1800));process.exitCode=1});
