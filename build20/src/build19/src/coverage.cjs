const fs=require('fs'),path=require('path'),assert=require('assert/strict');
module.exports=async({p,ev,key,click,snap,wait,fresh,log,check,out})=>{
 const {strip,results}=await ev(()=>{
  const must=(a,msg)=>{if(!a)throw Error(msg)};
  const skins=[null,'jacket','leather','combat','power','metal'];
  const expected=[[10,0,0,5,1,6,12,20,21],[18,0,20,5,1,5,10,16,17],[25,2,25,5,0,3,8,14,15],[30,5,40,5,0,1,5,9,10],[35,12,40,8,0,0,0,5,6],[20,4,30,5,0,2,6,12,12]];
  const results={transitions:0,fire:0,cells:0,poses:{}};
  for(const initial of skins)for(const [j,id] of skins.entries()){
    const s={...newLoadout(),profile:{...state.profile},combat:{active:true,turn:'player',guard:0}};
    equip(s,'radio',1);equip(s,'pistol',0);wear(s,initial);wear(s,id);
    const stats=[s.ac,s.dt,s.dr,s.profile.strength,...[1,6,12,20,21].map(n=>Rules.normalDamage(n,s))];
    must(stats.join()===expected[j].join()&&s.hands.join()==='pistol,radio'&&s.active===0,'defense and hands');
    s.combat.guard=6;s.combat.turn='enemy';must(!wear(s,id?null:'combat')&&s.combat.guard===6,'guard lock');results.transitions++;
  }
  const board=document.createElement('canvas');board.width=6*218;board.height=12*185;
  const bg=board.getContext('2d');bg.fillStyle='#352f28';bg.fillRect(0,0,board.width,board.height);
  const cv=document.createElement('canvas');cv.width=360;cv.height=325;
  const g=cv.getContext('2d',{willReadFrequently:true});
  function draw(d,pose){
   g.clearRect(0,0,360,325);castFrame(g,playerSkin(),d,pose,180,266,218);
   const data=g.getImageData(0,0,360,325).data;
   let n=0;
   for(let a=3;a<data.length;a+=16)if(data[a]>80)n++;
   must(n>480,'missing '+[playerSkin(),d,pose,n]);results.cells++;
  }
  for(const [j,id] of skins.entries()){
   restart();wear(state,id);equip(state,'pistol',0);startCombat();
   const c=state.combat,skin=playerSkin();results.poses[skin]=0;
   for(let d=0;d<6;d++){
    const dir=d<3?1:-1;player.dir=dir;player.row=d<3?d-1:4-d;
    for(const i of [0,1,2,3,4,5,6,7,8,37,...Array.from({length:26},(_,i)=>9+i),...Array.from({length:20},(_,i)=>38+i)])draw(d,playerCell(skin,i));
    for(let i=0;i<33;i++)draw(d,300+i);
    for(const [k,high] of [true,false].entries()){
     const a=c.action={kind:'pistol',high,wind:high?.24:.16,t:0};
     const seq=high?[325,326,327,328,329,328,327,326,325]:[325,326,330,331,330,332,325];
     seq.forEach((pose,i)=>{a.t=i*.08;must(pose18(player,c,0)===pose,'key sequence')});
     a.t=a.wind;const pose=pose18(player,c,0);draw(d,pose);
     const [x,y]=flashPoint18(a),scale=armorSize*(skin==='T51b'?1:.94)/218;
     const px=180+(x-Math.round(player.x-facing()*duelOffset()))/scale,py=266+(y-Math.round(player.y))/scale;
     const pixels=g.getImageData(px-3,py-3,7,7).data;
     must(pixels.some((v,i)=>i%4===3&&v>64),'detached muzzle '+skin+' '+pose+' '+d);
     const ox=d*218,oy=(j*2+k)*185;
     bg.drawImage(cv,ox-6,oy-6,230,207.6);bg.fillStyle='#fff0ab';
     bg.font='12px monospace';bg.fillText(skin+'  '+(high?'HIGH':'LOW')+'  '+['NE','E','SE','SW','W','NW'][d],ox+8,oy+14);
     bg.fillStyle='#ffb636';bg.beginPath();bg.arc(ox-6+px*230/360,oy-6+py*230/360,2.35,0,Math.PI*2);bg.fill();
     results.fire++;results.poses[skin]++;
    }
   }
  }
  restart();return {strip:board.toDataURL().split(',')[1],results};
 });
 log.coverage=results;fs.writeFileSync(out+'/fire-views.png',Buffer.from(strip,'base64'));
 check(results.transitions===36&&results.fire===72&&results.cells===3276,'Six outfits, 36 defense transitions, 72 muzzle placements, six-direction clip coverage');
 const src=fs.readFileSync('../lastdraw-16/qa16.cjs','utf8'),contact=src.slice(src.indexOf('async function contactQA('),src.indexOf('async function integrationQA('));
 for(const kind of ['kick','punch']){
  let code=contact.replaceAll('contact.jpg',kind+'.jpg').replaceAll('contact.json',kind+'.json');
  if(kind==='punch')code=code.replace("['power',null,'leather','jacket','combat']",'[null]').replace('5*223','223')
   .replace("kind:'kick',wind:6.5/16,t:6.5/16,span:1","kind:'punch',wind:.3,t:.3,span:10/15")
   .replace('[,,reach,height]=kickContacts[playerSkin()]','[reach,height]=vaultFists18').replace('art.kicks','art.strikes').replace('Boot overlap','Fist overlap');
  if(kind==='kick')code=code.replace("['power',null,'leather','jacket','combat']","['power',null,'leather','jacket','combat','metal']").replace('5*223','6*223');
  const verify=new Function('fs','path','assert','evidence',code+';return contactQA;')(fs,path,assert,out);
  await verify(p);
  const q=JSON.parse(fs.readFileSync(out+'/'+kind+'.json'));
  log[kind]={contacts:q.length,minimumOverlap:Math.min(...q.map(r=>r.coverage))};
 }
 check(true,'All 36 kick and six new Vault punch contacts overlap near the projected limb');
 await fresh();await ev(()=>{wear(state,null);equip(state,'pistol');update()});
 const point=await ev(()=>{const t=player.cell.near.find(n=>n.x<player.x&&n.y===player.y);const rect=field.getBoundingClientRect();return [rect.left+offsetX+t.x*sceneScale,rect.top+offsetY+t.y*sceneScale,player.x]});
 await p.mouse.click(point[0],point[1]);await wait(()=>player.moving);
 const pose=await ev(()=>pose18(player,state.combat,0));await wait(()=>!player.moving);
 check(pose>=317&&pose<=324&&await ev(x=>player.x<x&&armed18(),point[2]),'Click-to-walk plays pistol gait and carries into idle');
 await fresh();await key('Escape');await click('.choices button:has-text("Restart shift.")');await click('.choices button:has-text("Restart.")');
 check(await ev(()=>!modal.open&&state.hands.every(v=>!v)&&state.rounds===12&&+$('#ac').textContent===35&&state.combat.turn==='free'),'Menu restart returns a fresh shift');
};
