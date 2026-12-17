'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
process.chdir(__dirname);
fs.mkdirSync('proof',{recursive:true});
require('../build22/browser.cjs')('../Last_Draw_31.html','proof',async({ev,p,errors})=>{
 const {metrics,panels,clips}=await ev(()=>{
  const must=(v,m)=>{if(!v)throw Error(m)};
  const surf=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
  const bounds=fn=>{
    const s=surf(480,480),g=s.getContext('2d');fn(g);
    const buf=g.getImageData(0,0,480,480).data;
    let l=480,r=0,t=480,b=0;
    for(let j=3;j<buf.length;j+=4)if(buf[j]>120){
      const i=j>>2,x=i%480,y=Math.floor(i/480);
      l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
    }
    return [r-l+1,b-t+1];
  };
  const c=state.combat,f=c.foe,metrics={armorSize},panels={},clips={};
  let frames=0;
  for(const [key,group] of Object.entries(adultFrames31)){
    for(const row of group)for(const [x,y,w,h,px,py] of row){
      must(x>=0&&y>=0&&x+w<=art.rad.width&&y+h<=art.rad.height&&w>40&&h>40&&px>=0&&py>=0,key+' bounds');
      frames++;
    }
  }
  must(frames===204,'atlas count');
  for(const skin of ['Vault','Leather','Metal','Combat','Jacket','T51b']){
    metrics[skin]=bounds(g=>castFrame(g,skin,1,0,240,370,armorSize*(skin==='T51b'?1:.94)));
  }
  metrics.adult=Array.from({length:6},(_,r)=>bounds(g=>{
    const [sx,sy,w,h,px,py]=adultFrames31.hit[r][5],z=adultScale31();
    g.drawImage(art.rad,sx,sy,w,h,240-z*px,370-z*py,w*z,h*z);
  }));
  const [w,h]=metrics.adult[1],H=metrics.Vault[1];
  must(w/H>.76&&w/H<.86&&h/H>.47&&h/H<.57,'adult scale');
  const position=r=>{
    const theta=(r-1)*Math.PI/3;
    player.x=f.x+225*Math.cos(theta);player.y=f.y+225*Math.sin(theta)/1.82;
    f.hp=50;f.prone=false;c.action=null;c.active=false;
    must(adultRow31(f)===r,'wrong facing');
  };
  for(let r=0;r<6;r++){
    position(r);
    const check=(a,name,i)=>{c.action=a;const q=adultPose31(c);must(q.name===name&&q.i===i&&q.row===r,[r,name,i,q.name,q.i]);scorpion();clips[name]=(clips[name]||0)+1};
    for(let k=0;k<8;k++){
      f.phase=k<4?0:4;check({kind:'scuttle',from:f,to:player,span:.31,t:((k%4)+.1)*.31/4},'walk',k);
    }
    for(let k=0;k<11;k++)check({kind:'sting',wind:.25,span:.71,t:k<3?(k+.1)*.25/3:k===3?.25:.325+(k-4+.1)*.385/7},'strike',k);
    for(let k=0;k<6;k++)check({kind:'pistol',wind:.29,t:.29+.061*(k+.1),contact:true,result:{hit:true}},'hit',k);
    for(let k=0;k<5;k++)check({kind:'kick',wind:.45,t:.45-.145*(1-k/4)+.001,pending:{hit:false}},'dodge',k);
    f.prone=true;check(null,'back',0);check({kind:'stand',span:.3,t:0},'back',0);
    f.prone=false;c.active=true;f.hp=0;f.deathRow=r;
    for(let j=0;j<=75;j++){
      c.action={kind:'fall',offset:0,t:j/100};
      const v=adultPose31(c);must(v.row===r&&v.frame&&isFinite(v.x),'fall '+r);
      if(j>=32)must(v.x===f.x&&v.y===f.y,'drift');
      scorpion();
    }
    c.active=false;check(null,'pool',0);
    positionFoe();
    must(!$('#enemy').hidden&&parseFloat($('#enemy').style.width)>70,'loot target');
  }
  const plate=$('#plate');
  function sample(g,x,y,w,h){
   g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.translate(x+Math.round(w*.5)-f.x,y+h-55-f.y);
   g.drawImage(plate,0,0,1672,941);g.drawImage(canvas,0,0);g.restore();
  }
  // Same camera, sprite scale and ground line, real game draw functions.
  const strip=surf(1120,340),u=strip.getContext('2d');
  u.translate(560-f.x,283-f.y);u.drawImage(plate,0,0,1672,941);
  ctx.clearRect(0,0,1672,941);position(4);scorpion();
  drawCast('Vault',2,0,f.x-388,f.y,armorSize*.94);
  drawCast('Metal',2,0,f.x-212,f.y,armorSize*.94);
  position(3);f.x+=210;player.x+=210;scorpion();f.x-=210;
  drawCast('T51b',3,0,f.x+396,f.y,armorSize);
  u.drawImage(canvas,0,0);panels.scale=strip.toDataURL('image/webp',.94);
  const sheet=surf(4*318,3*275),g=sheet.getContext('2d');
  let i=0;
  for(const [r,kind,t] of [[4,'sting',.01],[4,'sting',.12],[4,'sting',.2],[4,'sting',.25],[2,'hit',0],[2,'hit',.15],[3,'miss',0],[3,'idle',0],[5,'fall',0],[5,'fall',.29],[5,'fall',.41],[5,'fall',.75]]){
   position(r);c.action={kind:'sting',t,wind:.25,span:.71};
   if(kind==='fall'){c.active=true;f.hp=0;f.deathRow=r;c.action={kind,t,offset:0}}
   if(kind==='hit'||kind==='miss')c.action={kind:'pistol',t:t+.29,wind:.29,result:{hit:kind==='hit'},contact:true};
   if(kind==='idle')c.action=null;
   ctx.clearRect(0,0,1672,941);scorpion();sample(g,(i%4)*318,Math.floor(i/4)*275,318,275);i++;
  }
  panels.combat=sheet.toDataURL('image/webp',.91);
  restart();
  return {metrics,panels,clips};
 });
 console.log('PASS scale and 204 atlas regions',metrics,clips);
 for(const [k,b] of Object.entries(panels))fs.writeFileSync('proof/'+k+'.webp',Buffer.from(b.split(',')[1],'base64'));
 const live=await ev(()=>{
   restart();wear(state,null);
   const c=state.combat,f=c.foe,near=f.cell.near.find(t=>t.x<f.x&&t.y===f.y);
   Object.assign(player,{x:near.x,y:near.y,cell:near,dir:1,row:0});
   c.active=true;c.turn='enemy';c.enemyAP=4;f.claws=true;c.attacks=0;
   enemyAction();const a=c.action;
   if(a?.kind!=='sting')throw Error('no sting '+a?.kind);
   a.pending={...a.pending,hit:true,damage:3};battleTick(.249);if(a.contact)throw Error('early contact');
   battleTick(.001);const at=adultPose31(c);
   renderScene16();const out=document.createElement('canvas');out.width=500;out.height=330;
   const g=out.getContext('2d');g.translate(322-f.x,257-f.y);g.drawImage($('#plate'),0,0,1672,941);g.drawImage(canvas,0,0);
   const shot=out.toDataURL('image/webp',.95);
   restart();return {contact:a.contact,i:at.i,shot};
 });
 assert.equal(live.contact,true);assert.equal(live.i,3);
 fs.writeFileSync('proof/contact.webp',Buffer.from(live.shot.split(',')[1],'base64'));
 console.log('PASS live sting at 250 ms');
 assert.deepEqual(errors,[]);
}).catch(e=>{console.error(e.stack.slice(0,950));process.exitCode=1});
