'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=['items','loot'].map(name=>
  fs.readFileSync(require.resolve('../dist/'+name+'.js'),'utf8')).join('\n');

// The real buttons, drag and inspection callbacks share one transfer.
function search(){
  const events=[],sounds=[];
  const pack={querySelectorAll:()=>[],classList:{add(){},remove(){}}};
  const item={};
  let view;
  const ui=vm.createContext({
    audio:{play:s=>sounds.push(s)},update:s=>events.push(s),
    icon:id=>'['+id+']',$:id=>id==='#loot-target'?pack:item,
    show:(_label,title,_copy,choices,body,_kind,back)=>{
      view={title,actions:new Map(choices),body,back};
    },
    hide:()=>{view=null}
  });
  vm.runInContext(source,ui);
  ui.state=ui.newLoadout();
  const foe={hp:0,tail:false,loot:{tail:1}};
  ui.state.combat={active:false,foe};
  return {ui,foe,pack,item,events,sounds,get view(){return view}};
}

test('live enemies, active combat and defeat cannot produce loot',()=>{
  const t=search(),s=t.ui.state;
  for(const [hp,active,player] of [[1,false,10],[0,true,10],[0,false,0]]){
    t.foe.hp=hp;s.combat.active=active;s.hp=player;
    t.ui.openLoot();
    assert.equal(t.view,undefined);
    assert.equal(t.ui.takeScorpionTail(s,t.foe),false);
    assert.equal(t.foe.loot.tail,1);
    assert.equal(s.bag.tail,undefined);
  }
});

test('inspect, leave, reopen and take once, even from a stale button',()=>{
  const t=search(),{ui,foe,item}=t;
  const s=ui.state;
  ui.equip(s,'shot',0);
  ui.equip(s,'radio',1);
  foe.tail=true; // The damaged-tail flag is independent of its physical loot.
  ui.openLoot();
  const earlier=t.view.actions.get('Take all');
  assert.equal(typeof earlier,'function');
  item.onclick();
  assert.equal(t.view.title,'Scorpion tail');
  assert.match(t.view.body,/antidote/);
  assert.match(t.view.body,/20 lb/);
  assert.match(t.view.body,/\$10/);
  t.view.back();
  t.view.actions.get('Done')();
  assert.equal(t.view,null);
  assert.equal(foe.loot.tail,1);
  assert.ok(!s.bag.tail);

  ui.openLoot();
  t.view.actions.get('Take all')();
  assert.match(t.view.body,/Nothing left/);
  assert.match(t.view.body,/Scorpion tail/);
  t.view.actions.get('Done')();
  earlier();
  ui.openLoot();
  assert.ok(!t.view.actions.has('Take all'));
  assert.equal(foe.loot.tail,0);
  assert.equal(s.bag.tail,1);
  assert.deepEqual([...s.hands],['shot','radio']);
  assert.equal(s.active,1);
  assert.equal(t.events.length,1);
  assert.equal(t.sounds.filter(s=>s==='pickup').length,1);
  assert.ok(ui.order(s).includes('tail'));
  assert.equal(ui.equip(s,'tail',0),false);
  assert.equal(ui.equip(s,'tail',1),false);
  assert.deepEqual([...s.hands],['shot','radio']);
});

test('inspection, drag and Take all respect the same per-corpse limit',()=>{
  for(const method of ['inspect','drag']){
    const t=search();
    t.ui.openLoot();
    const take=t.view.actions.get('Take all');
    if(method==='inspect'){
      t.item.onclick();
      t.view.actions.get('Take scorpion tail')();
    }else{
      const event={preventDefault(){},dataTransfer:{setData(){}}};
      t.pack.ondrop(event);
      assert.equal(t.foe.loot.tail,1);
      t.item.ondragstart(event);
      t.pack.ondragover(event);
      t.pack.ondrop(event);
    }
    take();
    assert.equal(t.events.length,1);
    assert.equal(t.ui.state.bag.tail,1);
    assert.equal(t.foe.loot.tail,0);
  }
});

test('replacing the creature invalidates old loot actions',()=>{
  const t=search();
  t.ui.openLoot();
  const take=t.view.actions.get('Take all');
  const other={hp:0,loot:{tail:1}};
  t.ui.state.combat.foe=other;
  take();
  assert.equal(t.foe.loot.tail,1);
  assert.equal(other.loot.tail,1);
  assert.equal(t.events.length,0);
  assert.equal(t.ui.state.bag.tail,undefined);
});

// Exercise the actual pointer handlers, hex routing and arrival callback.
function fieldView(){
  const noop=()=>{},handlers={},modal={open:false};
  const element=()=>({
    clientWidth:1672,clientHeight:941,style:{},dataset:{},getContext:noop,
    append:noop,setAttribute:noop,getBoundingClientRect:()=>({left:0,top:0}),
    addEventListener:(name,fn)=>{handlers[name]=fn}
  });
  const enemy=element(),field=element(),nodes={'#field':field,'#enemy':enemy,'#modal':modal};
  const ui=vm.createContext({
    document:{createElement:element,querySelector:id=>nodes[id]||element()},
    window:{addEventListener:noop},ResizeObserver:class{observe(){}},
    matchMedia:()=>({matches:false}),Soundscape:class{play(){}},
    performance:{now:()=>0},clearTimeout:noop,startAudio:noop,positionFoe:noop,
    update:noop,modal
  });
  for(const name of ['unarmed','rules','items','combat','field','loot']){
    const file=require.resolve('../dist/'+name+'.js');
    vm.runInContext(fs.readFileSync(file,'utf8'),ui,{filename:file});
  }
  ui.state=ui.newLoadout();
  const {player,cells,armorSize}=vm.runInContext(
    'ready=true; resetField(); initCombat(); ({player,cells,armorSize})',ui);
  const c=ui.state.combat,foe=c.foe,opened=[],attacks=[];
  foe.hp=0;
  ui.openLoot=()=>opened.push(player.cell);
  ui.attackTarget=(...args)=>attacks.push(args);
  const left=()=>enemy.onclick({type:'click'});
  const right=()=>handlers.contextmenu({
    target:{closest:id=>id==='#enemy'?enemy:null},clientX:foe.x,clientY:foe.y,preventDefault:noop
  });
  function finish(){
    for(let n=0;n<400&&player.moving;n++)ui.advance(.05);
    assert.equal(player.moving,false);
  }
  return {ui,modal,player,cells,armorSize,c,foe,opened,attacks,left,right,finish};
}

test('both buttons approach a corpse, then allow repeat searches at or next to it',()=>{
  for(const button of ['left','right']){
    const t=fieldView(),{ui,player,foe,opened}=t;
    t[button]();
    assert.equal(player.moving,true);
    assert.equal(opened.length,0);
    t.finish();
    assert.ok(foe.cell.near.includes(opened[0]));
    foe.loot.tail=0;
    t[button]();
    assert.equal(opened.length,2);
    ui.navigate(foe.cell);
    t.finish();
    assert.ok(player.cell===foe.cell);
    t[button]();
    assert.ok(opened[2]===foe.cell);
    assert.equal(player.moving,false);
    assert.equal(t.attacks.length,0);
  }
});

test('no search during combat, behind a dialog, or after the corpse is replaced',()=>{
  const t=fieldView();
  t.c.active=true;
  t.left();t.right();
  t.c.active=false;
  t.modal.open=true;
  t.left();t.right();
  t.modal.open=false;
  assert.equal(t.player.moving,false);
  t.left();
  t.c.foe={...t.foe};
  t.finish();
  assert.equal(t.opened.length,0);
  assert.equal(t.attacks.length,0);
});

test('a defeated courier cannot approach or search a corpse, even after a stale click',()=>{
  const t=fieldView();
  t.ui.state.hp=0;
  t.left();t.right();
  assert.equal(t.player.moving,false);
  assert.equal(t.opened.length,0);
  assert.equal(t.foe.loot.tail,1);
  assert.equal(t.c.active,false);
});

test('a blocked route or opening a dialog on approach cannot search from afar',()=>{
  const t=fieldView();
  const cell=t.foe.cell;
  t.foe.cell={...cell,near:[]};
  t.right();
  assert.equal(t.player.moving,false);
  t.foe.cell=cell;
  t.left();
  assert.equal(t.player.moving,true);
  t.modal.open=true;
  t.finish();
  assert.equal(t.opened.length,0);
});

test('only right-click requests an aimed attack against a living combatant',()=>{
  const t=fieldView();
  t.foe.hp=10;
  t.c.active=true;t.c.turn='player';
  t.left();t.right();
  assert.deepEqual(t.attacks,[[],[true]]);
  assert.equal(t.opened.length,0);
});

test('the walking phase follows distance across a hex boundary and a turn',()=>{
  const {ui,player,cells,armorSize}=fieldView();
  const start=player.cell;
  const turn=cells.find(v=>v.row===start.row&&v.x===start.x+168);
  ui.navigate(turn);
  ui.advance(.49);
  assert.equal(player.cell.x,start.x+84);
  assert.ok(Math.abs(player.x-start.x-.49*armorSize*.86)<1e-8);
  assert.ok(Math.abs(player.phase-.49*.86/.48)<1e-8);
  ui.navigate(turn.near.find(v=>v.row!==turn.row));
  ui.advance((turn.x-player.x)/(armorSize*.86)+.2);
  const phase=(168/(armorSize*.48)+.2*.86/.425)%1;
  assert.ok(Math.abs(player.phase-phase)<1e-8);
});
