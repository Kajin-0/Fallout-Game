// Offline selector proof on a private registration supplied by path.
'use strict';
const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict');
const bank=JSON.parse(fs.readFileSync(process.argv[2]));
const cfg={bank,state:{appearance:null},reduced:false,playerSkin:()=>cfg.skin,
  maleMotion:{held:()=>cfg.id},armorSize:197,window:{fieldFidgets:{age:()=>0}},
  shot26:{low:{ms:[0,115,290,375,485,645,770]},high:{ms:[0,105,215,355,440,540,685,805,910]}}};
const route=vm.runInNewContext(fs.readFileSync(__dirname+'/routes.js','utf8')+'\nreviewMotion(bank)',cfg);
const p={moving:false,phase:0};
for(const [skin,b]of Object.entries(bank.actors)){
  cfg.skin=skin;
  for(const [id,fam]of Object.entries(route.routes)){
    cfg.id=id;
    function pick(c={},g,m){
      const pose=route.select(p,c,0,g,m);
      if(fam==='free')assert.equal(pose,0);
      else{
        assert(pose.startsWith('vm/'+fam+'/'),id+' '+pose);
        for(let d=0;d<6;d++)assert(route.cell(skin,pose,d),skin+' '+id+' '+pose);
      }
      return pose;
    }
    for(let t=0;t<480;t+=20){
      const g={gear:1,next:id,out:0,elapsed:t};
      pick({},g);pick({},{...g,was:id,out:480,next:null});
      p.moving=true;p.phase=t/480;pick();p.moving=false;
      pick({action:{kind:'npcShoot',reaction:'dodge',wind:.125,t:t/1e3}});
    }
    pick({active:true,action:{kind:'reload'}});
    for(const high of [false,true])for(const shots of [1,3,10]){
      const melee=['knife','stick','free'].includes(fam);
      const wind=high?.355:.29,span=(high?1.01:.875)+(fam==='heavy'?.155:0);
      for(const aimed of [false,true]){
        const a={kind:melee?'punch':'pistol',mode:{weapon:id,thrust:melee,shots,burst:shots>1,aimed},high,span,wind};
        for(let i=0;i<100;i++){
          a.t=span*i/100;a.contact=a.t>=wind;
          const before=JSON.stringify(a);
          pick({action:a});assert.equal(JSON.stringify(a),before);
        }
        a.t=wind;a.contact=true;
        const event=pick({action:a});
        if(fam==='stick')assert(event.endsWith('Slash:7'));
        if(fam==='knife')assert(event.endsWith(aimed?'Thrust:4':'Slash:5'));
        if(!melee)for(let d=0;d<6;d++){
          const pt=route.point(a,d,[0,0]);
          assert(pt?.every(Number.isFinite),[skin,event,d,'origin'].join(' '));
        }
      }
    }
    cfg.state.appearance='A';assert.equal(route.select(p,{},0),null);cfg.state.appearance=null;
    assert.equal(route.select(p,{turn:'down'},0),null);
  }
  for(const id of ['pulsePistol','laserRifle','pistol223','m60','smg10','huntingRifle']){
    cfg.id=id;assert.equal(route.select(p,{},0),null);
  }
  console.log(skin,'passed',Object.keys(route.routes).length,'routes');
}

// Event-boundary and interruption probes independent of any private images.
for(const skin of Object.keys(bank.actors)){
  cfg.skin=skin;
  for(const [id,fam] of Object.entries(route.routes)){
    cfg.id=id;
    if(fam==='free')continue;
    for(const [frames,at] of [[9,4],[11,5]]){
      const m={lead:.48,step:0,weapon:id,frames};
      const choose=t=>route.select(p,{},0,null,{...m,clock:t});
      assert.match(choose(.479),/Unequip/);
      assert.equal(choose(.48+at/11),null); // let the existing interaction own contact
      assert.match(choose(.481+frames/11),/Equip|Draw/);
      assert.equal(route.select(p,{},0,null,null),'vm/'+fam+'/Idle:0');
      assert.equal(route.select(p,{death:{}},0,null,m),null);
    }
    const clock=bank.clocks[fam+'/Idle'];
    if(clock){
      let ms=0;
      for(const [i,[duration]] of clock.entries()){
        cfg.window.fieldFidgets.age=()=>(ms+duration*.5)/1000;
        assert.equal(route.select(p,{},0),'vm/'+fam+'/Idle:'+i);
        ms+=duration;
      }
      cfg.window.fieldFidgets.age=()=>-1;
      assert.equal(route.select(p,{},0),'vm/'+fam+'/Idle:0');
    }
    if(['knife','stick'].includes(fam))continue;
    for(const high of [true,false]){
      const wind=high?.355:.29;
      const a={kind:'pistol',high,mode:{weapon:id,shots:1},wind,span:high?1.01:.875};
      const pose=t=>route.select(p,{action:{...a,t}},0);
      assert.notEqual(pose(wind-.001),pose(wind));
      if(fam==='pistol')assert.equal(pose(wind),high?'vm/pistol/High:3':'vm/pistol/Low:2');
      if(fam==='minigun'){
        const keys=new Set(Array.from({length:Math.ceil(a.span*60)},(_,i)=>pose(i/60)));
        for(let i=0;i<4;i++)assert(keys.has('vm/minigun/Lower:'+i));
        assert(!keys.has('vm/minigun/Burst:2'));
      }
    }
  }
}
console.log('interaction, interruption, idle, release and rotary checks passed');

for(const skin of Object.keys(bank.actors)){
  cfg.skin=skin;
  cfg.id='vindicatorMinigun';
  const take=c=>route.rotaryFallback(p,c,0,null,null);
  assert.equal(take({}),'vm/minigun/Idle:0');
  for(const shots of [1,5,25])for(const [wind,span] of [[.29,.875],[.355,1.01]]){
    const a={kind:'pistol',mode:{weapon:cfg.id,shots},wind,span};
    const seq=new Set();
    for(let ms=0;ms<span*1000;ms++){
      a.t=ms/1000;const pose=take({action:a});
      seq.add(pose);
      for(let h=0;h<6;h++)assert(route.cell(skin,pose,h));
    }
    assert.equal([...seq].filter(n=>n.includes('Lower')).length,4);
    assert.equal([...seq].filter(n=>n.includes('Burst')).length,2*Math.min(shots,6));
  }
  cfg.id='pistol';
  assert.equal(take({}),null);
}
console.log('cold rotary fallback preserves burst and lower counts');
