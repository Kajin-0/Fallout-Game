'use strict';
(()=>{
  const $=id=>document.getElementById(id), bank=window.A01_BANK, ref=window.A01_REFERENCE||{};
  const canvas=document.querySelector('canvas'),g=canvas.getContext('2d');
  const link=new URLSearchParams(location.hash.slice(1));
  const heading=bank.headings;
  const opt=(key,label)=>new Option(label,key);
  const clamp=(a,b,c)=>Math.max(a,Math.min(b,c));
  const pad=n=>('0'+n).slice(-2);
  const before=c=>c.pre||(!c.study?c.frames:null);
  let actor,clip,source,keys,dirs,dir=clamp(-1,link.has('d')?Math.trunc(Number(link.get('d'))||0):1,5);
  let playing=true,loop=true,key=0,speed=1,advance=0,last=0,view='after',zoom=0;
  let pan=[0,0],drag=null,current=[],revision=0,dirty=true,loading=false;
  const cache=new Map();
  function image(file){
    if(cache.has(file)){
      const v=cache.get(file);cache.delete(file);cache.set(file,v);return v;
    }
    const im=new Image();
    im.decoding='async';im.src=file;
    const wait=im.decode().then(()=>im);
    cache.set(file,wait);
    while(cache.size>8)cache.delete(cache.keys().next().value);
    return wait;
  }
  const cellsFor=(frames,i,d)=>frames?.[i]?.[d]||null;
  const select=(id,name,v)=>{
    for(const b of $(id).querySelectorAll('button')){
      const on=name==='speed'?Number(b.dataset.speed)===v:b.dataset[name]===String(v);
      b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));
    }
  };
  function scene(){
    const original=source?.low,hi=source?.high,base=before(clip),latest=clip.frames;
    const afterName=clip.study?'A01 STUDY':clip.status==='fixed'?'A01 CHANGE':clip.status==='route'?'SEQUENCE':'A01';
    const first=['ORIGINAL',original,'#b8cce0'],second=['REMASTER',hi,'#b8cce0'];
    const third=['PRE-A01',base,'#d9cfb9'],fourth=[afterName,latest,'#a7dfc2'];
    if(view==='sources')return [first,second,third,fourth];
    if(view==='before')return [third];
    if(view==='pair')return [clip.study&&(hi||original)?hi?second:first:third,fourth];
    if(view==='overlay'){
      const [name,list]=base?third:hi?second:first;
      return [[name+'  +  A01',latest,'#a7dfc2',list]];
    }
    return [fourth];
  }
  const mark=()=>{dirty=true};
  function refresh(){
    const token=++revision;
    const groups=scene(),files=new Set();
    for(const data of groups)for(const rows of [data[1],data[3]]){
      if(!rows)continue;
      for(const row of rows)if(row)for(const c of row)if(c){
        files.add(c[0]);
        if(c[8])files.add(c[8][0]);
        if(c[10])files.add(c[10][0]);
      }
    }
    loading=true;$('loading').hidden=false;$('loading').textContent='Loading plates…';
    current=[];mark();
    Promise.all([...files].map(async p=>[p,await image(p)])).then(pics=>{
      if(token!==revision)return;
      current=groups;current.images=new Map(pics);loading=false;$('loading').hidden=true;
      advance=0;last=performance.now();mark();
    }).catch(e=>{
      if(token!==revision)return;
      $('loading').textContent='Missing or unreadable plate';console.error(e);
    });
  }
  function floor(x,y,w,h,ox,oy,ppm){
    g.save();
    const glow=g.createRadialGradient(ox,oy-h*.26,0,ox,oy-h*.26,Math.max(w,h)*.76);
    glow.addColorStop(0,'#35433e');glow.addColorStop(1,'#1a2423');
    g.fillStyle=glow;g.fillRect(x,y,w,h);
    if($('grid').checked){
      g.beginPath();
      const step=clamp(23,ppm*.45,170);
      for(let k=-Math.ceil((w+h*2.5)/step);k<=(w+h*2.5)/step;k++){
        for(const sign of [-1,1]){
          const s=sign*.407;
          g.moveTo(x,oy+s*(x-ox-k*step));g.lineTo(x+w,oy+s*(x+w-ox-k*step));
        }
      }
      g.strokeStyle='#a9cfb315';g.lineWidth=1;g.stroke();
      g.setLineDash([2,4]);g.strokeStyle='#bccdb540';g.beginPath();g.moveTo(x,oy);g.lineTo(x+w,oy);g.stroke();
      g.setLineDash([]);g.strokeStyle='#d9bb8199';
      g.beginPath();g.ellipse(ox,oy,ppm*.275,ppm*.106,0,0,Math.PI*2);g.stroke();
    }
    g.restore();
  }
  function plate(cell,ox,oy,ppm,alpha,nearest,marks){
    if(!cell)return;
    const [file,x,y,w,h,u,v,m,shadow,joints,ground]=cell,k=ppm/m;
    if(ground)plate(ground,ox,oy,ppm,alpha,false,false);
    if(shadow&&$('shadows').checked)plate(shadow,ox,oy,ppm,alpha,false,false);
    g.save();g.globalAlpha=alpha*(cell[11]??1);
    g.imageSmoothingEnabled=!nearest;g.imageSmoothingQuality='high';
    g.drawImage(current.images.get(file),x,y,w,h,ox-u*k,oy-v*k,w*k,h*k);
    g.restore();
    if(marks&&joints&&$('marks').checked){
      for(const [j,p] of Object.entries(joints)){
        if(!['grip','mount','muzzle','tip','bootA','bootB','belt'].includes(j))continue;
        const x=ox+p[0]*k,y=oy+p[1]*k;
        g.strokeStyle='#101614';g.lineWidth=1.6;
        g.fillStyle=j==='tip'||j==='muzzle'?'#ffb669':j==='belt'?'#fffed9':'#8eeee1';
        g.beginPath();g.arc(x,y,3.4,0,Math.PI*2);g.fill();g.stroke();
      }
    }
  }
  function bounds(){
    let x=.15,top=.15,low=.09;
    for(const entry of current)for(const rows of [entry[1],entry[3]]){
      if(!rows)continue;
      for(const row of rows)if(row)for(const d of dirs){
        const cell=row[d];if(!cell)continue;
        for(const layer of [cell,cell[8],cell[10]]){
          if(!layer)continue;
          const [,a,b,w,h,u,v,ppm]=layer;
          x=Math.max(x,u/ppm,(w-u)/ppm);top=Math.max(top,v/ppm);low=Math.max(low,(h-v)/ppm);
        }
      }
    }
    return {x,top,low};
  }
  function paint(){
    dirty=false;
    const W=canvas.clientWidth,H=canvas.clientHeight,D=Math.min(window.devicePixelRatio||1,2);
    if(canvas.width!==Math.round(W*D)||canvas.height!==Math.round(H*D)){
      canvas.width=Math.round(W*D);canvas.height=Math.round(H*D);
    }
    g.setTransform(D,0,0,D,0,0);g.clearRect(0,0,W,H);
    if(!current.length)return;
    const cols=dirs.length===1?1:W>H*1.04?3:2,rows=dirs.length/cols;
    const small=dirs.length>1&&current.length===4;
    const multiple=current.length===4&&(small||W<H*1.68);
    const n=multiple?2:current.length;
    const stacked=W<580&&dirs.length===1&&n===2&&!multiple;
    const across=stacked?1:n,deep=current.length/across;
    const w=W/(cols*across),h=H/(rows*deep);
    const B=bounds(),ny=small?18:30;
    const fit=Math.min((w-14)/(B.x*2),(h-ny-16)/(B.top+B.low));
    const ppm=zoom<0?(actor.ppm148||76.29):Math.max(1,fit)*(zoom||1);
    dirs.forEach((d,index)=>current.forEach(([label,data,color,under],p)=>{
      const x=((index%cols)*across+p%across)*w;
      const y=(Math.floor(index/cols)*deep+Math.floor(p/across))*h;
      const ox=x+w*.5+pan[0],oy=y+ny+(h-ny-8+Math.min(ppm,fit)*(B.top-B.low))/2+pan[1];
      g.save();g.beginPath();g.rect(x,y,w-1,h-1);g.clip();
      floor(x,y,w,h,ox,oy,ppm);
      const prior=cellsFor(under,key,d),active=cellsFor(data,key,d);
      if(prior)plate(prior,ox,oy,ppm,.68,under===source?.low,false);
      if(active)plate(active,ox,oy,ppm,prior ? .62 : 1,data===source?.low,true);
      if(!active&&!prior){
        g.fillStyle='#a8b9ae';g.font='12px monospace';g.textAlign='center';
        g.fillText(w>163?data?'— No paired key —':'— No source —':'—',x+w/2,y+h*.54);
      }
      g.fillStyle=color;g.font='600 '+(w<190?'10':'12')+'px monospace';
      g.textAlign='left';
      const prefix=w<143?label.split(' ')[0]:label;
      g.fillText(prefix,x+9,y+(small?13:20));
      g.textAlign='right';g.fillStyle='#e9e8d9';g.fillText(heading[d],x+w-9,y+(small?13:20));
      g.restore();
    }));
    $('scaleNote').textContent=zoom<0?'GAME   148':Math.round(ppm)+' PX / M';
  }
  function transport(){
    $('play').textContent=playing?'Pause':'Play';$('loop').classList.toggle('active',loop);
    $('scrub').value=key;
    const time=Math.round(clip.ms.slice(0,key).reduce((a,b)=>a+b,0));
    $('frameInfo').textContent=pad(key+1)+' / '+pad(keys)+'   ·   '+time+' ms';
    $('event').textContent=clip.events?.[key]||'';
    Array.from($('ticks').children).forEach((x,i)=>x.classList.toggle('selected',i===key));
    mark();
  }
  function fit(){
    pan=[0,0];zoom=0;$('zoom').value='0';mark();
  }
  function direction(d){
    dir=d;dirs=dir<0?[0,1,2,3,4,5]:[dir];select('dirs','dir',dir);mark();
  }
  function advanceHeading(turns){
    if(!clip.turn||!turns)return;
    const next=d=>((d+clip.turn*turns)%6+6)%6;
    if(dir===-1){dirs=dirs.map(next);mark()}
    else direction(next(dir));
  }
  function setView(mode){
    view=mode;select('views','view',view);refresh();
  }
  function setSpeed(n){
    speed=n;select('speeds','speed',speed);
  }
  function choose(id){
    clip=actor.clips.find(c=>c.id===id)||actor.clips[0];
    if(dir===-1)direction(dir);
    source=ref[actor.id]?.[clip.id];
    $('clip').value=clip.id;
    $('family').textContent=actor.title+'  /  '+clip.group;
    $('title').textContent=clip.title;
    $('tag').textContent=clip.label;
    $('notes').textContent=[clip.note,clip.clock,source?.note].filter(Boolean).join('  ·  ');
    $('field').disabled=!bank.playable||clip.live===false;
    $('field').title=clip.live===false?'This source has no verified field preview':'Open a local field preview in the game';
    $('ticks').replaceChildren();
    keys=clip.ms.length;key=0;advance=0;loop=!clip.once;
    $('scrub').max=keys-1;
    for(let i=0;i<keys;i++){
      const t=document.createElement('span');t.textContent=keys>19&&i%2?'':pad(i+1);
      if(clip.events?.[i])t.className='cue';
      $('ticks').appendChild(t);
    }
    for(const b of $('views').querySelectorAll('button')){
      const mode=b.dataset.view;
      b.disabled=mode==='sources'&&!source||mode==='before'&&!before(clip)||
          (mode==='pair'||mode==='overlay')&&!source&&!before(clip);
      if(b.disabled&&mode===view)view='after';
    }
    for(const b of $('list').querySelectorAll('button'))b.classList.toggle('active',b.dataset.key===clip.id);
    fit();transport();setView(view);
  }
  function filter(){
    const s=$('search').value.toLowerCase().trim(),group=$('group').value;
    const clips=actor.clips.filter(c=>(!s||(c.id+' '+c.title+' '+c.group).toLowerCase().includes(s))&&
      (!group||group===c.group||group==='studies'&&c.study||group==='changes'&&c.status==='fixed'||group==='routes'&&c.status==='route'));
    $('count').textContent=clips.length+' / '+actor.clips.length;
    const list=$('list');list.replaceChildren();
    let prev=null;
    for(const c of clips){
      if(c.group!==prev){
        const label=document.createElement('div');label.className='sectionTitle';label.textContent=c.group;
        list.appendChild(label);prev=c.group;
      }
      const button=document.createElement('button');
      button.dataset.key=c.id;button.title=c.group+' · '+c.title;
      button.classList.toggle('active',clip?.id===c.id);
      const dot=document.createElement('i'),name=document.createElement('span'),count=document.createElement('span');
      dot.className=c.status;name.textContent=c.title;count.textContent=c.ms.length;
      button.append(dot,name,count);button.onclick=()=>choose(c.id);
      list.appendChild(button);
    }
    if(!clips.length)list.textContent='No matching actions';
  }
  function character(id,key){
    const prior=key||clip?.id;
    actor=bank.actors.find(a=>a.id===id)||bank.actors[0];
    $('actor').value=actor.id;$('actorInfo').textContent=actor.note;
    $('search').value='';
    $('group').replaceChildren(opt('','All families'),opt('studies','New studies'),opt('changes','Changes'),opt('routes','Sequences'),
          ...[...new Set(actor.clips.map(c=>c.group))].map(s=>opt(s,s)));
    $('clip').replaceChildren(...actor.clips.map(c=>opt(c.id,c.group+'  /  '+c.title)));
    filter();choose(prior);
    $('list').querySelector('.active')?.scrollIntoView({block:'nearest'});
  }
  function step(index){
    playing=false;
    advanceHeading(Math.floor(index/keys));
    key=(index+keys)%keys;advance=0;transport();
  }
  function tick(t){
    const dt=Math.max(0,t-last);last=t;
    if(!loading&&playing&&!document.hidden){
      const end=loop&&(clip.cycle||keys)||keys;
      advance+=Math.min(dt,350)*speed;
      let change=false;
      while(advance>=clip.ms[key]){
        advance-=clip.ms[key];change=true;
        if(key+1>=end){
          if(loop){advanceHeading(1);key=0;continue}
          playing=false;advance=0;break;
        }
        key++;
      }
      if(change)transport();
    }
    if(dirty)paint();
    requestAnimationFrame(tick);
  }
  function bind(id,fn){$(id).onclick=fn}
  $('actor').replaceChildren(...bank.actors.map(a=>opt(a.id,a.title)));
  $('actor').onchange=e=>character(e.target.value);
  $('clip').onchange=e=>choose(e.target.value);
  $('group').onchange=filter;$('search').oninput=filter;
  $('zoom').onchange=e=>{zoom=Number(e.target.value);pan=[0,0];mark()};
  for(const k of ['marks','grid','shadows'])$(k).onchange=mark;
  for(const b of $('views').children)b.onclick=()=>setView(b.dataset.view);
  for(const b of $('speeds').children)b.onclick=()=>setSpeed(Number(b.dataset.speed));
  for(const i of [0,1,2,3,4,5,-1]){
    const b=document.createElement('button');
    b.dataset.dir=i;b.textContent=i===-1?'All six':heading[i];b.onclick=()=>direction(i);
    $('dirs').appendChild(b);
  }
  function toggle(){
    if(!playing&&!loop&&key===keys-1)key=0;
    playing=!playing;advance=0;transport();
  }
  bind('prev',()=>step(key-1));bind('next',()=>step(key+1));bind('home',()=>step(0));
  bind('play',toggle);bind('loop',()=>{loop=!loop;transport()});
  $('scrub').oninput=e=>step(Number(e.target.value));
  $('ruler').onpointerdown=e=>{
    e.preventDefault();$('ruler').setPointerCapture(e.pointerId);
    const move=e=>{
      const r=$('ruler').getBoundingClientRect();
      step(clamp(0,Math.floor((e.clientX-r.left)/r.width*keys),keys-1));
    };
    move(e);$('ruler').onpointermove=move;
    $('ruler').onlostpointercapture=()=>{$('ruler').onpointermove=null};
  };
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX-pan[0],e.clientY-pan[1]]};
  canvas.onpointermove=e=>{if(drag){pan=[e.clientX-drag[0],e.clientY-drag[1]];mark()}};
  canvas.onlostpointercapture=()=>drag=null;
  canvas.ondblclick=fit;
  bind('field',()=>{
    const params=new URLSearchParams({actor:actor.id,clip:clip.id,d:dir<0?1:dir,i:key,s:speed});
    window.open($('audio').value+'?motionLab=1&a01=1#'+params,'_blank','noopener');
  });
  bind('help',()=>$('guide').showModal());
  document.addEventListener('keydown',e=>{
    if($('guide').open||/INPUT|SELECT/.test(e.target.tagName)||e.metaKey||e.altKey||e.ctrlKey)return;
    if(e.key===' ')toggle();
    else if(e.key==='ArrowRight')step(key+1);
    else if(e.key==='ArrowLeft')step(key-1);
    else if(e.key==='Home')step(0);
    else if(e.key.toLowerCase()==='f')fit();
    else if(/^[0-6]$/.test(e.key))direction(Number(e.key)-1);
    else return;
    e.preventDefault();
  });
  if(!bank.playable){$('field').hidden=true;$('audio').hidden=true}
  $('edition').textContent=bank.playable?'Local game':'Review copy';
  new ResizeObserver(mark).observe(canvas);
  direction(dir);setSpeed(1);
  character(link.get('actor')||'Vault',link.get('clip')||'knife/Thrust');
  if(link.has('i'))step(clamp(0,Math.trunc(Number(link.get('i'))||0),keys-1));
  if(link.get('view')){
    const b=Array.from($('views').children).find(b=>b.dataset.view===link.get('view'));
    if(b&&!b.disabled)setView(b.dataset.view);
  }
  requestAnimationFrame(tick);
})();
