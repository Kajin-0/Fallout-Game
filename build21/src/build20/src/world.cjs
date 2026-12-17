'use strict';
const fs=require('fs'),assert=require('assert/strict');
const read=f=>fs.readFileSync(f,'utf8');
module.exports=function integrate(s){
 const replace=(a,b)=>{
  const n=s.indexOf(a);
  assert(n>=0&&s.indexOf(a,n+1)<0,'Expected exactly one '+a.slice(0,72));
  s=s.slice(0,n)+b+s.slice(n+a.length);
 };
 const strip=(a,b)=>{
  const n=s.indexOf(a),m=s.indexOf(b,n);
  assert(n>0&&m>n,a);
  s=s.slice(0,n)+s.slice(m);
 };
 // Eliminate the thumbnail producer and its only surface.
 strip('// Keep the two small action thumbnails','function startPack18()');
 strip('function actionArt16(id){','function automap16()');
 strip('#deck.hud16 #slot canvas{','#deck.hud16 #verb,');
 replace(' actionArt16(id);','');
 replace('  const id=handAction(state);if(unarmed(id))thumb18(id);','');
 replace('<canvas width="316" height="198" aria-hidden="true"></canvas>','');
 replace('#deck.hud16 #slot.unarmed #verb{max-width:54%;line-height:1.01;font-size:2.16cqw}',`
#deck.hud16 #slot.unarmed #verb{left:3%;right:3%;max-width:none;top:48%;transform:translateY(-50%);font-size:2.37cqw;line-height:1.05;white-space:nowrap;text-align:center}
#deck.hud16.fighting #slot.unarmed #verb,#deck.hud16 #slot.unarmed.aimed #verb{top:39%}
#dose20{position:absolute;left:384px;top:634px;width:54px;height:54px;pointer-events:none;transform:rotate(-21deg) scaleY(.74)}
#dose20:before{content:'';position:absolute;inset:26% 5% 7%;border-radius:50%;background:radial-gradient(ellipse,#281709cc,transparent 70%)}
#dose20 .lootArt{position:relative;width:100%;filter:drop-shadow(1px 3px 1px #1a100b) brightness(1.17)}
#field:has(.mark[data-id="dose"]:focus-visible) #dose20,#field.shift-peek #dose20{filter:drop-shadow(0 0 4px #ffdb60)}`);
 replace("$('#slotart').innerHTML=icon(id);","$('#slotart').innerHTML=attack?'':icon(id);");
 replace("    ...players.map(k=>asset('gun-'+k+'.webp'))",`    ...players.map(k=>asset('gun-'+k+'.webp')),
    ...players.map(k=>asset('interact-'+k+'.webp'))`);
 replace('startupProgress(++n,39)','startupProgress(++n,45)');
 replace('startupProgress(0,39)','startupProgress(0,45)');
 replace('art.guns=bank(3);','art.guns=bank(3);art.interactions=bank(4);');
 replace('let pack18=null,gate18=null;',read('src/yard20.js')+'\nlet pack18=null,gate18=null;');
 replace('if(!gate18)return;\n  if(e.cancelable)','if(!gate18&&!motion20)return;\n  if(e.cancelable)');
 replace('function pose18(p,c,plain){','function pose18(p,c,plain){\n if(motion20)return motion20.pose;');
 replace('if(pose>=300)return gunDraw18','if(pose>=400)return drawHands20(g,skin,row,pose,x,y,h);\n  if(pose>=300)return gunDraw18');
 replace("return drawCast(skin,row,pose,x,y,h*(skin==='T51b'?1:.94),true);",`const [px,py]=footing20(x,y);
  return drawCast(skin,row,pose,px,py,h*(skin==='T51b'?1:.94),true);`);
 replace('const targets={',`const targets={
 dose:{name:'Stimpak',label:'Pick up Stimpak',examine:'A sealed Stimpak lies in the dust.',x:411,y:661,box:[378,629,444,694],anchor:[411,671]},`);
 replace('    <canvas id="scene"', '    <div id="dose20" aria-hidden="true" hidden></div>\n    <canvas id="scene"');
 replace("async function boot(){","async function boot(){\n  $('#dose20').innerHTML=icon('shot');");
 replace("$('#enemy').style.display=room?'none':'';","$('#enemy').style.display=room?'none':'';syncDose20();");
 replace('sneak:false,firstAidUses','sneak:false,tookDose:false,firstAidUses');
 replace("if(!inBattle())for(const id of ['cook','fitter','clerk','keeper','hatch','pump','console','cache']){",`if(!inBattle())for(const id of ['dose','cook','fitter','clerk','keeper','hatch','pump','console','cache']){
    if(id==='dose'&&state.tookDose)continue;`);
 replace("id === 'hatch' ? 'Open' : 'Use'", "id === 'dose' ? 'Pick up' : id === 'hatch' ? 'Open' : 'Use'");
 replace("function navigate(cell,id=''){",`function navigate(cell,id=''){
  if(motion20||gate18||(id==='dose'&&(state.tookDose||state.room)))return;`);
 replace("if(corpse||(id&&state.combat.foe.hp&&cell===state.combat.foe.cell)){",`if(id==='dose'){
    rest=closePath(origin,cell);
    if(!rest)return warn('No path to the Stimpak.');
  }else if(corpse||(id&&state.combat.foe.hp&&cell===state.combat.foe.cell)){`);
 replace("const id=plan;plan=null;interact(id);","const id=plan;plan=null;yardAction20(id);");
 replace("function go(id){","function go(id){\n  if(motion20||gate18||(id==='dose'&&state.tookDose))return;");
 replace("function restart(){\n  cancel18();","function restart(){\n  motion20=null;cancel18();");
 replace('return !!(!gate18&&ready','return !!(!motion20&&!gate18&&ready');
 replace('if(!player.moving&&!state.combat.action&&!state.combat.foe.kb','if(!motion20&&!player.moving&&!state.combat.action&&!state.combat.foe.kb');
 replace('\n advance(dt);','\n if(motion20)step20(dt);else advance(dt);');
 replace("if(!modal.open)modal.showModal();modal.scrollTop=0;\n  const first=$('.choices button')",`if(motion20?.contact){motion20.present=present20;return}
  present20();
}
function present20(){
  if(!modal.open)modal.showModal();modal.scrollTop=0;
  const first=$('.choices button')`);
 replace('()=>primeMain(false)','()=>wheel20(()=>primeMain(false))');
 replace('()=>primeMain(true)','()=>wheel20(()=>primeMain(true))');
 replace("Bleed steam gland & prime safely.',useRepairOnPump16", "Bleed steam gland & prime safely.',()=>wheel20(useRepairOnPump16)");
 replace("if (!ready) return;\n    if (yardMenuOpen16 && swipe?.held)", "if (!ready || motion20) return;\n    if (yardMenuOpen16 && swipe?.held)");
 return s;
};
module.exports.plates=function plates(lines,s){
 const prefix='<script>const lastDrawFrames=';
 const index=lines.findIndex(line=>line.startsWith(prefix));
 assert(index>0);
 const frames=JSON.parse(lines[index].slice(prefix.length,-1));
 const prior=s.match(/^const muzzle18=(\{.*\});$/m);
 assert(prior);
 const muzzle=JSON.parse(prior[1]);
 for(const skin of ['Combat','Leather','Metal','Vault','Jacket','T51b']){
  const revised=['Combat','Leather','Metal'].includes(skin);
  for(const k of revised?['shift','punch','kick','react','gun','interact']:['interact']){
   const name=k+'-'+skin+'.webp',data=fs.readFileSync('art/'+name);
   assert(data.subarray(8,12).toString()==='WEBP'&&data.length>30000,name);
   const value='data:image/webp;base64,'+data.toString('base64');
   assert(k==='interact'?!frames[name]:frames[name]&&frames[name]!==value,name);
   frames[name]=value;
  }
  if(revised)muzzle[skin]=JSON.parse(read('art/muzzle-'+skin+'.json'));
 }
 lines[index]=prefix+JSON.stringify(frames)+';';
 return s.replace(prior[0],'const muzzle18='+JSON.stringify(muzzle)+';');
};
