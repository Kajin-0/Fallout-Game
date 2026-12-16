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
    <button class="loot-source" draggable="true" aria-label="Inspect scorpion tail">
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
  let dragging=false;
  item.ondragstart=e=>{
    dragging=true;
    e.dataTransfer.effectAllowed='move';
    e.dataTransfer.setData('application/x-lastdraw-item','tail');
  };
  pack.ondragover=e=>{
    if(!dragging)return;
    e.preventDefault();
    pack.classList.add('over');
  };
  pack.ondragleave=e=>{if(!pack.contains(e.relatedTarget))pack.classList.remove('over')};
  item.ondragend=()=>{dragging=false;pack.classList.remove('over')};
  pack.ondrop=e=>{
    if(!dragging)return;
    e.preventDefault();
    dragging=false;
    take();
  };
}
