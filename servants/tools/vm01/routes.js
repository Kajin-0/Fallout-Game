// Presentation only. This review module is inserted in the private stage.
// Do not replace inventory IDs, CE modes, ammunition or the action clock.
function reviewMotion(bank) {
  const pages=[];
  const routes=Object.freeze({
    needlerPistol:'pistol',gaussPistol:'pistol',
    pistol14mm:'smg10',greaseGun:'smg10',hkG11:'smg10',hkP90c:'smg10',
    tommyGun:'huntingRifle',pancorJackhammer:'huntingRifle',
    sniperRifle:'huntingRifle',gaussRifle:'huntingRifle',
    laserRifleExt:'heavy',plasmaRifle:'heavy',pulseRifle:'heavy',
    gatlingLaser:'minigun',crowbar:'stick',megaPowerFist:'free',ripper:'knife'
  });
  const active=skin=>!state.appearance&&Object.hasOwn(bank.actors,skin);
  const at=(clip,i)=>'vm/'+clip+':'+i;
  const key=(n,f)=>Math.min(n-1,Math.max(0,Math.floor(f*n+1e-7)));
  const body=(clip,t)=>at(clip,key(bank.actors[playerSkin()][clip].length,t));
  const slots={'Idle':0,'Walk':1,'Punch':109,'Kick':119,'Hit1':200,'Hit2':206,'Dodge':212,'Pickup':400,'Use':409};
  const cycle=['Idle','Walk','Punch','Kick','Hit1','Hit2','Dodge','Pickup','Use'];
  async function load(){
    // Finish all six headings before enabling input. No mid-attack bank change.
    for(let i=0;i<bank.files.length;i+=3){
      await Promise.all(bank.files.slice(i,i+3).map(async([src,w,h],j)=>{
        const img=await loadImage('VM01 '+(i+j),src,90000);
        if(img.naturalWidth!==w||img.naturalHeight!==h)throw Error('VM01 dimensions '+src);
        pages[i+j]=img;
      }));
    }
  }
  function cell(skin,pose,row) {
    const clips=bank.actors[skin];
    if(!clips)return;
    if(typeof pose==='number'){
      if(skin==='Vault')return;
      for(const name of cycle){
        const seq=clips['free/'+name],i=pose-slots[name];
        if(seq?.[i])return seq[i][row];
      }
      return;
    }
    if(typeof pose!=='string')return;
    const [clip,i]=pose.replace(/^(vm\/|@)/,'').split(':');
    if(!pose.startsWith('vm/')&&(skin==='Vault'||!(/^(free|body)\//.test(clip))))return;
    return clips[clip]?.[i]?.[row];
  }
  function blit(g,r,x,y,h){
    const [page,u,v,w,b,ox,oy,ppm]=r;
    const s=h*170/310/ppm;
    combatPages.blit(g,pages[page],u,v,w,b,x-ox*s,y-oy*s,w*s,b*s);
  }
  function gear(id,out,t){
    const f=routes[id];
    if(!f)return null;
    if(f==='free')return 0;
    return body(f+'/'+(out?'Unequip':f==='huntingRifle'?'Draw':'Equip'),t);
  }
  function melee(f,a) {
    // No extra attack command. The existing precise Ripper strike retains
    // the aimed thrust. The ordinary strike uses the primary swing.
    const thrust=f==='knife'&&a.mode.aimed;
    const name=f+(thrust?'/Thrust':'/Slash');
    const hit=thrust?4:f==='stick'?7:5;
    const count=bank.actors[playerSkin()][name].length;
    if(a.t<a.wind)return at(name,key(hit,a.t/a.wind));
    return at(name,hit+key(count-hit,(a.t-a.wind)/(a.span-a.wind)));
  }
  function shot(f,a){
    if(f==='pistol'){
      const s=a.high?shot26.high:shot26.low;
      let i=0;
      while(i+1<s.ms.length&&s.ms[i+1]<=a.t*1000+1e-6)i++;
      return at('pistol/'+(a.high?'High':'Low'),i);
    }
    const big=f==='heavy'||f==='minigun',sm=f==='smg10',h=a.high&&!big?'High':'';
    const up=f+'/Raise'+h;
    if(a.t<a.wind)return body(up,a.t/a.wind);
    const t=a.t-a.wind,remaining=a.span-a.wind;
    const recover=big?.18:.19,span=remaining-recover;
    if(t>=span){
      const u=(t-span)/recover;
      return h?body(up,1-u):body(f+'/Lower',u);
    }
    if(big){
      if(f==='heavy')return body('heavy/Single',t/span);
      const count=Math.min(12,2*a.mode.shots);
      return at('minigun/Burst',key(count,t/span));
    }
    const groups=a.mode.burst?Math.min(3,a.mode.shots):1;
    if(sm&&!a.mode.burst){
      const name='smg10/Snap'+h;
      const n=bank.actors[playerSkin()][name].length;
      return at(name,1+key(n-1,t/span));
    }
    // The fired rounds use the existing 130 ms audio grouping on these
    // aliases. Grouped visuals fit within the unchanged combat window.
    const fire=f+'/Fire'+h;
    if(t<.13*groups){
      const j=Math.min(groups-1,Math.floor((t+1e-7)/.13));
      return at(fire,(sm?1:0)+2*j+Number(t-.13*j>=.065));
    }
    return at(fire,6+key(sm?3:2,(t-.13*groups)/(span-.13*groups)));
  }
  function select(p,c,plain,g,m){
    const skin=playerSkin();
    if(!active(skin)||c.death||c.turn==='down'||c.action?.kind==='down')return null;
    if(g?.gear){
      const out=g.elapsed<g.out;
      return gear(out?g.was:g.next,out,(g.elapsed-(out?0:g.out))/480);
    }
    if(m){
      if(!m.lead||!routes[m.weapon])return null;
      const t=m.clock-m.step,tail=t-m.lead-m.frames/11;
      if(t<0)return bodyForStep(m);
      if(t<m.lead)return gear(m.weapon,true,t/m.lead);
      return tail>=0?gear(m.weapon,false,tail/m.lead):null;
    }
    const a=c.action,id=a?.mode?.weapon||maleMotion.held(),f=routes[id];
    if(!f)return null;
    if(f==='free')return plain;
    if(a?.kind==='punch'&&a.mode?.thrust)return melee(f,a);
    if(a?.kind==='pistol')return shot(f,a);
    if(p.moving)return body(f+'/Walk',p.phase%1);
    if(a?.reaction){
      const age=a.t-(a.rocketAt??a.wind);
      if(a.reaction==='dodge'&&age>=-.125)return body(f+'/Dodge',(age+.125)/.5);
      if(age>=0&&a.reaction!=='dodge'){
        const clip=f+'/React';
        if(bank.actors[skin][clip])return at(clip,(a.reaction==='hit2'?6:0)+key(6,age/.4));
        if(f==='stick')return body('stick/Dodge',age/.4);
      }
    }
    const age=reduced||a||c.active?-1:window.fieldFidgets?.age(p)??-1;
    const idle=f+'/Idle';
    if(age>=0&&bank.clocks[idle]){
      let ms=age*1000;
      for(const [i,[dt]] of bank.clocks[idle].entries()){
        if(ms<dt)return at(idle,i);
        ms-=dt;
      }
    }
    return at(idle,0);
  }
  // Retain the optional registered rotary take when it exists. If the
  // registered selector returns null during startup, use the preloaded
  // class plates with the original cluster beat and lower duration.
  function rotaryFallback(p,c,plain,g,m){
    if(!active(playerSkin())||c.death||c.turn==='down'||c.action?.kind==='down')return null;
    const rotary='vindicatorMinigun', f='minigun';
    if(g?.gear){
      const out=g.elapsed<g.out;
      if((out?g.was:g.next)!==rotary)return null;
      return body(f+(out?'/Unequip':'/Equip'),(g.elapsed-(out?0:g.out))/480);
    }
    if(m){
      if(!m.lead||m.weapon!==rotary)return null;
      const t=m.clock-m.step,tail=t-m.lead-m.frames/11;
      if(t<0)return body(f+'/Walk',m.clock/m.step);
      if(t<m.lead)return body(f+'/Unequip',t/m.lead);
      return tail>=0?body(f+'/Equip',tail/m.lead):null;
    }
    const a=c.action;
    if((a?.mode?.weapon||maleMotion.held())!==rotary)return null;
    if(a?.kind==='pistol'&&!a.motion){
      if(a.t<a.wind)return body(f+'/Raise',a.t/a.wind);
      const count=2*Math.min(6,a.mode.shots);
      if(!count)return null;
      const age=a.t-a.wind+1e-7,span=a.span-a.wind;
      const beat=Math.min(.04,(span-.10)/count);
      if(beat<=0)return null;
      if(age<count*beat)return at(f+'/Burst',Math.floor(age/beat));
      return body(f+'/Lower',(age-count*beat)/(span-count*beat));
    }
    if(p.moving)return p.running?null:body(f+'/Walk',p.phase%1);
    return plain?null:at(f+'/Idle',0);
  }
  function bodyForStep(m){
    const f=routes[m.weapon];
    if(f==='free')return 1;
    return body(f+'/Walk',m.clock/Math.max(.001,m.step));
  }
  function point(a,row,origin){
    const f=routes[a.mode.weapon],skin=playerSkin();
    if(!f||!active(skin)||a.kind!=='pistol')return;
    const r=cell(skin,shot(f,{...a,t:a.wind}),row);
    const pt=r?.[8];
    if(!pt)return;
    const s=armorSize*.94*170/310;
    return [origin[0]+pt[0]*s,origin[1]+pt[1]*s];
  }
  function light(g,r,h,a){
    if(!r[9]||!a?.contact||a.kind!=='pistol'||a.result?.fumble||a.mode?.energy)return;
    g.save();
    if(reduced)g.globalAlpha*=.28;
    blit(g,r[9],0,0,h);
    g.restore();
  }
  return Object.freeze({load,cell,blit,select,point,light,routes,pages,rotaryFallback});
}
