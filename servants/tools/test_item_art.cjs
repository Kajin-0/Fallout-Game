'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {check,entries,inline,registry,compile} = require('./item_art.cjs');
const file = path.resolve(__dirname, '../data/items.js');
const source = fs.readFileSync(file,'utf8');
const db = registry();
const fixture = {window:{}};
vm.runInNewContext(source,fixture);
const {SERVANTS_ITEMS:items,servantsWorldIcon:drop,servantsLegacyIcon:legacy} = fixture.window;

test('Every real item and custom ID is registered once, including cash', () => {
  assert.equal(check({stage:true}).items,164);
  assert.equal(entries(db).size,164);
  assert.equal(Object.values(db.byPid).filter(v=>v.id===null).length,0);
  assert.equal(db.custom.throwingSpear.aliasOf,'spear');
  assert.equal(db.byPid[85].selection,'approved');
  assert.equal(items.plasticExplosives.art,'art/items/approved/Plastic_Explosives.png');
  assert.notEqual(items.plasticExplosives.art,db.custom.mine.inventory);
  assert.equal(db.byPid[85].sha256,'65cf9a2457c3dc3dd08df476950f090e6a0bd23aacab7468aa2340a9e1540bda');
  assert.match(drop('plasticExplosives',assert.fail),/PLSTIC.webp/);
  assert.equal(db.byPid[59].aliasOf,'geigerCounter');
});
test('PID 20 remaster, HUD, world and weapon class are independent of PID 75', () => {
  const row = db.byPid[20];
  assert.equal(row.sha256,'306f023cd48b4ec5492fc056ba6849ccce1a648991216d3e1d7d6483c3b94141');
  assert.equal(db.byPid[75].sha256,'af369e6d7cf52a09fe1f83d4de12d0a5d8ca848f0cde99d17e01ed0909c09979');
  assert.equal(items.crowbar.art,'art/items/approved/Crowbar.webp');
  assert.equal(items.tool.art,'art/items/Tool.webp');
  assert.equal(row.hud,'inventory');
  assert.deepEqual(row.fo2,[0x07000013,16,2]);
  assert.equal(items.crowbar.weapon.animationCode,2);
  assert.equal(row.vaultFamily,'stick');
  assert.match(drop('crowbar',assert.fail),/src="art\/items\/Crowbar20-items.webp"/);
  assert.equal(drop('tool',id => items[id].art),items.tool.art);
  assert.throws(()=>legacy('crowbar'),/fallback/);
  assert.throws(()=>drop('notRegistered',assert.fail),/Unregistered/);
  assert.match(legacy('super'),/row1.*50% center/);
});
for(const [name,mutate,why] of [
  ['Wrong icon',d=>d.byPid[20].inventory=d.byPid[75].inventory,/Unreviewed/],
  ['Missing icon',d=>delete d.byPid[20].inventory,/Missing/],
  ['Unexpected fallback',d=>d.byPid[20].world='inventoryProxy',/Unreviewed/],
  ['Wrong SHA',d=>d.byPid[20].sha256='abc',/Altered/],
  ['Wrong held class',d=>d.byPid[20].held=1,/Animation drift/],
  ['Stale HUD alias',d=>d.byPid[20].hud=null,/Unreviewed/],
  ['Invalid alias target',d=>d.custom.throwingSpear.aliasOf='tool',/Broken alias/],
  ['Reused ID',d=>d.byPid[20].id='tool',/Duplicate/],
  ['Wrong ground',d=>d.byPid[85].world=db.byPid[20].world,/Unreviewed/],
  ['Stale route alias',d=>d.byPid[22].fieldAlias='pistol',/family drift/],
  ['Wrong family',d=>d.byPid[283].vaultFamily='smg10',/family drift/],
  ['Unapproved selection',d=>d.byPid[21].inventory='art/items/Tool.webp',/Unreviewed/],
]) test(name+' fails validation',()=>{
  const altered=structuredClone(db);
  mutate(altered);
  assert.throws(()=>check({db:altered}),why);
});
test('Generated references, source hashes and private packaging',()=>{
  assert.equal(compile(source,db),source);
  const stale=source.replace('approved/Crowbar.webp','Tool.webp');
  assert.notEqual(stale,compile(stale,db));
  assert.throws(()=>inline(stale,()=>'',null),/GATE_CLUB_WORLD/);
  assert.throws(()=>inline(source,()=> 'data:image/webp;base64,AA==',file),/Package mismatch/);
  assert.throws(()=>check({world:file}),/Unexpected art bytes|ENOENT/);
  if(process.env.GATE_CLUB_WORLD){
    const packed=inline(source,f=>'data:image/webp;base64,'+fs.readFileSync(f,'base64'),process.env.GATE_CLUB_WORLD);
    assert(!packed.includes('art/items/'));
    const out={window:{}};
    vm.runInNewContext(packed,out);
    const icon=out.window.SERVANTS_ITEMS.crowbar.art;
    const original=path.resolve(__dirname,'../../references/items/pending/Crowbar.webp');
    assert.equal(icon,'data:image/webp;base64,'+fs.readFileSync(original,'base64'));
    assert.match(out.window.servantsWorldIcon('crowbar',assert.fail),/src="data:image\/webp;base64,/);
  }
});

test('Effective Vault family, secondary alias, and complete weapon coverage',()=>{
  const {verifyHeld} = require('./item_art.cjs');
  const probes = [...entries(db).values()].filter(v=>v.held!=null).map(row=>({
    id:row.id, hand:row.id, skin:'Vault', code:row.held, pose:row.held ? row.vaultFamily+'/Idle:0' : 0,
    field:row.vaultFamily
  }));
  assert.equal(probes.length,56);
  verifyHeld(probes);
  assert.throws(()=>verifyHeld(probes.slice(1)), /Missing held/);
  const club=probes.find(row=>row.id==='crowbar');
  club.pose='melee/stick/Idle:0';
  verifyHeld(probes);
  club.field='crowbar';
  assert.throws(()=>verifyHeld(probes), /Secondary selector crowbar/);
  club.field='stick';
  club.pose='melee/hook/Idle:0';
  assert.throws(()=>verifyHeld(probes), /Active generic model crowbar/);
});

test('CE classes, documented aliases and new weapons resolve in both selectors',()=>{
  const families=['free','knife','stick','hammer','spear','pistol','smg10','huntingRifle','heavy','minigun','rocketLauncher'];
  const moduleFile=fs.readFileSync(path.resolve(__dirname,'../engine/male.js'),'utf8');
  const field=fs.readFileSync(path.resolve(__dirname,'aftermath/cast.js'),'utf8');
  const ctx={window:fixture.window,goods:{...items,pistol:{weapon:{}}},unarmed:()=>false};
  const segment=(s,start,end)=>s.slice(s.indexOf(start),s.indexOf(end,s.indexOf(start)));
  vm.runInNewContext(segment(moduleFile,' const sheets=[]',' const frame=')+
    'this.native=family;this.cast=(()=>{'+segment(field,' const family=id',' const clamp=')+'return family})()',ctx);
  for(const [pid,v] of Object.entries(db.byPid)){
    if(v.held==null)continue;
    const f=({118:'huntingRifle',241:'pistol'})[pid]??families[v.fo2[2]];
    assert.equal(ctx.native(v.id),f,pid);
    assert.equal(ctx.cast(v.id),f,pid);
  }
});

test('Modeled body and shadow match the actor and use their own registration',()=>{
  const source=fs.readFileSync(path.join(__dirname,'../engine/male.js'),'utf8');
  const draw=source.slice(source.indexOf(' function drawMelee('),source.indexOf(' function classPortrait('));
  const slot={frames:[[null,[[5,10,191,328,95,317,191.25],[1,2,64,19,30,11,74]]]]};
  const ctx={modeled:{Vault:{'hammer/Idle':slot}},pages:new Map([[slot,'matching page']])};
  vm.runInNewContext(draw,ctx);
  let args;
  const g={drawImage:(...a)=>{args=a}};
  ctx.drawMelee(g,'Vault',1,'melee/hammer/Idle:0',100,300,310,0);
  assert.deepEqual(args.slice(0,5),['matching page',5,10,191,328]);
  assert(Math.abs(args[7]-191*170/191.25)<.001);
  ctx.drawMelee(g,'Vault',1,'melee/hammer/Idle:0',100,300,310,1);
  assert.deepEqual(args.slice(0,5),['matching page',1,2,64,19]);
  assert.throws(()=>ctx.drawMelee(g,'Other',1,'melee/hammer/Idle:0',100,300,310,0));
});

test('Both player paths respect modeled strike, throw, return and equipment clocks',()=>{
  const code=fs.readFileSync(path.join(__dirname,'../engine/male.js'),'utf8');
  for(const family of ['hammer','knife','stick']){
    const slot={frames:Array(12),contact:5,ms:Array(12).fill(120)};
    const row=Object.fromEntries(['Idle','Walk','Slash','Throw','Thrust','Equip','Unequip','Dodge'].map(k=>[family+'/'+k,slot]));
    const ctx={playerSkin:()=>'Vault',state:{},held:()=>family,family:()=>family,modeled:{Vault:row},now:0};
    vm.runInNewContext(code.slice(code.indexOf(' function classPose('),code.indexOf(' return {classPose,')),ctx);
    for(const primary of [true,false]){
      const draw=(a,g)=>ctx.classPose({}, {action:a},0,g,null,primary);
      for(const [mode,expected] of [[{swing:true},'Slash'],[{},'Thrust'],...(family==='knife'?[[{throwing:true},'Throw']]:[])]){
        for(const [t,key] of [[.2,2],[.4,5],[.89,11]]){
          const a={kind:'punch',t,wind:.4,span:.9,mode:{weapon:family,...mode}};
          assert.equal(draw(a),'melee/'+family+'/'+expected+':'+key);
        }
      }
      const swap={gear:1,next:family,was:family,out:480,duration:960};
      for(const [elapsed,k] of [[240,'Unequip'],[720,'Equip']])
        assert.equal(draw(null,{...swap,elapsed}),'melee/'+family+'/'+k+':6');
      assert.equal(draw(null),'melee/'+family+'/Idle:0');
      assert.equal(draw({kind:'down'}),null);
    }
  }
});

test('Only the prod uses a cell on the shared E bank, with no time added to an order',()=>{
  const code=fs.readFileSync(path.join(__dirname,'../engine/male.js'),'utf8');
  const skin='Leather', bank={'stick/Idle':{frames:[1],ms:[999]},'stick/Reload':{frames:Array(13)}};
  const v={held:()=>v.id,playerSkin:()=>skin,family:()=> 'stick',state:{active:0},modeled:{[skin]:bank},
    player:{moving:false},motion20:null,gate18:null,now:0,id:'cattleProd'};
  vm.runInNewContext(code.slice(code.indexOf(' function meleeStrike('),code.indexOf(' return {classPose,')),v);
  const frame=(a,first)=>v.classPose(v.player,{action:a},0,null,null,first);
  for(const first of [true,false]){
    for(let i=0;i<13;i++){
      const action=Object.freeze({kind:'reload',span:.52,t:i*.04+.02});
      assert.equal(frame(action,first),'melee/stick/Reload:'+i);
    }
    v.id='crowbar';
    assert.equal(frame({kind:'reload',t:.27,span:.52},first),'melee/stick/Idle:0');
    v.id='cattleProd';
  }
  v.battery();v.now=.25;
  assert.equal(frame(null,true),'melee/stick/Reload:6');
  v.now=.52;
  assert.equal(frame(null,true),'melee/stick/Idle:0');
});

test('Armored DF keeps contact 4, every withdrawal key and its dedicated Ripper selection',()=>{
  const code=fs.readFileSync(path.join(__dirname,'../engine/male.js'),'utf8');
  const ctx={state:{},playerSkin:()=> 'Combat',held:()=>null,family:()=> 'knife',
    modeled:{Combat:{'knife/Idle':{},'knife/Thrust':{frames:Array(11),contact:4}}}};
  vm.runInNewContext(code.slice(code.indexOf(' function classPose('),code.indexOf(' return {classPose,')),ctx);
  for(const id of ['combatKnife','knife','ripper']){
    for(const first of [false,true]){
      for(let i=0;i<11;i++){
        const t=i<4?.3*i/4:.3+.6*(i-4)/7;
        const a={kind:'punch',mode:{weapon:id,thrust:true},t,wind:.3,span:.9};
        assert.equal(ctx.classPose({}, {action:a},113,null,null,first),
          first&&id==='ripper'?null:'melee/knife/Thrust:'+i);
      }
    }
  }
});

test('Ripper registrations use restored DF with and without installed face options',()=>{
  const code=fs.readFileSync(path.join(__dirname,'fidelity/player.js'),'utf8');
  for(const styled of [false,true]){
    const registry={},modeled={};
    for(const skin of ['Jacket','Leather','Metal','Combat']){
      registry[skin]={'knife/Thrust':{frames:Array(10)}};
      modeled[skin]={'knife/Thrust':{frames:Array(11),contact:4,src:skin}};
    }
    const context={registry,styled,maleMotion:{modeled}};
    vm.runInNewContext(code+'\nregisteredTakes(registry,styled);',context);
    for(const skin of Object.keys(modeled)){
      const clip=registry[skin]['knife/Thrust'];
      assert.equal(clip.frames.length,11);
      assert.equal(clip.hit,4);
      assert.equal(clip.src,skin);
    }
  }
});

test('A rejected NPC step cannot turn a wait or the next actor into a retreat',()=>{
  const code=fs.readFileSync(path.join(__dirname,'aftermath/cast.js'),'utf8');
  const runs=[];
  const ctx={fitted:new Set(['Leather']),retreats:new WeakSet(),fleeing:(t,a)=>runs.push(a)};
  vm.runInNewContext(code.slice(code.indexOf(' function shelter('),code.indexOf(' function travel(')),ctx);
  const who={skin:'Leather'},step={from:{x:0,y:0},to:{x:84,y:0},attacker:who};
  ctx.shelter(who,{kind:'wait'});
  ctx.shelter(who,{...step,attacker:{}});
  ctx.shelter(who,step);
  assert.deepEqual(runs,[step]);
});
