 if(take)take.onclick=()=>{
  if(closed||qty||receipt||!modal.open||!base.isConnected)return;
  const items=list(1),owner=state;
  if(!items.length)return;
  const amounts=items.map(k=>count(1,k));
  // Commit once, then show a read-only receipt in groups that fit both columns.
  for(const [i,k] of items.entries())move(1,k,amounts[i]);
  audio.play('pickup');update('Took everything from '+name+'.');
  const rest=list(0).filter(k=>!items.includes(k));
  const current=()=>!closed&&state===owner&&modal.open&&base.isConnected;
  base.inert=true;
  function showPage(i){
   if(!current())return;
   const group=items.slice(i,i+6);
   page=[0,0];
   receipt=[[...group,...rest,...items.slice(0,i)],[]];redraw();
   tell('Took everything from '+name+'.');
   const left=panels[0],right=panels[1];
   const delay=55,travel=300;
   if(!reduced&&left.animate){
    const dist=right.getBoundingClientRect().left-left.getBoundingClientRect().left;
    left.style.overflow='visible';left.style.zIndex='5';
    for(const [j,k] of group.entries()){
     const stack=left.querySelector('[data-loot="'+k+'"]');
     const chip=stack.cloneNode(true);chip.removeAttribute('data-loot');
     chip.setAttribute('aria-hidden','true');
     chip.style.cssText='position:absolute;left:0;top:'+stack.offsetTop+'px;height:'+stack.offsetHeight+'px;z-index:2';
     chip.querySelector('b')?.remove();
     if(amounts[i+j]>1)chip.insertAdjacentHTML('beforeend','<b>×'+amounts[i+j]+'</b>');
     left.append(chip);
     const end=j*delay+travel;
     stack.animate([{opacity:0},{opacity:1}],{delay:end-40,duration:90,fill:'backwards'});
     const anim=chip.animate([{transform:'translateX('+dist+'px)'},{transform:'translateX(0)'}],
       {delay:j*delay,duration:travel,easing:'ease-in-out',fill:'both'});
     anim.onfinish=()=>chip.remove();
    }
    right.querySelector('.empty').animate([{opacity:0},{opacity:1}],{duration:100,delay:delay*(group.length-1)+150,fill:'backwards'});
   }
   const ms=reduced?720:travel+delay*(group.length-1)+535;
   setTimeout(()=>{if(current()){if(i+6<items.length)showPage(i+6);else close()}},ms);
  }
  showPage(0);
 };
