let offset16=0;
function history16(step=0){
 offset16=Math.max(0,Math.min(Math.max(0,state.history.length-1),offset16+step));
 const i=state.history.length-1-offset16;
 for(const [n,id] of ['event','oldline','prior'].entries())$('#'+id).textContent=state.history[i-n]||'';
}
function latest16(){offset16=0;history16()}
function scrollDir16(e){const b=$('#monitor').getBoundingClientRect();return e.clientY<b.y+b.height/2?1:-1}
$('#monitor').onpointermove=e=>$('#monitor').style.cursor=scrollDir16(e)>0?'n-resize':'s-resize';
$('#monitor').onclick=e=>{if(!ready||modal.open)return;startAudio();history16(scrollDir16(e));audio.play('tick')};
$('#monitor').onwheel=e=>{if(!ready||modal.open)return;e.preventDefault();startAudio();history16(-Math.sign(e.deltaY));audio.play('tick')};
function actionArt16(id){
 const canvas=$('#slot canvas');
 canvas.hidden=!unarmed(id);
 if(canvas.hidden||!art.cast)return;
 const ctx=canvas.getContext('2d');
 ctx.clearRect(0,0,316,198);ctx.imageSmoothingQuality='high';
 castFrame(ctx,playerSkin(),1,id==='punch'?114:125,120,177,163);
}
function automap16(){
 if(!ready||modal.open)return;
 startAudio();audio.play('ui');
 show('Automap   /   Pump Station 07',state.room?'Pump house':'Station yard','',[
  [gridOn?'Hide yard grid.':'Show yard grid.',()=>{hide();toggleGrid()}],['Return.',hide,'gold']
 ],'<canvas class="auto16" width="836" height="470" aria-label="Current area, courier and local landmarks"></canvas><p class="sub">Gold · You &nbsp; Green · Stations &nbsp; Red · Hostile</p>');
 const g=$('.auto16').getContext('2d');
 g.filter='grayscale(1) contrast(1.3) brightness(.5)';g.drawImage(state.room?art.room:$('#plate'),0,0,836,470);g.filter='none';
 const mark=(x,y,c,name)=>{
  g.fillStyle=c;g.strokeStyle='#0c120b';g.lineWidth=5;g.beginPath();g.arc(x/2,y/2,10,0,7);g.stroke();g.fill();
  g.font='25px Panel';g.textAlign='center';g.strokeText(name,x/2,y/2-17);g.fillText(name,x/2,y/2-17);
 };
 for(const [id,name] of Object.entries({pump:'Wheel',cache:'Drums',hatch:'Doors',console:'Terminal'})){
  if(state.room&&!fittings[id])continue;
  const t=targets[id];mark(t.x,t.y,'#98ef6a',name);
 }
 if(!state.room&&hasHostile())mark(state.combat.foe.x,state.combat.foe.y,'#ff6145','');
 mark(player.x,player.y,'#ffcd51','You');
}
function skill16(){
 if(!canManage()||modal.open)return;
 startAudio();audio.play('ui');
 const ratings=CharacterStats.open(state).skills;
 const get=id=>ratings.find(t=>t.id===id);
 const apTag=inBattle()?' (4 AP)':'';
 const ops=[];
 if(!inBattle()){
  const stealthHex=Math.max(2,5-Math.floor(skillVal16('sneak')/25));
  ops.push(['sneak',(state.sneak?'Stand up (end Sneak)':'Enter Sneak (X) · '+stealthHex+' hexes'),()=>{hide();toggleSneak16()}]);
 }
 ops.push(['firstAid','Treat wounds ('+(state.firstAidUses??3)+' left)'+apTag,()=>useFirstAid16()]);
 ops.push(['doctor',(state.poison?'Cure poison & heal':'Field surgery')+' ('+(state.doctorUses??2)+' left)'+apTag,()=>useDoctor16()]);
 if(!inBattle()){
  if(!state.key&&!state.picked&&!state.room)ops.push(['lockpick','Pick brass lock on doors/wheel',()=>useLockpick16('hatch')]);
  if(!state.primed||(!state.reserve&&state.tag))ops.push(['repair',state.primed?'Auto-balance regulator (6 bar)':'Bleed & prime main pump',()=>useRepairOnPump16()]);
  ops.push(['science',state.tag?'Run station diagnostics':'Pull rain-tank telemetry',()=>useScienceOnConsole16()]);
  if(!state.room)ops.push(['speech','Speak with station keeper',()=>{hide();go('keeper')}]);
 }
 ops.push(['outdoorsman','Survey station & foe',()=>{
  hide();
  if(!state.room&&hasHostile())examineTarget16('enemy');
  automap16();
 }]);
 const extra=inBattle()?[['Open medical supplies (INV)'+apTag,()=>{hide();openInventory()}]]:[];
 show('Station skills','Skilldex','',ops.map(([id,label,fn])=>{
  const skill=get(id);
  return [skill.name+' '+skill.value+'% · '+label,fn];
 }).concat(extra,[['Done.',hide,'gold']]));
}
$('#skill16').onclick=skill16;
