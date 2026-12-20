'use strict';
// Browser-native comparison plates. No rescaling after the game renderer runs.
const path=require('node:path'),start=require('../../build22/browser.cjs');
const out=path.resolve(process.argv[3]);
start(process.argv[2],out,async({p,ev})=>{
 await p.setViewportSize({width:1680,height:2100});
 p.setDefaultTimeout(25000);
 await ev(()=>{
  const cv=document.createElement('canvas');cv.id='lineup';
  cv.style='position:fixed;left:0;top:0;z-index:2147483647;background:#292929';document.body.append(cv);
  const g=cv.getContext('2d'),names=['NE','E','SE','SW','W','NW'];
  function contacts(kind){
   const helmet=kind==='helmets',label={wipe:'BROW WIPE',stock:'RIFLE STOCK',helmets:'HELMETS'}[kind];
   const w=247,h=helmet?223:278,cols=6,rows=helmet?8:4;
   cv.width=82+cols*w;cv.height=108+rows*h;
   g.fillStyle='#1f2423';g.fillRect(0,0,cv.width,cv.height);
   g.fillStyle='#e6d2a3';g.font='bold 18px monospace';g.fillText('R13   /   '+label,28,36);
   g.font='bold 15px monospace';g.textAlign='center';
   for(let d=0;d<cols;d++)g.fillText(names[d],65+(d+.5)*w,73);
   for(let r=0;r<rows;r++){
    const id='ABCD'[r%4],skin=helmet?(r<4?'Combat':'T51b'):'Vault';
    const pose=helmet?0:kind==='wipe'?'pistol/Idle:4':'huntingRifle/FireHigh:1';
    const y=88+r*h,scale=helmet?409:483;
    g.fillStyle='#e6d2a3';g.fillText(id,32,y+h*.5);
    if(helmet)g.fillText(r<4?'CA':'T-51b',32,y+h*.5+22);
    for(let d=0;d<cols;d++){
     g.save();g.translate(65+d*w,y);g.beginPath();g.rect(0,0,w-2,h-2);g.clip();
     const bg=g.createLinearGradient(0,0,0,h);bg.addColorStop(0,'#675e52');bg.addColorStop(1,'#413f3a');
     g.fillStyle=bg;g.fillRect(0,0,w,h);g.imageSmoothingQuality='high';
     castFrame(g,skin,d,pose,w/2,scale*.978,scale,id);
     g.restore();
    }
   }
  }
  window.proof12=(kind)=>{
   if(['wipe','stock','helmets'].includes(kind))return contacts(kind);
   const large=kind==='detail',action=kind==='motion',gear=kind==='armor';
   const native=kind==='standard';
   const w=large?348:action?378:native?172:244,h=large?251:action?218:native?180:243;
   const left=action?140:gear?112:81,top=118,rows=action?9:6;
   cv.width=4*w+left+30;cv.height=top+rows*h+28;
   const caption={detail:'VAULT 13   /   ENLARGED',motion:'MOTION   /   CONTACTS',armor:'EQUIPMENT   /   COVERAGE',standard:'VAULT 13   /   STANDARD 148',lineup:'VAULT 13   /   LARGE 214'}[kind];
   g.fillStyle='#1f2423';g.fillRect(0,0,cv.width,cv.height);
   g.textBaseline='middle';g.font='bold 18px monospace';g.fillStyle='#e6d2a3';g.fillText(caption,32,37);
   g.textAlign='right';g.font='14px monospace';g.fillStyle='#a8aa9f';g.fillText('R13   /   GAME RENDERER',cv.width-32,37);
   g.fillStyle='#706851';g.fillRect(32,64,cv.width-64,1);g.textAlign='center';
   const equipment=['Vault','Jacket','Leather','Metal','Combat','T51b'];
   const tests=[['WALK',7,1],['RUN','free/Run:8',2],['WIPE','pistol/Idle:4',2],['FIRE','pistol/High:4',1],['STOCK','huntingRifle/FireHigh:1',3],['MELEE',125,2],['DOWN','body/Prone:0',1],['RISE','body/RiseChest:5',3],['IMPACT','body/Chest:10',1]];
   for(let i=0;i<4;i++){
    const id='ABCD'[i],mid=left+w*(i+.5);
    g.font='bold 20px monospace';g.fillStyle='#ecc277';g.fillText(id,mid,92);
    for(let j=0;j<rows;j++){
     const y=top+j*h;
     if(!i){
      g.fillStyle='#bebda9';g.font='bold 15px monospace';
      g.fillText(gear?equipment[j].toUpperCase():action?tests[j][0]:names[j],(left+4)/2,y+h/2);
     }
     g.save();g.translate(mid,y);g.beginPath();g.rect(-w/2,0,w,h);g.clip();
     const bg=g.createLinearGradient(0,0,0,h);bg.addColorStop(0,j%2?'#675f53':'#6a6359');bg.addColorStop(1,j%2?'#46453e':'#4c4a43');
     g.fillStyle=bg;g.fillRect(-w/2,0,w,h);
     if(!large){g.fillStyle='#15161566';g.beginPath();g.ellipse(0,h-31,53,10,0,0,2*Math.PI);g.fill()}
     const skin=gear?equipment[j]:'Vault',pose=action?tests[j][1]:0,dir=action?tests[j][2]:gear?2:j;
     const scale=large?615:action?183:(native?148:214)*(skin==='T51b'?1:.94);
     g.imageSmoothingQuality='high';
     castFrame(g,skin,dir,pose,0,large?595:h-31,scale,id);g.restore();
    }
   }
  };
 });
 for(const kind of ['standard','lineup','detail','motion','armor','wipe','stock','helmets']){
  await ev(k=>proof12(k),kind);
  await p.locator('#lineup').screenshot({path:path.join(out,kind+'.png')});
  console.log('Captured',kind);
 }
}).catch(e=>{console.error(e.stack.slice(0,1200));process.exitCode=1});
