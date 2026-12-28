'use strict';
window.walkLab=(()=>{
 const $=id=>document.getElementById(id),R=Rig02,A=RigClock,Q=Route02;
 const {add,sub,mul,len,clamp,project}=Q;
 const lib=R.library(rigIndex,rigArt),sound=new Soundscape();
 const titles=['v9','Rig 01','Rig 02'],looks=R.suits.slice(1),ink=['#ffc371','#80f4ff'];
 const clips={
  keeper:'Keeper approach',old:'Old turn · E → SE',flat:'Worst turn · 148 px',
  global:'Worst flat · all sizes',toe:'Worst toe roll',start:'Hard start · 148 px',
  line:'Straight walk',turn:'Custom turn',left:'Left pivot',right:'Right pivot',
  reverse:'About-face',zig:'Zigzag',interrupt:'Hostile stop',neutral:'Neutral stance'
 };
 const s={clip:'keeper',d:0,to:1,suit:'armor',h:214,zoom:1,soles:false,joints:false,grid:false,
   speed:1,t:0,playing:true,audio:false,cinema:false};
 let route,duration,busy=true,count=0,seen=0,last=0,focusTime=0,memo=[],activation=0,origin=[0,0];
 const history=new Map(),atlasRows=new Map(),events=[],perf=[];
 const available=()=>!busy;
 const bitmap=async(data,type='image/webp')=>{
   const buf=typeof Uint8Array.fromBase64==='function'?Uint8Array.fromBase64(data):Uint8Array.from(atob(data),v=>v.charCodeAt(0));
   return createImageBitmap(new Blob([buf],{type}));
 };
 async function ensure(id){
   if(!history.has(id)){
      const p=id==='yard'?bitmap(reference.yard,'image/png'):bitmap(reference.images[id]);
      history.set(id,p);
      if(id!=='yard'){
         const [look,heading]=id.split('/');
         atlasRows.set(id,A.profile(reference.marks,R.dirs.indexOf(heading),look));
      }
   }
   await history.get(id).then(img=>{images.set(id,img)});
 }
 const images=new Map();
 function describe(){
    const preset=reference.focus[s.clip];let a=s.d,face=a,cells=[a,a,a,a];focusTime=640;
    if(s.clip==='keeper'){cells=[0,0,0,0,0,1];face=2;focusTime=1600}
    if(s.clip==='old'){cells=[1,1,1,2];face=1;focusTime=960}
    if(preset){
        const {a,b,side,kind}=preset,n=side?3:2;
        face=a;
        if(kind==='start'){cells=[b,b];focusTime=0}
        else{cells=Array(n).fill(a);if(!['stop','interrupt'].includes(kind))cells.push(b);focusTime=n*320}
    }
    if(s.clip==='turn'){cells=[a,a,a,s.to,s.to];focusTime=960}
    if(s.clip==='left')cells=[a,a,(a+5)%6,(a+5)%6];
    if(s.clip==='right')cells=[a,a,(a+1)%6,(a+1)%6];
    if(s.clip==='reverse')cells=[a,a,(a+3)%6,(a+3)%6];
    if(s.clip==='zig')cells=[a,(a+1)%6,a,(a+5)%6,a,(a+1)%6];
    if(s.clip==='interrupt'){cells=[a];focusTime=320}
    if(s.clip==='neutral'){cells=[];focusTime=0}
    route=Q.plan(cells,s.h,face);duration=cells.length?route.duration+560:1600;
    const points=route.path;
    const center=j=>(Math.min(...points.map(p=>p[j]))+Math.max(...points.map(p=>p[j])))/2;
    origin=s.clip==='keeper'?[579,671]:sub([690,553],[center(0),center(1)]);
    s.t=clamp(s.t,0,duration);
 }
 function required(){
   const keys=new Set(),heading=new Set([route.face,...route.cells]);
   const push=q=>keys.add(s.suit+'/'+q.id);
   push(R.idle(s.h,route.face));push(R.idle(s.h,route.cells.at(-1)??route.face));
   for(let k=0;k<route.cells.length;k++){
     const d=route.cells[k],q=Q.state(route,k*320).q;
     push(q);
     const edge=R.clip('w',s.h,d,d,(k+1)%2,0);
     if(lib.index[s.suit+'/'+edge.id])push(edge);
     else push(R.clip('e',s.h,d,d,(k+1)%2,0));
   }
   if(route.cells.length)push(Q.state(route,route.duration).q);
   return {keys,heading};
 }
 async function setup(){
    const token=++activation;busy=true;describe();controls();
    $('status').textContent='Preparing plates…';
    const {keys,heading}=required();
    const refs=['yard'];
    for(const d of heading)for(const look of ['v9',s.suit])refs.push(look+'/'+R.dirs[d]);
    const missing=[...keys].filter(k=>!lib.index[k]);
    if(missing.length)throw Error('No plate for '+missing.join(', '));
    await Promise.all([...refs.map(ensure),lib.prepareRoute(keys,()=>token===activation)]);
    if(token!==activation)return;
    busy=false;last=performance.now();draw();updateSound();
    $('status').className='';$('status').textContent='Local playback · '+(lib.stats.used/1048576).toFixed(1)+' MiB of Rig 02 decoded';
 }
 function error(e){
    busy=true;$('status').className='error';$('status').textContent=e.message;console.error(e);
 }
 function group(id,opts,fn){
    for(const [key,title] of Object.entries(opts)){
       const el=document.createElement('button');el.id=id+'-'+key;el.textContent=title;el.dataset.key=key;
       el.onclick=()=>fn(key);$(id).append(el);
    }
 }
 const lane=titles.map((name,i)=>{
    const el=document.createElement('article');
    el.innerHTML='<div class="title"><h2><span class="num">'+('ABC'[i])+'</span>'+name+'</h2><small></small></div><canvas aria-label="'+name+' synchronized movement"></canvas><div class="note"><span></span><output></output></div>';
    $('lanes').append(el);
    const canvas=el.querySelector('canvas');
    return {el,canvas,i,g:canvas.getContext('2d',{alpha:false}),note:el.querySelector('.note span'),title:el.querySelector('.title small'),state:el.querySelector('output')};
 });
 for(const [id,title] of Object.entries(clips))$('sequence').add(new Option(title,id));
 const showClip=id=>{
   const f=reference.focus[id],spec={clip:id,t:0};
   if(f)Object.assign(spec,{h:f.h,suit:f.suit,d:f.a,to:f.b,t:Math.max(0,(f.kind==='start'?0:f.side?960:640)-240),soles:true,speed:.25});
   if(id==='old')Object.assign(spec,{d:1,to:2,h:148,suit:'armor',t:0});
   if(id==='keeper')Object.assign(spec,{h:214,d:0,to:1,t:0,speed:1});
   return change(spec);
 };
 group('looks',{armor:'T-51b',blue:'Blue 13'},suit=>change({suit}));
 group('bearings',R.dirs,k=>change({d:+k,clip:['line','left','right','zig','turn','neutral','reverse','interrupt'].includes(s.clip)?s.clip:'line',t:0}));
 group('modes',{soles:'Soles',joints:'Joints',grid:'Grid'},k=>change({[k]:!s[k]}));
 const endpoint=document.createElement('label');
 endpoint.innerHTML='<span>Turn toward</span><select id="to"></select>';endpoint.style.display='none';
 $('bearings').parentElement.after(endpoint);
 R.dirs.forEach((d,i)=>$('to').add(new Option(d,i)));
 $('to').onchange=()=>change({to:+$('to').value,t:0});
 $('sequence').onchange=()=>showClip($('sequence').value);
 $('size').onchange=()=>change({h:+$('size').value});
 $('zoom').onchange=()=>change({zoom:+$('zoom').value});
 $('rate').onchange=()=>change({speed:+$('rate').value});
 $('audio').onclick=()=>change({audio:!s.audio});
 $('play').onclick=()=>change({playing:!s.playing,t:s.t>=duration?0:s.t});
 $('time').oninput=()=>change({playing:false,t:+$('time').value});
 $('rewind').onclick=()=>change({t:0});
 const step=by=>change({playing:false,t:clamp(Math.round(s.t)+by,0,duration)});
 $('back').onclick=()=>step(-10);$('next').onclick=()=>step(10);
 document.addEventListener('keydown',e=>{
    if(e.target.matches('select,input')||e.ctrlKey||e.altKey||e.metaKey)return;
    if(e.key===' '&&e.target.matches('button')&&e.target.matches(':focus-visible'))return;
    if(e.key===' ')$('play').click();
    else if(e.key==='ArrowRight'||e.key==='ArrowLeft')step((e.key==='ArrowRight'?1:-1)*(e.shiftKey?80:10));
    else if(/^[1-6]$/.test(e.key))$('bearings-'+(+e.key-1)).click();
    else if(e.key.toLowerCase()==='m')$('audio').click();
    else return;
    e.preventDefault();
 });
 function controls(){
    for(const [id,key] of [['looks',s.suit],['bearings',s.d],['modes',null]]){
       for(const el of $(id).children)el.setAttribute('aria-pressed',key==null?!!s[el.dataset.key]:String(key)===el.dataset.key);
    }
    for(const [id,val] of [['sequence',s.clip],['size',s.h],['zoom',s.zoom],['rate',s.speed],['to',s.to]])$(id).value=String(val);
    endpoint.style.display=s.clip==='turn'?'grid':'none';
    $('time').max=duration;$('play').textContent=s.playing?'Pause':'Play';
    $('audio').textContent=s.audio?'Sound on':'Sound off';$('audio').setAttribute('aria-pressed',s.audio);
    const outfit=s.suit==='armor'?'T-51b':'Blue 13';
    lane[0].title.textContent='Armor only · 8 poses';
    lane[1].title.textContent=outfit+' · 8 poses';
    lane[2].title.textContent=outfit+' · 10 ms plates';
    const rail=$('rail');rail.innerHTML='<b></b>';
    for(let i=0;i<route.cells.length;i++){
       const el=document.createElement('i');el.className=i%2?'left':'right';el.textContent=i%2?'L':'R';el.style.left=(i*320+160)/duration*100+'%';rail.append(el);
       const line=document.createElement('em');line.style.left=(i+1)*320/duration*100+'%';rail.append(line);
    }
    const desc={
      keeper:'Walk up the northeast diagonal, pivot east at the fence and settle beside the keeper.',
      old:'E4 → SE5 at 960 ms. The right foot stays loaded as the body turns. Rig 01 moved 28.86 px at 148 px.',
      interrupt:'The hostile encounter clears the queue on arrival at 320 ms. Both looks return to the same neutral stance.',
      line:'One click covers four hexes. Each step lasts 320 ms. R and L mark the original footfall cues.',
      turn:'Choose the incoming and outgoing bearings. The third cell ends on the right foot at 960 ms.',
      neutral:'One relaxed stance in and out of combat. Change bearing to inspect the surfaces.',
      zig:'The route changes direction at every cell. The same stride clock continues across all five turns.',
      left:'A counterclockwise pivot at the second cell.',right:'A clockwise pivot at the second cell.',
      reverse:'The next queued cell sends the actor back over the previous tile.'
    };
    const focus=reference.focus[s.clip];
    const text=focus?('Selected at '+focus.h+' px for '+(focus.suit==='armor'?'T-51b':'Blue 13')+' · '+R.dirs[focus.a]+' → '+R.dirs[focus.b]+' · '+(focus.side?'R':'L')+' at '+focusTime+' ms. '+(focus.kind==='start'?'Watch the change in hip velocity.':(s.clip==='toe'?'Toe roll':'Flat contact')+' spans '+focus.px.toFixed(2)+' px on this test.')):desc[s.clip];
    $('explain').textContent=text+'  '+(s.suit==='blue'?'v9 retains armor. ':'')+'Camera zoom scales the yard and the actor together.';
    document.body.classList.toggle('cinema',s.cinema);
 }
 function updateSound(){
   if(s.audio&&s.playing&&!busy){if(!sound.enabled&&!sound.setEnabled(true)){s.audio=false;controls()}}
   else if(sound.enabled)sound.setEnabled(false);
 }
 async function change(patch){
    const reload=Object.keys(patch).some(k=>['suit','clip','h','to','d'].includes(k)&&patch[k]!==s[k]);
    Object.assign(s,patch);
    if(reload)return setup().catch(error);
    controls();updateSound();last=performance.now();
    if(!busy)draw();
 }
 function view(g,canvas,pos){
    const z=s.zoom,boots=z>=3;
    const w=canvas.clientWidth,h=canvas.clientHeight,scale=Math.min(2,devicePixelRatio||1);
    const wx=Math.round(w*scale),hy=Math.round(h*scale);
    if(canvas.width!==wx||canvas.height!==hy){canvas.width=wx;canvas.height=hy}
    const axis=j=>{
       const arr=route.path.map(p=>p[j]);
       const center=(Math.min(...arr)+Math.max(...arr))/2;
       const bound=Math.max(0,((j?h:w)/z-(boots?92:j?s.h+40:s.h*.68+40))/2);
       const span=(Math.max(...arr)-Math.min(...arr))/2;
       return span<=bound?center:center+(pos[j]-center)*(1-bound/span);
    };
    const anchor=[axis(0),axis(1)-(boots?.10:.48)*s.h];
    const offset=sub([w*.5,h*.5],mul(anchor,z));
    g.setTransform(scale*z,0,0,scale*z,offset[0]*scale,offset[1]*scale);
    g.fillStyle='#4f4537';g.fillRect(-1800,-1500,3600,3000);
    g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
    g.drawImage(images.get('yard'),-origin[0],-origin[1]);
    if(s.grid)pathGrid(g);
    return {z,offset,w,h};
 }
 function seg(g,u,v){g.beginPath();g.moveTo(...u);g.lineTo(...v);g.stroke()}
 function dot(g,p,r){g.beginPath();g.arc(...p,r,0,2*Math.PI);g.fill()}
 function hex(g,o,color='#8d1914',width=2){
   g.beginPath();
   for(const [x,y] of [[0,-25],[39,-13],[39,13],[0,25],[-39,13],[-39,-13]]){
      g.lineTo(x+o[0],y+o[1]);
   }
   g.closePath();g.lineWidth=width;g.strokeStyle=color;g.stroke();
 }
 function pathGrid(g){
    g.save();g.globalAlpha=.58;
    for(const p of route.path)hex(g,p,'#ffda8a',1);
    g.setLineDash([3,6]);g.lineWidth=1.5;g.strokeStyle='#ffe5a2';
    for(let i=1;i<route.path.length;i++)seg(g,route.path[i-1],route.path[i]);
    g.restore();
 }
 function old(i,t,b){
    const v9=i===0,look=v9?'v9':s.suit,d=b.d,id=look+'/'+R.dirs[d],j=Math.floor(b.phase*8)%8;
    const pose=b.moving?j+1:0,seq=atlasRows.get(id),info=seq[pose],origin=b.pos;
    let p=origin;
    if(v9)p=origin.map(Math.round);
    else if(s.clip==='old'&&t>=0)p=A.visual(A.clock(t,1),seq,s.h,'bounded');
    else if(s.clip==='interrupt'&&t>=0)p=A.visual(A.clock(t,s.d,'interrupt'),seq,s.h,'bounded');
    else if(b.moving){
       const k=Math.floor(t/80),first=k===0||k%4===0&&route.cells[b.k-1]!==d;
       const end=k%4===3&&route.cells[b.k+1]!==d;
       const fake=(first?0:end?11:6)*80;
       p=A.visual({d,i:j,p:origin,running:true,phase:t/80-k,t:fake,mode:'route'},seq,s.h,'bounded');
    }
    const sole=side=>{
       const foot=info.soles[side?'R':'L'];
       if(!foot?.heel||!foot.toe)return null;
       return {heel:project(foot.heel,s.h,p),toe:project(foot.toe,s.h,p),confidence:foot.confidence};
    };
    return {id:id+'/'+pose,img:images.get(id),pose,p,sole,joints:info.joints||{},tag:R.dirs[d]+' · '+(pose?'pose '+pose:'neutral')};
 }
 function fresh(b){
    const r=lib.lookup(s.suit,b.q);
    if(!r.bmp)throw Error('Unavailable bitmap '+r.id);
    const p=add(b.pos,[r.p.dx,r.p.dy]);
    const sole=side=>Q.marks(r.mark,side,s.h,p),joints={};
    const names=['pelvis','head','hipL','kneeL','ankleL','hipR','kneeR','ankleR','shoulderL','elbowL','wristL','shoulderR','elbowR','wristR'];
    names.forEach((k,i)=>joints[k]=r.mark.slice(12+2*i,14+2*i));
    const c=b.q;
    const d=c.out===c.inc?R.dirs[c.out]:R.dirs[c.inc]+' → '+R.dirs[c.out];
    const motion=c.mode==='i'?'neutral':c.mode==='e'?'settle':c.mode==='s'?'start':'step';
    return {id:r.id+'@'+r.p.ms,r,p,sole,joints,tag:d+' · '+motion+(c.mode==='i'?'':' '+r.p.ms+' ms')};
 }
 const v9Shade=document.createElement('canvas');v9Shade.width=160;v9Shade.height=136;
 function oldDraw(g,row){
    const z=s.h/202;
    const mask=v9Shade.getContext('2d');
    mask.clearRect(0,0,160,136);mask.drawImage(row.img,row.pose*320,0,320,272,0,0,160,136);
    mask.globalCompositeOperation='source-in';mask.fillStyle='#140f0b';mask.fillRect(0,0,160,136);mask.globalCompositeOperation='source-over';
    g.save();g.translate(...row.p);
    g.save();g.globalAlpha=.47;g.transform(.97,-.055,-.57,.225,0,-s.h*.036);
    g.drawImage(v9Shade,-160*z,-261*z,320*z,272*z);g.restore();
    g.save();g.scale(1,.37);
    const grad=g.createRadialGradient(0,-s.h*.05,0,0,-s.h*.05,s.h*.38);
    grad.addColorStop(0,'rgba(16,9,2,.68)');grad.addColorStop(1,'rgba(16,9,2,0)');
    g.fillStyle=grad;g.fillRect(-s.h*.39,-s.h*.5,s.h*.78,s.h);g.restore();
    hex(g,[0,0]);g.drawImage(row.img,row.pose*320,0,320,272,-160*z,-261*z+s.h*.055,320*z,272*z);
    g.restore();
 }
 function bones(g,row){
    const j=row.joints;if(!j.head)return;
    const p=k=>project(j[k],s.h,row.p);
    g.save();g.strokeStyle='rgba(247,247,205,.85)';g.lineWidth=1.5/s.zoom;
    for(const [k,l] of [['head','pelvis'],['shoulderL','shoulderR'],['hipL','hipR']])seg(g,p(k),p(l));
    for(const [i,side] of ['L','R'].entries()){
       g.strokeStyle=g.fillStyle=ink[i];
       for(const [a,b,c] of [['hip','knee','ankle'],['shoulder','elbow','wrist']]){
           seg(g,p(a+side),p(b+side));seg(g,p(b+side),p(c+side));
           for(const n of [a,b,c])dot(g,p(n+side),2.4/s.zoom);
       }
    }
    g.restore();
 }
 function fixed(i,c){
    if(i===2){
       const id=s.suit+'/'+c.q.id;
       const m=rigIndex[id]?.m[0]||rigIndex[s.suit+'/'+R.key('e',s.h,c.q.inc,c.q.inc,c.side)]?.m[0];
       return m?Q.marks(m,c.side,s.h,c.origin):null;
    }
    const t=c.edge?320*c.edge-.000001:0;
    return old(i,t,Q.state(route,t)).sole(c.side);
 }
 function overlay(g,i,c,foot,ref){
    if(!foot||!ref)return;
    const z=s.zoom,L=ink[c.side];g.save();g.lineCap='round';g.lineJoin='round';
    const SL=sub(ref.toe,ref.heel),r=len(SL);
    g.save();g.translate(...ref.heel);g.rotate(Math.atan2(SL[1],SL[0]));
    g.beginPath();g.roundRect(-4,-5,r+8,10,5);
    g.strokeStyle='#17160f';g.lineWidth=3/z;g.stroke();
    g.strokeStyle=L;g.lineWidth=1.6/z;g.setLineDash([4/z,3/z]);g.stroke();g.restore();
    g.strokeStyle='#10120f';g.lineWidth=4/z;seg(g,foot.heel,foot.toe);
    g.lineWidth=1.7/z;g.strokeStyle=g.fillStyle=L;seg(g,foot.heel,foot.toe);
    for(const p of ['heel','toe']){
       g.fillStyle='#181915';dot(g,foot[p],4.8/z);
       g.fillStyle=L;dot(g,foot[p],(c.kind==='flat'||c.kind===p?3.5:2.1)/z);
    }
    g.restore();
 }
 function draw(){
    if(busy)return;
    const t=s.t,b=Q.state(route,t),c=Q.cue(route,t);
    const rows=[old(0,t,b),old(1,t,b),fresh(b)];memo=[];
    for(const a of lane){
       const {i,g,canvas}=a,r=rows[i],camera=view(g,canvas,b.pos);
       if(i===2)R.draw(g,r.r,...b.pos,s.h,()=>hex(g,[0,0]));
       else oldDraw(g,r);
       if(s.joints)bones(g,r);
       const f=c?r.sole(c.side):null,ref=c?fixed(i,c):null;
       if(s.soles&&c)overlay(g,i,c,f,ref);
       const status=c?(c.side?'R':'L')+' · '+c.kind:b.moving?'walk':b.q.mode==='e'?'settle':'neutral';
       const err=f&&ref?Math.max(...(c.kind==='flat'?['heel','toe']:[c.kind]).map(k=>len(sub(f[k],ref[k])))):null;
       a.note.textContent=r.tag;
       a.state.textContent=s.soles&&err!=null?(i===0?'≈ ':'')+err.toFixed(2)+' px · '+status:status;
       memo.push({index:i,id:r.id,pos:r.p,foot:f,anchor:ref,err,camera});
    }
    $('stamp').textContent=Math.round(t)+' / '+duration+' ms';
    $('time').value=Math.round(t);$('rail').firstElementChild.style.width=100*t/duration+'%';
    count++;seen=t;
 }
 function dispatch(a,b){
    if(!s.audio||!sound.enabled)return;
    for(let k=0;k<route.cells.length;k++){
       const time=k*320+160,side=k%2?'L':'R';
       if(a<time&&time<=b){
         sound.play('step',side);
         events.push({time,side,observed:b,audio:sound.ctx?.currentTime});
       }
    }
    if(events.length>144)events.splice(0,72);
 }
 function frame(now){
    if(!busy&&s.playing&&!document.hidden){
       const dt=Math.max(0,now-last);
       if(dt>0){perf.push(dt);if(perf.length>360)perf.shift()}
       let end=s.t+Math.min(75,dt)*s.speed;
       dispatch(s.t,end);
       if(end>duration)end%=duration;
       s.t=end;draw();
    }
    last=now;requestAnimationFrame(frame);
 }
 document.addEventListener('visibilitychange',()=>{last=performance.now()});
 window.addEventListener('resize',()=>{if(!busy)draw()});
 async function cut(patch,title,note){
    await change({...patch,playing:false,cinema:true,audio:false});
    $('caption').textContent=title;$('filmNote').textContent=note;
    $('filmRate').textContent=(s.suit==='armor'?'T-51b':'Blue 13')+'   /   '+s.h+' px   /   '+s.speed+'×';
    draw();return snapshot();
 }
 function seek(t){
    if(s.playing){s.playing=false;controls();updateSound()}
    s.t=clamp(t,0,duration);draw();return snapshot();
 }
 function snapshot(){
   return {...s,busy,duration,frame:count,seen,focusTime,selection:memo,events:[...events],timing:[...perf],
     required:route?[...required().keys]:[],cells:route?.cells,stats:{...lib.stats},music:!!sound.trackReady,
     historyBytes:[...images.values()].reduce((v,im)=>v+im.width*im.height*4,0),audioState:sound.ctx?.state};
 }
 document.fonts.ready.then(setup).then(()=>{requestAnimationFrame(frame)}).catch(error);
 return {snapshot,change,cut,showClip,seek,available,lib};
})();
