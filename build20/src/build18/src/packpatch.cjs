// Adapt only the actual inventory script. The surrounding game stays byte-for-byte intact.
module.exports=source=>{
 let s=source;
 function sub(a,b){if(!s.includes(a))throw Error('pack anchor '+a);s=s.replace(a,()=>b)}
 function section(a,b,v){let i=s.indexOf(a),j=s.indexOf(b,i+1);if(i<0||j<i)throw Error(a);s=s.slice(0,i)+v+s.slice(j)}
 sub('power:85','pistol:3,ammo:0,power:85');
 sub('hint(\'\');pointer=null;',`hint('');pointer=null;
 const entry=startPack18();`);
 sub('castFrame(g,playerSkin(),angle,0,220,603,554);',`const gun=armed18();
  castFrame(g,playerSkin(),angle,gun?gunPose18('Idle',0):0,220,605,gun?495:516);
  cv.dataset.armed=String(gun);
  const id=handAction(state);if(unarmed(id))thumb18(id);`);
 sub("const desc=id?",`const desc=id==='pistol'?'8–14 &nbsp;Rng 25 &nbsp;'+state.rounds+'/12':id?`);
 section(' function actions(src)',' function button(act,where)',` function actions(src){
  const id=src.dataset.loot,item=goods[id];
  if(item.heal)return [action('Use on self',()=>self(src))];
  if(id==='pistol')return [action(state.rounds?'Unload':'Load',()=>{
    if(state.rounds){state.bag.ammo+=state.rounds;state.rounds=0}
    else if(!load18())return audio.play('denied');
    commit('pickup');
  })];
  if(item.verb&&id!=='tail'&&!inBattle())return [action(item.verb,()=>exitPack(()=>useItem(id)))];
  return [];
 }
`);
 sub('function details(src,controls=false)','function details(src)');
 sub('if(controls)actions(src).forEach(a=>button(a,screen.lastChild));',`if(id==='pistol')screen.lastChild.innerHTML=stat('10mm',state.rounds+'/12')+stat('In pack',state.bag.ammo);
  if(id==='ammo')screen.lastChild.innerHTML=stat('In pistol',state.rounds+'/12');`);
 sub('details(src,true)','details(src)');
 sub('renderVitals();renderSlot();if(ready)renderScene16();audio.play(cue);',`audio.play(cue);`);
 sub('update(msg);commit',`state.history.push(msg);commit`);
 sub("if(to==='pack')return from!=='pack';",`if(src.dataset.loot==='ammo'&&tgt.dataset.loot==='pistol')return true;
  if(to==='pack')return from!=='pack';`);
 sub("if(to==='self')return self(src);",`if(id==='ammo'&&tgt.dataset.loot==='pistol'){if(load18())commit('pickup');else audio.play('denied');return}
  if(to==='self')return self(src);`);
 sub('state.reserved.reverse();state.active=j;return commit();','state.reserved.reverse();return commit();');
 sub('state.hands[j]=id;state.active=j;commit();','state.hands[j]=id;commit();');
 sub('gesture.timer=setTimeout(',`root.setPointerCapture(e.pointerId);
  if(command)gesture.timer=setTimeout(`);
 sub('if(!gesture)return;gesture.menu=true;',`if(!gesture||!modal.open||!root.isConnected)return;gesture.menu=true;`);
 sub("const hit=at(e),t=hit?.closest('.inv-pack')||hit?.closest('[data-bin]');",`const hit=at(e),t=hit?.closest('[data-bin]');`);
 sub('if(!gesture&&!closePopup&&!chosen&&src?.dataset.loot)', 'if(command&&!gesture&&!closePopup&&!chosen&&src?.dataset.loot)');
 sub('root.onpointercancel=endGesture;',`root.onpointercancel=endGesture;root.cancel18=endGesture;
 root.onlostpointercapture=e=>{if(gesture&&gesture.pointer===e.pointerId&&!root.hasPointerCapture(e.pointerId))endGesture()};`);
 sub('if(!gesture)return;\n  const q=gesture,b=',`if(!gesture||e.pointerId!==gesture.pointer)return;
  const q=gesture,b=`);
 sub('if(q.menu&&b)b.click();else if(q.ghost)move(q.src,q.target);',`if(q.menu&&b)b.click();else if(q.ghost)move(q.src,at(e)?.closest('[data-bin]'));
  else if(command){ignore=true;audio.play('tick');mark(chosen===q.src?null:q.src)}`);
 section('  if(b===portrait){\n   if(chosen',' root.dismissPopup16',`  if(b===portrait){angle=(angle+1)%6;paint();audio.play('tick')}
 };
 function exitPack(after){
  if(entry!==pack18||!modal.open)return;
  endGesture();
  if(closePopup)return closePopup();
  audio.play('ui');finishPack18(entry,after);
 }
 $('.inv-done').onclick=e=>{e.stopPropagation();if(closePopup)closePopup();exitPack()};
 let last=performance.now();
 entry.spin=ms=>{
  if(ms-last>=820&&!document.hidden&&!gesture&&!closePopup){last=ms;angle=(angle+1)%6;paint()}
 };
 entry.cancel=endGesture;
`);
 sub('if(!modal.open||closePopup)return;',`if(!modal.open||closePopup||e.repeat)return;`);
 sub('if(selection)mark(', 'if(selection&&command)mark(');
 return s;
};
