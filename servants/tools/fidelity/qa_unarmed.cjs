'use strict';
// Fixed adjacent duels. The engine chooses the active technique and resolves
// contact on its own clock. Compare the rendered hand, guard and reaction
// while preserving every gameplay tick, including opponent and audio events.
const {chromium}=require('playwright');
const fs=require('node:fs'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const [base,candidate,dest]=process.argv.slice(2);
const plate=process.env.POWER_PAIR==='1';
const cases=plate?[
 ...[0,1,2,3,4,5].flatMap(d=>[['T51b','Hit1',d,25],['T51b','Hit2',d,25]]),
 ['T51b','Hit1',1,60],['T51b','Hit2',4,120],['T51b','Punch',1,25],['T51b','Kick',1,25]
]:[
 ...[0,1,2,3,4,5].map(d=>['Combat','Punch',d,25]),
 ['Combat','Kick',1,25],['Combat','Dodge',4,60],
 ['Combat','Hit1',1,25],['Combat','Hit2',4,120],
 ['Jacket','Punch',2,25],['Jacket','Hit1',4,60],['Jacket','Hit2',1,25],
 ['Metal','Punch',1,120],['Metal','Hit1',4,25],['Metal','Hit2',2,60],
 ['Leather','Punch',4,60],['Leather','Hit1',1,25],['Leather','Hit2',1,25],
 ['Vault','Punch',1,25],['Jacket','Kick',1,25]
];

async function inspect(browser,file,live){
 const page=await browser.newPage({offline:true,viewport:{width:1536,height:896}});
 const errors=[],trials=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('request',r=>{if(!r.url().startsWith('file:')&&!r.url().startsWith('data:')&&!r.url().startsWith('blob:'))errors.push('external request')});
 try{
  await page.goto(pathToFileURL(file).href,{timeout:90000});
  await page.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:100000});
  await page.evaluate(async()=>{
   const raf=requestAnimationFrame.bind(window);
   window.requestAnimationFrame=f=>f===frame?0:raf(f);
   await new Promise(ok=>raf(()=>raf(ok)));
   const draw=drawCast,impact=makeImpact,sound=audio.play.bind(audio);
   drawCast=(...args)=>{
    if(args[6]&&window.trial)window.trial.hero=args.slice(0,6);
    return draw(...args);
   };
   makeImpact=a=>{
    const old=[state.hp,state.combat.foe.hp];
    const result=impact(a);
    if(window.trial)window.trial.hit.push([a.kind,a.t,a.wind,...old,state.hp,state.combat.foe.hp]);
    return result;
   };
   audio.play=(k,...args)=>{
    if(window.trial)window.trial.cues.push([k,state.combat.action?.t]);
    return sound(k,...args);
   };
  });
  for(const [actor,move,d,hz] of cases){
   const trace=await page.evaluate(async({actor,move,d,hz})=>{
    const require=(value,label)=>{if(!value)throw Error([label,actor,move,d,hz].join('/'))};
    window.trial=null;
    const receive=['Dodge','Hit1','Hit2'].includes(move);
    Math.random=()=>move==='Dodge'?.96:.12;
    restart();hide();setSize(148);
    Appearance.apply(({Combat:'C',Metal:'B',Leather:'A',Jacket:'D'})[actor]||'');
    const arm=actor==='Vault'?null:actor==='T51b'?'power':actor.toLowerCase();
    if(arm)state.bag[arm]=1;
    wear(state,arm);
    const c=state.combat,hand=move==='Kick'?'kick':'punch';
    state.active=hand==='kick'?1:0;unequip(state);
    require(actor===playerSkin()&&handAction(state)===hand,'hands');
    const facing=move==='Hit2'?(d+3)%6:d;
    const adjacent=u=>u.near.find(t=>toward(t.x-u.x,t.y-u.y)===facing&&!traceWall(u,t));
    const from=[player.cell,...cells].find(u=>adjacent(u)&&!traceChannel(u,adjacent(u),'interact'));
    require(from,'lane');
    const t=adjacent(from);
    Object.assign(player,{cell:from,x:from.x,y:from.y});
    Object.assign(c.foe,{cell:t,x:t.x,y:t.y,engaged:true,hp:1500});
    renderSlot();renderScene16();
    await window.actorTakes?.prepare(actor,'free');
    require(startCombat(false,c.foe)&&c.turn==='player','engage');
    const trace=window.trial={actor,move,d,hz,hand,appearance:state.appearance,ap:c.ap,hp:state.hp,
      hit:[],cues:[],keys:[],ticks:[],start:[player.x,player.y,t.x,t.y]};
    if(receive){
     player.dir=d<3?1:-1;player.row=d<3?d-1:4-d;
     endTurn();
     for(let i=0;i<hz*3&&!c.action?.reaction;i++)battleTick(1/hz);
     require(c.action?.reaction===move.toLowerCase(),'response '+c.action?.reaction);
    }else attackTarget();
    const a=c.action;
    require(a&&a.wind,'attack');
    trace.route=[a.kind,a.wind,a.span,a.reaction,a.mode?.name];
    for(let i=0;i<3*hz&&c.action===a;i++){
     const pose=pose18(player,c,playerCell(actor,poseFor(player,c)));
     const tick=[a.t,a.contact,c.ap,c.turn,player.x,player.y,player.dir,player.row,handAction(state),state.hp,c.foe.hp,c.foe.x,c.foe.y];
     // Contact often falls within a held key. Trace its actual tick
     // even when the preceding draw used this same image.
     if(a.contact&&!trace.contact)trace.contact=[i,a.t,pose];
     if(!trace.keys.length||trace.keys.at(-1)[0]!==pose){
      trace.hero=null;
      renderScene16();
      const hero=trace.hero;
      require(hero&&hero[0]===actor&&hero[1]===d&&hero[2]===pose,'paint '+hero);
      const anchor=hero.slice(3);
      if(!trace.origin)trace.origin=anchor;
      require(trace.origin.every((n,j)=>n===anchor[j]),'pivot');
      trace.keys.push([pose,i,a.t,a.contact]);
     }
     trace.ticks.push(tick);
     battleTick(1/hz);
    }
    require(a.contact&&trace.hit.length===1,'contact');
    trace.end=[c.ap,state.hp,c.foe.hp,player.x,player.y,handAction(state)];
    window.trial=null;delete trace.hero;
    return trace;
   },{actor,move,d,hz});
   trials.push(trace);
   const control=plate?['Punch','Kick'].includes(move):actor==='Vault'||actor==='Jacket'&&move==='Kick';
   const shown=trace.keys.filter(k=>String(k[0]).startsWith('@free/'));
   if(!live||control)assert.equal(shown.length,0);
   else{
    const n=({Punch:10,Kick:16,Dodge:8,Hit1:6,Hit2:6})[move];
    assert.deepEqual(shown.map(k=>k[0]),Array.from({length:n},(_,i)=>'@free/'+move+':'+i),JSON.stringify([actor,move,d,trace.keys]));
    if(move==='Punch'||move==='Kick'){
     assert.equal(trace.contact[2],'@free/'+move+':'+(move==='Punch'?4:6));
     assert.equal(trace.contact[1],trace.hit[0][1]);
     assert.equal(trace.ap-trace.end[0],move==='Kick'?4:3);
    }
   }
  }
  assert.deepEqual(errors,[]);
  return trials;
 }finally{await page.close()}
}

async function run(){
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-dev-shm-usage']});
 const out={};
 try{
  out.before=await inspect(browser,base,false);
  out.after=await inspect(browser,candidate,true);
  for(const [j,{keys,contact,...a}] of out.before.entries()){
   const {keys:replacement,contact:changed,...b}=out.after[j];
   assert.deepEqual(changed.slice(0,2),contact.slice(0,2));
   assert.deepEqual(b,a);
   if(j>=cases.length-2)assert.deepEqual(keys,replacement);
  }
  out.ticks=out.before.reduce((n,t)=>n+t.ticks.length,0);
  out.passed=true;
  console.log('PASS',cases.length,'paired duels,',out.ticks,'game ticks');
 }finally{
  fs.writeFileSync(dest,JSON.stringify(out)+'\n',{flag:'wx'});
  await browser.close();
 }
}
run().catch(e=>{console.error(e);process.exitCode=1});
