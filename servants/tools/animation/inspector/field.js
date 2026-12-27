'use strict';
// This script is loaded only by a local, explicitly selected review URL.
// It hands the existing lab a plate while stationary and leaves the route,
// inventory, combat action, appearance, save and sound objects alone.
(async function fieldReview(){
  if(location.protocol!=='file:'||new URLSearchParams(location.search).get('a01')!=='1')return;
  const bank=window.A01_BANK;
  const params=new URLSearchParams(location.hash.slice(1));
  const actor=bank.actors.find(item=>item.id===params.get('actor'));
  const clip=actor?.clips.find(c=>c.id===params.get('clip')&&c.live!==false);
  if(!clip)return;
  const six=bank.headings;
  const sources=new Map();
  for(const frame of clip.frames)for(const cell of frame)if(cell){
    for(const layer of [cell,cell[8],cell[10]])if(layer&&!sources.has(layer[0])){
      const im=new Image();im.src=layer[0];sources.set(layer[0],im);
    }
  }
  await Promise.all([...sources.values()].map(im=>im.decode()));
  for(let i=0;i<3000&&!ready;i++)await new Promise(ok=>setTimeout(ok,60));
  if(!ready||!window.GateMotionLab)return;
  // No gameplay callback receives a preview key.
  const sample=maleMotion.sample,stage=maleMotion.stage;
  const palette=document.createElement('div');
  palette.id='a01Field';
  palette.style.cssText='position:fixed;z-index:2147483600;top:12px;left:50%;transform:translateX(-50%);display:flex;align-items:center;justify-content:center;gap:7px;flex-wrap:wrap;background:#111c1af5;color:#ecefe5;font:13px/1.2 system-ui;border:1px solid #6a8177;border-radius:8px;padding:9px 12px;width:max-content;max-width:94vw;box-shadow:0 4px 22px #0006';
  palette.innerHTML='<b style="font:700 15px monospace;color:#f0b766">A01</b><span></span><button>‹</button><button>Pause</button><button>›</button><button>Turn</button><button>1×</button><output></output><button>Resume game</button>';
  palette.querySelector('span').textContent=actor.title+'  /  '+clip.group+' '+clip.title;
  const [prev,play,next,turn,speed,close]=palette.querySelectorAll('button');
  for(const button of [prev,play,next,turn,speed,close]){
    button.style.cssText='all:unset;box-sizing:border-box;padding:5px 10px;cursor:pointer;color:#bce6cb;background:#253834;border-radius:4px;font:bold 14px system-ui';
    button.tabIndex=0;
  }
  for(const evt of ['pointerdown','pointerup','click','mousedown','keydown','wheel']){
    palette.addEventListener(evt,e=>e.stopPropagation());
  }
  const msg=palette.querySelector('output');
  msg.style.cssText='font:12px monospace;color:#ecc586;min-width:82px;text-align:center';
  let key=Math.floor(Number(params.get('i'))||0),d=Math.floor(Number(params.get('d'))||0);
  const speeds=[.25,.5,1,2];
  let rate=speeds.includes(Number(params.get('s')))?Number(params.get('s')):1;
  let active=true,last=performance.now(),elapsed=0;
  key=Math.max(0,Math.min(clip.ms.length-1,key));d=((d%6)+6)%6;
  const update=()=>{
    play.textContent=active?'Pause':'Play';
    speed.textContent=rate+'×';
    msg.textContent=six[d]+'  '+(1+key)+'/'+clip.ms.length;
  };
  const advance=turns=>{d=(d+(clip.turn||0)*turns+6)%6};
  const step=i=>{
    active=false;elapsed=0;
    advance(Math.floor(i/clip.ms.length));key=(i+clip.ms.length)%clip.ms.length;
    update();
  };
  prev.onclick=()=>step(key-1);
  next.onclick=()=>step(key+1);
  play.onclick=()=>{
    if(!active&&clip.once&&key===clip.ms.length-1){key=0;elapsed=0}
    active=!active;last=performance.now();update();
  };
  turn.onclick=()=>{d=(d+1)%6;update()};
  speed.onclick=()=>{rate=speeds[(speeds.indexOf(rate)+1)%speeds.length];update()};
  close.onclick=()=>{
    maleMotion.sample=sample;maleMotion.stage=stage;
    sources.clear();palette.remove();
  };
  function blit(c,x,y,scale){
    if(!c)return;
    const [file,u,v,w,h,ox,oy,ppm,shadow,,ground]=c;
    const k=scale/ppm;
    blit(ground,x,y,scale);blit(shadow,x,y,scale);
    ctx.drawImage(sources.get(file),u,v,w,h,x-ox*k,y-oy*k,w*k,h*k);
  }
  maleMotion.sample=function(){
    const existing=sample();
    const blocked=player.moving||state.room||state.combat?.active||state.combat?.action||
        state.combat?.death||gate18||motion20||modal.open||existing;
    const time=performance.now(),dt=Math.max(0,Math.min(250,time-last));last=time;
    if(blocked){
      msg.textContent='Game active';
      return existing;
    }
    if(active){
      elapsed+=dt*rate;
      while(elapsed>=clip.ms[key]){
        if(clip.once&&key===clip.ms.length-1){active=false;elapsed=0;break}
        elapsed-=clip.ms[key];key=(key+1)%(clip.cycle||clip.ms.length);
        if(key===0)advance(1);
      }
    }
    update();
    return {a01:true,skin:actor.id,row:d,pose:clip.id};
  };
  maleMotion.stage=function(scene,x,y,h){
    if(!scene.a01)return stage(scene,x,y,h);
    blit(clip.frames[key][d],x,y,h*actor.ppm148/148);
  };
  if(modal.open&&!state.combat?.active)hide();
  update();
  document.body.appendChild(palette);
})().catch(e=>console.error('Field review could not load',e));
