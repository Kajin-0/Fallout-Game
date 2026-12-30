'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url');
const out=path.resolve(process.argv[3]);fs.mkdirSync(out,{recursive:true});
function audit(registered=false){
 const ok=(a,m)=>{if(!a)throw Error(m)};
 const near=(x,y,m)=>ok(Math.abs(x-y)<.035,m+' '+x+' expected '+y);
 const report={zones:[],casts:[],draws:0,cycles:0,targets:0,aim:0,adjacent:0};
 restart();
 const presets=[null,96,148,214];
 const women={Skirt:.955,Vest:.94};
 const blit=ctx.drawImage;
 const select=a=>a.skin in women;
 const data=Object.values(SERVANTS_ZONES);
 ok(JSON.stringify(data.map(x=>x.id).sort())===JSON.stringify(["maintenanceTunnels", "outerCourtyard", "processingAnnex", "processingGate", "stacksTenements", "vcCouncil", "vcCouncilChamber", "vcDowntown", "vcMaintenance", "vcOverflowCistern", "vcPerimeterRidge", "vcSpittoon", "vcVault8"]),'areas');
 const population=data.flatMap(z=>(z.id==='processingGate'?crew:z.zoneActors||[]).filter(select));
 ok(population.length>=8,'women in districts');
 ok(population.filter(a=>a.fixedTargetHeight).map(a=>a.id).sort().join()==='chamberMarsh,councilorMarsh','two fixed targets');
 for(const manual of presets){
  window._userScaleOverride=manual;
  if(manual)setSize(manual);
  for(const z of data){
   state.story.joraFreed=z.id==='stacksTenements';
   travelToZone(z.id,null,true); // Restore a legal visit to sample every district.
   const size=manual||197;
   ok(ACTIVE_ZONE_ID===z.id&&armorSize===size,'size '+z.id);
   report.zones.push([z.id,manual,size]);
   const gate=z.id==='processingGate';
   const actors=(gate?crew:z.zoneActors||[]).filter(select);
   for(const a of actors){
    if(!gate)travelToZone(z.id,a.anchor,true);
    for(let i=0;i<9;i++)renderScene16(.07);
    const h=size*a.scale*women[a.skin];
    const footX=gate?Math.round(a.x):a.x,footY=gate?Math.round(a.feet):a.y;
    let seen=false;
    ctx.drawImage=function(img,...args){
     if(img===art.cast[a.skin]){
      const [,,,,x,y,w,height]=args,transform=this.getTransform();
      const x1=transform.e+(x+w/2)*transform.a,y1=transform.f+(y+height*326/368)*transform.d;
      const ref=ctx._start;
      if(Math.abs(x1-(ref.e+footX*ref.a))<.2&&Math.abs(y1-(ref.f+footY*ref.d))<.2){
       near(height,h*368/310,a.id+' size');seen=true;
      }
     }
     return blit.call(this,img,...args);
    };
    ctx._start=ctx.getTransform();
    try{renderScene16(.07)}finally{ctx.drawImage=blit;delete ctx._start}
    ok(seen,'missing '+a.id+' '+z.id+' '+size);
    if(gate){
     // b80bd3a sizes the interaction rectangle independently of the cast.
     const half=Math.max(44,h*.34);
     [a.x-half,a.feet-h-18,a.x+half,a.feet+16].forEach((v,k)=>near(a.box[k],v,'station '+a.id+' edge '+k));
     near(a.y,a.feet-h-30,'worker label '+a.id);
    }
    else{
     const marker=document.querySelector('[data-zone-prop="'+a.id+'"]');
     ok(marker&&!marker.hidden,'marker '+a.id);
     const top=Math.max(140,a.fixedTargetHeight?size*a.scale:h);
     near(parseFloat(marker.style.height),top+12,'zone '+a.id);
     near(parseFloat(marker.style.marginTop),-top,'zone placement '+a.id);
     near(parseFloat(marker.style.width),82,'zone width '+a.id);
     near(parseFloat(marker.style.marginLeft),-41,'zone horizontal placement '+a.id);
    }
    report.casts.push([z.id,a.id,a.skin,size,a.scale,h]);
   }
  }
 }
 ok(report.casts.length===presets.length*population.length,'cast coverage '+report.casts.length);
 window._userScaleOverride=null;travelToZone('processingGate');restart();
 const src=document.createElement('canvas');src.width=src.height=400;
 const s=src.getContext('2d',{willReadFrequently:true});
 for(const [skin,mult] of Object.entries({...women,Vault:1,Peasant:1,Metal:1})){
  for(let d=0;d<6;d++)for(let pose=0;pose<(skin in women?17:1);pose++){
   castFrame({drawImage(img,sx,sy,w,h,x,y,dw,dh){
    near(x+dw/2,160,'horizontal registration');
    near(y+dh*326/368,225,'vertical registration');
    near(dh,148*mult*368/310,'draw height '+skin);
    report.draws++;
   }},skin,d,pose,160,225,148);
  }
 }
 const c=state.combat,f=c.foe,enemy=$('#enemy');
 const hero=cells.find(a=>a.near.length===6&&a.x>710&&a.x<940&&a.y>=555&&a.y<680);
 ok(hero,'six neighboring hexes');
 Object.assign(player,{x:hero.x,y:hero.y,cell:hero,moving:false});
 const plate=document.createElement('canvas');plate.width=1560;plate.height=6*226+75;
 const grid=plate.getContext('2d');
 grid.fillStyle='#202421';grid.fillRect(0,0,plate.width,plate.height);
 grid.fillStyle='#e2cc9a';grid.font='bold 17px monospace';grid.textAlign='center';
 ['READY','WALK','STING','CLAW','HIT','DOWN','POOL'].forEach((k,i)=>grid.fillText(k,110+i*222,34));
 const face=new Set();
 const baseline=ctx.getTransform(),gridWas=gridOn;gridOn=true;
 for(const size of [96,148,197,214]){
  setSize(size);
  // Walk the view around the same world anchor without a resize or
  // explicit positionFoe call. The idle target must follow each turn.
  Object.assign(c,{active:false,action:null});
  Object.assign(f,{hp:100,cell:hero,x:hero.x,y:hero.y,prone:false});
  positionFoe();
  for(const observer of hero.near){
   Object.assign(player,{cell:observer,x:observer.x,y:observer.y});
   scorpion();
   const [, ,w,h,x,y]=adultPose31(c).frame;
   near(parseFloat(enemy.style.left),hero.x-x*adultScale31()-3,'turn x');
   near(parseFloat(enemy.style.top),hero.y-(y+adultGround31)*adultScale31()-3,'turn y');
   report.turns=(report.turns||0)+1;
  }
  Object.assign(player,{x:hero.x,y:hero.y,cell:hero});
  for(const cell of hero.near){
   const d=toward(hero.x-cell.x,hero.y-cell.y);
   face.add(d);
   delete f.deathRow;delete f.downRow31;delete f.fallT;
   Object.assign(f,{x:cell.x,y:cell.y,cell,hp:200,prone:false,downAtDeath31:false});
   Object.assign(c,{active:true,action:null,turn:'player'});
   ok(closePath(hero,cell).length===0,'reach');report.adjacent++;
   const z=adultScale31();
   near(z,size*.94*1.5/248,'adult');
   function test(a,name,col){
    c.action=a;positionFoe();
    const pose=adultPose31(c);
    ok(pose.name===name&&pose.row===d,'pose '+d+' '+pose.name+' expected '+name);
    if(registered&&name==='fall'&&d!==0&&d!==5){
     const key={kick:1,stand:2,fall:4}[a.kind];
     const live=window.fieldMotion.rolling(d,key);
     ok(live&&pose.i===key&&live.frame===pose.frame&&live.page===pose.page&&!pose.mirror,'lateral roll '+d+' key '+key);
    }
    const [sx,sy,w,h,x,y]=pose.frame;
    const el=enemy.style;
    if(!a||name==='pool'){
     near(parseFloat(el.left)+x*z+3,pose.x,'target x');
     near(parseFloat(el.top)+y*z+3,pose.y,'target y');
     near(parseFloat(el.width),w*z+6,'target width');
     near(parseFloat(el.height),h*z+6,'target height');
     near(pose.y+37*z,f.y,'pivot y');
     // The screen origin can be in the gutter of a centered field.
     const box=field.getBoundingClientRect();
     const clientX=box.left+offsetX+(parseFloat(el.left)+parseFloat(el.width)/2)*sceneScale;
     const clientY=box.top+offsetY+(parseFloat(el.top)+parseFloat(el.height)/2)*sceneScale;
     ok(locate({target:enemy,clientX,clientY}).id==='enemy','hover '+name+' '+size);
     report.targets++;
    }
    if(!a&&f.hp&&!f.prone){
     s.clearRect(0,0,400,400);s.drawImage(art.rad,sx,sy,w,h,0,0,w,h);
     for(const high of [true,false]){
      const [tx,ty]=adultAim31(f,high);
      const pixel=s.getImageData(Math.round(x+(tx-pose.x)/z),Math.round(y+(ty-pose.y)/z),1,1).data;
      ok(pixel[3]>100,'aim '+d+' '+high);report.aim++;
     }
    }
    if(size===148&&col!==undefined){
     ctx.save();ctx.resetTransform();ctx.clearRect(0,0,235,230);
     ctx.translate(113-pose.x,160-f.y);scorpion();ctx.restore();
     const gx=col*222,gy=50+d*226;
     grid.fillStyle='#343732';grid.fillRect(gx,gy,221,225);
     grid.fillStyle='#53554a';grid.fillRect(gx,gy+160,221,1);
     grid.drawImage(ctx.canvas,0,0,221,225,gx,gy,221,225);
    }
    report.cycles++;
   }
   test(null,'hit',0);
   const delta={x:2*cell.x-hero.x,y:2*cell.y-hero.y};
   test({kind:'scuttle',from:delta,to:cell,t:.2,span:.31},'walk',1);
   for(const [type,key,col] of [['sting','strike',2],['claw','dodge',3]]){
    test({kind:type,wind:.25,t:.25,span:.71},key,col);
    if(type==='sting'){
     const [x,y]=stingPoint31(c);
     ok(Math.abs(x-(hero.x-facing()*duelOffset()))<size*.05&&y<hero.y&&y>hero.y-size,'snap '+d);
    }
   }
   test({kind:'pistol',t:.23,wind:.2,contact:true,result:{hit:true}},'hit',4);
   f.prone=true;f.downRow31=d;
   test({kind:'kick',t:.27,wind:.2,down31:true},registered||[0,5].includes(d)?'fall':'hit');
   test(null,'back',5);
   test({kind:'stand',t:.2,span:.3},registered||[0,5].includes(d)?'fall':'hit');
   f.prone=false;f.hp=0;
   test({kind:'fall',t:.21},registered||[0,5].includes(d)?'fall':'hit');
   test({kind:'fall',t:.52},[0,5].includes(d)?'bleed':'pool');
   c.active=false;test(null,'pool',6);
   ok(!enemy.hidden&&enemy.getAttribute('aria-label').startsWith('Loot'),'loot area');
   f.loot.tail=1;
   ok(takeScorpionTail(state,f)&&!takeScorpionTail(state,f),'loot once');
  }
 }
 ok(face.size===6,'direction coverage');
 gridOn=gridWas;ctx.setTransform(baseline);
 restart();
 return {report,img:plate.toDataURL().split(',')[1]};
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-dev-shm-usage','--allow-file-access-from-files']});
 try{
 const errors=[];
 // Installed M01 serves shared art through local aliases. Keep the
 // standalone file entry for complete unpacked development trees.
 const source=process.argv[2];
 const url=/^http:/.test(source)?new URL(source):pathToFileURL(source);
 const local=url.protocol==='http:';
 if(local)assert(['127.0.0.1','localhost'].includes(url.hostname));
 const p=await b.newPage({offline:!local,viewport:{width:1440,height:900}});
 p.on('pageerror',e=>errors.push(e.message));
 await p.route(/^https?:/,r=>{
   if(local&&new URL(r.request().url()).origin===url.origin)return r.continue();
   errors.push('network');return r.abort();
 });
 await p.goto(url.href,{timeout:120000});
 await p.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:90000});
 const registered=process.argv.includes('--registered-rolls');
 if(registered)await p.evaluate(()=>window.fieldMotion.prepare());
 const {report,img}=await p.evaluate(audit,registered);
 fs.writeFileSync(path.join(out,'scorpion.png'),Buffer.from(img,'base64'));
 fs.writeFileSync(path.join(out,'scale-qa.json'),JSON.stringify(report,null,1));
 console.log('PASS',report.zones.length,report.casts.length,report.draws,report.cycles,report.targets,report.aim);
 assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,1000));process.exitCode=1});
