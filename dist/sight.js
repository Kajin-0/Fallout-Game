'use strict';
// Track the mouse in viewport pixels, separately from the scaled game world.
// Keep the operating system cursor for touch, keyboard play and modal dialogs.
const reticle=$('#reticle');
field.addEventListener('pointermove',e=>{
  if(!ready||e.pointerType==='touch')return;
  const rect=field.getBoundingClientRect();
  reticle.style.transform='translate3d('+(e.clientX-rect.left-21)+'px,'+(e.clientY-rect.top-21)+'px,0)';
  field.classList.add('pointing');
  const output=reticle.lastElementChild;
  if(e.target.closest('#enemy')&&field.classList.contains('attack-mode')){
    const c=state.combat,path=closePath(player.cell,c.foe.cell);
    output.textContent=path&&path.length+currentMode().ap<=c.ap?aimChance('body')+'%':'×';
  }else output.textContent='';
});
function clearSight(){field.classList.remove('pointing')}
field.addEventListener('pointerleave',clearSight);
field.addEventListener('pointercancel',clearSight);
window.addEventListener('blur',clearSight);
