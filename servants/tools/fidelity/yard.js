'use strict';
// File-only studies. No game scripts, inventory, combat or save access.
(()=>{
 const ui=id=>document.getElementById(id);
 const canvas=document.querySelector('canvas'),g=canvas.getContext('2d',{alpha:false});
 const book=window.yardBank,notice=ui('message');
 if(!book){notice.textContent='Missing bank.js. Extract the complete equipment yard before opening it.';return}
 const outfits={Vault:'Vault 13',Combat:'Combat armor',Metal:'Metal armor',Leather:'Leather armor',Jacket:'Leather jacket'};
 const names={All:'Full cycle',Equip:'Equip',Walk:'Walk',Idle:'Idle',Dodge:'Dodge',Thrust:'Thrust',Slash:'Slash',Unequip:'Stow'};
 const labels={hammer:'Hammer',stick:'Short stick'};
 const PPM=148*.94*170/310;
 const origin=new URLSearchParams(location.search).get('from');
 const back={practice:['../practice.html','Practice menu'],review:['../Start.html','First look']}[origin];
 if(Array.isArray(back)){ui('back').href=back[0];ui('back').textContent=back[1];ui('back').hidden=false}
 for(const name of Object.keys(outfits))ui('outfit').add(new Option(outfits[name],name));
 book.headings.forEach((v,i)=>ui('heading').add(new Option(v,i)));
 ui('heading').value='1';
 let family='hammer',action='All',sequence=[],length=0,cursor=0,elapsed=0,previous=0;
 let playing=true,generation=0,rendered=-1,wait=false;
 const cache=new Map(),controls={};
 function picture(page){
  if(cache.has(page)){
   const entry=cache.get(page);
   cache.delete(page);cache.set(page,entry);
   return entry;
  }
  const image=new Image();
  image.src='Pages/'+page;
  const entry={image,ready:false};
  entry.load=image.decode().then(()=>{entry.ready=true;return image});
  cache.set(page,entry);
  // Keep the current and upcoming exposures. Older pages may be decoded
  // again on a loop, without increasing the idle memory of either game.
  while(cache.size>19)cache.delete(cache.keys().next().value);
  return entry;
 }
 function responsive(){
  for(const f in labels)ui(f).setAttribute('aria-pressed',String(f===family));
  for(const a in names)controls[a].setAttribute('aria-pressed',String(a===action));
  ui('sheetLabel').hidden=ui('view').value!=='compare';
  ui('outfit').disabled=ui('view').value==='actors';
  ui('heading').title=ui('view').value==='six'?'Select one to compare the sheet':'Select a fixed facing';
  ui('play').textContent=playing?'Pause':'Play';
  ui('play').setAttribute('aria-label',playing?'Pause animation':'Play animation');
 }
 function build(){
  sequence=[];length=0;
  for(const a of (action==='All'?Object.keys(names).slice(1):[action])){
   const key=family+'/'+a,clip=book.clips[key];
   clip.ms.forEach((ms,i)=>{
    sequence.push({key,clip,i,a,ms,start:length,end:length+ms});
    length+=ms;
   });
  }
  ui('position').max=sequence.length-1;
  jump(0,true);
 }
 function jump(index,run){
  cursor=(index+sequence.length)%sequence.length;
  elapsed=sequence[cursor].start;
  playing=run;
  refresh();
 }
 function refresh(){
  ++generation;rendered=-1;wait=false;previous=0;responsive();
  paint();
 }
 function cards(s){
  const dir=Number(ui('heading').value),skin=ui('outfit').value,layout=ui('view').value;
  const pick=actor=>book.actors[actor][s.key];
  const row=pick(skin);
  if(layout==='six'){
   const places=[[190,228],[585,228],[980,228],[980,454],[585,454],[190,454]];
   return places.map(([x,y],d)=>({d,x,y,strip:row.current,label:book.headings[d],mark:d===dir}));
  }
  if(layout==='actors')return Object.entries(outfits).map(([name,label],i)=>({
   d:dir,x:111+234*i,y:310,strip:pick(name).current,label
  }));
  const high=ui('sheet').value==='high'&&s.clip.high;
  const source=high||s.clip.low;
  return [
   {d:dir,x:195,y:320,strip:source,ref:true,label:high?'Remaster '+high.sheet:'Original · '+s.clip.block},
   {d:dir,x:585,y:320,strip:row.previous||row.current,label:'A01 · '+outfits[skin]},
   {d:dir,x:975,y:320,strip:row.current,label:'A02 · '+outfits[skin]}
  ];
 }
 function load(s){
  const pages=new Set(['gate.webp',...cards(s).map(v=>v.strip.page)]);
  return [...pages].map(picture);
 }
 function displayText(x,y,label,selected=false){
  g.font='bold 13px monospace';g.textAlign='center';g.textBaseline='middle';
  const w=g.measureText(label).width+24;
  g.fillStyle=selected?'#e2ba74':'#161d18e8';g.fillRect(Math.round(x-w/2),y-12,Math.ceil(w),24);
  g.fillStyle=selected?'#201a10':'#fff1ce';g.fillText(label,x,y+1);
 }
 function display(s){
  const scene=ui('view').value,group=cards(s);
  g.imageSmoothingEnabled=true;
  g.imageSmoothingQuality='high';
  const n=s.clip.ms.length;
  const walk=s.a==='Walk';
  const part=action==='All'?(s.a==='Equip'?-.5:walk?s.i/n-.5:.5):walk?s.i/n-.5:0;
  // The camera follows the group in the two comparison views. For the
  // full-yard view each facing walks two native hexes at eight key times.
  const step=[[84,-64],[168,0],[84,64],[-84,64],[-168,0],[-84,-64]];
  const [tx,ty]=step[group[0].d];
  const camera=scene==='six'?0:part;
  g.drawImage(picture('gate.webp').image,119+Math.round(camera*tx),380+Math.round(camera*ty),1170,524,0,0,1170,524);
  for(const {x,y,d,strip,ref} of group){
   const u=scene==='six'?Math.round(x+part*step[d][0]):x;
   const v=scene==='six'?Math.round(y+part*step[d][1]):y;
   g.imageSmoothingEnabled=!(ref&&strip.sheet===142);
   const bitmap=picture(strip.page).image;
   for(const [a,b,w,h,ox,oy,ppm] of strip.frames[s.i][d]){
    const t=PPM/ppm;
    g.drawImage(bitmap,a,b,w,h,u-ox*t,v-oy*t,w*t,h*t);
   }
  }
  for(const card of group){
   if(scene==='six'){
    const [dx,dy]=step[card.d];
    const x=card.x+part*dx+(card.d<3?-108:108);
    displayText(Math.round(x),Math.round(card.y+part*dy),card.label,card.mark);
   }else displayText(card.x,398,card.label);
  }
  if(scene==='compare'&&ui('sheet').value==='high'&&!s.clip.high){
   displayText(195,434,'Original only');
  }
  if(scene!=='six')displayText(585,81,book.headings[group[0].d]+'  /  '+names[s.a]);
  for(const [k,node] of Object.entries(controls))node.classList.toggle('playing',action==='All'&&s.a===k);
  ui('take').textContent=labels[family]+' · '+names[s.a];
  ui('source').textContent='Sheet 142 / '+s.clip.block+' · '+(s.clip.changed?'Revised attack':'A01 handling');
  ui('frame').textContent='Frame '+(s.i+1)+' / '+n;
  ui('position').value=cursor;
  ui('position').setAttribute('aria-valuetext',names[s.a]+', frame '+(s.i+1)+' of '+n);
  ui('cue').textContent=s.clip.cues[s.i]||'';
  canvas.dataset.shot=s.key;
  canvas.dataset.key=s.i;
  rendered=cursor;
  const next=sequence[(cursor+n-s.i)%sequence.length];
  if(next.key!==s.key)for(const page of load(next))page.load.catch(()=>{});
 }
 function paint(){
  if(rendered===cursor||wait)return;
  const id=generation,s=sequence[cursor],jobs=load(s);
  if(jobs.every(q=>q.ready)){notice.hidden=true;display(s);return}
  wait=true;
  const label=setTimeout(()=>{if(id===generation&&wait){notice.hidden=false;notice.textContent='Opening '+names[s.a].toLowerCase()+'…'}},120);
  Promise.all(jobs.map(j=>j.load)).then(()=>{
   if(id!==generation)return;
   notice.hidden=true;wait=false;previous=0;display(s);
  }).catch(()=>{
   if(id!==generation)return;
   playing=false;notice.hidden=false;notice.textContent='Missing equipment page. Extract the whole folder, including Pages, and reload.';
   responsive();
  }).finally(()=>clearTimeout(label));
 }
 function animate(time){
  if(previous&&playing&&!wait&&!document.hidden){
   elapsed=(elapsed+(time-previous)*Number(ui('speed').value))%length;
   if(elapsed<sequence[cursor].start)cursor=0;
   while(cursor+1<sequence.length&&elapsed>=sequence[cursor].end)cursor++;
   paint();
  }
  previous=time;requestAnimationFrame(animate);
 }
 function toggle(){playing=!playing;previous=0;responsive()}
 function face(d){
  ui('heading').value=String(d);
  if(ui('view').value==='six')ui('view').value='compare';
  refresh();
 }
 for(const [key,title] of Object.entries(names)){
  const b=controls[key]=document.createElement('button');
  b.textContent=title;b.dataset.action=key;
  b.onclick=()=>{action=key;build()};
  ui('actions').appendChild(b);
 }
 for(const f of Object.keys(labels))ui(f).onclick=()=>{family=f;build()};
 ui('outfit').onchange=ui('view').onchange=ui('sheet').onchange=refresh;
 ui('heading').onchange=()=>face(ui('heading').value);
 ui('speed').onchange=()=>{previous=0};
 ui('position').oninput=e=>jump(Number(e.target.value),false);
 ui('play').onclick=toggle;
 ui('prev').onclick=()=>jump(cursor-1,false);
 ui('next').onclick=()=>jump(cursor+1,false);
 ui('replay').onclick=()=>jump(0,true);
 canvas.addEventListener('click',e=>{
  if(ui('view').value!=='six')return;
  const r=canvas.getBoundingClientRect();
  const column=Math.min(2,Math.floor(3*(e.clientX-r.left)/r.width));
  const d=e.clientY>=r.top+.53*r.height?5-column:column;
  face(d);
 });
 document.addEventListener('visibilitychange',()=>{previous=0});
 window.addEventListener('keydown',e=>{
  if(e.altKey||e.metaKey||e.ctrlKey||e.target.matches('input,select'))return;
  if(e.key===' ')toggle();
  else if(e.key==='ArrowLeft')jump(cursor-1,false);
  else if(e.key==='ArrowRight')jump(cursor+1,false);
  else if(e.key.toLowerCase()==='r')jump(0,true);
  else if(/^[1-6]$/.test(e.key))face(Number(e.key)-1);
  else return;
  e.preventDefault();
 });
 build();
 requestAnimationFrame(animate);
})();
