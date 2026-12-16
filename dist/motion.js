'use strict';
// Frame dimensions are measured in atlas pixels. Each view has one camera scale.
// The crop bounds do not drive character size. Pivots follow the belt, not fists.
function registerMotion(images){
  art.light=stand(images[0],0);art.dark=stand(images[1],1);
  const walk=splitFrames(images[2],6,2,19),alt=splitFrames(images[4],6,2,27);
  art.lateral=splitFrames(images[3],4,2);
  art.strike=splitFrames(images[5],4,2);
  art.creature=splitFrames(images[6],4,3);
  function bind(seq,pivots,scale,top){
    seq.forEach((tex,i)=>{
      tex.pivotX=pivots[i]+2;
      tex.scale=scale;
      tex.head=Array.isArray(top)?top[i]:top;
    });
  }
  bind(walk,[112,103,104,116,104,112,110,114,114,117,103,105],.956/391,.956);
  bind(alt,[111,105,100,111,116,105,109,139,129,124,106,103],.956/398,.956);
  bind(art.lateral,[153,139,68,91,159,98,61,80],.956/420,.956);
  bind(art.strike,[133,136,158,119,99,128,143,142],.956/415,[.927,.916,.898,.886,.943,.927,.927,.72]);
  art.diagonal=[walk[0],walk[1],alt[1],alt[2],alt[3],alt[4],walk[2],walk[5]];
  art.rear=[alt[6],walk[9],walk[7],walk[8],alt[10],alt[7],alt[8],alt[9],alt[6]];
}
function splitFrames(img,cols,rows,blackLevel=0){
  const stage=document.createElement('canvas');stage.width=img.width;stage.height=img.height;
  const g=stage.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0);
  const pixels=g.getImageData(0,0,img.width,img.height),d=pixels.data;
  // Discard low-opacity matte left between cutouts. Keep opaque plate detail.
  for(let i=3;i<d.length;i+=4){
    if(d[i]<160){d[i]=0;continue}
    // The diagonal sheets have brighter fill light than the standing render.
    // Match their shadow levels once, preserving the highlights on the metal.
    if(blackLevel){
      d[i-3]=d[i-3]*1.07-blackLevel-4;
      d[i-2]=d[i-2]*1.08-blackLevel;
      d[i-1]=d[i-1]*1.08-blackLevel+5;
    }
  }
  g.putImageData(pixels,0,0);
  const sequence=[];
  for(let j=0;j<cols*rows;j++){
    const col=j%cols,row=Math.floor(j/cols);
    const x0=Math.round(col*img.width/cols),x1=Math.round((col+1)*img.width/cols);
    const y0=Math.round(row*img.height/rows),y1=Math.round((row+1)*img.height/rows);
    let l=x1,t=y1,r=x0,b=y0;
    for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
      if(d[(y*img.width+x)*4+3]<171)continue;
      t=Math.min(t,y);l=Math.min(l,x);r=Math.max(r,x);b=Math.max(b,y);
    }
    if(r<=l||b<=t)throw Error('Missing pose '+j);
    const frame=document.createElement('canvas');frame.width=r-l+5;frame.height=b-t+5;
    frame.getContext('2d').drawImage(stage,l,t,r-l+1,b-t+1,2,2,r-l+1,b-t+1);
    sequence.push(frame);
  }
  return sequence;
}
function poseFor(p,n){
  const c=state.combat,a=c.action;
  if(n)return art.dark;
  if(p.moving){
    const i=Math.floor(p.phase*8)%8;
    if(p.row===0)return art.lateral[i];
    return p.row<0?art.rear[i+1]:art.diagonal[i];
  }
  if(!c.active)return p.row<0?art.rear[0]:art.light;
  let i=0;
  if(c.turn==='down'||a?.kind==='down')i=7;
  else if(a?.kind==='punch')i=a.t<a.wind?1:a.t<a.wind+.115?2:3;
  else if(a?.kind==='kick')i=a.t<a.wind?4:a.t<a.wind+.135?5:a.t<a.span-.09?4:0;
  else if(a?.result?.hit&&a.t<a.wind+.23)i=6;
  return art.strike[i];
}
function unit(p,n){
  const c=state.combat,walk=p.moving,a=c.action,attacking=!n&&a&&unarmed(a.kind);
  const dir=n?(player.x<npc.x?-1:1):c.active&&!walk?(c.foe.x>p.x?1:-1):p.dir;
  const texture=poseFor(p,n),h=armorSize*(n?1.025:1);
  const zoom=h*(texture.scale||1/texture.height);
  const width=texture.width*zoom,height=texture.height*zoom;
  const pivot=(texture.pivotX??texture.width*.5)*zoom;
  const bob=reduced?0:walk?Math.cos(p.phase*4*Math.PI)*h*.007:
    Math.sin(now*1.85+n*3.8)*h*.005;
  const top=h*(texture.head||1)+bob;
  const {body,shade}=prepareTexture(texture,h);
  let x=p.x,y=p.y;
  if(!n&&c.active&&!walk){
    const lunge=attacking?Math.sin(Math.PI*.5*Math.min(1,a.t/a.wind))*Math.max(0,Math.min(1,1-(a.t-a.wind-.09)/.18)):0;
    x+=dir*(-duelOffset()+h*.045*lunge);
    if(attacking)y+=(c.foe.y-p.y)*lunge*.77;
  }
  ctx.save();ctx.translate(Math.round(x),Math.round(y));
  ctx.save();ctx.globalAlpha=.47;ctx.transform(dir*.97,-.055,-.57,.225,0,-h*.036);
  ctx.drawImage(shade,-pivot,-top,width,height);ctx.restore();
  ctx.save();ctx.scale(dir,.37);glow(0,-h*.125,h*.39,'#100902',.71);
  if(!walk&&!c.active){
    glow(-h*.135,-h*.069,h*.17,'#0c0705',.94);
    glow(h*.172,-h*.255,h*.17,'#0c0705',.84);
  }
  ctx.restore();
  if(!n&&(gridOn||c.active)){
    ctx.lineWidth=2.3;ctx.strokeStyle=c.active?'#a4e585':'#ffdb83';
    ctx.beginPath();ctx.ellipse(0,-h*.057,h*.368,h*.155,0,0,Math.PI*2);ctx.stroke();
  }
  ctx.scale(dir,1);ctx.drawImage(body,Math.round(-pivot),Math.round(-top),Math.round(width),Math.round(height));
  ctx.restore();
}
function positionFoe(){
  if(!state.combat)return;
  const el=$('#enemy'),f=state.combat.foe;
  el.hidden=f.hp===0;
  el.style.left=(f.x+facing()*duelOffset())+'px';el.style.top=f.y+'px';
  el.style.width=Math.max(84,armorSize*.69)+'px';
  el.style.height=Math.max(66,armorSize*.72)+'px';
}
function scorpion(){
  const c=state.combat,f=c.foe,a=c.action,dir=player.x<f.x?-1:1,h=armorSize;
  const swing=a?.kind==='claw'||a?.kind==='sting';
  let i=reduced?0:[0,1,2,1][Math.floor(now*2)%4],x=f.x-dir*duelOffset(),y=f.y;
  if(!f.hp&&!c.active)i=11;
  else if(a?.kind==='fall')i=a.t<.11?8:a.t<.29?10:11;
  else if(a?.kind==='scuttle')i=Math.floor(now*17)%4;
  else if(swing){
    i=a.t<a.wind?5:a.t<a.wind+.14?(a.kind==='claw'?6:7):a.t<a.span-.1?4:0;
    const dive=a.t<a.wind?a.t/a.wind:Math.max(0,1-(a.t-a.wind)/.22);
    x+=dir*h*.14*dive;y+=(player.y-f.y)*dive*.57;
  }else if(a&&unarmed(a.kind)&&a.t>=a.wind-.10&&a.t<a.wind+.105&&(!a.contact||a.result.hit)){
    // Raise the claws into the striking pose, then recoil after contact.
    i=5;
    x+=dir*h*(a.kind==='kick'?.081:.015);
    y+=(player.y-f.y)*.23;
  }else if(a?.result?.hit&&a.t<a.wind+.26){
    i=a.result.critical?8:9;
    if(!reduced)x-=dir*h*.078*Math.sin((a.t-a.wind-.105)*Math.PI/.155);
  }
  const texture=art.creature[i],zoom=h*.79/315,w=texture.width*zoom,ht=texture.height*zoom;
  const {body,shade}=prepareTexture(texture,h);
  ctx.save();ctx.translate(x,y);
  ctx.save();ctx.scale(1,.35);glow(0,-10,h*.42,'#140b03',.88);ctx.restore();
  if(f.hp&&(c.active||tracked==='enemy'||gridOn)){
    ctx.lineWidth=2.2;ctx.strokeStyle=tracked==='enemy'?'#ffb568':'#ba382b';
    ctx.beginPath();ctx.ellipse(0,-6,h*.38,h*.14,0,0,Math.PI*2);ctx.stroke();
  }
  ctx.save();ctx.transform(dir,.015,-.53,.24,0,-7);ctx.globalAlpha=.5;
  ctx.drawImage(shade,-w*.5,-ht,w,ht);ctx.restore();
  ctx.scale(dir,1);ctx.drawImage(body,-w*.5,-ht+9,w,ht);ctx.restore();
}
function paintCombat(){
  const c=state.combat;
  for(const b of c.bursts){
    const t=b.t,x=b.x+b.vx*t,y=b.y+b.vy*t+390*t*t;
    ctx.strokeStyle=b.light?'#ffd379':'#7b361b';ctx.lineWidth=2*(1-t/.34);
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-b.vx*.034,y-(b.vy+780*t)*.034);ctx.stroke();
  }
  if(!c.notice)return;
  const {text,age,who,critical}=c.notice;
  ctx.save();ctx.globalAlpha=Math.min(1,(.72-age)/.25);ctx.textAlign='center';
  ctx.font=(critical?'bold 34':'26')+'px CRT';ctx.lineWidth=4;ctx.strokeStyle='#171408';
  ctx.fillStyle=critical?'#ffcf49':who===player?'#ffa675':'#f9f2bf';
  const y=who.y-armorSize*(who===player?1.05:.84)-(reduced?0:age*42);
  const x=who.x+(who===player?-1:1)*facing()*duelOffset();
  ctx.strokeText(text,x,y);ctx.fillText(text,x,y);ctx.restore();
}
function paintRoute(){
  const c=state.combat,f=c.foe;
  if(gridOn)cells.forEach(cell=>drawHex(cell,'#ffebbd57'));
  const active=c.active&&c.turn==='player'&&!c.action&&!player.moving;
  let path=route;
  if(!path.length&&active&&tracked==='enemy')path=closePath(player.cell,f.cell)||[];
  else if(!path.length&&pointer&&(!c.active||active))path=(gridOn||active)?accessiblePath(player.cell,pointer):[pointer];
  if(!path.length)return;
  ctx.save();ctx.fillStyle='#ffe09a';ctx.strokeStyle='#462f16';ctx.lineWidth=1.4;
  if(gridOn||active)for(const cell of path.slice(0,-1)){ctx.beginPath();ctx.arc(cell.x,cell.y,3.3,0,6.29);ctx.fill();ctx.stroke()}
  const end=path.at(-1),over=active&&path.length>c.ap;
  drawHex(end,over?'#ec6043':route.length?'#ffdf95':'#f5e5afbf',!!route.length);
  if(active){
    ctx.font='bold 24px CRT';ctx.textAlign='center';ctx.fillStyle=over?'#ff895c':'#dbffa9';ctx.lineWidth=4;
    ctx.strokeText(over?'×':path.length,end.x,end.y+8);ctx.fillText(over?'×':path.length,end.x,end.y+8);
  }
  ctx.restore();
}
