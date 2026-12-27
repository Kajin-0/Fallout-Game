'use strict';
// Exercise both adult selectors on the actual six neighboring hexes.
// This tests which plates are sampled. The independent launch trial
// supplies the combat, health and ground persistence evidence.
const {field}=require('./field.cjs'),assert=require('node:assert/strict'),fs=require('node:fs');
function sample(){
 restart();hide();setSize(148);
 const c=state.combat,f=c.foe;
 c.active=true;
 const tile=cells.find(k=>k.near.length===6);
 Object.assign(player,{x:tile.x,y:tile.y,cell:tile});
 const rows=[];
 for(let d=0;d<6;d++){
  const cell=tile.near.find(k=>toward(tile.x-k.x,tile.y-k.y)===d);
  if(!cell)throw Error('Missing adjacent cell '+d);
  Object.assign(f,{x:cell.x,y:cell.y,hp:50,cell,prone:false,phase:0,deathRow:undefined});
  const t={...f,skin:'Radscorpion',isFoe:false,isNpc:true,dir:d};
  function record(role,name,index){
   const a=adultPose31(c),b=districtPose31(t,d);
   if(a.row!==d||a.name!==name||a.i!==index||a.frame!==b.frame||a.mirror!==b.mirror||a.spread!==b.spread)
    throw Error(JSON.stringify({d,role,expect:[name,index],a,b}));
   rows.push([d,role,name,index,a.mirror,a.spread??null]);
  }
  const action=(kind,options={})=>c.action={kind,wind:.25,span:.71,...options};
  for(let i=0;i<8;i++){
   t.movingPose=i+1;
   f.phase=i<4?0:4;
   action('scuttle',{from:cell,to:tile,t:(i%4+.5)*.31/4,span:.31});
   record('walk','walk',i);
  }
  t.movingPose=0;t.attackPose='punch';
  for(const sting of [true,false]){
   const visit=(time,i)=>{
    const a=action(sting?'sting':'claw',{t:time});
    const gate=adultPose31(c);
    action('npcPunch',{t:a.t,attacker:t,radSting:sting});
    const road=districtPose31(t,d);
    if(gate.row!==d||gate.name!==(sting?'strike':'dodge')||gate.i!==i||gate.frame!==road.frame)
     throw Error('Attack '+d+' '+i);
    rows.push([d,a.kind,gate.name,i]);
   };
   for(let i=0;i<3;i++)visit(.25*(i+.5)/3,i);
   if(sting){
    visit(.287,3);
    for(let i=0;i<7;i++)visit(.325+(i+.5)*.385/7,i+4);
   }else for(let i=0;i<5;i++)visit(.25+(i+.5)*.46/7,4-i);
  }
  t.attackPose=0;
  for(let i=0;i<9;i++){
   const age=i<4?-.145+.145*(i+.5)/4:(i-4+.5)*.057;
   action('punch',{target:t,t:.25+age,pending:{hit:false}});
   const district=districtPose31(t,d);
   c.action.target=f;
   const p=adultPose31(c);
   if(p.name!=='dodge'||p.i!==Math.min(i,8-i)||p.frame!==district.frame)throw Error('Dodge '+i);
   rows.push([d,'dodge',p.name,p.i]);
  }
  for(let i=0;i<6;i++){
   action('pistol',{target:t,t:.25+(i+.5)*.061,contact:true,result:{hit:true}});
   const district=districtPose31(t,d);
   c.action.target=f;const p=adultPose31(c);
   if(p.name!=='hit'||p.i!==i||p.frame!==district.frame)throw Error('Hit '+i);
   rows.push([d,'hit',p.name,p.i]);
  }
  f.hp=t.hp=0;t.dead=true;
  for(let i=0;i<5;i++){
   const age=(i+.5)*.07;
   t.fallT=.44+age;action('fall',{t:.46+age});
   const rear=i<4&&(d===0||d===5);
   record('floor',rear?'bleed':'pool',rear?i:0);
  }
 }
 return rows;
}
field(async({page,args,save})=>{
 const rows=await page.evaluate(sample);
 save('adult.json',rows);
 assert.equal(rows.length,6*(8+11+8+9+6+5));
 if(args[0])assert.deepEqual(rows,JSON.parse(fs.readFileSync(args[0])));
 console.log(rows.length,'matched Gate and district selections');
}).catch(e=>{console.error(e);process.exitCode=1});
