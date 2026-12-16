'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {yard}=require('../tools/yard.cjs');
const file=require.resolve('../dist/inventory.js');
const inventory=new vm.Script(fs.readFileSync(file,'utf8'),{filename:file});

// Supply just the inventory controls to the simulation. Keep the shipping
// item model, combat/AP system, HUD, click handlers and drop handlers.
function locker(){
  const {game,state,sounds}=yard(),{document,modal}=game;
  inventory.runInContext(game);
  const $=document.querySelector,draws=[];
  const sprite=vm.runInContext('art.light={}',game);
  let hit,rows,body;
  document.elementFromPoint=()=>hit;
  function control(){
    const node=document.createElement('button');
    const classes=node.classList;
    classes.add=name=>classes.toggle(name,true);
    classes.remove=name=>classes.toggle(name,false);
    Object.assign(node,{
      focus(){},scrollIntoView(){},setPointerCapture(){},contains(n){return n===this},
      closest:()=>({append(){}}),querySelector:()=>({cloneNode:()=>({...control(),remove(){}})})
    });
    return node;
  }
  $('.inv-portrait').querySelector=()=>({
    width:368,height:660,getContext:()=>({drawImage(...args){draws.push(args)}})
  });
  $('.inv-portrait').focus=()=>{};
  const buttons=[control(),control()],clear=[control(),control()],bins=[{},{}];
  const hands=buttons.map((button,i)=>{
    const hand=control(),icon=button.querySelector();
    button.querySelector=selector=>selector==='.inv-bin'?bins[i]:icon;
    hand.querySelector=selector=>selector==='.inv-select'?button:clear[i];
    hand.contains=node=>node===hand||node===button;
    return hand;
  });
  const pack=Object.assign($('.inv-pack'),control());
  pack.querySelectorAll=()=>Object.values(rows);
  const direct=[control(),control()];
  $('.inv-controls').querySelectorAll=()=>direct;
  $('.inv-panel').querySelectorAll=s=>s==='[data-hand]'?hands:[control(),control()];
  Object.assign($('.loot-source'),control());
  Object.assign($('#loot-target'),control(),{querySelectorAll:()=>[]});
  game.show=(_label,_title,_copy,choices,content,kind)=>{
    body=content;
    rows={};
    for(const [_,id,drag] of content.matchAll(/<button data-loot="(\w+)" draggable="(\w+)"/g)){
      rows[id]=Object.assign(control(),{dataset:{loot:id},draggable:drag==='true'});
    }
    modal.open=true;
    modal.classList={contains:name=>name===kind};
    modal.options=choices;
  };
  function drag(source,target){
    const event={preventDefault(){},dataTransfer:{setData(){}}};
    source.ondragstart(event);
    target.ondragover(event);
    target.ondrop(event);
    source.ondragend();
    assert.ok(!target.classList.contains('over'));
  }
  function touch(source,target,cancel=false){
    const event={pointerType:'touch',pointerId:5,clientX:100,clientY:20};
    source.onpointerdown(event);
    hit=target;
    event.clientX=240;
    source.onpointermove(event);
    if(cancel)source.onpointercancel(event);
    else source.onpointerup(event);
    assert.ok(!target.classList.contains('over'));
  }
  return {game,state,sounds,$,sprite,draws,buttons,clear,bins,hands,pack,direct,drag,touch,
    get rows(){return rows},get body(){return body}};
}

test('the inventory opens on real stats, one uncropped portrait and blank hand wells',()=>{
  const t=locker(),{game,$,draws,sprite,bins}=t;
  game.openInventory();
  assert.match(t.body,/class="inv-well inv-portrait"/);
  assert.match(t.body,/×2/);
  assert.equal(t.body.match(/<canvas/g).length,1);
  assert.deepEqual(draws,[[sprite,0,0,920,1650,0,0,368,660]]);
  assert.deepEqual(bins.map(b=>b.innerHTML),['','']);
  const screen=$('.inv-display');
  assert.match(screen.innerHTML,/65\/90/);
  assert.doesNotMatch(screen.innerHTML,/level|Action Points/i);
  $('.inv-done').onclick();
  assert.equal(game.modal.open,false);
});

test('the armor well and inspection share the top-left T-51b helmet, without changing equipment',()=>{
  const t=locker(),{game,state,$}=t;
  game.equip(state,'radio',1);
  game.openInventory();
  assert.match(t.body,/Inspect T-51b power armor/);
  assert.match(t.body,/class="inv-bin"><span class="inv-helmet"/);
  const screen=$('.inv-display');
  $('.inv-armor').onclick();
  assert.match(screen.innerHTML,/T-51b power armor/);
  assert.match(screen.innerHTML,/class="inv-helmet"/);
  assert.match(screen.innerHTML,new RegExp('Armor Class<\\/span><span>'+state.ac+'<'));
  assert.equal($('.inv-controls').hidden,true);
  $('.inv-portrait').onclick();
  assert.match(screen.innerHTML,/Courier/);
  assert.doesNotMatch(screen.innerHTML,/inv-helmet/);
  assert.deepEqual([...state.hands],[null,'radio']);

  // The helmet is centered at (361,205) on a nonuniform 1080px grid.
  const css=fs.readFileSync(require.resolve('../dist/inventory.css'),'utf8');
  const crop=css.match(/url\(art\/armor\.webp\)\s+([\d.]+)%\s+([\d.]+)%\s*\/\s*([\d.]+)%/);
  assert.ok(crop);
  const [,x,y,size]=crop.map(Number),side=1080*100/size;
  const center=pct=>Math.round((1080-side)*pct/100+side/2);
  assert.deepEqual([center(x),center(y),side],[361,205,288]);
});

test('native drag moves a stack between wells, returns the previous stack and rejects foreign drops',()=>{
  const t=locker(),{game,state,hands,buttons,bins,drag,pack}=t;
  game.openInventory();
  hands[0].ondrop({});
  assert.deepEqual([...state.hands],[null,null]);
  drag(t.rows.shot,hands[0]);
  assert.equal(t.sounds.at(-1),'drop');
  assert.equal(t.rows.shot.hidden,true);
  assert.equal(bins[0].innerHTML,game.icon('shot'));
  drag(t.rows.radio,hands[1]);
  drag(buttons[0],hands[1]);
  assert.deepEqual([...state.hands],[null,'shot']);
  assert.equal(t.rows.radio.hidden,false);
  drag(buttons[1],pack);
  assert.equal(t.rows.shot.hidden,false);
  assert.equal(state.bag.shot,2);
  assert.deepEqual(bins.map(b=>b.innerHTML),['','']);
});

test('touch can return the only owned stack to an empty pack and cancel a drag',()=>{
  const t=locker(),{game,state,hands,buttons,pack,touch}=t;
  delete state.bag.radio;
  game.openInventory();
  touch(t.rows.shot,hands[0],true);
  assert.equal(state.hands[0],null);
  touch(t.rows.shot,hands[1]);
  assert.equal(state.hands[1],'shot');
  touch(buttons[1],pack);
  assert.deepEqual([...state.hands],[null,null]);
  assert.equal(t.rows.shot.hidden,false);
  assert.equal(state.bag.shot,2);
});

test('button alternatives equip, clear, switch hands and heal without a second inventory charge',()=>{
  const t=locker(),{game,state,buttons,direct,clear,$}=t;
  Object.assign(state.combat,{active:true,ap:8,turn:'player'});
  game.openInventory();
  t.rows.radio.onclick();
  assert.equal($('.inv-use').disabled,true);
  buttons[1].onclick();
  assert.equal(state.hands[1],'radio');
  clear[1].onclick();
  assert.equal(state.hands[1],null);
  t.rows.shot.onclick();
  direct[0].onclick();
  assert.equal(state.hands[0],'shot');
  $('.inv-dial').onclick();
  assert.equal(t.sounds.at(-1),'tick');
  assert.equal(state.active,1);
  buttons[0].onclick();
  $('.inv-use').onclick();
  assert.equal(state.hp,state.maxHP);
  assert.equal(state.bag.shot,1);
  assert.equal(state.combat.ap,4);
});

test('touch transfers a corpse tail once and inventory keeps it inspectable only',()=>{
  const t=locker(),{game,state,touch,$}=t;
  state.combat.foe.hp=0;
  game.openLoot();
  const again=game.modal.options[0][1];
  touch($('.loot-source'),$('#loot-target'));
  again();
  assert.equal(state.bag.tail,1);
  assert.equal(state.combat.foe.loot.tail,0);
  assert.equal(t.sounds.filter(s=>s==='pickup').length,1);
  game.hide();
  game.openInventory();
  assert.equal(t.rows.tail.draggable,false);
  t.rows.tail.onclick();
  assert.match($('.inv-display').innerHTML,/antidote/);
  assert.ok(t.direct.every(button=>button.hidden));
});
