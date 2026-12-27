'use strict';
const {field}=require('./field.cjs'),{supplied}=require('./supplied.cjs');
const assert=require('node:assert/strict');
field(async({page,save})=>{
 await page.mouse.click(2,2);
 await page.evaluate(()=>audio.setEnabled(true));
 await page.waitForFunction(()=>audio.bank.clips.size===78&&audio.bank.extras32?.size===4);
 const [clips,extra]=await supplied(page);
 const proof=await page.evaluate(()=>{
  const bank=audio.bank,starts=[];
  const wave=AudioBufferSourceNode.prototype,osc=OscillatorNode.prototype;
  const saved=[wave.start,osc.start],room=state.room;
  // Observe scheduled nodes without mixing a burst of unrelated sounds.
  wave.start=function(){
   const key=[...bank.buffers].find(([,buf])=>buf===this.buffer)?.[0];
   starts.push(key||('buffer '+this.buffer?.length));
  };
  osc.start=()=>starts.push('tone');
  try{
   const cues=[...new Set([...Object.keys(EffectBank.events),...Object.keys(Soundscape.cues),
     ...bank.clips.keys(),'locked','unlock','talk','power','pump','explosion','stimpak',
     'fumble','victory','critical','step','bootStep','bootStepAlt','reel'])].sort();
   const dispatch={};
   for(const id of cues){
    audio.last={};audio.otherFoot=false;starts.length=0;
    audio.play(id);
    dispatch[id]={resolved:bank.resolve(id)||null,nodes:[...starts]};
   }
   const bed={};
   for(const target of ['outside','room']){
    state.room=target==='room';Ambient21.stop();starts.length=0;
    Ambient21.sync();
    bed[target]={mode:Ambient21.mode(),nodes:[...starts]};
   }
   return {only:audio.suppliedEffectsOnly,dispatch,bed,windLength:buildWindBuffer32(audio.ctx)?.length};
  }finally{
   state.room=room;Ambient21.stop();
   [wave.start,osc.start]=saved;
  }
 });
 save('effects.json',{clips,extra,...proof});
 assert.equal(proof.only,true);
 for(const [id,{resolved,nodes}] of Object.entries(proof.dispatch)){
  if(id==='end')continue; // Score, independent of the effects bus.
  assert.deepEqual(nodes,resolved?(id==='ui'?[resolved,'buttonUp']:[resolved]):[],id);
 }
 assert.deepEqual(proof.bed.outside,{mode:'yard',nodes:['buffer '+proof.windLength]});
 assert.deepEqual(proof.bed.room,{mode:'',nodes:[]});
 console.log('Private effects',clips.length,extra.length,'silent calls',
  Object.keys(proof.dispatch).filter(k=>!proof.dispatch[k].resolved&&k!=='end').join(' '));
}).catch(e=>{console.error(e);process.exitCode=1});
