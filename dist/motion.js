'use strict';
// All baked views share the camera pivot and scale from rig/import-v9.cjs.
// Headings are NE, E, SE, SW, W, NW. Each sheet has the same frame layout.
function splitFrames(img,cols,rows){
  const stage=document.createElement('canvas');stage.width=img.width;stage.height=img.height;
  const g=stage.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0);
  const pixels=g.getImageData(0,0,img.width,img.height),d=pixels.data;
  // Discard low-opacity matte left between cutouts. Keep opaque plate detail.
  for(let i=3;i<d.length;i+=4){
    if(d[i]<160){d[i]=0;continue}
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
function heading(dir,row){return dir>0?1+row:4-row}
function clipFrame(kind,t){
  const u=Math.min(.999999,Math.max(0,t));
  switch(kind){
    case 'walk':return 1+Math.floor(8*u);
    case 'punch':return 9+Math.floor(10*u);
    case 'kick':return 19+Math.floor(16*u);
    case 'reel':return 36;
    case 'down':return 37;
    case 'dodge':return 38+Math.floor(8*u);
    case 'hit1':return 46+Math.floor(6*u);
    case 'hit2':return 52+Math.floor(6*u);
    default:return 0;
  }
}
function poseFor(p,c){
  if(p.moving)return clipFrame('walk',p.phase);
  if(!c.active)return 0;
  const a=c.action;
  if(c.turn==='down'||a?.kind==='down')return 37;
  if(a&&unarmed(a.kind))return clipFrame(a.kind,a.t/a.span);
  if(a?.reaction){
    const age=a.t-a.wind;
    // Dodge starts two frames before the incoming strike. Hits respond on contact.
    if(a.reaction==='dodge'&&age>=-.125)return clipFrame('dodge',(age+.125)/.5);
    if(age>=0)return clipFrame(a.reaction,age/.4);
  }
  return 0;
}
function drawSuit(g,row,index,x,y,h){
  const z=h/202;
  g.drawImage(art.sheets[row],(index%8)*320,Math.floor(index/8)*272,320,272,
    x-160*z,y-261*z,320*z,272*z);
}
// Only cache the small projected shadow. Render the armor from the atlas directly.
const shadows=new Map();
function shadowOf(row,index){
  const key=row*64+index;
  if(!shadows.has(key)){
    const img=document.createElement('canvas');img.width=160;img.height=136;
    const g=img.getContext('2d');
    drawSuit(g,row,index,80,130.5,101);
    g.globalCompositeOperation='source-in';g.fillStyle='#140f0b';g.fillRect(0,0,160,136);
    shadows.set(key,img);
  }
  return shadows.get(key);
}
function unit(p,n){
  const c=state.combat,h=armorSize*(n?1.025:1);
  const inDuel=!n&&c.active&&!p.moving;
  const dir=n?(player.x<npc.x?-1:1):p.dir;
  const row=heading(dir,p.row);
  const index=n?0:poseFor(p,c);
  const x=p.x-(inDuel?facing()*duelOffset():0), y=p.y;
  ctx.save();ctx.translate(Math.round(x),Math.round(y));
  const tex=n?prepareTexture(art.dark,h):null, z=h/202;
  ctx.save();ctx.globalAlpha=.47;ctx.transform((n?dir:1)*.97,-.055,-.57,.225,0,-h*.036);
  if(n){
    const w=h*tex.body.width/tex.body.height;
    ctx.drawImage(tex.shade,-w/2,-h,w,h);
  }else ctx.drawImage(shadowOf(row,index),-160*z,-261*z,320*z,272*z);
  ctx.restore();
  ctx.save();ctx.scale(1,.37);glow(0,-h*.05,h*.38,'#100902',.78);ctx.restore();
  if(!n)drawHex({x:0,y:0});
  if(n){
    const w=h*tex.body.width/tex.body.height;
    ctx.scale(dir,1);ctx.drawImage(tex.body,-w/2,-h+(reduced?0:Math.sin(now*1.85)*h*.005),w,h);
  }else drawSuit(ctx,row,index,0,h*.055,h);
  ctx.restore();
}
function positionFoe(){
  if(!state.combat)return;
  const el=$('#enemy'),f=state.combat.foe;
  el.hidden=f.hp===0&&inBattle();
  el.setAttribute('aria-label',f.hp?'Attack radscorpion':'Loot radscorpion');
  el.style.cursor=f.hp?'':'pointer';
  el.style.left=(f.x+facing()*duelOffset())+'px';el.style.top=f.y+'px';
  el.style.width=Math.max(84,armorSize*.69)+'px';
  el.style.height=Math.max(66,armorSize*(f.hp?.72:.37))+'px';
}
function scuttleCell(a,phase){
  const row=heading(Math.sign(a.to.x-a.from.x),Math.sign(a.to.y-a.from.y));
  const col=(phase+Math.min(3,Math.floor(4*a.t/a.span)))%8;
  return [col*320,row*256,320,256];
}
function scorpion(){
  const c=state.combat,f=c.foe,a=c.action,dir=player.x<f.x?-1:1,h=armorSize;
  const swing=a?.kind==='claw'||a?.kind==='sting';
  let i=reduced?0:[0,1,2,1][Math.floor(now*2)%4],x=f.x-dir*duelOffset(),y=f.y;
  if(a?.kind==='scuttle'&&art.scorpionWalk){
    const z=h/256;
    ctx.save();ctx.translate(x,y);
    ctx.save();ctx.scale(1,.30);glow(0,-h*.07,h*.44,'#140b03',.82);ctx.restore();
    if(gridOn)drawHex({x:0,y:0});
    ctx.drawImage(art.scorpionWalk,...scuttleCell(a,f.phase||0),-160*z,-216*z,320*z,256*z);
    ctx.restore();return;
  }
  let lift=0;
  if(!f.hp&&!c.active)i=11;
  else if(a?.kind==='fall')i=a.t<.11?8:a.t<.29?10:11;
  else if(a?.kind==='scuttle')i=Math.floor(now*17)%4;
  else if(swing){
    i=a.t<a.wind?5:a.t<a.wind+.14?(a.kind==='claw'?6:7):a.t<a.span-.1?4:0;
    const dive=a.t<a.wind?a.t/a.wind:Math.max(0,1-(a.t-a.wind)/.22);
    x+=dir*h*.14*dive;y+=(player.y-f.y)*dive*.57;
  }else if(a&&unarmed(a.kind)&&a.pending&&!a.pending.hit&&a.t<a.wind+.26){
    // On a miss, duck away under the boot instead of springing into it.
    const age=a.t-a.wind,u=Math.min(1,Math.abs(age)/(age<0?.145:.26));
    const evade=1-u*u*(3-2*u);
    i=evade>.48?9:1;
    if(!reduced)x-=dir*h*.145*evade;
  }else if(a?.kind==='kick'&&a.t>=a.wind-.19&&a.t<a.wind+.19){
    // The scorpion springs up into the arc. Its shadow remains on the floor.
    const age=a.t-a.wind,arc=Math.max(0,1-(age/.19)**2);
    const view=strikeView();
    i=age<-.125?4:age>.055&&a.result?.hit?(a.result.critical?8:9):5;
    lift=h*kickContacts[view][1]*arc;
    x+=dir*h*.038*arc;
    if(!reduced&&age>.025&&a.result?.hit)x-=dir*h*.078*Math.sin((age-.025)*Math.PI/.235);
    // The vertical projection between rows stays 40 px as suit size changes.
    // Meet the same point on the boot at all three display sizes.
    y+=((player.y-f.y)+Math.sign(f.y-player.y)*h*.144)*arc;
  }else if(a?.kind==='punch'&&a.t>=a.wind-.10&&a.t<a.wind+.105&&(!a.contact||a.result.hit)){
    i=5;x+=dir*h*.01;
    const dy=f.y-player.y,reach=dy>0?.106:dy<0?-.144:facing()===1?-.047:0;
    y+=(reach*h-dy)*Math.max(0,1-((a.t-a.wind)/.105)**2);
  }else if(a?.result?.hit&&a.t<a.wind+.26){
    i=a.result.critical?8:9;
    if(!reduced){
      const start=a.kind==='kick'?.025:.105;
      x-=dir*h*.078*Math.sin((a.t-a.wind-start)*Math.PI/(.26-start));
    }
  }
  const texture=art.creature[i],zoom=h*.79/315,w=texture.width*zoom,ht=texture.height*zoom;
  const {body,shade}=prepareTexture(texture,h);
  ctx.save();ctx.translate(x,y);
  ctx.save();ctx.scale(1,.35);glow(0,-10,h*.42,'#140b03',.88);ctx.restore();
  if(f.hp&&gridOn)drawHex({x:0,y:0});
  ctx.save();ctx.transform(dir,.015,-.53,.24,0,-7);ctx.globalAlpha=.5;
  ctx.drawImage(shade,-w*.5,-ht,w,ht);ctx.restore();
  if(lift)ctx.translate(0,-lift);
  if(f.hp&&tracked==='enemy'&&c.active){
    ctx.shadowColor='#ff1c0a';ctx.shadowBlur=3;
    ctx.scale(dir,1);
    for(const [dx,dy] of [[-2,0],[2,0],[0,-2],[0,2]]){
      ctx.shadowOffsetX=dx;ctx.shadowOffsetY=dy;
      ctx.drawImage(body,-w*.5,-ht+9,w,ht);
    }
  }else {ctx.scale(dir,1);ctx.drawImage(body,-w*.5,-ht+9,w,ht)}
  ctx.restore();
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
  if(gridOn)cells.forEach(cell=>drawHex(cell,'grid'));
  const active=c.active&&c.turn==='player'&&!c.action&&!player.moving;
  let path=route;
  if(!path.length&&active&&c.attackMode&&unarmed(handAction(state)))return;
  if(!path.length&&active&&tracked==='enemy')path=closePath(player.cell,f.cell)||[];
  else if(!path.length&&pointer&&(!c.active||active))path=(gridOn||active)?accessiblePath(player.cell,pointer):[pointer];
  if(!path.length)return;
  ctx.save();ctx.fillStyle=hexRed;ctx.strokeStyle=hexEdge;ctx.lineWidth=1.6;
  if(gridOn||active)for(const cell of path.slice(0,-1)){ctx.beginPath();ctx.arc(cell.x,cell.y,3.3,0,6.29);ctx.fill();ctx.stroke()}
  const end=path.at(-1),over=active&&path.length>c.ap;
  drawHex(end,route.length?'destination':'active');
  if(active){
    ctx.font='bold 24px CRT';ctx.textAlign='center';ctx.fillStyle=over?'#ff895c':'#dbffa9';ctx.lineWidth=4;
    ctx.strokeText(over?'×':path.length,end.x,end.y+8);ctx.fillText(over?'×':path.length,end.x,end.y+8);
  }
  ctx.restore();
}
