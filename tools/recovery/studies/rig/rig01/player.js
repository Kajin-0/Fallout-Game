'use strict';
const A=RigClock,$=id=>document.getElementById(id);
const raw=JSON.parse($('art').textContent),images=new Map(),rows=new Map();
const base=!raw.armor;
let S={d:1,mode:'route',suit:'armor',speed:1,h:148,method:'bounded',camera:'yard',
       grid:true,contacts:false,outline:false,joints:false,playing:true,t:0};
let lanes=[],last=performance.now(),busy=false,generation=0;
const duration=()=>S.mode==='route'?1920:S.mode==='interrupt'?960:640;
const palette=['#efbc76','#ebdbbb','#b7e2a1','#92cee8'];
const group=(id,choices,fn)=>{
  for(const [key,label] of Object.entries(choices)){
    const b=document.createElement('button');b.innerText=label;b.id=id+'-'+key;b.dataset.key=key;
    b.onclick=()=>fn(key);$(id).append(b);
  }
};
group('directions',A.directions,d=>change({d:+d,t:0}));
group('modes',{route:'Route',cycle:'Cycle',idle:'Neutral',interrupt:'Interrupt'},mode=>change({mode,t:0}));
group('looks',base?{armor:'v9'}:{armor:'T-51b',blue:'Blue 13',both:'Both'},suit=>change({suit}));
group('speeds',{'1':'1×','0.25':'0.25×'},speed=>change({speed:+speed}));
group('overlays',{grid:'Hex grid',contacts:'Soles',outline:'Outline',joints:'Rig joints'},k=>change({[k]:!S[k]}));
for(const id of ['height','camera','method'])$(id).onchange=()=>change(id==='height'?{h:+$(id).value}:{[id]:$(id).value});
const step=n=>change({playing:false,t:(Math.floor(S.t/80)*80+80*n+duration())%duration()});
$('play').onclick=()=>change({playing:!S.playing});
$('back').onclick=()=>step(-1);$('next').onclick=()=>step(1);
$('time').oninput=()=>change({playing:false,t:+$('time').value});
window.addEventListener('keydown',e=>{
  if(e.target.matches('select,input')||e.altKey||e.metaKey||e.ctrlKey)return;
  if(e.key===' ')$('play').onclick();
  else if(e.key==='ArrowLeft'||e.key==='ArrowRight')step(e.key==='ArrowLeft'?-1:1);
  else if(/^[1-6]$/.test(e.key))change({d:+e.key-1,t:0});
  else return;
  e.preventDefault();
});
const name=(look,d)=>look+'-'+A.directions[d];
async function load(look,d){
  const key=name(look,d);
  if(!images.has(key)){
    const im=new Image();
    im.src=look==='yard'?'data:image/png;base64,'+raw.yard:'data:image/webp;base64,'+raw[look][A.directions[d]];
    images.set(key,im);
    if(look!=='yard')rows.set(key,A.profile(MARKS,d,look));
  }
  await images.get(key).decode();
}
function controls(){
  for(const [id,v] of Object.entries({directions:S.d,modes:S.mode,looks:S.suit,speeds:S.speed,overlays:null}))
    for(const b of $(id).children)b.setAttribute('aria-pressed',v==null?!!S[b.dataset.key]:v==b.dataset.key);
  $('time').max=duration()-1;$('play').innerText=S.playing?'Ⅱ Pause':'▶ Play';
  $('camera').value=S.camera;$('height').value=S.h;$('method').value=S.method;
  $('note').textContent=S.mode==='cycle'?'Pivot fixed · compare poses':S.method==='lock'?'Diagnostic · visible root jumps':'Visual correction only';
  $('explain').textContent=S.mode==='route'?'Three straight hexes, one turn, stop, then combat entry. The grid stays in world space.':
    S.mode==='interrupt'?'Hostile detection at 320 ms. The route ends immediately and the presentation offset settles over 80 ms.':S.mode==='cycle'?'All eight exposures in place. Use Route to compare ground travel.':'The same relaxed stance is used inside and outside combat.';
  if(!base&&S.suit!=='armor')$('explain').textContent+=' The two v9 lanes retain armor. v9 has no blue walk.';
  if(S.contacts)$('explain').textContent+=' Amber marks the left sole. Cyan marks the right. Dotted marks have low confidence.';
}
function makeLane(id,look,title,sub,method){
  const el=document.createElement('article'),color=palette[id];
  el.innerHTML='<div class="row head"><div><h2>'+title+'</h2><small>'+sub+'</small></div>'+
    '<span class="letter" style="color:'+color+'">'+'ABCD'[id]+'</span></div><canvas></canvas>'+
    '<div class="row"><small class="pose"></small><small class="state" style="color:'+color+'"></small></div>';
  $('stage').append(el);
  return {look,method,el,canvas:el.querySelector('canvas'),pose:el.querySelector('.pose'),state:el.querySelector('.state')};
}
function rebuild(){
  $('stage').replaceChildren();
  const m=S.method==='lock'?'Exposure lock':'Bounded root';
  lanes=[makeLane(0,'v9','v9 original','Continuous root','v9'),
         makeLane(1,'v9','v9 calibrated',m,S.method)];
  if(!base){
    if(S.suit!=='blue')lanes.push(makeLane(2,'armor','Rig · T-51b',m,S.method));
    if(S.suit!=='armor')lanes.push(makeLane(3,'blue','Rig · Blue 13',m,S.method));
  }
  $('stage').style.setProperty('--columns',lanes.length);
}
async function change(patch){
  const refresh=!lanes.length||Object.keys(patch).some(k=>['suit','mode','d','method'].includes(k)&&patch[k]!==S[k]);
  Object.assign(S,patch);controls();
  if(refresh){
    const current=++generation;busy=true;rebuild();
    const ds=S.mode==='route'?[S.d,A.turns[S.d]]:[S.d];
    const needed=new Set(lanes.map(l=>l.look));
    const list=[load('yard',0)];
    for(const look of needed)for(const d of ds)list.push(load(look,d));
    await Promise.all(list);
    if(current!==generation)return;
    busy=false;
  }
  last=performance.now();
  if(!busy)draw();
}
function hex(g,x,y,stroke,width,fill){
  g.beginPath();
  for(let i=0;i<6;i++){const a=Math.PI*(.5+i/3);g.lineTo(x+47*Math.cos(a),y+25.5*Math.sin(a))}
  g.closePath();if(fill){g.fillStyle=fill;g.fill()}
  g.strokeStyle=stroke;g.lineWidth=width;g.stroke();
}
const stamps=new Map();
function stamp(im,key,pose){
  const id=key+pose;
  if(stamps.has(id))return stamps.get(id);
  const shade=document.createElement('canvas');shade.width=320;shade.height=272;
  const p=shade.getContext('2d');p.drawImage(im,pose*320,0,320,272,0,0,320,272);
  p.globalCompositeOperation='source-in';p.fillStyle='#140f0b';p.fillRect(0,0,320,272);
  const shape=document.createElement('canvas');shape.width=320;shape.height=272;
  const q=shape.getContext('2d');
  for(const [dx,dy] of [[-2,0],[2,0],[0,-2],[0,2]])q.drawImage(shade,dx,dy);
  q.globalCompositeOperation='source-in';q.fillStyle='#e1ffae';q.fillRect(0,0,320,272);
  q.globalCompositeOperation='destination-out';q.drawImage(shade,0,0);
  if(stamps.size>52)stamps.delete(stamps.keys().next().value);
  const s={shade,shape};stamps.set(id,s);return s;
}
function circle(g,x,y,r,col){
  g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=col;g.fill();g.strokeStyle='#161416';g.lineWidth=1.5;g.stroke();
}
function overlay(g,frame,c){
  if(S.joints&&frame.joints){
    const pts=frame.joints;
    for(const side of ['R','L']){
      g.beginPath();
      for(const k of ['wrist'+side,'elbow'+side,'shoulder'+side,'neck','pelvis','hip'+side,'knee'+side,'ankle'+side,'toe'+side]){
        const p=pts[k];if(p)g.lineTo(...p);
      }
      g.lineWidth=3;g.strokeStyle='#111a1a';g.stroke();g.lineWidth=1.45;g.strokeStyle='#d5ffbb';g.stroke();
    }
    for(const p of Object.values(pts))circle(g,...p,2.4,'#ddffae');
  }
  if(S.contacts)for(const [side,s] of Object.entries(frame.soles)){
    if(c.foot&&c.foot!==side)continue;
    const col=side==='R'?'#69efff':'#ffd166';
    g.setLineDash(s.confidence<.55?[3,3]:[]);
    g.beginPath();g.moveTo(...s.heel);g.lineTo(...s.toe);
    g.strokeStyle='#102028';g.lineWidth=5;g.stroke();g.strokeStyle=col;g.lineWidth=2.8;g.stroke();
    g.setLineDash([]);circle(g,...A.point(frame,side,c.foot?A.roll(c.i):'flat'),4.4,col);
  }
}
function drawLane(l,c,origin,end){
  const cv=l.canvas,w=cv.clientWidth,h=cv.clientHeight;
  const dpi=Math.min(2,devicePixelRatio||1);
  if(cv.width!==Math.round(w*dpi)||cv.height!==Math.round(h*dpi)){cv.width=Math.round(w*dpi);cv.height=Math.round(h*dpi)}
  const g=cv.getContext('2d',{alpha:false});g.setTransform(dpi,0,0,dpi,0,0);
  g.imageSmoothingQuality='high';
  const key=name(l.look,c.d),im=images.get(key),row=rows.get(key),cell=row[c.pose];
  const z=S.h/202,v=A.visual(c,row,S.h,l.method),root=A.add(origin,v),sim=A.add(origin,c.p);
  const mid=A.add(origin,A.mul(end,.5)),follow=S.camera==='close';
  let zoom=follow?Math.min(2.3,(h-46)/(S.h*1.1)):Math.min(1,(w-12)/(Math.abs(end[0])+S.h*.88),(h-10)/(Math.abs(end[1])+S.h*1.19));
  let cx=follow?sim[0]:mid[0],cy=(follow?sim[1]:mid[1])-S.h*.445;
  if(S.camera==='full'){zoom=Math.min(w/1672,h/941);cx=836;cy=470.5}
  g.fillStyle='#141716';g.fillRect(0,0,w,h);
  g.save();g.translate(w/2,h/2);g.scale(zoom,zoom);g.translate(-cx,-cy);
  g.drawImage(images.get(name('yard',0)),0,0);
  g.fillStyle='#14130526';g.fillRect(0,0,1672,941);
  if(S.grid){
    for(let y=0;y<=12;y++)for(let x=0;x<19;x++)hex(g,75+84*x+(y%2)*42,351+y*40,'#fffbea40',1.2/zoom);
    if(S.mode==='route'){
      let pt=origin;
      for(const d of A.route(S.d)){
        pt=A.add(pt,A.vectors[d]);circle(g,...pt,3.5,'#ffb354');
      }
      hex(g,...pt,'#fbb45d',1.8/zoom,'#fa93141c');
    }
  }
  const {shade,shape}=stamp(im,key,c.pose);
  g.save();g.translate(...root);g.scale(z,z);
  g.save();g.globalAlpha=.47;g.transform(.97,-.055,-.57,.225,0,-202*.036);g.drawImage(shade,-160,-261);g.restore();
  g.save();g.scale(1,.37);const f=g.createRadialGradient(0,-10,0,0,-10,78);f.addColorStop(0,'#140b05c9');f.addColorStop(1,'#140b0500');g.fillStyle=f;g.fillRect(-78,-88,156,156);g.restore();
  g.restore();
  hex(g,...sim,'#330a06',4/zoom);hex(g,...sim,'#fb3e30',2/zoom);
  g.translate(...root);g.scale(z,z);g.translate(-160,-261+202*.055);
  if(S.outline)g.drawImage(shape,0,0);
  g.drawImage(im,c.pose*320,0,320,272,0,0,320,272);
  overlay(g,cell,c);g.restore();
  l.pose.textContent=A.directions[c.d]+'  /  '+(c.pose?'walk 0'+c.pose:'neutral');
  l.state.textContent=c.running?c.foot+' · '+A.roll(c.i):c.combat?'Combat':'At rest';
}
function draw(){
  const c=A.clock(S.t,S.d,S.mode),origin=START[S.d],end=S.mode==='route'?A.clock(1280,S.d).p:S.mode==='interrupt'?A.vectors[S.d]:[0,0];
  for(const l of lanes)drawLane(l,c,origin,end);
  $('status').textContent=S.mode==='idle'?'Neutral stance':S.mode==='cycle'?'Fixed pivot':c.combat?'Combat entry':!c.running?'Stopped':S.t>=960?'Turn · hex 4':'Straight · hex '+(1+Math.floor(S.t/320));
  $('readout').textContent=String(Math.floor(S.t)).padStart(4,'0')+' / '+duration()+' ms';
  $('time').value=Math.floor(S.t);
}
function animate(ts){
  if(S.playing&&!busy&&!document.hidden){S.t=(S.t+Math.max(0,ts-last)*S.speed)%duration();draw()}
  last=ts;requestAnimationFrame(animate);
}
window.addEventListener('resize',()=>{if(!busy)draw()});
window.review={change,seek:t=>{S.t=t;draw()},state:()=>({...S,lanes:lanes.length,decoded:Array.from(images.keys())}),
  film:async(patch,title,note)=>{
    document.body.classList.add('movie');await change({...patch,playing:false});
    $('chapter').textContent=title;
    $('spec').textContent=A.directions[S.d]+'   /   '+S.h+' px   /   '+S.speed+'×';
    $('explain').textContent=note;$('note').textContent='';
    await document.fonts.ready;draw();
  }};
change({}).then(()=>{window.loaded=true;requestAnimationFrame(animate)}).catch(e=>{$('status').textContent='Load failed';throw e});
