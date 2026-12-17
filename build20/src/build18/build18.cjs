'use strict';
const fs=require('fs'),crypto=require('crypto'),assert=require('assert/strict');
process.chdir(__dirname);
const read=f=>fs.readFileSync(f,'utf8'),json=f=>JSON.parse(read(f)),data=f=>'data:image/webp;base64,'+fs.readFileSync('art/'+f).toString('base64');
const base=read('../lastdraw-16/Last_Draw_16.html');
assert.equal(crypto.createHash('sha256').update(base).digest('hex'),'28f5f66d9612f62fb7d1ae0e30c0423244603241f86a1e645d307eb4d977ba31');
const lines=base.split('\n'),trial=process.argv.includes('--trial');
const banks=['Vault','T51b','Jacket','Leather','Combat'],muzzles={};
function bank(prefix,edit){
 const i=lines.findIndex(l=>l.startsWith(prefix));assert(i>0);
 const obj=JSON.parse(lines[i].slice(prefix.length,-1));edit(obj);lines[i]=prefix+JSON.stringify(obj)+';';
}
bank('<script>const lastDrawFrames=',obj=>{
 for(const skin of banks){
  const k=trial&&!fs.existsSync('art/gun-'+skin+'.webp')?'Jacket':skin;
  obj['gun-'+skin+'.webp']=data('gun-'+k+'.webp');
  muzzles[skin]=json(k==='Vault'?'shot/muzzle.json':'art/muzzle-'+k+'.json');
 }
 for(const k of ['shift-T51b',...['Vault','T51b'].flatMap(s=>['punch','kick','react'].map(a=>a+'-'+s))]){
  assert(obj[k+'.webp']);obj[k+'.webp']=data(k+'.webp');
 }
});
bank('    const sources = ',obj=>{obj['--power16']=data('power-icon.webp');obj['--pistol18']=data('pistol.webp')});
let s=lines.map((l,i)=>l.length>100000?'@@EMBED'+i+'@@':l).join('\n');
function sub(a,b){if(!s.includes(a))throw Error('Missing '+a.slice(0,80));s=s.replace(a,()=>b)}
sub('content="16-real"','content="18-real"');
const inv=read('../lastdraw-16/src/pack.js').trim();
sub(inv,require('./src/packpatch.cjs')(inv));
sub('</head>', '<style>'+read('src/hud.css')+'</style>\n</head>');
sub('const goods = {', 'const muzzle18='+JSON.stringify(muzzles)+';\n'+read('src/runtime.js')+`
const goods = {
  pistol:{name:'10mm pistol',kind:'Small Guns',verb:'SHOOT',description:'8–14 damage. Range 25. Press D for aimed fire or reload. R reloads directly.'},
  ammo:{name:'10mm rounds',kind:'Ammo',equippable:false,description:'Drag onto the pistol to refill its 12-round magazine.'},`);
sub('bag:{shot:2,radio:1,power:1,leather:1,jacket:1,combat:1}', 'rounds:12,gunMode:0,bag:{shot:2,radio:1,power:1,leather:1,jacket:1,combat:1,ammo:24,pistol:1}');
s=s.replaceAll('  s.active=index;\n  return true;', '  return true;');
sub('function restart(){','function restart(){\n  cancel18();');
sub('c.checkpoint={armor:', 'c.checkpoint={rounds:state.rounds,gunMode:state.gunMode,armor:');
sub('state.hp=k.hp;', 'cancel18();state.rounds=k.rounds;state.gunMode=k.gunMode;state.hp=k.hp;');
sub('return !!(ready&&state.hp>0','return !!(!gate18&&ready&&state.hp>0');
sub('function frame(ms){',`function frame(ms){
 if(pack18&&modal.open)pack18.spin?.(ms);
 if(gate18){previous=ms;roll18(ms);requestAnimationFrame(frame);return}`);
sub('function renderScene16(dt=0){','function renderScene16(dt=0){\n if(pack18&&modal.open)return;');
sub("const value=state[name]+(name==='ac'?(c?.guard||0):0);","const value=name==='ac'?(pack18?.ac??gate18?.value??(state.ac+(c?.guard||0))):state[name];");
sub('function renderSlot(){','function renderSlot(){\n if(pack18)return;');
sub("startAudio();cycle(state);renderSlot();audio.play('tick');",`startAudio();const was=armed18();cycle(state);
 transition18(state.ac+(state.combat.guard||0),was,false);audio.play('tick');`);
sub("function icon(id){",`function icon(id){
 if(id==='pistol')return '<span class="lootArt pistol18" aria-hidden="true"></span>';
 if(id==='ammo')return '<span class="lootArt ammo18" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>';`);
sub("actionArt16(id);\n}",`actionArt16(id);
 $('#slot').classList.toggle('pistol18',armed18());
 if(armed18()){
   const m=mode18();
   $('#slot').classList.toggle('aimed',m.aimed);
   $('#verb').textContent=m.name.toUpperCase();
   $('#itemname').textContent='10mm';
   $('#stack').textContent=state.rounds+'/12';
   $('#cost').textContent=battle?m.ap+' AP':'';
   $('#slot').title=m.name+' · D cycles fire, aim and reload · R reloads · '+state.bag.ammo+' spare';
   $('#slot').setAttribute('aria-label',m.name+' 10mm pistol, '+state.rounds+' loaded');
 }
}`);
sub("if(!unarmed(id))return useItem(id);","if(armed18()&&state.gunMode===2)return reload18();\n if(!unarmed(id)&&!armed18())return useItem(id);");
sub("if(k==='d'){aimAttack();return}","if(k==='r'&&armed18()){reload18();return}\n if(k==='d'){aimAttack();return}");
sub("if (!['punch', 'kick'].includes(mode?.id)",`if(mode?.id==='pistol'&&Object.hasOwn(penalty,part)){
      const skill=profile.skills?.smallGuns??(5+4*(profile.agility??10));
      return clamp(skill+foe.sizeBonus-foe.ac+30-2*Math.max(0,mode.range-4)-penalty[part]/2);
    }
    if (!['punch', 'kick'].includes(mode?.id)`);
sub('function currentMode(id=handAction(state)){',"function currentMode(id=handAction(state)){\n  if(id==='pistol')return mode18();");
s=s.replaceAll('unarmed(handAction(state))','(unarmed(handAction(state))||armed18())');
sub("if(!unarmed(id))return 'Swap",`if(armed18()){const m=mode18();return m.name+(m.reload?'':' · '+aimChance('body')+'%')+' · '+m.ap+' AP'}
  if(!unarmed(id))return 'Swap`);
sub("if(!unarmed(id))return warn('Free",`if(armed18()){state.gunMode=(state.gunMode+1)%3;startAudio();audio.play('tick');renderSlot();if(tracked==='enemy')hint('enemy',true);return}
  if(!unarmed(id))return warn('Free`);
sub("if(!unarmed(id))return warn('Use B",`if(armed18())return fire18(forceAim);
  if(!unarmed(id))return warn('Use B`);
sub("mine=unarmed(a.kind);",`mine=unarmed(a.kind)||a.kind==='pistol';
  if(a.kind==='pistol'){state.rounds--;audio.play('pistol18')}`);
sub('const px=mine?', "const px=a.kind==='pistol'?f.x+dir*duelOffset():mine?");
sub('const py=mine?', "const py=a.kind==='pistol'?f.y-h*.23:mine?");
sub('  if(a.wind&&!a.contact&&a.t>=a.wind)makeImpact(a);',`  if(a.wind&&!a.contact&&a.t>=a.wind){
    if(a.kind==='pistol'||a.kind==='punch')a.t=a.wind;
    makeImpact(a);
  }`);
sub('function paintCombat(){','function paintCombat(){\n  flash18(state.combat.action);');
sub('function playerCell(skin,index){',`function playerCell(skin,index){
 if(skin==='Vault'&&index>=37)return index===37?220:index<46?212+index-38:200+index-46;
 `);
sub("const pose=p.moving&&skin!=='T51b'?1+Math.min(15,Math.floor(p.phase*16)):playerCell(skin,index);",`const pose=pose18(p,c,p.moving&&skin!=='T51b'?1+Math.min(15,Math.floor(p.phase*16)):playerCell(skin,index));`);
sub('function castFrame(g,skin,row,pose,x,y,h){',`function castFrame(g,skin,row,pose,x,y,h){
  if(pose>=300)return gunDraw18(g,skin,row,pose,x,y,h);
  if(skin==='Vault'&&pose>=109){
    const z=h/310,bank=pose>=200?art.reactions:pose>=119?art.kicks:art.strikes;
    const i=pose-(pose>=200?200:pose>=119?119:109);
    return g.drawImage(bank.Vault,i*384,row*300,384,300,x-307.2*z,y-378*z,614.4*z,480*z);
  }`);
sub("castFrame(ctx,playerSkin(),1,id==='punch'?114:125,120,177,163);","ctx.drawImage(thumb18(id),0,0);");
const motion=json('../lastdraw-17/unarmed/proof/reopened.json');
function project(p,q,kick){
 const [x,y,z]=p.map((v,i)=>(v+q[i])/2),scale=170*.94/310;
 return [150,90,30,-30,-90,-150].map((a,i)=>{
  const c=Math.cos(a*Math.PI/180),u=Math.sin(a*Math.PI/180),X=scale*(y*u-x*c)*(i<3?1:-1);
  const Y=scale*(z*Math.cos(Math.PI/8)-(x*u+y*c)*Math.sin(Math.PI/8));
  return (kick?[6,Y-[.135,.16,.18,.18,.16,.135][i],X,Y]:[X,Y]).map(v=>+v.toFixed(5));
 });
}
const kick=motion.Kick[6].p,punch=motion.Punch[4];
const old=s.match(/const kickContacts=(.*);/)[1],contacts=JSON.parse(old);
contacts.Vault=project(kick[18],kick[19],true);
sub('const kickContacts='+old,'const vaultFists18='+JSON.stringify(project(punch.p[7],punch.t[7]))+';\nconst kickContacts='+JSON.stringify(contacts));
sub(':fists[strikeView()]',":(playerSkin()==='Vault'?vaultFists18:fists)[strikeView()]");
sub("i=5;x+=dir*h*.01;",`i=5;x+=dir*h*.01;
    if(playerSkin()==='Vault'){
      const view=strikeView(),[reach,height]=vaultFists18[view];
      const arc=Math.max(0,1-((a.t-a.wind)/.105)**2);
      x+=(player.x+dir*duelOffset()-dir*h*(reach+.14)-x)*arc;
      lift=h*(height-.21)*arc;y+=(player.y-y)*arc;
    }else{`);
sub("}else if(a?.result?.hit&&a.t<a.wind+.26){","}}else if(a?.result?.hit&&a.t<a.wind+.26){");
sub('static cues = {',`static cues = {
    pistol18:[[0,80,4410,386,.57,.25,.98],[0,189,221,48,.46,.3],[6,138,1107,145,.3,2,.94],[71,350,832,193,.125,7,.99],[183,385,754,380,.056,24,.97]],
    reload18:[[0,60,920,435,.22,1,.61],[132,101,387,152,.18,1],[198,73,2923,946,.21,1,.9],[242,81,1189,631,.17,1,.48]],
    draw18:[[0,186,545,1641,.10,24,.87],[153,39,1919,704,.15,1,.78],[191,64,583,351,.10,1]],`);
sub('startupProgress(++n,28)','startupProgress(++n,33)');sub('startupProgress(0,28)','startupProgress(0,33)');
sub("kind+'-'+k+'.webp')))","kind+'-'+k+'.webp'))),\n    ...players.map(k=>asset('gun-'+k+'.webp'))");
sub('art.creature=splitFrames(creature,4,3);',`art.guns=bank(3);
  art.creature=splitFrames(creature,4,3);`);
sub('Click it to approach and strike.', 'Click it to strike or fire. Target the raised tail for a high shot.');
sub('Right-click in INV to switch cursors. Hold for actions.', 'Drag in INV to equip. Right-click to inspect, then hold for actions. Drop rounds onto the pistol to load.');
sub('D · Cycle attack','D · Cycle attack &nbsp; R · Reload');
s=s.replace(/@@EMBED(\d+)@@/g,(_,i)=>lines[+i]);
const file=trial?'tmp/trial.html':'Last_Draw_18.html';
fs.writeFileSync(file,s);console.log(file,fs.statSync(file).size,crypto.createHash('sha256').update(s).digest('hex'));
