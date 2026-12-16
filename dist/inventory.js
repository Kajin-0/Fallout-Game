'use strict';
// A hand reserves its whole stack. The pack still owns the stack, but its
// icon lives in exactly one of the three wells at any given time.
function inventory(selection){
  const ids=order(state);
  let selected=ids.includes(selection)?selection:null;
  const slots=state.hands.map((_,i)=>`
    <div class="inv-hand" data-hand="${i}">
      <button class="inv-select" data-activate="${i}">
        <span class="inv-stamp">Item ${i+1}</span><span class="inv-bin"></span>
      </button>
      <button class="inv-clear" data-unequip="${i}" hidden>×</button>
    </div>`).join('');
  const rows=ids.map(id=>{
    const name=goods[id].name,count=state.bag[id];
    return `<button data-loot="${id}" draggable="${goods[id].equippable!==false}"
        title="${name}" aria-label="${name}, quantity ${count}">
        ${icon(id)}${count>1?'<small>×'+count+'</small>':''}
      </button>`;
  }).join('');
  const helmet='<span class="inv-helmet" aria-hidden="true"></span>';
  const content=`
    <div class="inv-panel" role="group" aria-label="Inventory">
      <div class="inv-chassis" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
      <div class="inv-well inv-pack" role="group" aria-label="Your pack">${rows}</div>
      <div class="inv-scroll">
        <button aria-label="Scroll pack up" title="Scroll up">▴</button>
        <button aria-label="Scroll pack down" title="Scroll down">▾</button>
      </div>
      <button class="inv-well inv-portrait" title="Courier stats" aria-label="Show courier stats">
        <canvas width="368" height="660"></canvas>
      </button>
      <button class="inv-armor" title="Inspect T-51b power armor" aria-label="Inspect T-51b power armor">
        <span class="inv-stamp">Armor</span>
        <span class="inv-bin">${helmet}</span>
      </button>
      <div class="inv-crt">
        <div class="inv-display" aria-live="polite" aria-atomic="true"></div>
        <div class="inv-controls" hidden>
          <button data-equip="0"></button>
          <button data-equip="1"></button>
          <button class="inv-use"></button>
        </div>
      </div>
      <div class="inv-hands" role="group" aria-label="Item slots">${slots}</div>
      <button class="inv-dial" aria-label="Switch active hand"><i></i></button>
      <button class="inv-done inv-stamp" title="Done (Esc)">Done<i></i></button>
    </div>`;
  show('Courier','Inventory','',[],content,'inventory');

  const panel=$('.inv-panel'), pack=$('.inv-pack'), portrait=$('.inv-portrait');
  const tools=$('.inv-controls'),use=$('.inv-use'),screen=$('.inv-display');
  const hands=[...panel.querySelectorAll('[data-hand]')];
  const cells=[...pack.querySelectorAll('[data-loot]')];
  const buttons=hands.map(hand=>hand.querySelector('.inv-select'));
  const direct=[...tools.querySelectorAll('[data-equip]')];
  const [up,down]=panel.querySelectorAll('.inv-scroll button');

  // Keep the complete standing sprite above the separate equipment icon.
  const canvas=portrait.querySelector('canvas'),g=canvas.getContext('2d');
  g.imageSmoothingQuality='high';
  g.drawImage(art.light,0,0,920,1650,0,0,canvas.width,canvas.height);

  function arrows(){
    up.disabled=pack.scrollTop<1;
    down.disabled=pack.scrollTop+pack.clientHeight>=pack.scrollHeight-1;
  }
  function scroll(direction){
    pack.scrollTop+=direction*(pack.querySelector('button:not([hidden])')?.offsetHeight||0);
    arrows();
  }
  pack.onscroll=arrows;
  up.onclick=()=>scroll(-1);
  down.onclick=()=>scroll(1);

  function stat(key,value){
    return '<div class="inv-stat"><span>'+key+'</span><span>'+value+'</span></div>';
  }
  function stats(){
    const p=state.profile;
    return '<h3>Courier</h3>'+
      stat('Hit Points',state.hp+'/'+state.maxHP)+stat('Armor Class',state.ac)+
      stat('Strength',p.strength)+stat('Agility',p.agility)+stat('Unarmed',p.unarmed+'%')+
      '<hr>'+state.hands.map((_,i)=>stat('Item '+(i+1),labelOf(handAction(state,i)))).join('');
  }
  function assigning(){
    return goods[selected]&&goods[selected].equippable!==false&&!state.hands.includes(selected);
  }
  function refresh(){
    hands.forEach((hand,i)=>{
      const id=state.hands[i],name=labelOf(handAction(state,i));
      const select=buttons[i],clear=hand.querySelector('.inv-clear');
      const action=assigning()?'Equip '+goods[selected].name+' in item '+(i+1):
        'Item '+(i+1)+(id?', ':', empty, ')+name;
      select.draggable=!!id;
      select.dataset.loot=id||'';
      select.title=action;
      select.setAttribute('aria-label',action);
      select.setAttribute('aria-pressed',state.active===i);
      select.querySelector('.inv-bin').innerHTML=id?icon(id):'';
      clear.hidden=!id;
      clear.title='Unequip '+name+' from item '+(i+1);
      clear.setAttribute('aria-label',clear.title);
    });
    for(const cell of cells){
      cell.hidden=state.hands.includes(cell.dataset.loot);
      cell.setAttribute('aria-pressed',cell.dataset.loot===selected);
    }
    arrows();
    const dial=$('.inv-dial');
    dial.title='Switch to item '+(2-state.active);
    dial.setAttribute('aria-label',dial.title);
    dial.classList.toggle('second',state.active===1);
    const item=goods[selected];
    tools.hidden=!item;
    $('.inv-armor').setAttribute('aria-pressed',selected==='armor');
    screen.scrollTop=0;
    if(!item){
      screen.innerHTML=selected==='armor'?
        '<h3>T-51b power armor</h3>'+helmet+stat('Armor Class',state.ac)+
        '<hr>Twin hoses run beneath the helmet’s narrow visor. The suit stays equipped.':
        stats();
      return;
    }
    screen.innerHTML='<h3>'+item.name+'</h3>'+stat(item.kind,'×'+state.bag[selected])+
      '<hr>'+item.description+
      (item.heal?'<hr>'+stat('Hit Points',state.hp+'/'+state.maxHP):'')+
      (item.weight!==undefined?'<hr>'+stat(item.weight+' lb','$'+item.value):'');
    direct.forEach((button,i)=>{
      const equipped=state.hands[i]===selected;
      button.hidden=item.equippable===false;
      button.textContent=equipped?'Unequip':'Equip '+(i+1);
      button.title=equipped?'Return '+item.name+' to pack':'Equip '+item.name+' in item '+(i+1);
      button.setAttribute('aria-label',button.title);
    });
    use.disabled=!!(state.combat?.active&&!item.heal&&item.equippable!==false);
    use.textContent=item.verb;
    use.title=use.disabled?'Available after combat':item.verb+' '+item.name;
    use.setAttribute('aria-label',use.title);
  }

  function select(id){
    selected=id;
    refresh();
    audio.play('tick');
  }
  function apply(cue='drop'){
    selected=null;
    renderSlot();
    refresh();
    audio.play(cue);
    buttons[state.active].focus({preventScroll:true});
  }
  function returnToPack(i){
    const id=state.hands[i];
    if(!unequip(state,i))return;
    apply();
    cells.find(cell=>cell.dataset.loot===id).scrollIntoView({block:'nearest'});
  }
  function assign(id,i){
    if(equip(state,id,i))apply();
  }
  for(const cell of cells){
    cell.onclick=()=>select(selected===cell.dataset.loot?null:cell.dataset.loot);
  }
  hands.forEach((hand,i)=>{
    buttons[i].onclick=()=>{
      if(assigning())return assign(selected,i);
      state.active=i;
      renderSlot();
      select(state.hands[i]);
    };
    hand.querySelector('.inv-clear').onclick=()=>returnToPack(i);
    direct[i].onclick=()=>state.hands[i]===selected?returnToPack(i):assign(selected,i);
  });
  portrait.onclick=()=>select(null);
  $('.inv-armor').onclick=()=>select(selected==='armor'?null:'armor');
  $('.inv-dial').onclick=()=>{cycle(state);apply('tick')};
  $('.inv-done').onclick=()=>{audio.play('ui');hide()};
  use.onclick=()=>{
    const item=goods[selected];
    if(!item)return;
    if(item.equippable===false)return inspectLootItem(selected,()=>inventory(selected));
    if(!state.combat?.active||item.heal)useItem(selected);
  };

  wireItemDrag([...cells,...buttons],[pack,...hands],
    (source,target)=>target===pack?buttons.includes(source):!target.contains(source),
    (source,target)=>{
      if(target===pack)returnToPack(buttons.indexOf(source));
      else assign(source.dataset.loot,hands.indexOf(target));
    });
  refresh();
  portrait.focus({preventScroll:true});
}
