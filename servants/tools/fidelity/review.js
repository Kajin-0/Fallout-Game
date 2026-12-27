'use strict';
// Offline review only. The game never loads these scripts or resources.
(()=>{
 const el=id=>document.getElementById(id),many=selector=>[...document.querySelectorAll(selector)];
 const B=window.reviewBook,F=window.reviewFilm;
 const button=(label,click)=>{
  const node=document.createElement('button');node.textContent=label;node.onclick=click;return node;
 };
 const say=(id,text)=>{el(id).textContent=text};
 const press=(node,flag)=>node.setAttribute('aria-pressed',String(flag));
 const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
 const opts=(target,rows,name)=>{
  target.replaceChildren(...rows.map(([val,key])=>new Option(key,val)));
  if(rows.some(t=>t[0]===name))target.value=name;
 };
 const stamp=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
 let tab='film',cut=-1,loopShot=false;
 const reel=el('reel');
 const sceneList=F.items.map((item,i)=>{
  const node=button('',()=>jump(i));
  const t=document.createElement('time'),what=document.createElement('span'),title=document.createElement('b');
  t.textContent=stamp(item.first/F.hz);title.textContent=item.subject;what.textContent=item.actor;
  node.append(t,title,what);el('chapters').append(node);
  return node;
 });
 function section(which){
  if(tab===which)return;
  if(tab==='film')reel.pause();
  tab=which;
  for(const id of ['player','cases','film'])el(id).hidden=id!==tab;
  for(const b of many('[data-tab]'))b.setAttribute('aria-current',b.dataset.tab===tab?'page':'false');
  if(tab==='player')activate();
  if(tab==='cases')buildNotes();
  window.scrollTo({top:0});
 }
 for(const b of many('[data-tab]'))b.onclick=()=>section(b.dataset.tab);
 function showShot(i){
  if(cut===i)return;
  cut=i;
  const s=F.items[i];
  sceneList.forEach((node,k)=>node.setAttribute('aria-current',String(i===k)));
  const list=el('chapters'),n=sceneList[i];
  if(!list.matches(':hover')){
   const pos=n.offsetTop-list.firstElementChild.offsetTop;
   if(pos<list.scrollTop||pos+n.offsetHeight>list.scrollTop+list.clientHeight)
    list.scrollTop=Math.max(0,pos-list.clientHeight*.35);
  }
  say('cutKind',String(i+1).padStart(2,'0')+' / '+F.items.length+'   ·   '+s.category+'   ·   '+s.actor);
  say('cutName',s.action);
  say('cutStep',s.step);say('cutWhy',s.why);
  el('cutJump').hidden=!B.actions[s.code]?.views[s.skin];
  el('cutJump').onclick=()=>openActor(s);
 }
 function syncShot(){
  if(tab!=='film')return;
  let k=Math.min(F.frames-1,Math.floor(reel.currentTime*F.hz+.0001));
  const s=F.items[cut];
  if(loopShot&&s&&!reel.paused&&k>=s.first+s.frames){
   reel.currentTime=s.first/F.hz;k=s.first;
  }
  const index=F.items.findLastIndex(value=>value.first<=k);
  if(index>=0)showShot(index);
  say('reelTime',stamp(reel.currentTime)+' / '+stamp(F.frames/F.hz)+'   ·   '+String(k+1));
 }
 function jump(i){
  section('film');
  showShot(i);reel.currentTime=(F.items[i].first+.01)/F.hz;
  reel.play().catch(()=>say('playFilm','Play film'));
 }
 const toggleFilm=()=>reel.paused?reel.play().catch(()=>say('playFilm','Open MP4')):reel.pause();
 const stepFilm=step=>{
  reel.pause();
  const at=clamp(Math.floor(reel.currentTime*F.hz+.001)+step,0,F.frames-1);
  reel.currentTime=(at+.01)/F.hz;syncShot();
 };
 el('loopFilm').onclick=()=>press(el('loopFilm'),loopShot=!loopShot);
 el('playAll').onclick=()=>{press(el('loopFilm'),loopShot=false);reel.playbackRate=1;jump(0)};
 el('playFilm').onclick=toggleFilm;
 el('lastFilm').onclick=()=>stepFilm(-1);el('nextFilm').onclick=()=>stepFilm(1);
 el('rateFilm').onclick=()=>{reel.playbackRate=reel.playbackRate===1?.25:1};
 reel.onratechange=()=>say('rateFilm',reel.playbackRate+'× speed');
 reel.onplay=()=>say('playFilm','Pause');reel.onpause=()=>say('playFilm','Play film');
 reel.onseeked=syncShot;
 reel.addEventListener('ended',()=>{if(loopShot&&cut===F.items.length-1)jump(cut)});
 say('total',F.items.length+' shots · '+(F.frames/F.hz).toFixed(2)+' s');
 syncShot();

 let skin=Object.keys(B.actors)[0],code=Object.keys(B.actions)[0],row=1;
 let time=0,rate=1,zoom=1,all=false,high=false,playing=true,repeating=true,shade=true;
 let panX=0,panY=0,ready=false,generation=0,previous=performance.now();
 let entry,view,times=[],drawn='';
 const store=new Map(),pane=el('show'),track=el('keys');
 const splitKey=k=>k.split('-')[0];
 const dataReady=()=>entry&&view;
 const image=k=>{
  if(!store.has(k)){
   const source=new Image();
   source.src=B.images[k];
   store.set(k,{source,promise:source.decode()});
  }
  return store.get(k);
 };
 function errors(e){
  el('busy').hidden=false;
  say('busy','Missing local data. Extract all folders and reopen Start.html.');
  console.error(e);
 }
 function choose(){
  const choices=Object.entries(B.actions).filter(([,a])=>a.views[skin]);
  if(!choices.some(([name])=>name===code))code=choices[0][0];
  const items=new Map(choices.map(([k,v])=>[splitKey(k),v.item]));
  opts(el('who'),Object.entries(B.actors).filter(([key])=>Object.values(B.actions).some(a=>a.views[key])),skin);
  opts(el('arm'),[...items],splitKey(code));
  opts(el('verb'),choices.filter(([k])=>splitKey(k)===splitKey(code)).map(([k,v])=>[k,v.action]),code);
 }
 function openActor(opt){
  skin=opt.skin;code=opt.code;row=opt.row??1;
  time=0;panX=panY=0;zoom=opt.zoom||1;all=!!opt.six;
  high=false;playing=!opt.freeze;rate=1;repeating=true;
  el('overlay').value='off';el('opacity').disabled=true;
  choose();
  if(tab!=='player'){tab==='film'&&reel.pause();section('player')}
  else activate();
  if(opt.freeze){
   time=clamp(opt.mark??view.events[0]?.[0]??view.span*.5,0,view.span);
   draw(true);
  }
 }
 function selectedPages(rows){
  const out=new Set();
  for(const x of rows){
   for(const r of [...x.before,...x.after])for(const value of [r[2],shade?r[3]:null]){
    if(value!=null)out.add(B.regions[value][0]);
   }
   for(const r of x.source){
    const value=r[high?4:3];
    if(value!=null)out.add(B.regions[value][0]);
   }
  }
  return out;
 }
 function controls(){
  for(const b of many('[data-dir]'))press(b,Number(b.dataset.dir)===row);
  for(const b of many('[data-zoom]'))press(b,Number(b.dataset.zoom)===zoom);
  for(const b of many('[data-speed]'))press(b,Number(b.dataset.speed)===rate);
  for(const [id,flag] of Object.entries({repeat:repeating,low:!high,high,allRows:all,shades:shade}))press(el(id),flag);
  say('play',playing?'Pause':'Play');
  pane.classList.toggle('many',all);
 }
 function activate(){
  choose();
  const generationId=++generation;
  ready=false;drawn='';
  entry=B.actions[code];view=entry.views[skin][row];
  time=clamp(time,0,view.span);
  const hasHigh=view.source.some(t=>t[4]!=null);
  el('high').disabled=!hasHigh;
  if(!hasHigh)high=false;
  controls();
  say('sourceName',high?'Remaster':'Original');
  const observed=view.observed==null?'':view.observed===row?
   ' Sampled in this direction.':' Alternate view of the '+B.direction[view.observed]+' duel.';
  say('instructions',entry.details+observed);
  const status=view.change?'Changed actor frames':view.timing?'Same frames, differing sample ticks':'Same actor frames';
  say('status',status+' · '+view.hz+' Hz samples · '+view.before.length+' / '+view.after.length+' keys');
  say('guide',entry.source);
  const gaps=high&&view.source.some(t=>t[4]==null);
  const padding=entry.blocks.includes(94)?' The flame strip uses a fixed offset per facing. Its lit key shifts inside the original cell.':'';
  say('sourceWarning','Vault 13 class reference. Timing inferred. '+(gaps?'No remaster for some blocks.':!hasHigh?'No matched remaster.':'')+padding);
  times=Array.from(new Set([0,...[...view.before,...view.after,...view.source,...view.events].map(x=>x[0])])).sort((a,b)=>a-b);
  el('events').replaceChildren(...view.events.map(([ms,label])=>button(label+' '+Math.round(ms)+' ms',()=>seek(ms))));
  const wanted=selectedPages(all?entry.views[skin]:[view]);
  for(const id of store.keys())if(store.size>12&&!wanted.has(id))store.delete(id);
  el('busy').hidden=false;
  Promise.all([...wanted].map(k=>image(k).promise)).then(()=>{
   if(generation!==generationId)return;
   ready=true;el('busy').hidden=true;previous=performance.now();
   draw(true);
  }).catch(errors);
 }
 function onFrame(bank,at){
  const n=bank.findLastIndex(r=>r[0]<=at+.00001);
  return n>=0?bank[n]:null;
 }
 function sample(g,index,x,y,scale,pixels=false){
  if(index==null)return;
  const [page,sx,sy,w,h,ox,oy,ppm]=B.regions[index],factor=scale/ppm;
  g.imageSmoothingEnabled=!pixels;g.imageSmoothingQuality='high';
  g.drawImage(image(page).source,sx,sy,w,h,x-ox*factor,y-oy*factor,w*factor,h*factor);
 }
 function blank(g,w,h,str){
  g.fillStyle='#adbbb0';g.font='13px monospace';g.textAlign='center';g.fillText(str,w/2,h/2);
 }
 const layer=(g,side,record,ox,oy,ppm)=>{
  if(side==='source')return sample(g,record?.[high?4:3],ox,oy,ppm,!high);
  if(shade)sample(g,record?.[3],ox,oy,ppm);
  sample(g,record?.[2],ox,oy,ppm);
 };
 function drawRow(g,dir,w,h,at,focus){
  const rec=entry.views[skin][dir];
  const keys={source:onFrame(rec.source,at),before:onFrame(rec.before,at),after:onFrame(rec.after,at)};
  const z=zoom*(all?Math.min(1,(h-16)/166):1),ppm=139.12*(170/310)*z;
  const ox=w/2+panX,oy=h*.5+61*z+panY;
  for(const [i,side] of ['source','before','after'].entries()){
   g.save();g.translate(i*w,0);g.beginPath();g.rect(0,0,w,h);g.clip();
   g.fillStyle='#26322e';g.fillRect(0,0,w,h);
   g.fillStyle='#303f39';g.fillRect(0,oy,w,h);
   g.fillStyle='#58665c';g.fillRect(0,Math.round(oy),w,1);
   g.fillRect(Math.round(ox),Math.round(oy)-6,1,13);
   g.fillStyle='#18241f';g.fillRect(0,0,1,h);g.fillRect(0,h-1,w,1);
   const t=keys[side];
   if(!t)blank(g,w,h,'Outside source action');
   else if(side==='source'&&t[high?4:3]==null)blank(g,w,h,high?'No remastered cell':'No matched cell');
   else layer(g,side,t,ox,oy,ppm);
   if(side==='after'&&el('overlay').value!=='off'){
    const other=el('overlay').value;g.globalAlpha=Number(el('opacity').value)/100;
    layer(g,other,keys[other],ox,oy,ppm);g.globalAlpha=1;
   }
   g.fillStyle=focus?'#f6c77a':'#b5c1b6';g.font='bold 13px monospace';
   g.fillText(B.direction[dir],12,21);
   g.restore();
   if(focus)say(side+'Frame',side==='source'?(t?'#'+t[1]+' · '+(t[2]+1):'—'):(t?String(t[1]):'—'));
  }
 }
 function context(c){
  const w=c.clientWidth,h=c.clientHeight,ratio=Math.min(2,window.devicePixelRatio||1);
  if(!w||!h)return null;
  if(c.width!==Math.round(w*ratio)||c.height!==Math.round(h*ratio)){
   c.width=Math.round(w*ratio);c.height=Math.round(h*ratio);
  }
  const g=c.getContext('2d');
  g.setTransform(c.width/w,0,0,c.height/h,0,0);
  return {g,w,h};
 }
 function guide(){
  const area=context(track);if(!area)return;
  const {g,w,h}=area;
  g.clearRect(0,0,w,h);
  const x=ms=>8+(w-16)*ms/view.span;
  for(const [i,part] of [view.source,view.before,view.after].entries()){
   for(const [j,r] of part.entries()){
    const end=part[j+1]?.[0]??view.span;
    g.fillStyle=['#647368','#76a394','#c99854'][i];
    g.fillRect(x(r[0]),i*11+2,Math.max(1,x(end)-x(r[0])-2),8);
   }
  }
  g.fillStyle='#ffd286';for(const [ms] of view.events)g.fillRect(x(ms)-1,0,2,h);
  g.fillStyle='#fffaf0';g.fillRect(x(time)-1,0,2,h);
 }
 function draw(force=false){
  if(!ready||tab!=='player'||!dataReady())return;
  const mark=times.findLastIndex(k=>k<=time+.00001);
  const q=String(all?Math.floor(time*120/1000):mark);
  if(force||drawn!==q){
   const area=context(pane);if(!area)return;
   const {g,w,h}=area;
   drawn=q;
   if(all){
    for(let i=0;i<6;i++){
     g.save();g.translate(0,i*h/6);drawRow(g,i,w/3,h/6,time,i===row);g.restore();
    }
   }else drawRow(g,row,w/3,h,time,true);
  }
  guide();el('scrub').value=Math.round(time*1000/view.span);
  say('clock',Math.round(time)+' / '+Math.round(view.span)+' ms');
  say('phase',Math.round(time*100/view.span)+'%');
 }
 function seek(ms){time=clamp(ms,0,view.span);playing=false;controls();draw(true)}
 function step(sign){
  const next=sign>0?times.find(t=>t>time+.001):times.findLast(t=>t<time-.001);
  seek(next??(sign>0?0:times.at(-1)));
 }
 function toggle(){
  playing=!playing;if(playing&&time>=view.span)time=0;controls();previous=performance.now();
 }
 function loop(now){
  if(tab==='film'&&!reel.paused)syncShot();
  if(tab==='player'&&ready&&playing&&!document.hidden){
   time+=(now-previous)*rate;
   if(time>=view.span){
    if(repeating)time%=view.span;
    else{time=view.span;playing=false;controls()}
   }
   draw();
  }
  previous=now;requestAnimationFrame(loop);
 }
 function change(){time=panX=panY=0;activate()}
 el('who').onchange=e=>{skin=e.target.value;change()};
 el('arm').onchange=e=>{
  const item=e.target.value,match=item+'-'+code.split('-')[1];
  code=B.actions[match]?.views[skin]?match:Object.keys(B.actions).find(k=>splitKey(k)===item&&B.actions[k].views[skin]);
  change();
 };
 el('verb').onchange=e=>{code=e.target.value;change()};
 B.direction.forEach((label,i)=>{
  const b=button(label,()=>{row=i;activate()});
  b.dataset.dir=i;el('directions').append(b);
 });
 el('low').onclick=()=>{high=false;activate()};
 el('high').onclick=()=>{high=true;activate()};
 el('allRows').onclick=()=>{all=!all;panX=panY=0;activate()};
 el('shades').onclick=()=>{shade=!shade;activate()};
 el('play').onclick=toggle;el('prev').onclick=()=>step(-1);el('next').onclick=()=>step(1);
 el('repeat').onclick=()=>{repeating=!repeating;controls()};
 el('scrub').oninput=e=>seek(view.span*e.target.value/1000);
 el('reset').onclick=()=>{panX=panY=0;draw(true)};
 el('overlay').onchange=e=>{el('opacity').disabled=e.target.value==='off';draw(true)};
 el('opacity').oninput=()=>draw(true);
 for(const btn of many('[data-speed]'))btn.onclick=()=>{rate=Number(btn.dataset.speed);controls()};
 for(const btn of many('[data-zoom]'))btn.onclick=()=>{zoom=Number(btn.dataset.zoom);panX=panY=0;controls();draw(true)};
 let grab;
 pane.onpointerdown=e=>{pane.setPointerCapture(e.pointerId);grab=[e.clientX-panX,e.clientY-panY]};
 pane.onpointermove=e=>{if(grab){panX=e.clientX-grab[0];panY=e.clientY-grab[1];draw(true)}};
 pane.onlostpointercapture=()=>{grab=null};
 window.onresize=()=>draw(true);
 document.addEventListener('visibilitychange',()=>{previous=performance.now()});
 document.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.target.matches('select,input,textarea')||tab==='cases')return;
  if(e.code==='Space'){e.preventDefault();tab==='film'?toggleFilm():toggle()}
  else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
   e.preventDefault();const n=e.key==='ArrowLeft'?-1:1;tab==='film'?stepFilm(n):step(n);
  }
 });
 let built=false;
 function buildNotes(){
  if(built)return;
  built=true;
  for(const note of F.notes){
   const index=F.items.findIndex(s=>s.name===note.name);
   const item=F.items[index],record={...item,...note,freeze:true};
   const card=document.createElement('article'),tag=document.createElement('div');
   tag.className='eyebrow';tag.textContent=note.tag;
   const title=document.createElement('h2');title.textContent=note.title;
   const text=document.createElement('p');text.textContent=note.body;
   const image=document.createElement('img');
   image.alt='F04 and A02. '+item.subject+', '+item.actor;
   image.loading='lazy';image.src='Film/'+note.name+'.png';
   const footer=document.createElement('footer');
   footer.append(button('Watch at 1×',()=>{reel.playbackRate=1;loopShot=false;press(el('loopFilm'),false);jump(index)}));
   if(B.actions[record.code]?.views[record.skin]){
    footer.append(button('Inspect 2×',()=>openActor({...record,zoom:2})));
    footer.append(button('Six views',()=>openActor({...record,six:true})));
   }
   card.append(tag,title,image,text,footer);el('cards').append(card);
  }
 }
 choose();
 requestAnimationFrame(loop);
})();
