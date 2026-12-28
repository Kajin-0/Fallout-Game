'use strict';
(()=>{
 const $=s=>document.getElementById(s),bank=window.galleryBank;
 const {actors,tracks,pages,directions}=bank;
 const panes=[...document.querySelectorAll('canvas')],load=new Map();
 const stepList=[...directions].map((d,i)=>{
  const b=document.createElement('button');b.textContent=d;b.onclick=()=>orient(i);$('directions').append(b);return b;
 });
 const first=bank.featured||[
  ['Rotary burst','Vault','minigun/Burst',1],['Suit & launcher','T51b','rocketLauncher/Launch',1],
  ['Waist carry','T51b','heavy/Walk',2],['Rear hit','Combat','body/RearImpact',1],
  ['Burst ending','Metal','body/Ripped',2],['Fragmentation','Jacket','body/Explode',5],
  ['Fitter','Peasant','free/Punch',1],['Quiet courtyard','Workwear','free/Survey',2],
  ['Road dog','Dog','free/Hit1',1],['Lateral roll','Radscorpion','body/Roll',4],
  ['Caravan recovery','Workwear','body/RiseChest',2],['Suit study','VaultFemale','minigun/Walk',3],
  ['Heavy study','T51b','body/Chopped',1],['Gecko study','Gecko','body/RiseChest',1],
  ['Withheld transfer','LongHair','free/Punch',2]
 ];
 const fields=['actor','scope','family','clip'];
 const opt=(name,id)=>new Option(name,id);
 let actor,entry,items,dir=1,rate=1,master,phase=0,nextTime=0,active=true,stamp=0,loading=true;
 let bounds=[],cols=[],cached='',drag=null,pan=[0,0],source='low',clock;
 const kx=t=>Math.max(0,Math.min(.99999999,t));
 const total=t=>t?.ms.reduce((a,b)=>a+b,0)||1;
 function exposure(t,u){
  if(!t)return -1;
  let n=kx(u)*total(t);
  for(let j=0;j<t.ms.length;j++)if((n-=t.ms[j])<0)return j;
  return t.ms.length-1;
 }
 function include(c){
  switch($('scope').value){
   case 'changed':return ['New','Revised'].includes(c.change);
   case 'game':return c.status==='playable';
   case 'yard':return c.yard;
   case 'study':return ['first-pass animation','requires significant correction'].includes(c.status);
   case 'weapons':return !['body','free','fx','sheet'].includes(c.id.split('/')[0]);
   case 'damage':return ['Deaths','Damage','Effect'].includes(c.group);
   case 'gap':return c.change==='Gap';
  }
  return true;
 }
 function orient(i){
  dir=i;
  stepList.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
  if(entry)prime(false);
 }
 function choose(focus='actor',key=null){
  actor=actors[$('actor').value];
  let list=Object.values(actor.clips).filter(include);
  if(focus!=='family'){
   const categories=[...new Set(list.map(c=>c.group))].sort();
   $('family').replaceChildren(opt('All families',''),...categories.map(v=>opt(v,v)));
  }
  if($('family').value)list=list.filter(c=>c.group===$('family').value);
  items=list.sort((a,b)=>{
   const rank=c=>c.change==='Gap'?6:c.group==='Legacy exits'?5:c.status==='playable'?c.change==='Retained'?2:1:4;
   return rank(a)-rank(b)||a.group.localeCompare(b.group)||a.id.localeCompare(b.id,undefined,{numeric:true});
  });
  $('clip').replaceChildren(...items.map(c=>opt(c.group+' · '+c.title,c.id)));
  if(!items.length)$('clip').append(opt('No matching entries',''));
  for(const k of ['prior','next','clip'])$(k).disabled=!items.length;
  if(key&&items.some(c=>c.id===key))$('clip').value=key;
  select();
 }
 function change(delta){
  if(!items.length)return;
  $('clip').selectedIndex=($('clip').selectedIndex+items.length+delta)%items.length;
  select();
 }
 function jump(name,key,d){
  if(!actors[name]?.clips[key])return;
  $('actor').value=name;$('scope').value='';
  dir=d;choose('actor',key);
 }
 function label(id,txt){$(id).textContent=txt}
 function select(){
  entry=actor.clips[$('clip').value];phase=0;pan=[0,0];
  $('source').disabled=!entry||entry.low==null||entry.high==null;
  $('source').value=entry?.[source]!=null?source:entry?.low!=null?'low':'high';
  stepList.forEach((b,j)=>b.setAttribute('aria-pressed',String(dir===j)));
  label('kind',entry?.status||'No matches');$('kind').className=entry?.status==='playable'?'live':'';
  label('origin',entry?entry.change+' · '+entry.origin:'Adjust filters');
  label('caption',entry?.note||'');
  label('location',entry?.refnote||'');
  label('description',entry?
    'Static sheet timing is inferred. '+(entry.a===entry.b&&entry.a!=null?'Both panes use the same retained track. ':'')+
    (entry.detail&&$('source').value==='high'?entry.detail:'Single-view strips are shown only in the inferred direction.'):'');
  prime(true);
 }
 function get(i){
  if(load.has(i))return load.get(i);
  const img=new Image();img.decoding='async';img.src=pages[i];
  const item={img,ready:img.decode().then(()=>img)};
  load.set(i,item);return item;
 }
 async function prime(reset){
  const version=++stamp;
  loading=true;cached='';label('error','');
  const ref=$('source').value;
  cols=[entry?.[ref],entry?.a,entry?.b].map(id=>tracks[id]||null);
  if(cols[0]?.counts){
   const sourceTrack=cols[0],n=sourceTrack.counts[dir];
   cols[0]={...sourceTrack,ms:sourceTrack.ms.slice(0,n)};
  }
  master=cols[2]||cols[1]||cols[0];clock=total(master);
  if(reset)phase=0;
  label('refTitle',cols[0]?(ref==='high'?'Remaster':'Original'):'Source');
  label('beforeTitle',bank.version?entry?.previous||bank.prior:entry?.origin==='A02 yard'?'A02 · Yard':entry?.origin==='A01 study'?'Earlier study':'A02');
  label('afterTitle',bank.version?entry?.current||bank.version:!cols[2]?'A03':entry.status==='playable'?'A03 · Game':entry.status==='ready for integration'?'A03 · Bank':'A03 · Study');
  const used=new Set();
  // One camera envelope for an entire action, including all directions.
  bounds=[.3,.3,.2,.2];
  for(const t of cols)if(t)for(const r of t.frames)for(const v of r)for(const c of v||[])if(c){
   const [,,,w,h,u,y,p]=c;
   bounds[0]=Math.max(bounds[0],u/p);
   bounds[1]=Math.max(bounds[1],(w-u)/p);
   bounds[2]=Math.max(bounds[2],y/p);
   bounds[3]=Math.max(bounds[3],(h-y)/p);
  }
  for(const t of cols)if(t)for(const row of t.frames)for(const cell of row[dir]||[])if(cell)used.add(cell[0]);
  for(const [i]of load)if(!used.has(i))load.delete(i);
  paint(true);
  try{await Promise.all([...used].map(i=>get(i).ready))}
  catch(err){if(stamp===version)label('error','Could not decode a plate. Extract the whole package before opening Start.html.')}
  if(stamp===version){
   loading=false;nextTime=performance.now();paint(true);
   document.body.dataset.ready=String(version);
  }
 }
 function drawPanel(i,frame,overlay){
  const c=panes[i],w=c.clientWidth,h=c.clientHeight;
  const ratio=Math.min(2,window.devicePixelRatio||1);
  if(c.width!==Math.round(w*ratio)||c.height!==Math.round(h*ratio)){
   c.width=Math.round(w*ratio);c.height=Math.round(h*ratio);
  }
  const g=c.getContext('2d',{alpha:false});g.setTransform(ratio,0,0,ratio,0,0);
  const [l,r,top,bottom]=bounds,fit=$('zoom').value==='fit';
  const ppm=fit?Math.min((w-18)/(l+r),(h-18)/(top+bottom)):actor.ppm*Number($('zoom').value);
  const ox=Math.round(w*.5+pan[0]+(fit?ppm*(l-r)*.5:0));
  const oy=Math.round(h*.5+pan[1]+(fit?ppm*(top-bottom)*.5:Math.min(.315*h,.78*ppm)));
  g.fillStyle='#434a40';g.fillRect(0,0,w,h);
  g.fillStyle='#40473d';g.fillRect(0,oy,w,h);
  g.fillStyle='#60685b';g.fillRect(0,oy,w,1);g.fillRect(ox,oy-4,1,10);
  g.fillStyle='#525a4c';
  for(let x=ox-Math.ceil(w/ppm)*ppm;x<w;x+=ppm)g.fillRect(Math.round(x),oy-2,1,6);
  function msg(text){
   g.textAlign='center';g.font='13px system-ui';g.fillStyle='#e0dfd0';g.fillText(text,w/2,h/2);
  }
  function plate(layer,smooth){
   if(!layer)return;
   const [idx,x,y,a,b,u,v,density,flip,spread]=layer;
   const img=load.get(idx)?.img;if(!img?.naturalWidth)return;
   const z=ppm/density;
   g.save();g.imageSmoothingEnabled=smooth;g.imageSmoothingQuality='high';
   g.translate(ox,oy);if(flip===-1)g.scale(-1,1);
   if(spread){
    g.beginPath();g.ellipse(0,0,a*.87*spread*z,b*.95*spread*z,0,0,2*Math.PI);g.clip();
   }
   g.drawImage(img,x,y,a,b,-u*z,-v*z,a*z,b*z);g.restore();
  }
  function stack(f,which){
   if(!f)return;
   const smooth=which!==0||$('source').value==='high';
   for(const j of [3,1,0,2])plate(f[j],smooth);
  }
  if(!entry)return msg('No matches');
  if(!cols[i])return msg(['No source pairing','No '+(bank.prior||'A02')+' counterpart','No corresponding take'][i]);
  if(!frame)return msg(i===0?(cols[0].frames.some(r=>r[5])?'View unavailable · check NW':'No matched source cell'):'No pose for this view');
  if(loading)return msg('Loading plates…');
  stack(frame,i);
  if(i===2&&overlay){
   g.save();g.globalAlpha=Number($('alpha').value)/100;
   stack(overlay,Number($('overlay').value));g.restore();
  }
 }
 function paint(force=false){
  const keys=cols.map(t=>exposure(t,phase)),mark=keys.join('.');
  $('seek').value=String(Math.round(phase*10000));
  label('elapsed',master?Math.floor(phase*clock)+' / '+Math.round(clock)+' ms':'—');
  if(!force&&cached===mark)return;
  cached=mark;
  const frames=cols.map((t,i)=>t?.frames[keys[i]]?.[dir]);
  for(let i=0;i<3;i++){
   const c=cols[i],j=keys[i];
   label('mark'+i,c?j+' / '+(c.ms.length-1):'');
   let msg=c?.events?.[j]||'';
   if(c&&i===0)msg=frames[i]?'Static evidence':'No observation';
   if(c&&i!==0&&!msg)msg=Math.round(c.ms[j])+' ms';
   if(!c&&i===2&&entry)msg=entry.status;
   label('cue'+i,String(msg));
   drawPanel(i,frames[i],$('overlay').value?frames[Number($('overlay').value)]:null);
  }
  document.body.dataset.frame=mark;
 }
 function run(on){active=on;label('play',on?'Pause':'Play');nextTime=performance.now()}
 function step(d){
  if(!master||loading)return;
  run(false);
  const n=master.ms.length,key=(exposure(master,phase)+n+d)%n;
  phase=(master.ms.slice(0,key).reduce((a,b)=>a+b,0)+.001)/clock;
  paint();
 }
 function tick(now){
  const dt=Math.max(0,now-nextTime);nextTime=now;
  if(master&&active&&!loading&&!document.hidden){
   phase+=dt*rate/clock;
   if(phase>=1){
    if($('loop').checked)phase%=1;
    else{phase=.999999;run(false)}
   }
   paint();
  }
  requestAnimationFrame(tick);
 }
 for(const name of fields)$(name).onchange=name==='clip'?select:()=>choose(name);
 $('prior').onclick=()=>change(-1);$('next').onclick=()=>change(1);
 $('play').onclick=()=>{if(!active&&phase>=.99999)phase=0;run(!active)};
 $('prevFrame').onclick=()=>step(-1);$('nextFrame').onclick=()=>step(1);
 $('seek').oninput=()=>{run(false);phase=kx(Number($('seek').value)/10000);paint()};
 $('speed').onchange=()=>{rate=Number($('speed').value)};
 $('source').onchange=()=>{source=$('source').value;prime(false)};
 $('overlay').onchange=()=>{$('alpha').disabled=!$('overlay').value;paint(true)};
 $('alpha').oninput=()=>paint(true);
 $('zoom').onchange=()=>{pan=[0,0];paint(true)};
 for(const c of panes){
  c.onpointerdown=e=>{drag=[e.clientX-pan[0],e.clientY-pan[1]];c.setPointerCapture(e.pointerId)};
  c.onpointermove=e=>{if(drag){pan=[e.clientX-drag[0],e.clientY-drag[1]];paint(true)}};
  c.onpointercancel=c.onpointerup=()=>{drag=null};
  c.ondblclick=()=>{pan=[0,0];paint(true)};
 }
 window.onresize=()=>paint(true);
 $('guide').onclick=()=>$('help').showModal();
 window.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.target.matches('select,input')||$('help').open)return;
  if(e.key==='ArrowLeft')step(-1);
  else if(e.key==='ArrowRight')step(1);
  else if(e.key===' ')$('play').click();
  else if(/^[1-6]$/.test(e.key))orient(Number(e.key)-1);
  else return;
  e.preventDefault();
 });
 const ordered=[...Object.keys(actors)].sort((a,b)=>Number(!!actors[a].only)-Number(!!actors[b].only));
 $('actor').replaceChildren(...ordered.map(k=>opt(actors[k].title,k)));
 for(const [text,a,k,d]of first)if(actors[a]?.clips[k]){
  const b=document.createElement('button');b.textContent=text;b.onclick=()=>jump(a,k,d);$('cards').append(b);
 }
 const q=new URLSearchParams(location.search);
 const chosen=actors[q.get('actor')]?.clips[q.get('action')];
 if(chosen)jump(q.get('actor'),q.get('action'),Math.max(0,directions.indexOf(q.get('facing'))));
 else if(actors.Vault?.clips['minigun/Burst'])jump('Vault','minigun/Burst',1);
 else choose();
 requestAnimationFrame(tick);
})();
