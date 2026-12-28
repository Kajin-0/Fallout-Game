// Offline inspection room. One simulation, four draws of the very same frame.
// Only this document owns a transport. No player controls are injected in play.
function deskFrame(fn){window.pumpFrame03=fn}
function deskStart(){
 const lab=document.createElement('div');lab.id='exposure-desk';document.body.append(lab);
 const dom=lab.attachShadow({mode:'open'}),D=q=>dom.querySelector(q);
 const baked=PumpRig.sheets().includes('rig');
 dom.innerHTML=`
 <style>
 :host{position:fixed;inset:0;z-index:999999;background:#131817;color:#ebebdd;overflow:auto;color-scheme:dark;cursor:default;font:16px system-ui,sans-serif}
 *{box-sizing:border-box}
 section{width:min(1512px,97%);margin:auto;min-height:100%;display:flex;flex-direction:column;justify-content:center;padding:24px 18px;gap:20px}
 header,nav,footer,.line,.tools{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
 .push{margin-inline-start:auto}
 header{justify-content:space-between;border-bottom:1px solid #465149;padding-bottom:14px}
 b,h1,h2{font:normal 26px Panel,sans-serif;margin:0}
 h1{font-size:clamp(27px,3.1vw,48px);letter-spacing:.014em;line-height:1.14}
 em,.note,code,.id{color:#b3c1b7;font:14px CRT,monospace;letter-spacing:.025em;font-style:normal}
 em,code{color:#e8be77}
 button,select{background:#242d2a;border:1px solid #4d5a52;padding:9px 15px;border-radius:3px;color:#e4e7da;font:18px Panel,sans-serif;cursor:pointer}
 button:hover,select:hover{border-color:#ebc887}
 button[aria-pressed=true],button.hot{background:#e4b874;color:#201a12;border-color:#e4b874}
 button:focus-visible,select:focus-visible{outline:2px solid #fff}
 label{display:flex;align-items:center;gap:10px;color:#bfcec3;font:14px CRT,monospace}
 .strip{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
 article{overflow:hidden;position:relative}
 h2{font-size:clamp(18px,1.6vw,25px);display:flex;align-items:center;gap:.5em;border-top:2px solid #546258;padding:10px 0}
 .keeper h2{border-top-color:#eac28b;color:#eac28b}
 .id{color:#9cac9e}
 canvas{display:block;width:100%;height:auto;background:#272b25;outline:1px solid #0a110d;outline-offset:-1px}
 .sub{color:#b1c1b7;margin:6px 0 0;font:14px CRT,monospace;line-height:1.5}
 .line{padding:14px 0;border-block:1px solid #415048}
 .poses{flex:1;min-width:275px;display:flex;gap:5px}
 .poses button{flex:1;padding:8px 0;font:17px CRT,monospace;border:none;border-bottom:3px solid #687269}
 .poses button[aria-pressed=true]{border-color:#f7d094}
 .time{min-width:141px;text-align:right}
 #read{min-width:110px;text-align:right;color:#ecd3a5;font:30px Panel,sans-serif}
 #play{min-width:100px}
 footer{line-height:1.5;justify-content:space-between}
 .note{line-height:1.5}
 @media(max-width:880px){section{padding:14px 8px;gap:12px}.strip{grid-template-columns:repeat(2,minmax(0,1fr))}.sub{font-size:12px}button,select{font-size:16px;padding:8px}.push{margin-left:0}}
 </style>
 <section>
 <header><div><em>LAST DRAW &nbsp; / &nbsp; PUMP STATION 07 &nbsp; · &nbsp; RIG 03</em><h1>Eight exposures</h1></div>
 <div class="tools"><label>Route <select id="path"><option value="turn">Keeper · NE into E</option>
 ${PumpRig.dirs.map((d,i)=>'<option value="'+i+'">'+d+' · full cycle</option>').join('')}
 <option value="cross">Change course</option><option value="hostile">Retreat · detection</option></select></label>
 <label>Body <select id="height"><option>96</option><option>148</option><option selected>214</option></select> px</label></div></header>
 <div class="strip">
 ${[['Original','User strip · reference matte'],['Direct 2D','PNG · played placement'],['Release v9','Existing walk atlas'],baked?['Snapshot rig','27 bones · armor']:['Input check','PNG · v9 placement']].map(([title,sub],i)=>
 '<article class="'+(i===1?'keeper':'')+'"><h2><span class="id">0'+(i+1)+'</span><span id="head'+i+'">'+title+'</span></h2><canvas id="lane'+i+'" width="348" height="352"></canvas><p class="sub" id="tag'+i+'">'+sub+'</p></article>').join('')}
 </div>
 <div class="line">
 <button id="play" class="hot">Pause</button><button id="prev" aria-label="Previous exposure">−80</button><button id="next" aria-label="Next exposure">+80</button>
 <div class="poses">${Array.from({length:8},(_,i)=>'<button data-key="'+i+'" aria-label="Pose '+(i+1)+'">'+(i+1)+'</button>').join('')}</div>
 <div id="read"></div><code class="time"></code></div>
 <nav>
 <button id="reset">Restart</button><button id="loop" aria-pressed="true">Repeat</button>
 <label>Direct <select id="placement"><option value="played">Played</option><option value="fit">Supplied fit</option><option value="raw">v9 placement</option></select></label>
 ${baked?'<label>Rig <select id="look"><option value="rig">T-51b</option><option value="blue">Blue 13</option></select></label>':''}
 <button id="shade" aria-pressed="true">Shadow</button>
 <button id="magnify" aria-pressed="false">Detail</button>
 <span class="push note">Space &nbsp; Play / pause &nbsp; · &nbsp; ← → &nbsp; Step</span>
 </nav>
 <footer><span class="note" id="caption"></span><span class="note">Project clock &nbsp; 80 ms / pose &nbsp; · &nbsp; 320 ms / hex &nbsp; · &nbsp; 640 ms / cycle</span></footer>
 </section>`;
 const dirs=PumpRig.dirs,vectors=[[42,-40],[84,0],[42,40],[-42,40],[-84,0],[-42,-40]];
 let paused=false,loop=true,shadow=true,zoom=false,ms=0,end=0,length=0,last=0,frames=0,change=false;
 const path=()=>D('#path').value,h=()=>+D('#height').value;
 const list=()=>['source',D('#placement').value,'v9',baked?D('#look').value:'raw'];
 const board=Array.from(dom.querySelectorAll('canvas'),c=>c.getContext('2d'));
 const keys=Array.from(dom.querySelectorAll('[data-key]'));
 // Take the layer immediately below the actor, then use the real yard draw
 // four times with one shared world, phase, particles and on-screen root.
 const underneath=document.createElement('canvas');underneath.width=388;underneath.height=386;
 const base=underneath.getContext('2d');
 let view={},skipping=false;
 const original=unit;
 unit=(p,n)=>{
   if(n||skipping)return original(p,n);
   const x=Math.round(p.x)-190,y=Math.round(p.y)-287;
   base.clearRect(0,0,388,386);base.drawImage(canvas,x,y,388,386,0,0,388,386);
   const reads=[];
   for(const [i,name] of list().entries()){
     PumpRig.select(name);
     original(p,0);
     const g=board[i],factor=zoom?1.4:1;
     g.save();g.scale(factor,factor);g.imageSmoothingQuality='high';
     const l=Math.round(174/factor)-Math.round(p.x),t=Math.round(176/factor+h()*.46)-Math.round(p.y);
     const w=348/factor,q=352/factor;
     g.drawImage($('#plate'),-l,-t,w,q,0,0,w,q);
     g.drawImage(canvas,-l,-t,w,q,0,0,w,q);g.restore();
     reads.push(PumpRig.snapshot());
     ctx.clearRect(x,y,388,386);ctx.drawImage(underneath,x,y);
   }
   PumpRig.select('played');
   const {row,n:pose}=reads[1];
   view={route:path(),time:ms,duration:end,walk:length,pose,dir:dirs[row],x:p.x,y:p.y,phase:p.phase,reads,height:h(),combat:inBattle()};
   D('#read').textContent=dirs[row]+'   '+(pose?'0'+pose:'idle');
   D('.time').textContent=Math.round(ms)+' / '+end+' ms';
   keys.forEach((b,i)=>b.setAttribute('aria-pressed',i===pose-1));
   D('#caption').textContent=pose?'Four views · same Pump 07 draw · '+(zoom?'1.4× detail':'normal scale'):'Rest · all lanes use the game’s T-51b idle';
 };
 // Keep the comparison silent and reconstruct every seek via field.advance.
 wantSound=false;
 const origin=(x,y)=>{const c=nearest(x,y);Object.assign(player,{cell:c,x:c.x,y:c.y})};
 const near=c=>{const a=findPath(c,state.combat.foe.cell);return a.length<=5};
 function reset(){
   restart();setSize(h());ms=0;change=false;
   let r=path(),start,dest;
   if(r==='turn'){origin(579,671);dest=nearest(873,471);length=1920}
   else if(r==='hostile'){origin(873,471);dest=nearest(789,631);length=640}
   else if(r==='cross'){origin(579,671);dest=nearest(873,471);length=1280}
   else {
     const [u,v]=vectors[+r],options=[];
     for(const c of cells){
       const one=c.near.find(d=>d.x===c.x+u&&d.y===c.y+v);
       const two=one?.near.find(d=>d.x===one.x+u&&d.y===one.y+v);
       if(two&&![c,one,two].some(near)&&findPath(c,two)[0]===one)options.push([c,two,dist(one.x-505,one.y-568)]);
     }
     options.sort((a,b)=>a[2]-b[2]);[start,dest]=options[0];origin(start.x,start.y);length=640;
   }
   navigate(dest);end=length+(loop&&/^\d$/.test(r)?0:320);previous=10000;
   window.noDeskShadow=!shadow;pumpFrame03(previous);
 }
 function run(target){
    while(ms<target-1e-7){
      if(path()==='cross'&&!change&&ms>=420-1e-7){
        change=true;navigate(nearest(495,591));
        length=320*(2+route.length-1);end=length+320;
      }
      const next=Math.min(target,ms+40,ms<420?420:Infinity);
      skipping=next<target-40&&next<length-40;
      ms=next;pumpFrame03(10000+ms);skipping=false;
    }
 }
 function seek(value){
   const t=Math.min(end,Math.max(0,value));
   reset();run(t===end&&end===length?0:t);last=0;return snapshot();
 }
 function pause(on=true){paused=on;last=0;D('#play').textContent=paused?'Play':'Pause'}
 function step(dir){pause();let t=(Math.floor((ms+.000001)/80)+dir)*80;
    if(t<0)t=length-80;
    return seek(t>end||t===end&&end===length?0:t)}
 function update(){
   D('#tag1').textContent='PNG · '+D('#placement').selectedOptions[0].text;
   if(baked)D('#tag3').textContent='27 bones · '+D('#look').selectedOptions[0].text;
 }
 function snapshot(){return {...view,paused,loop,shadow,zoom,frames,stats:PumpRig.stats}}
 function select(r,height=h()){
   D('#path').value=String(r);D('#height').value=String(height);last=0;
   reset();return snapshot()
 }
 function sample(t){pause();if(t<ms)return seek(t);run(Math.min(end,t));return snapshot()}
 function toggle(){if(paused&&ms>=end)seek(0);pause(!paused)}
 D('#play').onclick=toggle;D('#reset').onclick=()=>seek(0);
 D('#prev').onclick=()=>step(-1);D('#next').onclick=()=>step(1);
 for(const id of ['height','path'])D('#'+id).onchange=()=>select(path());
 for(const id of ['placement','look'])if(D('#'+id))D('#'+id).onchange=()=>{update();seek(ms)};
 for(const [i,b] of keys.entries())b.onclick=()=>{pause();seek(Math.min(Math.floor(ms/640),Math.floor((length-1)/640))*640+i*80)};
 function toggleButton(name,cb){const b=D('#'+name);b.onclick=()=>{b.setAttribute('aria-pressed',cb());seek(ms)}}
 toggleButton('loop',()=>loop=!loop);toggleButton('shade',()=>shadow=!shadow);toggleButton('magnify',()=>zoom=!zoom);
 window.addEventListener('keydown',e=>{
   if(e.ctrlKey||e.metaKey||e.altKey)return;
   e.stopImmediatePropagation();if(e.composedPath()[0].tagName==='SELECT')return;
   if(e.key===' '){toggle();e.preventDefault()}
   else if(['ArrowLeft','ArrowRight'].includes(e.key)){step(e.key==='ArrowLeft'?-1:1);e.preventDefault()}
 },true);
 // A live display may skip paint instants. The plate clock never adds poses.
 function tick(t){
    if(!paused&&!document.hidden&&last){
      const goal=ms+Math.min(t-last,75);
      if(goal>=end){if(loop){const carry=goal-end;reset();run(carry)}else{run(end);pause()}}
      else run(goal);
    }
    frames++;last=t;requestAnimationFrame(tick);
 }
 document.querySelector('main').inert=true;
 window.Desk03={snapshot,pause,step,seek,select,sample,click:id=>D('#'+id).click()};
 reset();update();requestAnimationFrame(tick);
}
