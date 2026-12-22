'use strict';
// Offline world-scale coverage. Keep qa_sidearm's full-resolution checks separate.
const start=require('../../build22/browser.cjs');
const file=require('node:path').resolve(process.argv[2]);
start(file,process.env.TMPDIR||'/tmp',async({ev})=>{
  const result=await ev(()=>{
    const check=(ok,msg)=>{if(!ok)throw Error(msg)};
    restart();hide();
    const first=combatPages.stats();
    check(first.tiles>0,'expected a packed build');
    const g=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
    g.canvas.width=360;g.canvas.height=250;
    let poses=0;
    function stamp(skin,row,key,id=''){
      g.clearRect(0,0,360,250);
      const before=combatPages.stats();
      castFrame(g,skin,row,key,180,209,148,id);
      const data=new Uint32Array(g.getImageData(0,0,360,250).data.buffer);
      let hash=0;
      for(const c of data)if(c)hash=Math.imul(hash^c,16777619);
      check(hash&&combatPages.stats().misses===before.misses,'blank or native fallback '+[skin,row,key,id]);
      poses++;
      return hash;
    }
    for(const zone of ['outerCourtyard','stacksTenements','processingGate']){
      travelToZone(zone);hide();
      setYardMode16('attack',true);
      tracked=zone==='outerCourtyard'?'zactor:courtyardTrader':zone==='stacksTenements'?'zactor:scrapRat':'keeper';
      renderScene16(.033);
      for(const weapon of ['pistol','huntingRifle','smg10']){
        state.bag[weapon]=1;equip(state,weapon,0);state.active=0;
        check(handAction(state)===weapon,'failed swap '+weapon);
        renderSlot();renderScene16(.033);
      }
    }
    for(let row=0;row<6;row++){
      for(const skin of Object.keys(humanFrames)){
        const keys=['pistol/Equip:1','pistol/Idle:0','pistol/High:3','pistol/Low:2',
                    'huntingRifle/Raise:2','huntingRifle/Fire:0','smg10/Fire:1'];
        for(const key of keys)stamp(skin,row,key);
        check(stamp(skin,row,328)===stamp(skin,row,'pistol/High:3'),'legacy contact');
      }
      for(const id of ['A','B','C','D']){
        const frames=new Set();
        for(const key of [0,1,200,'pistol/Idle:0','pistol/High:3','pistol/Low:2']){
          frames.add(stamp('Vault',row,key,id));
        }
        check(frames.size===6,'stale appearance '+[id,row]);
      }
      for(const i of [0,1,2])stamp('Combat',row,'pistol/React:'+i);
    }
    const last=combatPages.stats();
    check(last.hits>first.hits&&last.misses===first.misses,'world bank miss '+JSON.stringify(last));
    return {poses,tiles:first.tiles,hits:last.hits-first.hits,misses:last.misses-first.misses};
  });
  console.log('PASS',result);
}).catch(e=>{console.error(e);process.exitCode=1});
