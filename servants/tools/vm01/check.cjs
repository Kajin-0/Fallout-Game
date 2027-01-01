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
