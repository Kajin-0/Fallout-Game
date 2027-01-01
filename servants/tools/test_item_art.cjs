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
  club.pose='vm/stick/Idle:0';
  verifyHeld(probes);
  club.field='crowbar';
  assert.throws(()=>verifyHeld(probes), /Secondary selector crowbar/);
  club.field='stick';
  club.pose='vm/hook/Idle:0';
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

test('Original class fallback follows the same actor and source metres',()=>{
  const source=fs.readFileSync(path.join(__dirname,'../engine/male.js'),'utf8');
  const draw=source.slice(source.indexOf(' function draw(g,skin,row,pose,x,y,h){'),
    source.indexOf(' const duration=id=>',source.indexOf(' function draw(g,skin,row,pose,x,y,h){')));
  const slot={frames:[[null,[5,10,36,63,18,57]]]};
  const ctx={fallbacks:{Vault:{'hammer/Idle':slot}},original:'matching page'};
  vm.runInNewContext(draw,ctx);
  let args;
  const g={drawImage:(...a)=>{args=a}};
  ctx.draw(g,'Vault',1,'original/hammer/Idle:0',100,300,310);
  assert.deepEqual(args.slice(0,5),['matching page',5,10,36,63]);
  assert.equal(args[5],15);
  assert(Math.abs(args[7]-170)<.001 && Math.abs(args[8]-297.5)<.001);
  assert.throws(()=>ctx.draw(g,'Other',1,'original/hammer/Idle:0',100,300,310));
});

test('Swing, thrust and throwing knife use different source actions on fallback',()=>{
  const code=fs.readFileSync(path.join(__dirname,'../engine/male.js'),'utf8');
  const clip={frames:Array(9),hit:5};
  const ctx={playerSkin:()=>'Vault',state:{},held:()=>null,family:()=> 'knife',
    fallbacks:{Vault:{'knife/Slash':clip,'knife/Throw':clip,'knife/Thrust':clip}}};
  vm.runInNewContext(code.slice(code.indexOf(' function classPose('),code.indexOf(' return {classPose,')),ctx);
  for(const [mode,expected] of [[{swing:true},'Slash'],[{throwing:true},'Throw'],[{},'Thrust']]){
    const action={kind:'punch',t:.4,wind:.4,span:.9,mode:{weapon:'knife',...mode}};
    assert.equal(ctx.classPose({}, {action}, 112, null, null),'original/knife/'+expected+':5');
  }
});
