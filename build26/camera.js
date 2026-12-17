// Camera movement stays in screen space. fit() bounds the view to the plate.
const keys26=new Set();
let edge26=null,prevPan26=0;
function stopPan26(){edge26=null;keys26.clear();prevPan26=0}
function panAllowed26(){
 return ready&&!document.hidden&&!modal.open&&!gate18&&!motion20&&!yardMenuOpen16&&
  !swipe&&!player.moving&&!state.ending&&!state.combat.action&&(!inBattle()||state.combat.turn==='player');
}
function panBy26(dx,dy){
 const x=offsetX,y=offsetY;
 if(field.clientWidth+.1>=1672*sceneScale)dx=0;
 if(field.clientHeight+.1>=941*sceneScale)dy=0;
 if(!dx&&!dy)return;
 pan-=dx;cameraY22+=dy/sceneScale;fit();
 if(x===offsetX&&y===offsetY)return;
 pointer=null;worldMouse16=null;clearSight();hint('');previewAP16(0);
}
function scrollMap26(ms){
 if(!edge26&&!keys26.size)return;
 if(!panAllowed26()){stopPan26();return}
 const dt=Math.min(50,ms-(prevPan26||ms));prevPan26=ms;
 const a=keys26.size?[Number(keys26.has('ArrowRight'))-Number(keys26.has('ArrowLeft')),
  Number(keys26.has('ArrowDown'))-Number(keys26.has('ArrowUp'))]:ms>=edge26.after?[edge26.x,edge26.y]:[0,0];
 const speed=dt*.64*sceneScale;
 if(a[0]||a[1])panBy26(a[0]*speed,a[1]*speed);
}
window.addEventListener('keydown',e=>{
 if(!/^Arrow(Left|Right|Up|Down)$/.test(e.key)||e.ctrlKey||e.metaKey||e.altKey||!panAllowed26())return;
 e.preventDefault();edge26=null;
 if(!keys26.has(e.key)){
  keys26.add(e.key);
  const step=36*sceneScale;
  panBy26(e.key==='ArrowLeft'?-step:e.key==='ArrowRight'?step:0,e.key==='ArrowUp'?-step:e.key==='ArrowDown'?step:0);
 }
},true);
window.addEventListener('keyup',e=>keys26.delete(e.key),true);
window.addEventListener('blur',stopPan26);
window.addEventListener('pointerdown',stopPan26,true);
window.addEventListener('resize',stopPan26);
document.addEventListener('visibilitychange',stopPan26);
window.addEventListener('pointermove',e=>{
 if(e.buttons||e.pointerType!=='mouse'||!panAllowed26()){edge26=null;return}
 const r=field.getBoundingClientRect(),x=e.clientX,y=e.clientY;
 const hx=x<r.left+14?-1:x>=r.right-14?1:0;
 const vy=y<r.top+14?-1:(y>=r.bottom-14&&y<=r.bottom||y>=innerHeight-10)?1:0;
 if((!hx&&!vy)||(y>r.bottom&&!vy)){edge26=null;return}
 if(edge26?.x!==hx||edge26?.y!==vy)edge26={x:hx,y:vy,after:performance.now()+130};
},true);
document.documentElement.addEventListener('pointerleave',()=>{edge26=null});
field.addEventListener('wheel',e=>{
 if(!panAllowed26()||e.ctrlKey||e.metaKey)return;
 e.preventDefault();edge26=null;
 const delta=(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)*(e.deltaMode?24:1);
 if(field.clientWidth+.1<1672*sceneScale)panBy26(delta,0);else panBy26(0,delta);
},{passive:false});
