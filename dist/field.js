'use strict';
const $=s=>document.querySelector(s),field=$('#field'),canvas=$('#scene'),ctx=canvas.getContext('2d'),world=$('#world');
const audio=new Soundscape(), art={};

const targets={
 cache:{examine:'A canvas flap sticks out under one of the lids.',label:'Search the drums',x:1515,y:660,box:[1364,681,1672,868],anchor:[1300,727]},
 pump:{examine:'Steam escapes around the handwheel. There are two gauges.',label:'Inspect pump',x:367,y:329,box:[64,213,446,528],anchor:[478,541]},
 keeper:{examine:'Her gauntlet has worn the paint off the doorframe.',label:'Talk to Mara Voss',x:1036,y:291,box:[967,328,1105,555],anchor:[883,564]},
 hatch:{examine:'A small service hatch is set into the doors.',label:'Check service hatch',x:855,y:204,box:[818,136,1196,376],anchor:[823,427]},
 console:{examine:'Two painted pipes lead east from the console.',label:'Use terminal',x:1480,y:314,box:[1407,339,1580,602],anchor:[1357,627]}
};
const npc={x:1036,y:540};
let lastWidth=0,lastHeight=0;
let now=0,sceneScale=1,offsetX=0,offsetY=0,armorSize=214,pan=0,gridOn=false,hintTimer,tracked='',pointer,swipe,ready=false,player,plan,route,particles,previous=0;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const limit=(x,low,high)=>Math.max(low,Math.min(high,x));
const dist=(x,y)=>Math.hypot(x,y*1.9);
const inside=(x,y)=>{
  const border=[[81,620],[292,562],[460,489],[477,355],[598,366],[681,411],[888,386],[1112,417],[1290,481],[1364,520],[1364,615],[1535,660],[1340,754],[1230,824],[311,824],[181,705],[78,664]];
  let hit=false;
  for(let i=0,j=border.length-1;i<border.length;j=i++){
    const [a,b]=border[i],[c,d]=border[j];
    if((b>y)!=(d>y) && x<(c-a)*(y-b)/(d-b)+a)hit=!hit;
  }
  return hit && dist(x-npc.x,y-npc.y)>123;
};
// Pointy-top hexes in projected world coordinates. Odd rows move half a tile.
const cells=[];
for(let row=0;row<=12;row++) for(let col=0;col<19;col++){
  const x=75+col*84+(row%2)*42,y=351+row*40;
  if(inside(x,y))cells.push({x,y,col,row});
}
cells.forEach(c=>c.near=cells.filter(b=>b!==c&&Math.abs(c.y-b.y)<=40&&Math.abs(c.x-b.x)<=84));
const nearest=(x,y)=>cells.reduce((a,b)=>dist(b.x-x,b.y-y)<dist(a.x-x,a.y-y)?b:a);
for(const [id,t] of Object.entries(targets)){
  t.cell=nearest(...t.anchor);
  const m=document.createElement('button');
  m.className='mark'; m.dataset.id=id;m.setAttribute('aria-label',t.label);
  m.style.left=t.x+'px';m.style.top=t.y+'px';m.onclick=()=>go(id);
  m.onfocus=()=>{
    if(!ready||!m.matches(':focus-visible'))return;
    // Center off-screen targets when keyboard navigation crosses the yard.
    field.scrollLeft=field.scrollTop=0;
    const mid=field.clientWidth/2;
    if(Math.abs(t.x*sceneScale+offsetX-mid)>mid-28){pan=(836-t.x)*sceneScale;fit()}
    hint(id,true);
  };
  m.onblur=()=>hint('');$('#markers').append(m);t.marker=m;
}
function findPath(a,b){
  const todo=[a], from=new Map([[a,null]]);
  for(let n=0;n<todo.length;n++){
    const u=todo[n];if(u===b)break;
    const next=u.near.slice().sort((p,q)=>dist(p.x-b.x,p.y-b.y)-dist(q.x-b.x,q.y-b.y));
    for(const v of next)if(!from.has(v)){todo.push(v);from.set(v,u)}
  }
  if(!from.has(b))return [];
  let path=[];for(let v=b;v!==a;v=from.get(v))path.unshift(v);
  return path;
}
function resetField(){
  // Keep both actors framed on a narrow phone without changing the navigation mesh.
  const portrait=field.clientWidth<field.clientHeight;
  const start=nearest(portrait?limit(npc.x+174-field.clientWidth/sceneScale,655,800):570,692);
  player={x:start.x,y:start.y,cell:start,dir:1,row:1,moving:false,phase:0,step:-1};
  route=[];particles=[];plan=null;pointer=null;pan=portrait?(836-(start.x+npc.x)/2)*sceneScale:0;setSize(armorSize);hint('');
}
function fit(){
  const w=field.clientWidth,h=field.clientHeight;
  sceneScale=Math.max(h/941,w/1672);
  if(w/h>2.48)sceneScale=h/673;
  if(w/h<1.48)sceneScale=Math.max(w/1560,h/941);
  offsetX=(w-sceneScale*1672)/2;offsetY=(h-sceneScale*941)/2;
  if(player&&(lastWidth!==w||lastHeight!==h))pan=(836-player.x)*sceneScale;
  lastWidth=w;lastHeight=h;
  pan=limit(pan,Math.min(offsetX,0),Math.max(-offsetX,0));
  if(offsetX<0)offsetX+=pan;
  if(h<sceneScale*861)offsetY-=Math.min(47*sceneScale,(sceneScale*861-h)*.5);
  world.style.transform='translate('+offsetX+'px,'+offsetY+'px) scale('+sceneScale+')';
  for(const t of Object.values(targets))t.marker.style.scale=Math.max(.79,Math.min(1.7,.79/sceneScale));
}
function setSize(n){
  armorSize=n;
  targets.keeper.y=npc.y-n-34;
  targets.keeper.marker.style.top=targets.keeper.y+'px';
  targets.keeper.box=[npc.x-.31*n,npc.y-n,npc.x+.31*n,npc.y+12];
  fit();
}
function hint(id,instant=false){
  if(id&&tracked===id&&!instant)return;
  clearTimeout(hintTimer);tracked=id;
  const line=$('#hint');line.hidden=true;$('#oldline').hidden=false;
  if(!id)return;
  const draw=()=>{
    if(tracked!==id||$('#modal').open)return;
    line.textContent=targets[id].label;line.hidden=false;$('#oldline').hidden=true;
  };
  if(instant)draw();else hintTimer=setTimeout(draw,215);
}
function navigate(cell,id=''){
  if(!ready||$('#modal').open)return;
  startAudio();hint('');pointer=null;
  plan=id;
  const origin=player.moving&&route.length?route[0]:player.cell;
  const rest=findPath(origin,cell); route=origin===player.cell?rest:[origin,...rest];
  if(!route.length){arrive();return}
  if(!player.moving)previous=performance.now();
  audio.play('select');player.moving=true;
}
function arrive(){
  player.moving=false;player.step=-1;
  if(plan){
    const t=targets[plan];player.dir=t.x>=player.x?1:-1;
    player.row=plan==='cache'?1:-1;
    const id=plan;plan=null;interact(id);
  }else plan=null;
}
function go(id){navigate(targets[id].cell,id)}
function locate(e){
  const box=field.getBoundingClientRect();
  const x=(e.clientX-box.left-offsetX)/sceneScale,y=(e.clientY-box.top-offsetY)/sceneScale;
  for(const id of ['keeper','hatch','pump','console','cache']){
    const t=targets[id], [a,b,c,d]=t.box;
    if((x>a&&x<c&&y>b&&y<d)||(gridOn&&Math.hypot(x-t.x,y-t.y)<36))return {id};
  }
  const cell=nearest(x,y);
  return {cell:dist(cell.x-x,cell.y-y)<130?cell:null};
}
field.addEventListener('pointerdown',e=>{if(!e.target.closest('button')&&e.button===0)swipe={x:e.clientX,pan,drag:false}});
field.addEventListener('pointermove',e=>{
 if(!ready)return;
 if(swipe&&Math.abs(e.clientX-swipe.x)>6&&field.clientWidth<sceneScale*1520){
   swipe.drag=true;const edge=(sceneScale*1672-field.clientWidth)/2;
   pan=limit(swipe.pan+e.clientX-swipe.x,-edge,edge);fit();hint('');pointer=null;return;
 }
 if(e.pointerType==='touch'){pointer=null;hint('');return}
 const r=locate(e);hint(r.id||'');pointer=r.cell;field.style.cursor=r.id?'pointer':r.cell?'crosshair':'default';
});
field.addEventListener('pointerup',e=>{
  const down=swipe;swipe=null;if(!down||down.drag||e.target.closest('button')||!ready)return;
  let hit=locate(e);if(hit.id)go(hit.id);else if(hit.cell)navigate(hit.cell);
});
field.addEventListener('contextmenu',e=>{
  if(!ready||$('#modal').open)return;
  e.preventDefault();const {id}=locate(e);
  if(!id)return;
  startAudio();hint('');audio.play('tick');
  const text=id==='cache'&&state.searched?'Only an old bottle cap remains.':
    id==='hatch'&&state.tag?'The tag left a clean rectangle in the rust.':
    id==='pump'&&state.primed?'The main pressure gauge is steady.':targets[id].examine;
  update(text);
});
field.onpointercancel=()=>{swipe=null};
field.onpointerleave=()=>{swipe=null;pointer=null;hint('')};
window.addEventListener('resize',fit);
new ResizeObserver(fit).observe(field);
function advance(dt){
 if(!player.moving)return;
 let budget=dt*(195+armorSize*.49);
 while(budget>0&&route.length){
   const dest=route[0],dx=dest.x-player.x,dy=dest.y-player.y;
   const d=dist(dx,dy),f=Math.min(1,budget/Math.max(d,.0001));
   // Hold the facing through alternating half-hexes on vertical routes.
   const lateral=route.at(-1).x-player.cell.x;
   if(!dy||Math.abs(lateral)>42||!player.row||Math.sign(dy)!==player.row||route.length===1&&player.step===-1)
     player.dir=Math.sign(dy?lateral:dx)||Math.sign(dx)||player.dir;
   player.row=Math.sign(dy);
   player.x+=dx*f;player.y+=dy*f;
   player.phase=(player.phase+Math.min(budget,d)/(Math.max(90,armorSize)*1.15))%1;
   if(player.step!==Math.floor(player.phase*2)){
     audio.play('step');player.step=Math.floor(player.phase*2);
     for(let j=0;j<7;j++)particles.push({x:player.x+Math.random()*38-19,y:player.y-4,vx:Math.random()*52-17,vy:-8-Math.random()*26,t:0});
   }
   budget-=d;if(f<1)break;
   player.cell=route.shift();player.x=dest.x;player.y=dest.y;
   if(!route.length)arrive();
 }
 const w=field.clientWidth,px=player.x*sceneScale+offsetX;
 if(w<sceneScale*1520&&(px<w*.2||px>w*.8)){
   const edge=(sceneScale*1672-w)/2;pan=limit(pan+limit(px,w*.2,w*.8)-px,-edge,edge); fit();
 }
}
// Cut geometry is in the supplied 2048px frames. Keep cast shadows out of the silhouette.
const leg='L1283 1001 1282 1074 1290 1145 1301 1230 Q1334 1251 1323 1304 Q1346 1336 1331 1390 L1323 1428 1316 1501 1339 1555 1349 1581 1374 1604 1378 1619 Q1406 1644 1407 1669 L1416 1716 1347 1745 Q1276 1750 1220 1709 L1217 1698 1158 1666 1128 1636 1120 1612 1139 1577 1126 1548 1138 1486 1128 1446 1111 1423 1116 1343 1144 1303 1095 1231 1047 1155 1016 1111 986 1094 957 1226 920 1333 915 1374 903 1416 902 1441 878 1499 849 1538 846 1618 840 1680 862 1766 872 1846 849 1870 776 1882 739 1878 684 1853 662 1827 656 1795 634 1788 630 1750 642 1720 634 1664 644 1643 665 1634 670 1609 665 1531 672 1487 710 1396 724 1354 745 1350 739 1237 744 1126 753 1073 773 974 771 945 784 930 808 929 816 880 829 858 813 829 785 789 747 831 695 872 710 889 690 1054 715 1085 717 1144 710 1154 690 1136 676 1107 683 1147 700 1187 694 1197 660 1186 617 1169 598 1142 596 1072 612 1058 583 1057 575 988 555 945 550 862 554 813 576 793 585 770 620 710 597 696 592 674 619 611 Z';
const masks=[
'M619 611 L591 608 Q580 544 620 528 Q745 461 827 460 L845 472 870 448 912 405 Q944 283 1042 308 Q1090 324 1108 380 L1290 365 Q1344 390 1355 480 L1353 519 1340 543 1344 576 1296 608 1313 711 1323 726 1315 800 1304 914 1290 921 1292 990 '+leg,
'M619 611 L590 572 Q620 470 692 432 Q704 361 826 317 Q834 286 886 280 Q987 225 1095 273 L1164 276 Q1304 286 1344 408 Q1364 494 1325 541 Q1363 598 1296 632 L1313 709 1324 730 1313 821 1304 914 1290 921 1292 990 '+leg
];
// Layer masks are applied by the renderer. The uploaded WebP textures stay intact.
function stand(img,i){
  const c=document.createElement('canvas');c.width=920;c.height=1650;
  const g=c.getContext('2d');g.translate(-522,-240);
  g.clip(new Path2D(masks[i]+' M1155 863 L1185 811 1206 882 1208 914 1221 924 1215 948 1183 899 1171 876Z'),'evenodd');
  g.drawImage(img,0,0);return c;
}
function cropSheet(img,columns,rows=2){
  const work=document.createElement('canvas');work.width=img.width;work.height=img.height;
  const g=work.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0);
  const px=g.getImageData(0,0,img.width,img.height),data=px.data;
  // Reject faint transparent noise between frames in the generated atlas.
  for(let i=3;i<data.length;i+=4)if(data[i]<80)data[i]=0;
  g.putImageData(px,0,0);
  const frames=[];
  for(let j=0;j<columns*rows;j++){
    let top=1e4,left=1e4,right=0,bottom=0,sx=0,num=0;
    const x0=Math.round((j%columns)*img.width/columns),x1=Math.round((j%columns+1)*img.width/columns);
    const y0=j>=columns?Math.ceil(img.height/2):0,dh=Math.floor(img.height/2);
    for(let y=y0;y<y0+dh;y++)for(let x=x0;x<x1;x++){
      if(data[(y*img.width+x)*4+3]<167)continue;
      top=Math.min(top,y);left=Math.min(left,x);right=Math.max(right,x);bottom=Math.max(bottom,y);
      if(y>y0+dh*.35&&y<y0+dh*.46){sx+=x;num++}
    }
    if(!num||right<=left||bottom<=top)throw Error('Empty animation cell '+j);
    const c=document.createElement('canvas');c.width=right-left+5;c.height=bottom-top+5;
    c.getContext('2d').drawImage(work,2-left,2-top);c.pivot=(sx/num-left+2)/c.height;
    frames.push(c);
  }return frames;
}
function drawHex(p,color,fill=false){
  ctx.beginPath();
  for(let i=0;i<=6;i++){const a=Math.PI*(.5+i/3);ctx.lineTo(p.x+47*Math.cos(a),p.y+25.5*Math.sin(a))}
  ctx.lineWidth=2.3;ctx.strokeStyle=color;ctx.stroke();if(fill){ctx.fillStyle='rgba(255,202,98,.19)';ctx.fill()}
}
function glow(x,y,r,c,alpha=1){
  const f=ctx.createRadialGradient(x,y,0,x,y,r);f.addColorStop(0,c);f.addColorStop(1,'rgba(0,0,0,0)');
  ctx.globalAlpha=alpha;ctx.fillStyle=f;ctx.fillRect(x-r,y-r,2*r,2*r);ctx.globalAlpha=1;
}
// Cache the resized atlas and each matching umbra. The render loop uses small texture blits.
const cache=new WeakMap();
function prepareTexture(img,h) {
  const key=Math.min(img.height,Math.round(h*2));
  let set=cache.get(img);
  if(!set){set=new Map();cache.set(img,set)}
  if(set.has(key))return set.get(key);
  const body=document.createElement('canvas'),shade=document.createElement('canvas');
  body.width=shade.width=Math.round(img.width*key/img.height);
  body.height=shade.height=key;
  const b=body.getContext('2d'),g=shade.getContext('2d');
  b.imageSmoothingQuality='high';b.drawImage(img,0,0,body.width,key);
  g.drawImage(body,0,0);g.globalCompositeOperation='source-in';g.fillStyle='#140f0b';g.fillRect(0,0,body.width,key);
  set.set(key,{body,shade});return set.get(key);
}
// Frame zero of the rear sequence is the planted idle. Each stride
// alternates the support leg, with toe lift and a passing pose in between.
const rearStride=[4,6,5,3,2,0];
function unit(p,n){
  const walk=p.moving,dir=n?(player.x<npc.x?-1:1):p.dir;
  const away=!n&&p.row<0;
  let texture=n?art.dark:art.light;
  if(away)texture=art.rear[walk?rearStride[Math.floor(p.phase*6)]:0];
  else if(walk){
    const f=Math.floor(p.phase*8),s=Math.floor(p.phase*6);
    texture=p.row===0?art.lateral[f]:art.diagonal[[0,1,2,5,3,4][s]];
  }
  const h=armorSize*(n?1.025:1);
  const breath=reduced?0:Math.sin(now*1.85+n*3.8);
  const height=h+(walk?-5+3*Math.cos(4*Math.PI*p.phase):1.35*breath);
  const w=height*texture.width/texture.height,pivot=texture.pivot!==undefined?texture.pivot*height:w*.5;
  const {body,shade}=prepareTexture(texture,h);
  ctx.save();ctx.translate(Math.round(p.x),Math.round(p.y));
  ctx.save();
  ctx.globalAlpha=.51;ctx.transform(dir*.97,walk?-.025:-.09,-.57,.225,0,walk?-h*.032:-h*.051);
  ctx.drawImage(shade,-pivot,-height,w,height);ctx.restore();
  ctx.save();ctx.scale(dir,.37);glow(0,-h*.17,h*.39,'#100902',.55);
  if(!walk&&!away){
    glow(-h*.135,-h*.069,h*.17,'#0c0705',1);
    glow(h*.172,-h*.283,h*.17,'#0c0705',1);
    ctx.fillStyle='#1c120ec9';
    for(const [x,y] of [[-.133,-.07],[.175,-.285]]){
      ctx.beginPath();ctx.ellipse(x*h,y*h,.068*h,.059*h,.14,0,2*Math.PI);ctx.fill()
    }
  }
  ctx.restore();
  if(!n&&gridOn){
    ctx.lineWidth=3;ctx.strokeStyle='rgba(72,41,9,.82)';ctx.beginPath();ctx.ellipse(0,-h*.057,h*.368,h*.155,0,0,Math.PI*2);ctx.stroke();
    ctx.lineWidth=2.6;ctx.strokeStyle='#ffdb83';ctx.setLineDash([h*.14,6,h*.19,5]);ctx.lineDashOffset=-now*3;ctx.stroke();ctx.setLineDash([]);
  }
  ctx.scale(dir,1);ctx.drawImage(body,Math.round(-pivot),Math.round(-height),Math.round(w),Math.round(height));
  ctx.restore();
}
function frame(ms){
 if(document.hidden||$('#modal').open||(!player.moving&&ms-previous<38) ){if($('#modal').open) previous=ms;requestAnimationFrame(frame);return}
 now=ms*.001;const dt=Math.min(.34,Math.max(0,(ms-previous)/1000));previous=ms;
 advance(dt);
 ctx.clearRect(0,0,1672,941);
 ctx.imageSmoothingQuality='low';
 ctx.globalCompositeOperation='lighter';
 glow(1034,159,58,'#ff910c',.37+.04*Math.cos(now*8));glow(1482,414,76,'#75ff38',.17+.04*Math.sin(now*13));
 if(state.primed)glow(373,418,48,'#ffe548',.2+.12*Math.sin(now*3));
 ctx.globalCompositeOperation='source-over';
 if(!reduced){
  for(let n=0;n<78;n++){
    const x=(n*551+now*(14+n%9*1.5))%1760-50,y=(n*197)%862+25+Math.sin(now+n)*6;
    ctx.fillStyle='rgba(255,233,171,'+(.22+.16*Math.cos(n+now*1.7))+')';ctx.fillRect(x,y,1.9,1.5);
  }
  particles=particles.filter(a=>(a.t+=dt)<.57);
  for(let a of particles){a.x+=dt*a.vx;a.y+=dt*a.vy;glow(a.x,a.y,12+a.t*28,'#fbd8a6',.26*(1-a.t/.57))}
 }
 if(gridOn)cells.forEach(c=>drawHex(c,'#ffebbd57'));
 const path=route.length?route:pointer?(gridOn?findPath(player.cell,pointer):[pointer]):[];
 if(path.length){
   ctx.fillStyle='#ffe09a';ctx.strokeStyle='#462f16';ctx.lineWidth=1.4;
   if(gridOn)for(const c of path.slice(0,-1)){ctx.beginPath();ctx.arc(c.x,c.y,4,0,6.29);ctx.fill();ctx.stroke()}
   drawHex(path.at(-1),route.length?'#ffdf95':'#f5e5af9c',!!route.length);
 }
 if(npc.y>player.y){unit(player,0);unit(npc,1)}else{unit(npc,1);unit(player,0)}
 requestAnimationFrame(frame);
}
function skin(){
  const c=document.createElement('canvas');c.width=157;c.height=151;
  const g=c.getContext('2d'),p=g.createImageData(157,151);
  for(let i=0;i<p.data.length;i+=4){
    const noise=128+(Math.random()+Math.random()-1)*100;
    p.data[i]=p.data[i+1]=p.data[i+2]=noise;p.data[i+3]=255;
  }g.putImageData(p,0,0);document.documentElement.style.setProperty('--grain','url('+c.toDataURL()+')');
}
async function boot(){
  skin();
  fit();const images=await Promise.all(['T-51b.webp','Enclave.webp','walk.png','side.png','rear.png'].map(async name=>{
    const img=new Image();img.src='art/'+name;await img.decode();return img;
  }));
  art.rear=cropSheet(images[4],4);
  art.light=stand(images[0],0);art.dark=stand(images[1],1);
  art.diagonal=cropSheet(images[2],6,1);art.lateral=cropSheet(images[3],4);
  paintFace();
  await $('#plate').decode();ready=true;restart();$('#loading').hidden=true;
  requestAnimationFrame(frame);
}
