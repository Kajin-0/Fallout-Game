'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
process.chdir(__dirname);
const read=f=>fs.readFileSync(f,'utf8'),sha=s=>crypto.createHash('sha256').update(s).digest('hex');
let html=read('../Last_Draw_25.html');
assert.equal(sha(html),'d82f0b6710a927780ec35096fa83ac20387a976d9914618651b7fffc944a7f99');
function change(old,next){
 const i=html.indexOf(old);
 assert(i>=0&&html.indexOf(old,i+1)===-1,'Ambiguous or missing: '+old.slice(0,90));
 html=html.slice(0,i)+next+html.slice(i+old.length);
}
function between(first,end,replacement){
 const i=html.indexOf(first),j=html.indexOf(end,i+first.length);
 assert(i>=0&&j>i);change(html.slice(i,j),replacement);
}
html=html.replace(/<title>.*?<\/title>/,s=>s.replace('Build 24','Build 26').replace('Build 25','Build 26'));
change("if(id==='pump'||id==='console')return interact20","if(id==='pump'||id==='console'||id==='cache')return interact20");
change("player.dir=id==='pump'?-1:1;player.row=id==='pump'?0:-1;","player.dir=id==='pump'?-1:1;player.row=id==='console'?-1:0;");
change('const c=targets.dose.cell;',`// Align the outstretched hands with the nearest drum lid on this painted plate.
 if(id==='cache'){
  const heavy=playerSkin()==='T51b';
  const dx=1503-player.x-(heavy?79:87)*p,dy=697+(heavy?153:127)*p-player.y;
  // Keep both the torso and the lid visible on narrow or shallow fields.
  if(field.clientWidth/sceneScale<1672)pan=(836-1430)*sceneScale;
  if(field.clientHeight/sceneScale<610)cameraY22=705;
  fit();
  const length=dist(dx,dy);
  return length<10?{dx:0,dy:0,step:0}:{dx,dy,step:limit(length/265,.17,.64)};
 }
 const c=targets.dose.cell;`);
// Hide the feet behind the foreground drum and stones as the courier leans in.
change("  return drawCast(skin,row,pose,px,py,h*(skin==='T51b'?1:.94),true);",`  const atDrums=motion20?.id==='cache';
  if(atDrums){
   ctx.save();ctx.beginPath();ctx.rect(0,0,1672,941);
   ctx.moveTo(1366,819);ctx.quadraticCurveTo(1365,786,1384,784);
   ctx.lineTo(1469,761);ctx.lineTo(1487,765);ctx.lineTo(1487,878);
   ctx.lineTo(1368,878);ctx.closePath();ctx.clip('evenodd');
  }
  drawCast(skin,row,pose,px,py,h*(skin==='T51b'?1:.94),true);
  if(atDrums)ctx.restore();`);
// Retain the last orientation even for an old save that lacks the new field.
change('if(mine&&hit.hit&&f.hp===0){','if(mine&&hit.hit&&f.hp===0){\n    f.deathRow=toward(player.x-f.x,player.y-f.y);');
change('let row=toward(player.x-f.x,player.y-f.y),cell=8;',`let row=f.hp?toward(player.x-f.x,player.y-f.y):(f.deathRow??=toward(player.x-f.x,player.y-f.y)),cell=8;`);
change("else if(a?.kind==='fall')i=a.t<.11?8:a.t<.29?10:11;",`else if(a?.kind==='fall'){
    // Settle the temporary melee spacing before the final frame.
    x+=(f.x-x)*Math.min(1,a.t/.29);
    i=a.t<.11?8:a.t<.29?10:11;
  }`);
change('g.drawImage(art.rad,14*256,3*205','g.drawImage(art.rad,14*256,(state.combat.foe.deathRow??3)*205');
// Pose 328/330 is full extension. Contact, flash and discharge share one clock.
between('const high18=[325','function gunPose18',`const high18=[325,326,327,328,329,328,327,326,325],low18=[325,326,330,331,330,332,325];
const shot26={
 high:{poses:high18,ms:[0,105,215,355,440,540,685,805,910],contact:3,end:1010},
 low:{poses:low18,ms:[0,115,290,375,485,645,770],contact:2,end:875}
};
function shotPose26(a){
 const s=a.high?shot26.high:shot26.low;
 let i=0;
 while(i+1<s.ms.length&&s.ms[i+1]<=a.t*1000+1e-6)i++;
 return s.poses[i];
}
`);
change('c.action={kind:\'pistol\',part,mode,high,t:0,wind:high?.24:.16,span:high?.72:.56,contact:false};',`const clip=high?shot26.high:shot26.low;
  c.action={kind:'pistol',part,mode,high,t:0,wind:clip.ms[clip.contact]/1000,span:clip.end/1000,contact:false};`);
between("  const keys=a.high?high18:low18;","\n }\n if(p.moving)return gunPose18","  return shotPose26(a);");
// Keep a single balance. The coin stack lives with the items and is inspectable.
between('<h3>Courier<span class="wallet24">','</h3><hr><div class="read16">','<h3>Courier');
between('.wallet24{','\n.barter21-head','.bag16 .inv-pack .money24{width:11.8cqw;height:auto}');
change('function icon(id){',`function icon(id){
 if(id==='caps')return '<span class="lootArt money24" aria-hidden="true"></span>';`);
change('const name=id=>goods[id]?.name;',`const name=id=>id==='caps'?'NCR dollars':goods[id]?.name;`);
change('const list=[];\n  if(item.heal)','const list=[];\n  if(id==="caps")return list;\n  if(item.heal)');
change('const id=src.dataset.loot,item=goods[id];if(!item)return stats();',`const id=src.dataset.loot,item=goods[id];
  if(id==='caps'){
   screen.innerHTML='<h3>NCR dollars</h3><hr>'+stat('Carried',state.caps)+'<hr><div class="description">Gold coins issued by the New California Republic. Each coin is worth one NCR dollar.</div>';
   return;
  }
  if(!item)return stats();`);
change('  label(worn,state.armor,1,',`  if(state.caps>0){
   const b=document.createElement('button');b.dataset.bin='pack';label(b,'caps',state.caps,'');pack.append(b);
  }
  label(worn,state.armor,1,`);
change(' const list=side=>Object.keys(catalog).filter(k=>eligible(k)&&count(side,k)>0);',` let receipt=null;
 const list=side=>receipt?receipt[side]:Object.keys(catalog).filter(k=>eligible(k)&&count(side,k)>0);`);
change('  if(take)take.disabled=!list(1).length;', '  if(take)take.disabled=!!receipt||!list(1).length;\n  if(receipt)return;');
change('function scroll(s,n){if(qty)return;', 'function scroll(s,n){if(qty||receipt)return;');
change('return !closed&&modal.open&&base.isConnected','return !receipt&&!closed&&modal.open&&base.isConnected');
between(' if(take)take.onclick=()=>{',' done.onclick=close;',read('take.js'));
change('let cameraY22=null;', 'let cameraY22=null;\n'+read('camera.js'));
change(' if(pack18&&modal.open)pack18.spin?.(ms);',' scrollMap26(ms);\n if(pack18&&modal.open)pack18.spin?.(ms);');
between('    if(swipe&&!swipe.held&&Math.abs(e.clientY','    if (swipe && !swipe.held && Math.hypot',`    if(swipe&&!swipe.held){
      const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y;
      if(swipe.drag||Math.hypot(dx,dy)>6){
        clearTimeout(yardHold16);swipe.drag=true;
        pan=swipe.pan+dx;
        cameraY22=swipe.cameraY22-dy/sceneScale;
        fit();hint('');clearSight();pointer=null;return;
      }
    }
`);
change('    if (down.drag || e.target.closest',`    if(down.drag){
      suppressEnemyClick16=true;setTimeout(()=>{suppressEnemyClick16=false},0);return;
    }
    if (e.target.closest`);
change("      cameraY22=player.y-armorSize*.49;pan =","      stopPan26();cameraY22=player.y-armorSize*.49;pan =");
change('  setArea(!!state.room);\n  route = [];','  setArea(!!state.room);\n  stopPan26();cameraY22=player.y-armorSize*.49;pan=(836-player.x)*sceneScale;fit();\n  route = [];');
for(const m of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi))new Function(m[1]);
const file='Last_Draw_26.html';
fs.writeFileSync('../'+file,html);
fs.writeFileSync('../'+file+'.sha256',sha(html)+'  '+file+'\n');
console.log(file,Buffer.byteLength(html),sha(html));
