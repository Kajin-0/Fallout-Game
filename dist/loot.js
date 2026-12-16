'use strict';
// Combat damage to the tail lives on foe.tail. The separate loot record is
// the sole source of unclaimed items, even if the player searches again.
function searchableCorpse(s){
  const c=s.combat;
  return !s.ending&&s.hp>0&&c&&!c.active&&c.foe?.hp===0?c.foe:null;
}
function takeScorpionTail(s,corpse){
  if(!corpse||corpse!==searchableCorpse(s)||corpse.loot?.tail!==1)return false;
  corpse.loot.tail=0;
  s.bag.tail=(s.bag.tail??0)+1;
  return true;
}
function inspectLootItem(id,back,take){
  const item=goods[id];
  const details=item.weight===undefined?'':`
    <div class="loot-stats"><span>Weight ${item.weight} lb</span><span>Value $${item.value}</span></div>`;
  const choices=take?[['Take '+item.name.toLowerCase(),take,'gold']]:[];
  choices.push(['Back',back]);
  audio.play('tick');
  show('Inspect   /   '+item.kind,item.name,'',choices,`
    <div class="loot-detail inv-display">
      ${icon(id)}
      <div><p>${item.description}</p>${details}</div>
    </div>`,'loot-inspect',back);
}
function openLoot(){
  const corpse=searchableCorpse(state);
  if(!corpse)return;
  const available=corpse.loot?.tail===1;
  const rows=order(state).map(id=>`
    <button data-examine="${id}" title="Inspect ${goods[id].name}">
      ${icon(id)}<span>${goods[id].name}</span><small>×${state.bag[id]}</small>
    </button>`).join('');
  const source=available?`
    <button class="loot-source" data-loot="tail" draggable="true" aria-label="Inspect scorpion tail">
      ${icon('tail')}<strong>${goods.tail.name} ×1</strong><small>Inspect</small>
    </button>`:'<p role="status">Nothing left to take.</p>';
  const content=`
    <div class="loot-panes">
      <section><h3>Your pack</h3>
        <div class="inv-pack" id="loot-target">${rows||'<p>Empty</p>'}</div>
      </section>
      <section><h3>Radscorpion</h3><div class="inv-display">${source}</div></section>
    </div>`;
  function take(){
    if(!takeScorpionTail(state,corpse))return;
    audio.play('pickup');
    update('You take the scorpion tail.');
    openLoot();
  }
  const choices=available?[['Take all',take,'gold']]:[];
  choices.push(['Done',hide]);
  show('Station yard   /   Loot','Search remains','',choices,content,'loot');
  const pack=$('#loot-target');
  for(const row of pack.querySelectorAll('[data-examine]')){
    row.onclick=()=>inspectLootItem(row.dataset.examine,openLoot);
  }
  if(!available)return;

  // Keep the same transaction for the button, the inspection view and a drag.
  const item=$('.loot-source');
  item.onclick=()=>inspectLootItem('tail',openLoot,take);
  wireItemDrag([item],[pack],()=>true,take);
}

// One local transaction for native mouse drag and finger/pen drag. Never
// accept a transfer that started outside this instance of the dialog.
function wireItemDrag(sources,targets,accept,drop){
  let source=null,touch=null,ghost=null,over=null;
  function highlight(target){
    if(over===target)return;
    over?.classList.remove('over');
    over=target;
    over?.classList.add('over');
  }
  function reset(){
    highlight(null);
    ghost?.remove();
    source=touch=ghost=null;
  }
  function finish(target){
    const origin=source;
    reset();
    if(origin&&target&&accept(origin,target))drop(origin,target);
  }
  function hit(e){
    const node=document.elementFromPoint(e.clientX,e.clientY);
    return targets.find(t=>t.contains(node)&&accept(source,t))||null;
  }
  for(const node of sources){
    node.ondragstart=e=>{
      if(touch||node.hidden||node.draggable===false)return e.preventDefault();
      source=node;
      audio.play('lift');
      e.dataTransfer.effectAllowed='move';
      e.dataTransfer.setData('application/x-lastdraw-item',node.dataset?.loot||'');
    };
    node.ondragend=reset;
    let suppressClick=false;
    const click=node.onclick;
    node.onclick=e=>{
      if(suppressClick&&e?.detail){suppressClick=false;return}
      click?.(e);
    };
    node.onpointerdown=e=>{
      suppressClick=false;
      if(e.pointerType==='mouse'||e.isPrimary===false||node.draggable===false||source)return;
      source=node;
      touch={id:e.pointerId,x:e.clientX,y:e.clientY};
      node.setPointerCapture(e.pointerId);
    };
    node.onpointermove=e=>{
      if(e.pointerId!==touch?.id||source!==node)return;
      if(!ghost){
        if(Math.hypot(e.clientX-touch.x,e.clientY-touch.y)<7)return;
        ghost=node.querySelector('.lootArt').cloneNode(true);
        ghost.classList.add('inv-drag');
        node.closest('#window').append(ghost);
        audio.play('lift');
      }
      ghost.style.left=e.clientX+'px';
      ghost.style.top=e.clientY+'px';
      highlight(hit(e));
    };
    node.onpointerup=e=>{
      if(e.pointerId!==touch?.id||source!==node)return;
      if(!ghost)return reset();
      suppressClick=true;
      finish(hit(e));
    };
    node.onpointercancel=node.onlostpointercapture=e=>{
      if(e.pointerId===touch?.id&&source===node)reset();
    };
    node.oncontextmenu=e=>{if(touch)e.preventDefault()};
  }
  for(const target of targets){
    target.ondragover=e=>{
      if(!source||touch||!accept(source,target))return;
      e.preventDefault();
      highlight(target);
    };
    target.ondragleave=e=>{if(!target.contains(e.relatedTarget))highlight(null)};
    target.ondrop=e=>{
      if(!source||touch)return;
      e.preventDefault();
      finish(target);
    };
  }
}
