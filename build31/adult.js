// Immutable atlas metadata. Frame coordinates are measured from the ground pivot.
// Side view ~200 art pixels across vs 247.2 art pixels of standing actor height.
const adultFrames31=__FRAMES__;
const adultScale31=()=>armorSize*.94/(310*.8);
function adultRow31(f){
  if(!f.hp)return f.deathRow??=toward(player.x-f.x,player.y-f.y);
  return f.prone&&f.downRow31!=null?f.downRow31:toward(player.x-f.x,player.y-f.y);
}
function positionFoe(){
  if(!state.combat)return;
  const el=$('#enemy'),f=state.combat.foe;
  el.hidden=!!state.room||f.hp===0&&inBattle();
  el.setAttribute('aria-label',f.hp?'Attack radscorpion':'Loot radscorpion');
  el.style.cursor='';
  // Stable idle bounds, never a hit box following a whipping tail.
  const row=adultRow31(f),scale=adultScale31();
  const [,,w,h,px,py]=adultFrames31[!f.hp?'pool':f.prone?'back':'hit'][row][f.hp&&!f.prone?5:0];
  el.style.transform='none';
  el.style.left=(f.x+facing()*duelOffset()-px*scale-3)+'px';
  el.style.top=(f.y-py*scale-3)+'px';
  el.style.width=(w*scale+6)+'px';
  el.style.height=(h*scale+6)+'px';
}
function adultPose31(c){
  const f=c.foe,a=c.action,row=adultRow31(f),dir=facing(),h=armorSize;
  const clamp=n=>Math.max(0,Math.min(1,n));
  const x=f.x+dir*duelOffset(),y=f.y;
  const pose=(name,i,r=row,mirror=false,dx=0,dy=0)=>({
    name,i,row,frame:adultFrames31[name][r][i],mirror,x:x+dx,y:y+dy
  });
  const idle=()=>pose('hit',5);
  const back=()=>pose('back',0);
  // The strip looks NW. Reflect for NE, retain authored aspect in every other view.
  const rear=row===0||row===5;
  function drop(n){
    if(n>=8)return back();
    if(rear)return pose('fall',n,0,row===0);
    return pose('hit',[3,2,1,0,0,1,2,2][n]);
  }
  if(!f.hp){
    const time=!c.active?1:a?.kind==='fall'?(a.offset||0)+a.t:(f.fallT??1);
    const p=time<.40&&!f.downAtDeath31?drop(Math.floor(time*20)):time<.46?back():pose('pool',0);
    // Same death clock through strike recovery and the dedicated fall action.
    p.x=f.x+(x-f.x)*(1-clamp(time/.32));
    if(time>=.46&&time<.74){
      const stage=Math.min(3,Math.floor((time-.46)/.07));
      if(rear)Object.assign(p,{frame:adultFrames31.bleed[0][stage],name:'bleed',i:stage,mirror:row===0});
      else p.spread=[.36,.62,.84,1][stage];
    }
    return p;
  }
  if(f.prone){
    if(a?.kind==='stand')return drop(Math.min(8,Math.floor(9*(1-clamp(a.t/a.span)))));
    if(a?.down31)return drop(Math.floor(Math.max(0,a.t-a.wind)*25));
    return back();
  }
  if(!a)return idle();
  if(a.kind==='scuttle'){
    const r=heading(Math.sign(a.to.x-a.from.x),Math.sign(a.to.y-a.from.y));
    return pose('walk',((f.phase||0)+Math.min(3,Math.floor(4*a.t/a.span)))%8,r);
  }
  const age=a.t-a.wind;
  if(a.kind==='sting'||a.kind==='claw'){
    const u=clamp(a.t/a.wind),v=clamp(age/(a.span-a.wind));
    // Frame 3 is the forward snap. Contact and audio use the same action clock.
    const sting=a.kind==='sting';
    const i=age<0?Math.min(2,Math.floor(u*3)):age<.075?3:Math.min(10,4+Math.floor((age-.075)*7/(a.span-a.wind-.075)));
    const drive=reduced?0:age<0?u*u:Math.max(0,1-v*1.65)**2;
    const step=sting?0:age<0?Math.floor(3*u):Math.max(0,4-Math.floor(v*7));
    return pose(sting?'strike':'dodge',sting?i:step,row,false,
                -dir*h*(sting?.24:.26)*drive,(player.y-f.y)*drive*.68);
  }
  if(!unarmed(a.kind)&&a.kind!=='pistol')return idle();
  const outcome=a.result||a.pending;
  if(!outcome)return idle();
  if(!outcome.hit){
    if(outcome.fumble||age<-.145||age>=.285)return idle();
    const i=age<0?Math.floor(clamp(1+age/.145)*4):4-Math.floor(age/.057);
    const duck=Math.max(0,Math.min(4,i));
    return pose('dodge',duck,row,false,reduced?0:dir*h*.025*duck,0);
  }
  if(age<0||!a.contact)return idle();
  return pose('hit',Math.min(5,Math.floor(age/.061)));
}
// Tip on the actual contact cell, relative to each registered ground pivot.
function stingPoint31(c){
  const p=adultPose31(c),z=adultScale31();
  const [x,y]=[[62,-92],[91,-56],[12,-48],[-11,-49],[-96,-52],[-62,-76]][p.row];
  return [p.x+z*x,p.y+z*y];
}
function adultPortrait31(g,f){
  const [sx,sy,w,h]=adultFrames31.pool[adultRow31(f)][0];
  const scale=Math.min(220/w,200/h);
  g.drawImage(art.rad,sx,sy,w,h,120-w*scale/2,184-h*scale/2,w*scale,h*scale);
}
function scorpion(){
  const c=state.combat,f=c.foe,p=adultPose31(c),z=adultScale31();
  const [sx,sy,w,h,px,py]=p.frame;
  ctx.save();ctx.translate(p.x,p.y);
  ctx.save();ctx.scale(1,.32);glow(0,-8,armorSize*.37,'#140b03',.78);ctx.restore();
  if(f.hp&&gridOn)drawHex({x:0,y:0});
  ctx.scale(p.mirror?-z:z,z);
  // Cache one shadow per source cell. No duplicate sprites or independent timers.
  if(!radShadows.has(p.frame)){
    const shade=document.createElement('canvas');shade.width=w;shade.height=h;
    const g=shade.getContext('2d');
    g.drawImage(art.rad,sx,sy,w,h,0,0,w,h);
    g.globalCompositeOperation='source-in';g.fillStyle='#140b03';g.fillRect(0,0,w,h);
    radShadows.set(p.frame,shade);
  }
  ctx.save();ctx.transform(1,.015,p.mirror?.53:-.53,.24,0,-4);ctx.globalAlpha=.46;
  ctx.drawImage(radShadows.get(p.frame),-px,-py);ctx.restore();
  const draw=()=>ctx.drawImage(art.rad,sx,sy,w,h,-px,-py,w,h);
  if(p.spread&&p.spread<1){
    // The moving blood strip has only one angle. Reveal the appropriate
    // directional pool under the stationary shell in its other four views.
    const [u,v,bw,bh,bx,by]=adultFrames31.back[p.row][0];
    ctx.drawImage(art.rad,u,v,bw,bh,-bx,-by,bw,bh);
    ctx.beginPath();ctx.ellipse(0,0,w*.87*p.spread,h*.95*p.spread,0,0,2*Math.PI);ctx.clip();
  }
  if(f.hp&&tracked==='enemy'&&c.active){
    ctx.shadowColor='#ff1c0a';ctx.shadowBlur=3;
    for(const [dx,dy] of [[-2,0],[2,0],[0,-2],[0,2]]){
      ctx.shadowOffsetX=dx;ctx.shadowOffsetY=dy;draw();
    }
  }else draw();
  ctx.restore();
}
