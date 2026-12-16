'use strict';
// The caller charges for entering inventory. Editing the two slots leaves this
// dialog open so selecting, equipping and removing gear never charge twice.
function inventory(selection){
  const ids=order(state);
  let selected=ids.includes(selection)?selection:(state.hands[state.active]??ids[0]);

  const slots=state.hands.map((_,i)=>`
    <section class="inv-hand" data-hand="${i}">
      <button class="inv-select" data-activate="${i}"></button>
      <button class="inv-clear" data-unequip="${i}">Unequip</button>
      <span class="inv-empty">Unarmed</span>
    </section>`).join('');
  const rows=ids.map(id=>`
    <button data-loot="${id}" draggable="${goods[id].equippable!==false}">
      ${icon(id)}<span>${goods[id].name}</span><small>×${state.bag[id]}</small>
    </button>`).join('');
  const content=`
    <div class="inv-panel ${ids.length>7?'packed':''}">
      <div class="inv-hands" role="group" aria-label="Active items">${slots}</div>
      <div class="inv-pack" role="group" aria-label="Carried items">
        ${rows||'<p>Pack empty.</p>'}
      </div>
      <div class="inv-inspect">
        <div class="inv-display" aria-live="polite"></div>
        <div class="inv-controls">
          <button data-equip="0"></button>
          <button data-equip="1"></button>
          <button class="inv-use"></button>
        </div>
      </div>
    </div>`;
  show('Courier   /   HP '+state.hp+'/'+state.maxHP+'   ·   AC '+state.ac,
       'Inventory','',[],content,'inventory');

  const panel=$('.inv-panel'), pack=$('.inv-pack');
  const use=$('.inv-use');
  function refresh(){
    for(const hand of panel.querySelectorAll('[data-hand]')){
      const i=Number(hand.dataset.hand), id=state.hands[i];
      const name=labelOf(handAction(state,i));
      const select=hand.querySelector('.inv-select');
      const clear=hand.querySelector('.inv-clear');
      hand.classList.toggle('selected',state.active===i);
      select.draggable=!!id;
      select.setAttribute('aria-pressed',state.active===i);
      select.innerHTML=icon(handAction(state,i))+`
        <span><small>Item ${i+1}</small><strong>${name}</strong></span>`;
      clear.hidden=!id;
      clear.setAttribute('aria-label','Unequip '+name+' from item '+(i+1));
      hand.querySelector('.inv-empty').hidden=!!id;
    }
    for(const row of pack.querySelectorAll('[data-loot]')){
      row.setAttribute('aria-pressed',row.dataset.loot===selected);
    }

    const item=goods[selected];
    $('.inv-controls').hidden=!item;
    if(!item){
      $('.inv-display').innerHTML='<p>Both unarmed attacks are available.</p>';
      return;
    }
    const inspectOnly=item.equippable===false;
    $('.inv-display').innerHTML=icon(selected)+`
      <div><small>${item.kind}</small><h3>${item.name}</h3><p>${item.description}</p></div>`;
    use.classList.toggle('inspect-only',inspectOnly);
    for(const button of panel.querySelectorAll('[data-equip]')){
      const i=Number(button.dataset.equip);
      button.hidden=inspectOnly;
      button.disabled=state.hands[i]===selected;
      button.textContent=(button.disabled?'In item ':'Equip ')+(i+1);
      button.title=button.disabled?'Already equipped':'Equip '+item.name+' in item '+(i+1);
    }
    const unavailable=state.combat?.active&&!item.heal&&!inspectOnly;
    use.disabled=!!unavailable;
    use.textContent=unavailable?'In combat':item.verb;
    use.title=unavailable?'Available after combat':item.verb+' '+item.name;
    use.setAttribute('aria-label',use.title);
  }
  function apply(){
    renderSlot();
    refresh();
    audio.play('select');
    // The original button may become disabled or hidden during the refresh.
    panel.querySelector('.inv-hand.selected .inv-select').focus({preventScroll:true});
  }
  for(const row of pack.querySelectorAll('[data-loot]')){
    row.onclick=()=>{selected=row.dataset.loot;refresh();audio.play('tick')};
  }
  for(const hand of panel.querySelectorAll('[data-hand]')){
    const i=Number(hand.dataset.hand);
    hand.querySelector('.inv-select').onclick=()=>{
      state.active=i;
      selected=state.hands[i]??selected;
      apply();
    };
    hand.querySelector('.inv-clear').onclick=()=>{
      selected=state.hands[i];
      if(unequip(state,i))apply();
    };
    const equipButton=panel.querySelector('[data-equip="'+i+'"]');
    equipButton.onclick=()=>{if(equip(state,selected,i))apply()};
  }
  use.onclick=()=>{
    if(!selected)return;
    if(goods[selected].equippable===false)return inspectLootItem(selected,()=>inventory(selected));
    if(!state.combat?.active||goods[selected].heal)useItem(selected);
  };

  // Dragging is an optional shortcut. The same operations have separate
  // controls for touch and keyboard users. Ignore drags from outside the pack.
  let drag=null;
  panel.ondragstart=e=>{
    const from=e.target.closest('[draggable="true"]');
    if(!from)return;
    const index=Number(from.dataset.activate);
    drag={index,id:from.dataset.loot??state.hands[index]};
    e.dataTransfer.effectAllowed='move';
    e.dataTransfer.setData('application/x-lastdraw-item',drag.id);
  };
  for(const target of panel.querySelectorAll('[data-hand],.inv-pack')){
    const i=Number(target.dataset.hand);
    target.ondragover=e=>{
      if(!drag||(!Number.isInteger(i)&&!Number.isInteger(drag.index)))return;
      e.preventDefault();
      target.classList.add('over');
    };
    target.ondragleave=e=>{if(!target.contains(e.relatedTarget))target.classList.remove('over')};
    target.ondrop=e=>{
      if(!drag)return;
      e.preventDefault();
      selected=drag.id;
      const changed=target===pack?unequip(state,drag.index):equip(state,selected,i);
      if(changed)apply();
      finishDrag();
    };
  }
  function finishDrag(){
    drag=null;
    for(const t of panel.querySelectorAll('.over'))t.classList.remove('over');
  }
  panel.ondragend=finishDrag;
  refresh();
}
