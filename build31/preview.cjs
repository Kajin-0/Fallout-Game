'use strict';
const sharp=require('sharp'),fs=require('node:fs'),assert=require('node:assert/strict');
process.chdir(__dirname);
fs.mkdirSync('proof',{recursive:true});
require('../build22/browser.cjs')('../Last_Draw_31.html','proof',async({ev})=>{
  const width=888,height=564,frames=[],delay=[];
  const timeline=[];
  function sequence(kind,n,dt,first=0){for(let i=0;i<n;i++)timeline.push([kind,first+i*dt,dt])}
  sequence('hold',1,560);
  sequence('scuttle',8,77.5);
  sequence('hold',1,280);
  sequence('sting',3,250/3);
  sequence('sting',1,75,250);
  sequence('sting',7,55,325);
  sequence('hold',1,360);
  sequence('miss',4,145/4,-145);
  sequence('miss',5,57);
  sequence('hold',1,300);
  sequence('hit',6,61);
  timeline.at(-1)[2]+=320; // Hit 5 is also idle, so extend the identical last frame.
  sequence('fall',8,50);
  sequence('fall',1,60,400);
  sequence('fall',4,70,460);
  sequence('fall',1,1080,750);
  const pages=await ev(({timeline,width,height})=>{
    const c=state.combat,f=c.foe;
    const s=Object.assign(document.createElement('canvas'),{width,height}),g=s.getContext('2d');
    const out=[];
    for(const [kind,at] of timeline){
      ctx.clearRect(0,0,1672,941);
      const t=at/1000;
      for(let r=0;r<6;r++){
        const x=r%3*296+148,y=Math.floor(r/3)*282+235,theta=(r-1)*Math.PI/3;
        const dx=Math.cos(theta)*250,dy=Math.sin(theta)*250/1.82;
        Object.assign(f,{x,y,hp:kind==='fall'?0:35,deathRow:r,phase:at>=310?4:0});
        Object.assign(player,{x:x+dx,y:y+dy});
        c.active=kind==='fall';c.action=null;
        if(kind==='sting')c.action={kind,t,wind:.25,span:.71};
        if(kind==='scuttle')c.action={kind,t:(t+.001)%.31,span:.31,from:f,to:player};
        if(kind==='miss'||kind==='hit')c.action={kind:'punch',t:.3001+t,wind:.3,contact:t>=0,pending:{hit:kind==='hit'}};
        if(kind==='fall')c.action={kind,t:t+.0001,offset:0};
        scorpion();
      }
      g.drawImage($('#plate'),365,372,width,height,0,0,width,height);
      g.drawImage(canvas,0,0);out.push(s.toDataURL('image/png').split(',')[1]);
    }
    return out;
  },{timeline,width,height});
  for(let i=0;i<pages.length;i++){
    const pixels=await sharp(Buffer.from(pages[i],'base64')).removeAlpha().raw().toBuffer();
    frames.push(pixels);delay.push(Math.round(timeline[i][2]));
  }
  const file='proof/six-views.webp';
  await sharp(Buffer.concat(frames),{raw:{width,height:height*pages.length,pageHeight:height,channels:3}}).webp({quality:85,loop:0,delay,effort:3,keepDuplicateFrames:true}).toFile(file);
  const m=await sharp(file,{animated:true}).metadata();
  assert.equal(m.pages,pages.length);assert.deepEqual(m.delay,delay);console.log('Verified',m.pages,'frames',m.width,m.pageHeight,fs.statSync(file).size);
}).catch(e=>{console.error(e.stack.slice(0,700));process.exitCode=1});
