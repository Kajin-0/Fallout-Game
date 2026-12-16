'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {yard}=require('../tools/yard.cjs');
const src=id=>fs.readFileSync(require.resolve('../dist/'+id+'.js'),'utf8');
function chapter(storage){
  return vm.runInNewContext(src('story')+'\nProofOfLife',{localStorage:storage});
}
const store=new Map();
const storage={setItem:(k,v)=>store.set(k,v),getItem:k=>store.get(k)};
test('Speech can open a bond without the tag only on a committed record, and the evidence survives reload',()=>{
  const character=vm.runInNewContext(src('stats')+'\nCharacterStats');
  const P=chapter(storage);
  const s=yard().state;
  const d=character.open(s);
  for(let i=0;i<5;i++)assert.equal(d.change('speech',1),true);
  assert.equal(d.profile.skills.speech,55);
  assert.equal(P.bond(P.begin({...s,ending:'clinic'})),false);
  assert.equal(d.commit(),true);
  const caseFile=P.begin({...s,ending:'clinic'});
  assert.equal(P.bond(caseFile),true);
  assert.equal(P.save(caseFile),true);
  const loaded=chapter(storage).read();
  assert.equal(loaded.speech,55);
  const answer=P.decide(loaded,'bond');
  assert.equal(answer.filing,'bond');
  assert.equal(P.decide(answer,'contest'),null);
  assert.equal(P.save(answer),true);
  assert.equal(chapter(storage).read().filing,'bond');
});
test('missing, corrupt and unknown checkpoint data never enters the dialogue',()=>{
  const v=chapter().begin({ending:'town'});
  for(const bad of ['{','null',JSON.stringify({...v,version:9}),JSON.stringify({...v,route:'__proto__'}),
    JSON.stringify({...v,tag:1}),JSON.stringify({...v,speech:350}),JSON.stringify({...v,filing:'constructor'}),
    JSON.stringify({...v,filing:'bond'})]){
    assert.equal(chapter({getItem:()=>bad}).read(),null);
  }
  const transient=chapter();
  assert.equal(transient.save(v),false);
  assert.equal(transient.read().route,'town');
  assert.equal(transient.decide(v,'bond'),null);
});
test('all 36 relative headings and 48 walking cells use the correct sector, including the wrap at NE',()=>{
  const {game}=yard();
  vm.runInContext(src('motion'),game);
  const dirs=[[1,-1],[2,0],[1,1],[-1,1],[-2,0],[-1,-1]];
  for(const [i,[x,y]] of dirs.entries()){
    for(let delta=0;delta<6;delta++){
      assert.equal(game.counterReaction(true,i,(i+delta)%6),['hit1','hit1','hit2','hit2','hit2','hit1'][delta]);
      assert.equal(game.counterReaction(false,i,(i+delta)%6),'dodge');
    }
    for(let k=0;k<8;k++){
      const a={from:{x:0,y:0},to:{x,y},span:.25,t:(k%4+.5)/16};
      assert.deepEqual([...game.scuttleCell(a,k<4?0:4)],[k*320,i*256,320,256]);
    }
  }
});
test('a surprise encounter preserves the retreating heading through retry',()=>{
  const {game,player,state}=yard();
  player.dir=-1;player.row=-1;
  game.startCombat(true);
  assert.deepEqual([player.dir,player.row],[-1,-1]);
  player.dir=1;player.row=0;
  game.restoreDuel();
  assert.ok(state.combat.active);
  assert.deepEqual([player.dir,player.row],[-1,-1]);
});
