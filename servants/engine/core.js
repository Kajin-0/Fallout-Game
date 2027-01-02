
'use strict';
const modal=$('#modal'),pane=$('#window');
let state={},onExit=null,wantSound=true;
audio.onTrackChange=syncTrack;
function startAudio(){
  if(!wantSound||document.hidden||navigator.userActivation?.hasBeenActive===false)return;
  if(!audio.enabled){
    if(!audio.setEnabled(true))syncAudio(false);
  }else if(audio.ctx?.state==='suspended'||audio.ctx?.state==='interrupted'){
    audio.ctx.resume?.()?.catch(()=>{});
  }
}
function syncAudio(b){
  wantSound=b;$('#sound').setAttribute('aria-pressed',b);
  $('#sound use').setAttribute('href',b?'#i-volume':'#i-mute');
  if(typeof modal!=='undefined'&&modal){
    for(const v of modal.querySelectorAll('video[data-th-video],video[data-th-foley]'))v.muted=!b;
  }
  if(!b)stopTalkingHeadBark2274();
  else if(activeBarkAudio2274)activeBarkAudio2274.muted=false;
  syncTrack();Ambient21.sync();
}
function toggleSound(){syncAudio(audio.setEnabled(!wantSound));if(wantSound)audio.play('ui')}
function toggleGrid(){startAudio();gridOn=!gridOn;placeTargets();field.classList.toggle('mapping',gridOn);$('#grid').setAttribute('aria-pressed',gridOn);audio.play('tick');if(ready)renderScene16()}
function restart({keepCharacter=true}={}){
  // Carry only permanent character data. World, equipment, wounds and chem effects start clean.
  const hero=keepCharacter && state?.profile?.name ? structuredClone({
    profile:state.profile, appearance:state.appearance, traits:state.traits, perks:state.perks,
    baseStrength:state.baseStrength, maxHP:state.maxHP, hp:state.maxHP,
    xpEarned:state.xpEarned, levelUps:state.levelUps
  }) : null;
 clearFieldSkill();cameraY22=null;
  motion20=null;cancel18();
  meterArmed16=false;meterPrev16={hp:'',ac:''};wasCombat16=false;clearTimeout(shutterTimer16);shutterTimer16=null;
  floats16=[];closeYardMenu16();
  gridOn=false;field.classList.remove('mapping','shift-peek');$('#grid').setAttribute('aria-pressed',false);
  state={...newLoadout(),appearance:Appearance.preference(),key:false,tag:false,primed:false,reserve:false,bars:0,history:[],ending:''};
  if(hero){
    Object.assign(state,hero);
    const {ac,dt,dr}=protection(state);
    Object.assign(state,{ac,dt,dr});
  }
  Appearance.apply(state.appearance);
  if(typeof resetZoneActorHomes==='function')resetZoneActorHomes();
  hide();resetField();initCombat();setYardMode16('move',true);syncMusicZone16();
  update('Dry Lake and Mercy need water. One tank left.');update('Talk to Ma Tibbett by the doors.');
  meterArmed16=true;
}
function objective(){
  if(state.combat?.active)return ['Defeat the hostile radscorpion.',''];
  if(state.ending)return ['Delivery complete',''];
  if(state.room){
    if(!state.primed||state.reserve)return ['Return through the doors','hatch'];
    return state.tag?['Set the red wheel to 6 bar','pump']:['Check the green service screen','console'];
  }
  if(!state.key)return ['Talk to Ma Tibbett by the doors','keeper'];
  if(!state.primed)return ['Prime the red wheel on the left','pump'];
  if(state.reserve)return ['Send both tanks at the green terminal','console'];
  if(state.tag)return ['Set the red wheel to 6 bar','pump'];
  return ['Send water at the green terminal','console'];
}
function update(line){
  if(line){state.history.push(line);latest16()}


  renderVitals();renderSlot();
  $('#pack i').hidden=!state.key&&!state.tag&&!state.searched&&!state.bag.tail;
}
let activeBarkAudio2274=null;
function stopTalkingHeadBark2274(){
  const el=activeBarkAudio2274;
  activeBarkAudio2274=null;
  if(!el)return;
  try{el.dataset.thStopped='1';el.pause();el.muted=true;el.currentTime=0;el.removeAttribute('src');el.load();}catch{}
}
function playTalkingHeadBark2274(thId){
  const src=thId&&window.SERVANTS_TALKING_HEADS?.[thId]?.bark;
  if(!src||!wantSound||document.hidden||!ready||state.room||inBattle()||modal.open||state.ending)return null;
  if(activeBarkAudio2274&&!activeBarkAudio2274.paused&&!activeBarkAudio2274.ended&&!activeBarkAudio2274.dataset.thStopped){
    return activeBarkAudio2274;
  }
  stopTalkingHeadBark2274();
  const el=document.createElement('audio');
  el.preload='auto';
  el.muted=!wantSound;
  el.dataset.thBark=thId;
  el.src=src;
  activeBarkAudio2274=el;
  const cleanup=()=>{if(activeBarkAudio2274===el)activeBarkAudio2274=null;};
  el.addEventListener('ended',cleanup,{once:true});
  el.addEventListener('error',cleanup,{once:true});
  const pr=el.play();
  if(pr&&typeof pr.then==='function'){
    pr.then(()=>{
      if(activeBarkAudio2274!==el||el.dataset.thStopped||modal.open||!wantSound||document.hidden||inBattle()){
        try{el.pause();el.muted=true;}catch{}
        if(activeBarkAudio2274===el)activeBarkAudio2274=null;
      }
    }).catch(cleanup);
  }
  return el;
}
window.playTalkingHeadBark2274=playTalkingHeadBark2274;
window.stopTalkingHeadBark2274=stopTalkingHeadBark2274;
window.getTalkingHeadBark2274=()=>activeBarkAudio2274;
function stopTalkingHead2274(){
  stopTalkingHeadBark2274();
  if(audio.inConversation)audio.silenceScore(false);
  if(typeof modal==='undefined'||!modal)return;
  for(const v of modal.querySelectorAll('video[data-th-video],video[data-th-idle]')){
    try{v.dataset.thStopped='1';v.pause();v.muted=true;v.currentTime=0;v.removeAttribute('src');v.load();v.remove();}catch{}
  }
}
window.stopTalkingHead2274=stopTalkingHead2274;
// The lid belongs to the current interaction, not to a save slot. Release
// it on Escape, transfer, replacement of the panel or leaving this map.
let activeLid2274 = null;
function releaseLid2274(){
  const old = activeLid2274;
  if (!old) return;
  activeLid2274 = null;
  clearTimeout(old.timer);
  modal.classList.remove('opening2274');
  old.lid(false);
}
function hide(){
  pipRestMinutes2274 = 0;
  releaseLid2274();
  stopTalkingHead2274();
  window.stopPipBoyIdle2274?.();
  delete modal.dataset.plate;
  window.onDialogueHide2274?.();
  onExit=null;closeYardMenu16();if(modal.contains(document.activeElement))document.activeElement.blur();if(modal.open)modal.close();hint('');window.clearHexCursor2274?.();if(ready)renderScene16();
}
function leave(){if(onExit)onExit();else if(!state.ending)hide()}
// Extended dialogue shares one layout. The aperture shows the speaker in
// the current scene unless the conversation supplies a dedicated head.
function dialogueFrame2274(name, {thId = '', voiced, lineId}) {
  const esc = s => String(s ?? '').replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const html = '<div class="th-stage" data-th-id="' + esc(thId) + '" data-th-voiced="' + (voiced ? '1' : '0') + '"' +
    (lineId ? ' data-th-line-id="' + esc(lineId) + '"' : '') + '>' +
    '<div class="th-aperture">' +
      (!thId ? '<canvas class="th-world" width="944" height="484"></canvas>' : voiced
        ? '<video class="th-media" data-th-video="1"' + (lineId ? ' data-th-line-id="' + esc(lineId) + '"' : '') + ' playsinline preload="auto"></video>'
        : '<img class="th-media" data-th-still="1" alt="' + esc(name) + '">') +
    '</div>' +
    '<img class="th-frame" alt="" aria-hidden="true">' +
    '<div class="th-npc" role="region" aria-label="' + esc(name) + '"></div>' +
    '<div class="th-caps" aria-label="Money">$' + (state.caps ?? 0) + '</div>' +
    '<button type="button" class="th-review" title="Review / Replay (R)" aria-label="Review and replay dialogue"></button>' +
    '<button type="button" class="th-barter" title="Barter unavailable" aria-label="Barter unavailable"></button>' +
    '<div class="th-note" aria-live="polite" hidden></div>' +
  '</div>';
  return html;
}

function drawDialogueWorld2274(actor) {
  const out = pane.querySelector('.th-world');
  if (!out) return;
  const frame = window.mapperViewport?.stats();
  // A radio call or a restored scene can still refer to an actor outside
  // the rendered window. Never sample empty pixels beyond that window.
  const left = frame?.x || 0, top = frame?.y || 0;
  const width = frame?.w || canvas.width, height = frame?.h || canvas.height;
  const here = a => a && a.x >= left && a.y >= top && a.x < left + width && a.y < top + height;
  const subject = here(actor) ? actor : here(player) ? player : {x:left+width/2, y:top+height/2};
  const w = Math.min(740, width, height * out.width / out.height);
  const h = w * out.height / out.width;
  const x = limit(subject.x - w / 2, left, left + width - w);
  const y = limit(subject.y - h / 2 - 59, top, top + height - h);
  const ctx = out.getContext('2d');
  ctx.clearRect(0, 0, out.width, out.height);
  const plate = $('#plate');
  const paint = () => {
    if (!out.isConnected) return;
    if (plate && (plate.naturalWidth || plate.tagName === 'CANVAS')) {
      const scaleX = (plate.naturalWidth || plate.width) / (window.WORLD_W || width);
      const scaleY = (plate.naturalHeight || plate.height) / (window.WORLD_H || height);
      ctx.drawImage(plate, x * scaleX, y * scaleY, w * scaleX, h * scaleY, 0, 0, out.width, out.height);
    }
    ctx.drawImage(canvas, x - (frame?.x || 0), y - (frame?.y || 0), w, h, 0, 0, out.width, out.height);
  };
  out._paint = paint;
  paint();
  if (plate?.tagName === 'IMG' && !plate.complete)
    plate.addEventListener('load', () => out._paint(), {once:true});
  requestAnimationFrame(() => { if (out._paint === paint) paint(); });
  out.dataset.actor = actor?.id || '';
}

function mountDialogue2274(name, choices, {thId, thMedia, npcText, interaction, focus, group, resume}, content) {
  if (!interaction && !group && state?.sneak && typeof stopSneak2274 === 'function') stopSneak2274();
  const stage = pane.querySelector('.th-stage');
  // The shell is independent of portrait availability. A broken optional
  // manifest URL must not downgrade a conversation to a system window.
  const frames = [...new Set([thMedia?.frame, window.SERVANTS_TALKING_HEADS?.halvorsen?.frame,
    document.querySelector('meta[name="dialogue-frame"]')?.content,
    ...Object.values(window.SERVANTS_TALKING_HEADS || {}).map(pack => pack?.frame)].filter(Boolean))];
  const plate = stage.querySelector('.th-frame');
  const loadFrame = () => {
    if (frames.length) { plate.src = frames.shift(); return; }
    plate.hidden = true;
    stage.classList.add('unframed');
    stage.querySelector('.th-review').textContent = 'REVIEW';
    stage.querySelector('.th-barter').textContent = 'BARTER';
  };
  plate.onerror = loadFrame;
  loadFrame();
  const npcBox = stage.querySelector('.th-npc');
  if (interaction || group) {
    // An object or an ensemble has a title and a view of its working face, never a
    // speaker, voice, reputation or person-specific refusal to trade.
    const title = document.createElement('strong');
    title.innerHTML = name;
    npcBox.append(title);
    if (content) npcBox.insertAdjacentHTML('beforeend', ' — ' + content);
  } else if (thId) npcBox.textContent = npcText;
  else npcBox.innerHTML = content;
  if (!thId) drawDialogueWorld2274(focus || (!interaction &&
    (Object.values(targets).find(t => t.name === name) ||
      (state.companion?.name === name ? state.companion : null))));
  npcBox.scrollTop = 0;
  const choicesEl = pane.querySelector('.choices');
  if (choicesEl) {
    stage.append(choicesEl);
    choicesEl.scrollTop = 0;
  }
  const noteEl = stage.querySelector('.th-note');
  let noteTimer = null;
  const flashNote = msg => {
    if (!noteEl) return;
    noteEl.textContent = msg;
    noteEl.hidden = false;
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => { noteEl.hidden = true; }, 2200);
  };
  const transcript = [...(replyHistory2274 || []), interaction || group ? npcBox.innerText : name + ' — ' + npcBox.innerText];
  stage.transcript = transcript;
  const review = stage.querySelector('.th-review');
  review.title = 'Review (R)';
  review.onclick = () => {
    audio.play('tick');
    npcBox.scrollTop = 0;
    npcBox.focus({preventScroll:true});
    if (stage.barterNotice) {
      npcBox.replaceChildren(...stage.barterNotice);
      stage.barterNotice = null;
      return;
    }
    if (transcript.length > 1) {
      if (stage.savedLine) {
        npcBox.replaceChildren(...stage.savedLine);
        stage.savedLine = null;
      } else {
        stage.savedLine = [...npcBox.childNodes];
        npcBox.textContent = transcript.join('\n\n');
      }
    }
  };
  npcBox.tabIndex = 0;
  const barter = stage.querySelector('.th-barter');
  const index = choices.findIndex(choice => choice[3] === 'barter');
  const NO_BARTER_IDS = new Set(['halvorsen', 'chamberCorvus', 'proconsulExam', 'auctionClerk', 'councilGuard', 'chamberGuard', 'innerGateGuard', 'vault8Guard', 'correctionsGuard', 'haleEnclave', 'haldenBos']);
  const resolveSpeakerNpc = () => {
    if (interaction || group || thId === 'halvorsen') return null;
    const zId = window.ACTIVE_ZONE_ID;
    const list = Object.values(state?.npcCombat || {});
    const match = list.find(t => t && !t.dead && !t.hostile && t.zoneId === zId && t.name === name && (!focus?.id || focus.id === t.id));
    if (!match || NO_BARTER_IDS.has(match.id) || match.noBarter || match.isDog || match.isRat || match.isWild || match.skin === 'Radscorpion') return null;
    return match;
  };
  const personalNpc = index < 0 ? resolveSpeakerNpc() : null;
  if ((interaction || group) && index < 0) {
    barter.disabled = true;
    barter.title = '';
  } else if (index >= 0) {
    barter.title = 'Barter';
    barter.setAttribute('aria-label', 'Barter');
    barter.onclick = () => choicesEl.children[index]?.click();
  } else if (personalNpc) {
    barter.title = 'Barter with ' + personalNpc.name;
    barter.setAttribute('aria-label', 'Barter with ' + personalNpc.name);
    barter.onclick = () => {
      if (typeof getNpcReaction2274 === 'function' && getNpcReaction2274(personalNpc) <= -40) {
        audio.play('denied');
        if (!stage.barterNotice) stage.barterNotice = [...npcBox.childNodes];
        npcBox.textContent = 'This person will not barter with you.';
        npcBox.scrollTop = 0;
        return;
      }
      const mKey = 'npc:' + personalNpc.key;
      const retained = {}, bag = {};
      for (const [k,n] of Object.entries(personalNpc.loot || {})) {
        const tradeable = goods[k] && !goods[k].quest && !boundItem(k) && k !== 'tag' &&
          goods[k].kind !== 'Armor' && k !== personalNpc.weapon;
        (tradeable ? bag : retained)[k] = n;
      }
      // A personal tray is a view of this actor's pockets, not another
      // persistent merchant. Settle it at payment, including on Esc.
      const stock = {name:personalNpc.name, barter:45, caps:personalNpc.caps ?? 0,
        bag, weapons:personalNpc.weapons, extraLoads:personalNpc.extraLoads};
      const settled = () => {
        const loot = personalNpc.loot ??= {};
        for (const k of Object.keys(loot)) delete loot[k];
        Object.assign(loot, retained);
        for (const [k,n] of Object.entries(bag)) loot[k] = (loot[k] || 0) + n;
        personalNpc.caps = stock.caps;
        personalNpc.weapons = stock.weapons;
        personalNpc.extraLoads = stock.extraLoads;
      };
      openBarter21(mKey, resume, {actor:personalNpc, stock, settled, history:transcript.slice(0,-1)});
    };
  } else {
    // Authentic Fallout 2 (game_dialog.cc:1038 & 3673): render supplementary no-barter notice directly inside the main green NPC text box (no floating banner below text).
    barter.onclick = () => {
      audio.play('denied');
      if (!stage.barterNotice) stage.barterNotice = [...npcBox.childNodes];
      npcBox.textContent = 'This person will not barter with you.';
      npcBox.scrollTop = 0;
    };
  }
}

// Carry conversation history only through an actual synchronous reply.
const dedicatedPanels2274 = new Set([
  'system','record','charselect2274','effects','ending','defeatPanel','closing06',
  'pip21','barter21','save21','options2274','prefs2274','traits22','perks22','skilldex','loot-inspect',
  'targeting','compare','wardrobe','timer2274'
]);
let replyHistory2274 = null;
function show(eyebrow,title,copy,choices=[],extra='',type='',back=null,head={}){
  stopTalkingHead2274();
  // Untyped choices and old empty-kind adapters are object interactions.
  // Menus, custom controls, inventory and other dedicated panels opt out
  // explicitly. There is only one choice presenter for the campaign.
  const originalType = type;
  const kind = (type || '').trim().split(/\s+/)[0];
  const interaction = kind !== 'dialogue' && !dedicatedPanels2274.has(kind);
  if (interaction) {
    type = kind === 'terminal' ? 'system terminal dialogue interaction' : 'dialogue interaction';
    head = {...head, interaction:true};
  }
  releaseLid2274();
  const dialogue = type.split(' ').includes('dialogue');
  if (dialogue) type += ' talkhead2274';
  hint('');window.clearHexCursor2274?.();
  window.stopPipBoyIdle2274?.();
  delete modal.dataset.plate;
  modal.className='metal '+type;onExit=back;
  pane.innerHTML=dialogue ? dialogueFrame2274(title, head) + '<div class="choices"></div>' :
    '<div class="cap"><div><small>'+eyebrow+'</small><h2>'+title+'</h2></div>'+(state.ending?'':'<button class="close" title="Close (Esc)" aria-label="Close"><svg><use href="#i-close"/></svg></button>')+'</div><div class="body">'+(copy?'<p>'+copy+'</p>':'')+extra+'</div><div class="choices"></div>';
  if(!dialogue && pane.querySelector('.close'))pane.querySelector('.close').onclick=leave;
  choices.forEach(([label,action,style],i)=>{
    const b=document.createElement('button');b.className=style||'';
    if(type.split(' ').includes('dialogue') && style?.startsWith('empathy-')){
      b.setAttribute('aria-description',{'empathy-good':'Approval','empathy-bad':'Hostility','empathy-neutral':'Neutral'}[style]);
    }
    b.innerHTML='<span class="number">'+(i+1)+'</span><span>'+label+'</span>';
    b.onclick=()=>{
      if(!modal.open || !b.isConnected || modal.classList.contains('opening2274'))return;
      if(modal.classList.contains('bootlock2274'))startAudio();
      if(modal.classList.contains('talkhead2274'))stopTalkingHead2274();
      audio.play('ui');
      const history = pane.querySelector('.th-stage')?.transcript;
      if (!history) return action();
      replyHistory2274 = [...history, 'You — ' + b.lastElementChild.textContent];
      window.inDialogueReply2274 = true;
      try { action(); } finally { replyHistory2274 = null; window.inDialogueReply2274 = false; }
    };$('.choices').append(b);
  });
  if (dialogue) mountDialogue2274(title, choices, {
    ...head, resume:head.resume || (() => show(eyebrow,title,copy,choices,extra,originalType,back,head))
  }, (copy || '') + extra);
  if(motion20?.contact){motion20.present=present20;return}
  present20();
}
function presentStorage2274(storage,showContents){
  releaseLid2274();
  const motion=storage.lid(true);
  if(!motion)return showContents();
  activeLid2274=storage;
  if(!motion.duration)return showContents();
  // The simulation pauses while the modal owns input. Paint each original
  // hinge key and hold the last for one interval before revealing the pack.
  modal.classList.add('opening2274');
  present20();
  const reveal=remaining=>{
    storage.timer=setTimeout(()=>{
      if(activeLid2274!==storage||!modal.open)return;
      renderScene16();
      if(remaining>0)return reveal(remaining-1);
      modal.classList.remove('opening2274');
      showContents();
    },motion.interval);
  };
  reveal(Math.round(motion.duration/motion.interval));
}
function present20(){
  if(!modal.open)modal.showModal();modal.scrollTop=0;
  const first=$('.choices button')||$('.close');if(first)first.focus({preventScroll:true});
}
function lesson(kind){
  hide();
  targets.fitter.lesson={kind,age:0,span:kind==='kick'?1:10/15};
  audio.play(kind);
  update(kind==='kick'?'Empty hand 2 kicks. Press B to switch.':'Empty hand 1 punches. Press D for techniques.');
}
function shiftTalk(id){
 const t=targets[id],opts=[];
 let title,line;
 if(id==='cook'){
   title='Dry Lake kitchen';
   line=state.primed?'I promised my brother I’d save him a bowl when he got out of Mercy. The way things stand, I’m going to have to break one promise or another.':'My brother’s at Mercy. Ma’s got him on one side of the ridge and thirty people at my soup window on the other. The spare wrench is in the drums.';
   if(!state.searched)opts.push(['Take me to the spare wrench.',()=>{hide();update('Dottie · Wrench in the southeast drums.');go('cache')},'gold']);
   if(!state.fed&&state.bag.soda)opts.push(['Give her your Nuka-Cola for her brother.',()=>{state.bag.soda--;state.hands=state.hands.map((k,i)=>{if(k==='soda'){if(state.reserved)state.reserved[i]=0;return null}return k});state.fed=true;hide();update('Dottie saves the bottle for her brother.') }]);
   if(state.fed)line='He used to put a pinch of salt in his cola. Told me it kept the bubbles in. I think he just wanted me to quit stealing sips.';
 }else if(id==='fitter'){
   title='Pump fitter';
   line='Relay sticks. Two taps with a wrench and she sings. That’s how I got the name. Rain tank’s inside. Look up the pressure on the little green screen, then set the red wheel.';
   if(!state.tag&&skillVal16('speech')>=55)opts.push(['[Speech] Mercy can’t wait. Got a spare tag?',()=>{
     state.tag=true;state.bag.tag=1;hide();audio.play('pickup');update('Two-Tap · Spare tag. Set 2 + 4 bar at the wheel.');
   },'gold']);
   opts.push(['Show me a punch.',()=>lesson('punch')],['Show me a kick.',()=>lesson('kick')]);
 }else{
   title='Mercy Clinic';
   line=state.antidote?'That tail makes six doses. We’ve got a girl in the ward who only needs one.':'Twelve patients and a split cistern. The last caravan out of Redding brought us gold dust for medicine. You ever try washing a wound with gold dust?';
   if(state.poison>0||hasCrippledLimb2274())opts.push(['Ask Nurse Ceniceros to treat your injuries.',()=>{state.poison=0;clearCrippled2274();hide();audio.play('skillOk');spawnFloat16(player,'CURED','heal');update('Nurse Ceniceros treats your venom and splints any crippled limbs.');renderStatus16()},'gold']);
   opts.push(['Barter for medical supplies.',()=>openBarter21('clerk',()=>shiftTalk('clerk')),'','barter']);
    if(!state.antidote)opts.push(state.bag.tail?['Trade the scorpion tail for two Stimpaks.',()=>{state.bag.tail--;state.bag.shot=(state.bag.shot||0)+2;state.antidote=true;hide();audio.play('pickup');update('Venom delivered. +2 Stimpaks.')},'gold']:['Need anything else?',()=>{state.venom=true;hide();update('Mercy needs venom. Search the dead scorpion.')}]);
 }
  const ct=state?.npcCombat?.[typeof npcKey==='function'?npcKey(window.ACTIVE_ZONE_ID,id):('processingGate:'+id)];
  show(title,t.name,'“'+line+'”',[...opts,['Leave.',hide]],'','dialogue',null,{focus:ct||t});
}
function renderNpcPortrait2274(canvasOrCtx, target, opts = {}) {
  const isCanvas = canvasOrCtx && typeof canvasOrCtx.getContext === 'function';
  const cv = isCanvas ? canvasOrCtx : canvasOrCtx?.canvas;
  const g = isCanvas ? canvasOrCtx.getContext('2d') : canvasOrCtx;
  if (!g) return 'none';
  const W = cv?.width || 240, H = cv?.height || 240;
  g.imageSmoothingQuality = 'high';
  g.clearRect(0, 0, W, H);

  const actor = (target && typeof target === 'object') ? target : { skin: typeof target === 'string' ? target : 'Peasant' };
  const skin = opts.skin || actor.skin || 'Peasant';
  const headSkin = opts.portrait || actor.portrait || skin;
  const identity = Appearance.clean(opts.appearance ?? actor.appearance ?? '');
  const isDead = !!(opts.dead || actor.dead || (typeof actor.hp === 'number' && actor.hp <= 0));
  const isDowned = !isDead && !!(opts.downed || actor.downed || actor.prone || (actor.ko > 0));
  const portraitState = isDead ? 'dead' : isDowned ? 'downed' : 'alive';
  if (cv) {
    cv.dataset.portraitState = portraitState;
    cv.dataset.portraitSkin = skin;
    if (cv.dataset.portraitSheet === '109') delete cv.dataset.portraitSheet;
  }

  // Dark Fallout 2 recessed CRT backdrop
  const bg = g.createRadialGradient(W * 0.5, H * 0.45, Math.min(W, H) * 0.08, W * 0.5, H * 0.5, Math.max(W, H) * 0.72);
  if (isDead) {
    bg.addColorStop(0, '#2a1614');
    bg.addColorStop(0.62, '#180d0b');
    bg.addColorStop(1, '#090605');
  } else if (isDowned) {
    bg.addColorStop(0, '#2c2212');
    bg.addColorStop(0.65, '#19140c');
    bg.addColorStop(1, '#0a0805');
  } else {
    bg.addColorStop(0, '#2d2c28');
    bg.addColorStop(0.68, '#1a1916');
    bg.addColorStop(1, '#0c0b09');
  }
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);

  const dir = Number.isInteger(opts.dir) ? opts.dir : (Number.isInteger(actor.downDir) ? actor.downDir : (Number.isInteger(actor.dir) ? actor.dir : 2));
  const row = ((dir % 6) + 6) % 6;

  if (skin === 'Radscorpion' || actor.isFoe) {
    if (isDead && typeof adultFrames31 === 'object' && adultFrames31.pool && art?.rad) {
      const f = actor.isFoe ? actor : (state?.combat?.foe || actor);
      const [sx, sy, fw, fh] = adultFrames31.pool[adultRow31(f)][0];
      const sc = Math.min((W * 0.90) / (fw || 1), (H * 0.78) / (fh || 1));
      g.drawImage(art.rad, sx, sy, fw, fh, (W - fw * sc) / 2, H * 0.54 - (fh * sc) / 2, fw * sc, fh * sc);
    } else if (typeof adultPortrait31 === 'function') {
      g.save();
      g.scale(W / 240, H / 368);
      adultPortrait31(g, actor.isFoe ? actor : state?.combat?.foe);
      g.restore();
    }
  } else if (isDead || isDowned) {
    g.save();
    // Floor crimson blood shadow for deceased targets
    if (isDead) {
      g.save();
      g.translate(W * 0.5, H * 0.60);
      g.scale(1, 0.38);
      const pool = g.createRadialGradient(0, 0, 4, 0, 0, W * 0.36);
      pool.addColorStop(0, 'rgba(110, 12, 10, 0.86)');
      pool.addColorStop(0.55, 'rgba(62, 7, 6, 0.58)');
      pool.addColorStop(1, 'rgba(20, 4, 4, 0)');
      g.fillStyle = pool;
      g.beginPath(); g.arc(0, 0, W * 0.36, 0, Math.PI * 2); g.fill();
      g.restore();
    }
    const hasCity = typeof cityCast === 'object' && cityCast.has(skin);
    const has3D = typeof humanFrames === 'object' && !!humanFrames[skin];
    if (skin === 'SuperMutant' && window.sheetCast?.panel109?.(skin, row, actor.faceDown ? 'DownFront' : 'Down',
        g, W * .5, H * .56, W * .90, H * .66)) {
      cv.dataset.portraitSheet = '109';
    } else if (hasCity && typeof cityFrames === 'object' && cityFrames[skin]?.fall?.[9]) {
      const frameRec = cityFrames[skin].fall[9][row]?.[0];
      if (frameRec) {
        const [, , fw, fh, ox, oy] = frameRec;
        const sc = Math.min((W * 0.86) / (fw || 1), (H * 0.66) / (fh || 1));
        const ch = (typeof castHeight === 'function' ? castHeight(skin, 1) : 1) || 1;
        const reqH = (sc * 284) / ch;
        const dx = W * 0.5 + (ox - fw * 0.5) * sc;
        const dy = H * 0.56 + (oy - fh * 0.5) * sc;
        cityCast.world({ skin, dead: true, fallT: 1, dir: row, x: 0, y: 0, scale: 1 }, dx, dy, reqH, false, g, true);
      }
    } else if (has3D) {
      const clip = actor.faceDown ? 'body/Prone' : 'body/Supine';
      const pose = clip + ':0';
      const bank = humanFrames[skin]?.[clip]?.[0] || humanFrames[skin]?.['body/Supine']?.[0];
      const rec = bank?.[row] || bank?.[2];
      if (rec) {
        const [, , , fw, fh, ox, oy] = rec;
        const sc = Math.min((W * 0.86) / (fw || 1), (H * 0.64) / (fh || 1));
        const rawH = sc * 232.5 * (skin === 'Vault' ? 1.5 : 1);
        const ch = (typeof castHeight === 'function' ? castHeight(skin, 1) : 1) || 1;
        const reqH = rawH / ch;
        const cx = W * 0.5 + (ox - fw * 0.5) * sc;
        const cy = H * 0.56 + (oy - fh * 0.5) * sc;
        if (isDead && typeof maleMotion === 'object' && typeof maleMotion.ground === 'function') {
          try { maleMotion.ground(g, skin, row, actor.faceDown ? 'body/Pool:0' : 'wound', cx, cy, reqH); } catch {}
        }
        castFrame(g, skin, row, pose, cx, cy, reqH, identity);
      } else {
        castFrame(g, skin, row, pose, W * 0.5, H * 0.62, Math.min(W, H) * 0.72, identity);
      }
    } else if (art?.cast?.[skin]) {
      // 2D civilian sheet fallen pose (Skirt, Vest, etc.)
      const fh = Math.min(W, H) * 0.72;
      g.save();
      g.translate(W * 0.5, H * 0.58);
      g.filter = isDead ? 'saturate(0.55) brightness(0.76)' : 'saturate(0.75) brightness(0.86)';
      g.rotate(row < 3 ? 1.48 : -1.48);
      g.scale(1, 0.72);
      castFrame(g, skin, row, 0, 0, fh * 0.30, fh, identity);
      g.restore();
    }
    g.restore();
  } else {
    // Living portrait
    const wantHead = opts.mode === 'head';
    const hasCityHead = wantHead && typeof cityCast === 'object' && cityCast.has(headSkin);
    const hasFaceHead = wantHead && ['Enclave', 'Vault', 'Vest', 'Skirt'].includes(headSkin) && art?.faces;
    if (hasCityHead) {
      g.save();
      const sc = Math.max(W / 400, H / 440);
      g.translate((W - 400 * sc) / 2, (H - 440 * sc) / 2);
      g.scale(sc, sc);
      cityCast.portrait(g, headSkin);
      g.restore();
    } else if (hasFaceHead) {
      const alt = headSkin === 'Vault' ? ['A', 'B', 'C'].indexOf(identity) : -1;
      const col = alt >= 0 ? 4 + alt : ['Enclave', 'Vault', 'Vest', 'Skirt'].indexOf(headSkin);
      const sc = Math.max(W / 480, H / 528);
      g.drawImage(art.faces, col * 480, 0, 480, 528, (W - 480 * sc) / 2, (H - 528 * sc) / 2, 480 * sc, 528 * sc);
    } else if (skin === 'SuperMutant' && window.sheetCast?.profile(skin)?.id === 109) {
      // No legacy cast atlas exists for this actor during a bank change.
      if (sheetCast.panel109(skin, row, 'Idle', g, W * .5, H * .5, W * .90, H * .84))
        cv.dataset.portraitSheet = '109';
    } else if (skin === 'Ghoul' && window.sheetCast?.profile(skin)) {
      // Gecko merchants use the active sheet 105 bank. They have no
      // legacy cast atlas. Keep the field's restored / original priority.
      const subject = {skin, dir: row};
      const pose = ['Body', 'Idle', 0];
      const f = sheetCast.sample(subject, pose);
      if (f) {
        const fit = Math.min(W * .90 / (f.w * f.k), H * .84 / (f.h * f.k));
        g.save();
        g.translate(W / 2, H / 2);
        g.scale(fit, fit);
        g.translate(-f.left - f.w * f.k / 2, -f.top - f.h * f.k / 2);
        if (sheetCast.draw(subject, 0, 0, g, pose)) cv.dataset.portraitSheet = String(sheetCast.profile(skin).id);
        g.restore();
      }
    } else {
      const standPose = (typeof opts.weapon === 'string' && typeof humanFrames === 'object' && humanFrames[skin] && typeof maleMotion === 'object' && maleMotion.authored(opts.weapon))
        ? maleMotion.idle(opts.weapon, 0) : 0;
      const drawH = Math.min(W * 1.15, H * 0.78);
      const footY = H * 0.89;
      castFrame(g, skin, opts.dir ?? 3, standPose, W * 0.5, footY, drawH, identity);
    }
  }

  // Subtle death/downed CRT stamp + dark edge vignette (omitted only when explicitly suppressed)
  if ((isDead || isDowned) && opts.badge !== false) {
    g.save();
    g.fillStyle = isDead ? 'rgba(95, 10, 8, 0.78)' : 'rgba(110, 74, 14, 0.78)';
    const bh = Math.max(18, Math.round(H * 0.095));
    g.fillRect(0, H - bh, W, bh);
    g.strokeStyle = isDead ? 'rgba(255, 92, 74, 0.65)' : 'rgba(246, 201, 90, 0.65)';
    g.lineWidth = 1;
    g.beginPath(); g.moveTo(0, H - bh + 0.5); g.lineTo(W, H - bh + 0.5); g.stroke();
    g.fillStyle = isDead ? '#ff9d8f' : '#ffe299';
    g.font = 'bold ' + Math.max(11, Math.round(bh * 0.56)) + 'px Panel, monospace';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(isDead ? 'DECEASED' : 'DOWNED', W * 0.5, H - bh * 0.48);
    g.restore();
  }
  return portraitState;
}
window.renderNpcPortrait2274 = renderNpcPortrait2274;

function interact(id){
  if(state.room)return houseAction(id);
  if(['cook','fitter','clerk'].includes(id)){audio.play('talk');return shiftTalk(id)}
  if(id!=='cache')audio.play(id==='keeper'?'talk':'ui');
  ({cache:inspectCache,keeper:talk,pump:inspectPump,hatch:inspectHatch,console:terminal})[id]();
}
function keeper(lines,choices){
  const ct=state?.npcCombat?.[typeof npcKey==='function'?npcKey('processingGate','keeper'):'processingGate:keeper'];
  show('Station keeper   /   Pump 07','Ma Tibbett','“'+lines+'”',choices,'','dialogue',null,{focus:ct||targets.keeper});
}
function takeKey(){
  state.key=true;state.bag.key=1;hide();audio.play('pickup');update('Got the key. Find the red wheel.');
}
function talk(){
  if(!state.key)return keeper('One tank left. Dry Lake paid for it. Mercy Clinic just lost its water. Take my key, prime the red wheel on the left, then pick a line at the green terminal.',[
    ['Hand me the key.',takeKey,'gold'],...(!state.persuaded?[['[Speech '+skillVal16('speech')+'%] Ask for emergency supplies.',useSpeechKeeper16]]:[]),['Barter for station supplies.',()=>openBarter21('keeper',talk),'','barter'],['Why can’t we split the tank?',talkSplit],['Why let a stranger choose?',talkReason]]);
  keeper(state.reserve?'I can hear the second pump from here. Send both tanks at the terminal.':state.primed?'You can send one tank now. Or try the old rain tank behind these doors.':'Red wheel first. Use a wrench if you’ve got one.',[
    ...(!state.persuaded?[['[Speech '+skillVal16('speech')+'%] Ask for emergency supplies.',useSpeechKeeper16]]:[]),['Barter for station supplies.',()=>openBarter21('keeper',talk),'','barter'],['Tell me about the rain tank.',talkSplit],['Who needs the water more?',talkReason],['Leave.',hide]]);
}
function talkSplit(){
  keeper(state.reserve?'That old rain tank held after all. One full tank for each line.':'Half a tank won’t push water over either ridge. We used to catch rain in a second tank. Go through the big doors. The service screen has the pressure setting.',[
    ...(state.key?[]:[['Give me the key. I’ll try it.',takeKey,'gold']]),['Back to the two lines.',talk]
  ]);
}
function talkReason(){
  keeper('My son’s in the clinic. My daughter runs the kitchen at Dry Lake. I’ve been standing here with this key since dawn.',[
    ...(state.key?[]:[['I’ll take the key.',takeKey,'gold']]),['What about splitting the water?',talkSplit],['I need a minute.',hide]
  ]);
}
function inspectHatch(){
  if(!state.key)return show('Station 07','Locked doors','Ma Tibbett has the key. She’s standing just outside in black armor.',[['[Lockpick '+skillVal16('lockpick')+'%] Pick the service door lock.',()=>useLockpick16('hatch')],['Leave.',hide]]);
  show('Station 07','Pump house',state.reserve?'The rain tank is online.':'The old rain tank is inside. It could supply a second line.',[
   ['Enter the pump house.',()=>crossDoor(true),'gold'],['Stay outside.',hide]]);
}
function houseAction(id){
  if(id==='hatch')return crossDoor(false);
  if(id==='console')return show('Service console   /   Tank B','Maintenance log','',[...(!state.tag?[['Take the tag.',()=>{state.tag=true;state.bag.tag=1;hide();audio.play('pickup');update(state.primed?'Set the red wheel here to 6 bar.':'Prime the outside wheel first.')},'gold']]:[]),['Disconnect.',hide]],
    '<div class="tube">RAIN COLLECTOR &nbsp; / &nbsp; '+(state.reserve?'ONLINE':'STANDBY')+'<br>Set regulator to 6 bar.<br>Open the 2 and 4 bar valves.<br><br>Operator note · Tank holds. Somebody tell the kitchen.</div>');
  if(!state.primed)return show('Tank B','No main pressure','Prime the red wheel outside first.',[['Return to the doors.',()=>{hide();go('hatch')}],['Leave.',hide]]);
  if(!state.tag)return show('Tank B','Regulator','Check the green screen on the right for the pressure tag.',[['Walk to screen.',()=>{hide();go('console')}],['Leave.',hide]]);
  inspectPump();
}
function inspectPump(){
  if(!state.key)return show('West manifold','Locked handwheel','A brass lock holds the wheel in place. Two gauges sit above it. A water stain runs from the one marked RAIN.',[['[Lockpick '+skillVal16('lockpick')+'%] Pick the brass lock.',()=>useLockpick16('pump')],['Find the keeper.',hide]]);
  if(!state.primed)return show('West manifold','Main pump','The key turns. Steam hisses from the hub. A wrench would keep your hands clear of the leak.',[
    ...(state.bag.wrench?[['Prime with the wrench.',()=>wheel20(()=>primeMain(true)),'gold']]:[]),
    ['[Repair '+skillVal16('repair')+'%] Bleed steam gland & prime safely.',()=>wheel20(useRepairOnPump16)],
    ...(state.hp>10?[[ 'Turn by hand.  −10 HP',()=>wheel20(()=>primeMain(false)),state.bag.wrench?'':'gold']]:[['Too hurt. Check your supplies.',hide]]),
    ['Step away.',hide]
  ],'<div class="itemHero">'+icon('key')+(state.bag.wrench?icon('wrench'):'')+'</div>');
  if(state.reserve)return show(state.room?'Tank B':'West manifold','Both tanks ready','The two needles hold steady. The water is ready to send.',[['Leave the pump.',hide]]);
  if(!state.tag)return show('West manifold','Rain tank','A faded label under the second gauge reads “REGULATOR SETPOINT — SEE SERVICE TAG.” Go through the station doors and check the green screen.',[['Leave the pump.',hide]]);
  regulator();
}
function regulator(){
  show('Station 07   /   Rain tank','Reserve regulator','Each open valve adds its marked pressure. Match the service tag, then engage the pump.',[
    ['Engage reserve pump.',()=>{
      if(state.bars!==6){audio.play('denied');$('#regmsg').textContent=state.bars<6?'Pressure too low. Open another valve.':'Pressure too high. Close a valve.';return}
      state.reserve=true;hide();audio.play('power');update(state.room?'Both tanks ready. Return to the yard.':'Both tanks ready. Use the terminal.')
    },'gold'],['[Repair '+skillVal16('repair')+'%] Auto-balance 2 + 4 bar valves.',useRepairOnPump16],['Leave the settings here.',hide]
  ],'<div id="meter" class="tube"></div><div class="valves"></div><p id="regmsg" role="status">Service tag · 6 bar</p>','system');
  [1,2,4,8].forEach(n=>{
    const b=document.createElement('button');b.textContent='+'+n+' bar';b.onclick=()=>{state.bars^=n;audio.play('tick');$('#regmsg').textContent='Service tag · 6 bar';sync()};$('.valves').append(b);
  });
  function sync(){
    [...$('.valves').children].forEach((b,i)=>{b.setAttribute('aria-pressed',!!(state.bars&(1<<i)))});
    $('#meter').textContent='PRESSURE   '+state.bars+' / 6 BAR';
  }sync()
}
const endings={
  town:['Dry Lake','Keep the contract','The kitchen bell rings at Dry Lake for the first time in three days. At Mercy, twelve beds go onto a truck headed west. Ma folds the dispatch slip into a little square and puts it in her pocket.'],
  clinic:['Mercy Clinic','Break the seal','The surgeon washes her hands under running water. Dry Lake’s cook puts away the soup pots and tears up your contract. At dusk a boy calls the station and asks to speak to his mother.'],
  both:['Both lines','A second spring','Two pipes shudder under the yard. Dry Lake opens its kitchen. At Mercy, a nurse holds the receiver under a running tap so Ma can hear it. She listens until the line goes quiet.']
};
function terminal(){
  if(!state.primed)return show('East console   /   Station 07','Dispatch terminal','',[...(!state.tag?[['[Science '+skillVal16('science')+'%] Pull rain-tank pressure telemetry.',useScienceOnConsole16]]:[]),['Disconnect.',hide]],'<div class="tube">NO FLOW<br>'+(state.key?'Prime the main pump at the red wheel.':'Operator key required. See station keeper.')+'</div>');
  const opts=state.reserve?[['Send a full tank to each line.',()=>confirmRoute('both'),'gold']]:[];
  show('East console   /   Station 07','Water dispatch','',[...opts,
    ['Honor the Dry Lake contract.',()=>confirmRoute('town')],
    ['Divert water to Mercy Clinic.',()=>confirmRoute('clinic')],
    ...(!state.tag?[['[Science '+skillVal16('science')+'%] Pull rain-tank pressure telemetry.',useScienceOnConsole16]]:[]),
    ...(!state.reserve?[[state.tag?'Try the reserve regulator.':'Check the rain tank inside.',()=>{hide();go(state.tag?'pump':'hatch')}]]:[]),
    ['Disconnect and inspect the yard.',hide]
  ],'<div class="tube">MAIN TANK &nbsp; FULL<br>RAIN TANK &nbsp; '+(state.reserve?'FULL':'OFFLINE')+'<br><br>'+(!state.reserve?'One line available.':'Two lines available.')+'</div>');
}
function confirmRoute(id){
  const cost={town:'Mercy Clinic will have to evacuate.',clinic:'Dry Lake will have to close its kitchen.',both:'The rain tank will supply Mercy Clinic. The main tank goes to Dry Lake.'};
  show('Final dispatch',endings[id][0],cost[id]+' This ends the shift.',[
    ['Open the line'+(id==='both'?'s':'')+'.',()=>finish(id),'gold'],['Reconsider.',terminal]
  ],'','',terminal);
}
function finish(id){
  state.ending=id;update('Water sent to '+endings[id][0]+'.');audio.play('pump');audio.play('end');
  let found=[id];try{const saved=JSON.parse(localStorage.getItem('lastdraw.endings')||'[]');found=[...new Set([...found,...saved.filter(v=>Object.hasOwn(endings,v))])];localStorage.setItem('lastdraw.endings',JSON.stringify(found))}catch{}
  const extra=(state.antidote?' The girl in bed six gets her antivenom.':'')+(state.fed?' Dottie’s brother sends back an empty bottle with a pinch of salt in the neck.':'');
  show('Water dispatched   /   '+endings[id][0],endings[id][1],endings[id][2]+extra,[
    ['Play again.',restart,'gold']],'<div class="outcome">'+found.length+' of 3 water outcomes found</div>','ending',()=>{});
}
function log(){openPipBoy21('status')}
function syncTrack(){
  const line=$('#track');
  if(line)line.textContent=!wantSound?'Sound off':(musicBank16.activeLabel(audio)||audio.trackReady)?(musicBank16.activeLabel(audio)||'Playing · Gold Slouch (Redding)'):audio.music?'Tuning receiver…':'Station ambience';
}
function difficultyMenu2274() {
  const labels=['Easy','Normal','Hard'];
  const cycle=key=>{state[key]=((state[key]??1)+1)%3;difficultyMenu2274()};
  show('Servants of the Gate','Difficulty','',[
    ['Game · '+labels[state.gameDifficulty??1],()=>cycle('gameDifficulty')],
    ['Combat · '+labels[state.combatDifficulty??1],()=>cycle('combatDifficulty')],
    ['Back.',menu,'gold']
  ],'','system',menu);
}
function openPreferences2274(backFn = menu) {
  const gameLabels = ['Easy', 'Normal', 'Hard'];
  const combatLabels = ['Wimpy', 'Normal', 'Rough'];
  const gd = state.gameDifficulty ?? 1;
  const cd = state.combatDifficulty ?? 1;
  const trackLabel = !wantSound ? 'Sound off'
    : (musicBank16.activeLabel(audio) || audio.trackReady)
      ? (musicBank16.activeLabel(audio) || 'Gold Slouch (Redding)')
      : audio.music ? 'Tuning receiver…' : 'Station ambience';
  const html = `
    <div class="pf2274-shell">
      <div class="pf2274-head">GAME PREFERENCES</div>
      <div class="pf2274-grid">
        <div class="pf2274-col">
          <div class="pf2274-card">
            <div class="pf2274-lbl"><span>Game Difficulty</span><small>${gameLabels[gd]}</small></div>
            <div class="pf2274-seg">${gameLabels.map((l, i) => `<button type="button" data-pfgd="${i}" class="${gd === i ? 'on' : ''}">${l}</button>`).join('')}</div>
          </div>
          <div class="pf2274-card">
            <div class="pf2274-lbl"><span>Combat Difficulty</span><small>${combatLabels[cd]}</small></div>
            <div class="pf2274-seg">${combatLabels.map((l, i) => `<button type="button" data-pfcd="${i}" class="${cd === i ? 'on' : ''}">${l}</button>`).join('')}</div>
          </div>
          <div class="pf2274-card">
            <div class="pf2274-lbl"><span>Running</span><small>${alwaysRun16 ? 'Always' : 'Normal'}</small></div>
            <div class="pf2274-seg">
              <button type="button" data-pfrun="0" class="${!alwaysRun16 ? 'on' : ''}">Normal</button>
              <button type="button" data-pfrun="1" class="${alwaysRun16 ? 'on' : ''}">Always</button>
            </div>
          </div>
          <div class="pf2274-card">
            <div class="pf2274-lbl"><span>Floating Damage</span><small>${window.classicHUD32 ? 'Off (Classic)' : 'On'}</small></div>
            <div class="pf2274-seg">
              <button type="button" data-pffloat="0" class="${!window.classicHUD32 ? 'on' : ''}">On</button>
              <button type="button" data-pffloat="1" class="${window.classicHUD32 ? 'on' : ''}">Off (Classic)</button>
            </div>
          </div>
          <div class="pf2274-card">
            <div class="pf2274-lbl"><span>Display Mode</span><small>${document.fullscreenElement ? 'Fullscreen' : 'Windowed'}</small></div>
            <div class="pf2274-acts">
              <button type="button" class="pf2274-act" data-pfact="fullscreen">${document.fullscreenElement ? 'Exit Fullscreen (F)' : 'Fullscreen (F)'}</button>
              <button type="button" class="pf2274-act" data-pfact="help">Controls Help (F1)</button>
            </div>
          </div>
        </div>
        <div class="pf2274-col">
          <div class="pf2274-card">
            <div class="pf2274-lbl"><span>Master Audio</span><small id="track">${trackLabel}</small></div>
            <div class="pf2274-seg">
              <button type="button" data-pfsnd="1" class="${wantSound ? 'on' : ''}">On</button>
              <button type="button" data-pfsnd="0" class="${!wantSound ? 'on' : ''}">Muted</button>
            </div>
          </div>
          <div class="pf2274-card">
            <div class="pf2274-lbl"><span>Audio Banks</span><small>Fallout 2 Stems</small></div>
            <div class="pf2274-acts">
              <button type="button" class="pf2274-act" data-pfact="music">Music Tracks</button>
              <button type="button" class="pf2274-act" data-pfact="sfx">Sound Effects</button>
            </div>
          </div>
          <div class="pf2274-card">
            <div class="pf2274-lbl"><span>Character</span><small>${state.profile?.name || 'Courier'}</small></div>
            <div class="pf2274-acts">
              <button type="button" class="pf2274-act" data-pfact="sheet">Character Sheet</button>
              <button type="button" class="pf2274-act" data-pfact="newchar">New Character</button>
            </div>
          </div>
          <div class="pf2274-keys">B · Swap &nbsp; A · Combat &nbsp; U · Use &nbsp; R · Reload<br>Space · End Turn &nbsp; Enter · End Combat &nbsp; D · Attack Mode<br>I · Inventory &nbsp; C · Character &nbsp; P/L · Pip-Boy &nbsp; S · Skilldex<br>G · Grid &nbsp; X · Sneak &nbsp; F4/F5 · Save/Load &nbsp; F6/F7 · Quick</div>
        </div>
      </div>
      <div class="pf2274-foot">
        <button type="button" class="pf2274-plaque" data-pfact="default"><span class="dot" aria-hidden="true"></span><span>DEFAULT</span></button>
        <button type="button" class="pf2274-plaque" data-pfact="done"><span class="dot" aria-hidden="true"></span><span>DONE</span></button>
      </div>
    </div>`;
  show('Options · Preferences', 'Game Preferences', '', [], html, 'prefs2274', () => backFn ? backFn() : hide());
  pane.querySelectorAll('[data-pfgd]').forEach(b => b.onclick = () => {
    state.gameDifficulty = Number(b.dataset.pfgd); audio.play('tick'); openPreferences2274(backFn);
  });
  pane.querySelectorAll('[data-pfcd]').forEach(b => b.onclick = () => {
    state.combatDifficulty = Number(b.dataset.pfcd); audio.play('tick'); openPreferences2274(backFn);
  });
  pane.querySelectorAll('[data-pfrun]').forEach(b => b.onclick = () => {
    alwaysRun16 = localOption2274('alwaysRun', b.dataset.pfrun === '1');
    renderStatus16(); audio.play('tick'); openPreferences2274(backFn);
  });
  pane.querySelectorAll('[data-pffloat]').forEach(b => b.onclick = () => {
    window.classicHUD32 = localOption2274('classicHUD', b.dataset.pffloat === '1');
    floats16 = []; audio.play('tick'); openPreferences2274(backFn);
  });
  pane.querySelectorAll('[data-pfsnd]').forEach(b => b.onclick = () => {
    const want = b.dataset.pfsnd === '1';
    if (want !== wantSound) toggleSound();
    openPreferences2274(backFn);
  });
  pane.querySelector('[data-pfact="fullscreen"]')?.addEventListener('click', () => { hide(); fullscreen22(); });
  pane.querySelector('[data-pfact="help"]')?.addEventListener('click', () => { hide(); toggleHelp21(true); });
  pane.querySelector('[data-pfact="music"]')?.addEventListener('click', () => { audio.play('ui'); musicBank16.openMusic(audio, () => openPreferences2274(backFn)); });
  pane.querySelector('[data-pfact="sfx"]')?.addEventListener('click', () => { audio.play('ui'); audio.openEffects(() => openPreferences2274(backFn)); });
  pane.querySelector('[data-pfact="sheet"]')?.addEventListener('click', () => { audio.play('ui'); character(() => openPreferences2274(backFn)); });
  pane.querySelector('[data-pfact="newchar"]')?.addEventListener('click', () => { audio.play('ui'); openCharSelect2274({ isBoot: false, backFn: () => openPreferences2274(backFn) }); });
  pane.querySelector('[data-pfact="default"]')?.addEventListener('click', () => {
    state.gameDifficulty = 1; state.combatDifficulty = 1;
    alwaysRun16 = localOption2274('alwaysRun', false);
    window.classicHUD32 = localOption2274('classicHUD', false);
    renderStatus16(); audio.play('ui'); openPreferences2274(backFn);
  });
  pane.querySelector('[data-pfact="done"]')?.addEventListener('click', () => { audio.play('ui'); backFn ? backFn() : hide(); });
  syncTrack();
}
function menu(){
  const plateHtml =
    '<div class="op2274-plate">' +
      '<button type="button" class="op2274-slab" data-op="save" title="Save Game (S)">SAVE GAME</button>' +
      '<button type="button" class="op2274-slab" data-op="load" title="Load Game (L)">LOAD GAME</button>' +
      '<button type="button" class="op2274-slab" data-op="prefs" title="Game Preferences (P)">PREFERENCES</button>' +
      '<button type="button" class="op2274-slab" data-op="restart" title="Restart Act I or New Character (E)">RESTART ACT</button>' +
      '<button type="button" class="op2274-slab" data-op="done" title="Return to Game (Esc / D)">DONE</button>' +
    '</div>';
  show('Servants of the Gate   /   Vault City (2274)','Options','',[
    ['Difficulty.',difficultyMenu2274],
    [alwaysRun16?'Always Run · On':'Always Run · Off',()=>{alwaysRun16=localOption2274('alwaysRun',!alwaysRun16);renderStatus16();menu()}],
    [window.classicHUD32?'Floating damage · Off':'Floating damage · On',()=>{window.classicHUD32=localOption2274('classicHUD',!window.classicHUD32);floats16=[];menu()}]
  ],plateHtml,'options2274');
  modal.dataset.plate='ui_options_plate';
  pane.querySelector('[data-op="save"]')?.addEventListener('click',()=>{audio.play('ui');openSaveLoad21('save',menu)});
  pane.querySelector('[data-op="load"]')?.addEventListener('click',()=>{audio.play('ui');openSaveLoad21('load',menu)});
  pane.querySelector('[data-op="prefs"]')?.addEventListener('click',()=>{audio.play('ui');openPreferences2274(menu)});
  pane.querySelector('[data-op="restart"]')?.addEventListener('click',()=>{
    audio.play('ui');
    show('Servants of the Gate','Restart Act I?','Keep your character, level, skills and perks. Start at full health with the original gear. Quests and the world reset. Saved games stay intact.',[
      ['Restart Act I.',restart,'gold'],
      ['New Character / Selection.',()=>openCharSelect2274({isBoot:false,backFn:menu})],
      ['Cancel.',menu]
    ],'','system',menu);
  });
  pane.querySelector('[data-op="done"]')?.addEventListener('click',()=>{audio.play('ui');hide()});
  if(modal.contains(document.activeElement))document.activeElement.blur();
}
modal.addEventListener('cancel',e=>{e.preventDefault();if(!modal.classList.contains('bootlock2274'))leave()});
// The native close event is queued. A new map bark may have started since hide().
modal.addEventListener('close', () => {
  if (!modal.open) releaseLid2274();
  if (!modal.open && (audio.inConversation || modal.querySelector('video[data-th-video],video[data-th-idle]')))
    stopTalkingHead2274();
});
window.addEventListener('pagehide',stopTalkingHead2274);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopTalkingHeadBark2274();
  for (const v of modal.querySelectorAll('video[data-th-video],video[data-th-idle]')) {
    if (document.hidden && !v.paused && !v.ended) {
      v.dataset.resume = '1';
      v.pause();
    } else if (!document.hidden && v.dataset.resume && modal.open) {
      delete v.dataset.resume;
      v.play().catch(() => {});
    }
  }
});
modal.onclick=e=>{if(e.target===modal&&!state.ending&&!modal.classList.contains('bootlock2274')){const b=modal.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom){if(modal.classList.contains('inventory'))$('.bag16')?.dismissPopup16?.();else leave()}}};
$('#grid').onclick=automap16;$('#sound').onclick=toggleSound;
for(const [id,fn] of Object.entries({pack:openInventory,log,menu,suit:()=>character()})){
  $('#'+id).onclick=()=>{if(ready&&(id==='menu'||canManage())){startAudio();if(id!=='pack')audio.play('ui');fn()}};
}
// Chromium can switch :focus-visible on as Space is pressed after a click.
// Reserve native activation for controls reached by deliberate Tab navigation.
let tabFocus=false;
window.addEventListener('pointerdown',()=>{tabFocus=false},true);
window.addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||!ready)return;
 const typing=e.target&&(e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA'||e.target.isContentEditable);
 if(typing)return;
 const k=e.key.toLowerCase();
 if(k==='f'&&!e.repeat&&!modal.open){e.preventDefault();fullscreen22();return}
 if(k==='tab'){tabFocus=true;return}
 if(!modal.open&&inBattle()&&(k===' '||k==='enter')&&!(tabFocus&&e.target.matches('button'))){
   e.preventDefault();
   if(!e.repeat){if(k===' ')endTurn();else endCombat()}
   return
 }
 if(e.repeat)return;
 if(k==='m'){toggleSound();return}
 if(modal.open){
   if(modal.classList.contains('opening2274'))return;
   if(k==='i'&&modal.classList.contains('inventory')){e.preventDefault();const done=modal.querySelector('.inv-done');if(done)done.click();else leave();return;}
   if(k==='c'&&modal.classList.contains('record')&&!modal.classList.contains('charcreate2274')){e.preventDefault();leave();return;}
   if((k==='p'||k==='l'||k==='z')&&modal.classList.contains('pip21')){e.preventDefault();leave();return;}
   if(k==='s'&&pane.querySelector('[data-scan]')){e.preventDefault();pane.querySelector('[data-scan]').click();return;}
   if(k==='s'&&modal.classList.contains('skilldex')){e.preventDefault();audio.play('tick');leave();return;}
   if(modal.classList.contains('options2274')){
     const opMap={s:'save',l:'load',p:'prefs',e:'restart',d:'done',o:'done',enter:'done'};
     if(opMap[k]){e.preventDefault();pane.querySelector('[data-op="'+opMap[k]+'"]')?.click();return;}
     return;
   }
   if(modal.classList.contains('prefs2274')){
     if(k==='enter'){e.preventDefault();pane.querySelector('[data-pfact="done"]')?.click();}
     return;
   }
   if(modal.classList.contains('save21'))return;
   if(k==='r'&&modal.classList.contains('talkhead2274')){e.preventDefault();modal.querySelector('.th-review')?.click();return;}
   if(modal.classList.contains('loot22'))return;
   if(modal.classList.contains('inventory')){const bag=$('.bag16');if(bag&&!bag.contains(e.target))bag.onkeydown(e);return;}
   if(/^[1-9]$/.test(k))$('.choices').children[Number(k)-1]?.click();
   return;
 }
 if(k==='escape'&&(selectedSkill()||window.selectedFieldItem2274?.())){clearFieldSkill();update('Cancelled.');return}
 if(k==='escape'||k==='o'){e.preventDefault();menu();return}
 if(k==='1'){toggleSneak16();return}
 if(/^[2-8]$/.test(k)){
   const skill=fieldSkills[Number(k)-1];
   if(inBattle())return warn('That skill is unavailable in combat.');
   if(skill==='steal')return pick22();
   return chooseFieldSkill(skill);
 }
 if(k==='g')toggleGrid(); if(k==='s')skill16();
 if(k==='a'){if(inBattle()){setYardMode16('attack');update('Attack cursor ready — click a target.');}else startCombat();return}
 if(k==='z'&&!inBattle()){openPipBoy21('rest');return}
 if(k==='r'&&armed18()){reload18();return}
 if(k==='d'||k==='n'){aimAttack();return}
 const b={l:'log',p:'log',i:'pack',c:'suit',u:'slot',b:'swap',q:'swap'}[k];if(b)$('#'+b).click();
});
'use strict';
// Complete Fallout 2 (fallout2-ce + The Sounds Resource) auto-mapping audio layer for Build 20:
// 1. Expands EffectBank with priority-ranked Fallout 2 SFX stems (Interface, Humans, Power Armor,
//    Radscorpion, and 10mm Pistol Weapons) plus one-click folder import (webkitdirectory).
// 2. Adds MusicBank16 for local zone-aware Fallout 2 soundtrack crossfading (Yard / Pump House / Combat),
//    falling back seamlessly to the embedded Gold Slouch (24REDD) score.

(function installFallout2AudioMap16() {
  if (typeof EffectBank !== 'function') return;

  // Format: [Display label, Primary Fallout 2 stem, ...priority-ordered fallback aliases]
  EffectBank.events = {
    ui:           ['Button press',            'IB1P1XX1', 'IB2P1XX1', 'IB3P1XX1', 'MENUBUT1', 'BUTIN1', 'click'],
    buttonUp:     ['Button release',          'IB1LU1X1', 'IB2LU1X1', 'IB3LU1X1', 'BUTOUT1'],
    tick:         ['Switch / toggle',         'TOGGLE',   'BUTOUT2',  'BUTOUT3',  'BUTIN4'],
    select:       ['Selection / move',        'IISXXXX1', 'IIMXXXX1', 'BUTIN3'],
    denied:       ['Action denied',           'IACCUXX1'],
    locked:       ['Locked container / door', 'ILCNTNRB', 'ILCNTNRA', 'ILCNTNRC', 'ILCNTNRD', 'locked'],
    unlock:       ['Unlock container / door', 'INCNTNRB', 'INCNTNRA', 'INCNTNRC', 'INCNTNRD', 'unlock'],
    skillOk:      ['Skill success',           'ISDXXXX1'],
    lift:         ['Lift item',               'ICSXXXX1'],
    pickup:       ['Take item',               'IPICKUP1'],
    drop:         ['Put down item',           'IPUTDOWN'],
    lockerOpen:   ['Open metal locker',       'IOCNTNRB', 'IOCNTNRD', 'IOCNTNRC', 'IOCNTNRA'],
    lockerClose:  ['Close metal locker',      'ICCNTNRB', 'ICCNTNRD', 'ICCNTNRC', 'ICCNTNRA'],
    lootOpen:     ['Open drums / loot',       'IOCNTNRA', 'IOCNTNRB', 'IOCNTNRC', 'IOCNTNRD', 'IOCNTNRE', 'ICCNTNRA'],
    step:         ['Power armor left step',   'HAPOWRAB', 'HAPOWRAT', 'step-left', 'footstep'],
    stepAlt:      ['Power armor right step',  '',         'step-right'],
    bootStep:     ['Boot left step',          'HMXXXXAB', 'HMXXXXAT', 'boot-left'],
    bootStepAlt:  ['Boot right step',         '',         'boot-right'],
    engage:       ['Combat shutter open',     'ICIBOXX1'],
    shutterClose: ['Combat shutter close',    'ICIBCXX1'],
    turn:         ['Enemy turn (red lights)', 'ICOMBAT1'],
    ready:        ['Player turn (green)',     'ICOMBAT2'],
    reel:         ['Odometer counter roll',   '',         'odometer'],
    pistol18:     ['10mm pistol fire',        'WAG1XXX1', 'WAJ1XXX1', 'WAS1XXX1', 'pistol'],
    reload18:     ['10mm pistol reload',      'WAG1XXXR', 'WAJ1XXXR', 'reload'],
    draw18:       ['10mm pistol draw',        'WAG1XXXD', 'WAJ1XXXD', 'holster'],
    punch:        ['Punch swing',             'HMXXXXAQ', 'HAPOWRAQ'],
    impact:       ['Punch hit',               'HMXXXXZQ', 'HAPOWRZQ', 'punch-impact'],
    kick:         ['Kick swing',              'HMXXXXAR', 'HAPOWRAR'],
    kickImpact:   ['Kick hit',                'HMXXXXZR', 'HAPOWRZR'],
    critical:     ['Critical hit',            '',         'crit'],
    knockback:    ['Knockback slam',          '',         'slam'],
    miss:         ['Miss',                    ''],
    fumble:       ['Critical miss fumble',    ''],
    dodge:        ['Dodge',                   'HMXXXXAN', 'HAPOWRAN'],
    recoil:       ['Front hit',               'HMXXXXAO', 'HAPOWRAO', 'hit1'],
    brace:        ['Rear hit',                'HMXXXXAP', 'HAPOWRAP', 'hit2', 'back-hit'],
    poison:       ['Radscorpion venom',       ''],
    scuttle:      ['Scorpion walk',           'MASCRPAB', 'MASCRPAT', 'radscorpion-walk'],
    claw:         ['Scorpion claw',           'MASCRPAQ', 'MASCRPZQ'],
    sting:        ['Scorpion sting',          'MASCRPAR', 'MASCRPZR'],
    death:        ['Scorpion death',          'MASCRPBA', 'MASCRPBB', 'MASCRPBD'],
    victory:      ['Victory',                 ''],
    defeat:       ['Player defeat',           'HMXXXXBA', 'HMXXXXBB', 'HMXXXXBD', 'HAPOWRBA', 'HAPOWRBD'],
    talk:         ['Intercom / dialogue',     ''],
    power:        ['Power on',                ''],
    pump:         ['Pump',                    '']
  };

  EffectBank.matchRanked = function (name) {
    const key = s => String(s || '').toLowerCase().replace(/[\s_.-]/g, '');
    const base = String(name || '').split(/[\\/]/).pop();
    const stem = key(base.replace(/(?:\.acm)?\.[a-z0-9]+$/i, ''));
    if (!stem) return null;
    for (const id of Object.keys(this.events)) {
      const list = [id, ...this.events[id]];
      for (let rank = 0; rank < list.length; rank++) {
        if (!list[rank]) continue;
        if (key(list[rank]) === stem) return { id, rank };
      }
    }
    return null;
  };

  EffectBank.match = function (name) {
    return this.matchRanked(name)?.id;
  };

  EffectBank.prototype.resolve = function (id, action) {
    if (this.clips.has(id)) return id;
    const fallbacks = {
      step: ['stepAlt'],
      stepAlt: ['step'],
      bootStep: ['bootStepAlt', 'step'],
      bootStepAlt: ['bootStep', 'stepAlt', 'step'],
      lift: ['pickup'],
      lockerOpen: ['lootOpen', 'pickup'],
      lockerClose: ['tick'],
      lootOpen: ['pickup'],
      shutterClose: ['victory'],
      victory: ['shutterClose'],
      critical: [action === 'pistol' ? 'bulletHit' : action === 'kick' ? 'kickImpact' : 'impact'],
      knockback: [action === 'kick' ? 'kickImpact' : 'impact']
    }[id] || [];
    for (const alt of fallbacks) if (this.clips.has(alt)) return alt;
  };

  EffectBank.prototype.load = async function (files, target, ctx) {
    await this.ready;
    if (this.busy) return;
    this.busy = true;
    this.refresh?.();
    const loaded = new Map();
    const bestRank = new Map();
    const candidates = [];
    for (const file of files) {
      if (!file.size || file.size > 2 * 1024 * 1024) continue;
      if (target) {
        if (Object.hasOwn(EffectBank.events, target)) candidates.push({ file, id: target, rank: 0 });
      } else {
        const m = EffectBank.matchRanked(file.name);
        if (m && Object.hasOwn(EffectBank.events, m.id)) candidates.push({ file, id: m.id, rank: m.rank });
      }
    }
    candidates.sort((a, b) => a.rank - b.rank);
    try {
      let decoder;
      for (const { file, id, rank } of candidates) {
        if (bestRank.has(id) && bestRank.get(id) <= rank) continue;
        try {
          decoder ??= globalThis.OfflineAudioContext ? new OfflineAudioContext(1, 1, 44100) : ctx;
          const b = await decoder.decodeAudioData(await file.arrayBuffer());
          if (b.duration > 20 || b.numberOfChannels > 2) continue;
          const channels = Array.from({ length: b.numberOfChannels }, (_, i) => b.getChannelData(i));
          const row = { id, rate: b.sampleRate, channels };
          if (!this.valid(row)) continue;
          let peak = 0;
          for (const ch of channels) for (const v of ch) peak = Math.max(peak, Math.abs(v));
          if (peak > .85) for (const ch of channels) for (let i = 0; i < ch.length; i++) ch[i] *= .85 / peak;
          bestRank.set(id, rank);
          loaded.set(id, row);
          this.clips.set(id, row);
          this.buffers.delete(id);
        } catch (_) { /* Unsupported file does not replace existing sound. */ }
      }
      this.message = loaded.size + ' assigned. ' + (files.length - loaded.size) + ' skipped.';
      if (loaded.size) {
        this.last = [...loaded.keys()].at(-1);
        await this.storage([...this.clips.values()]);
        this.saved = true;
      }
    } catch (_) {
      this.saved = false;
    } finally {
      this.busy = false;
      this.refresh?.();
    }
  };

  EffectBank.prototype.openEffects = function (sound, back) {
    const events = EffectBank.events;
    const options = Object.keys(events).map(id => '<option value="' + id + '"></option>').join('');
    show('Field menu', 'Sound effects',
      'Select Fallout 2 WAV folders OR Spriters Resource .zip packs (Weapons.zip, Humans.zip, Radscorpion.zip, Interface.zip) with Match by filename to auto-assign official cues at once. Files stay local in this browser.',
      [['Choose folder…', pickDir, 'gold'], ['Choose files / .zip…', pick], ['Preview.', preview], ['Restore defaults.', confirmReset], ['Back.', back]],
      '<label>Event<select id="fx-event"><option value="">Match by filename (Fallout 2 stems)</option>' + options + '</select></label>' +
      '<input id="fx-files" hidden type="file" accept=".wav,.ogg,.mp3,.flac,.m4a,.zip" multiple>' +
      '<input id="fx-dir" hidden type="file" webkitdirectory directory multiple>' +
      '<p id="fx-status" class="sub" role="status"></p>', 'effects', back);
    const input = $('#fx-files'), dirInput = $('#fx-dir'), select = $('#fx-event'), status = $('#fx-status');
    const buttons = $('.choices').children, bank = this;
    function refresh() {
      if (!select.isConnected) return;
      for (const option of select.options) {
        if (!option.value) continue;
        const [label, legacy] = events[option.value];
        option.textContent = label + ' · ' + (legacy || option.value) + (bank.clips.has(option.value) ? ' ✓' : '');
      }
      buttons[0].disabled = buttons[1].disabled = buttons[2].disabled = buttons[3].disabled = bank.busy;
      buttons[0].hidden = !!select.value;
      buttons[1].lastElementChild.textContent = select.value ? 'Choose file.' : 'Choose files / .zip…';
      status.textContent = bank.busy ? 'Reading sounds…' :
        (bank.message + ' ' + bank.clips.size + ' local / ' + Object.keys(events).length + ' events.' +
          (bank.saved ? '' : ' Session only.')).trim();
    }
    function pickDir() { dirInput.value = ''; dirInput.click(); }
    function pick() { input.multiple = !select.value; input.value = ''; input.click(); }
    function preview() {
      const id = select.value || bank.last || bank.clips.keys().next().value || 'punch';
      const local = bank.resolve(id) || (id === 'ui' && bank.resolve('buttonUp'));
      const msg = !sound.enabled ? 'Sound off. Press M to enable.' :
        id === 'buttonUp' && !local ? 'No separate release clip assigned.' :
        events[id][0] + (local ? ' · local.' : ' · built-in.');
      status.textContent = msg;
      sound.play(id, id === 'step' || id === 'bootStep' ? 'L' : undefined);
    }
    function confirmReset() {
      show('Sound effects', 'Restore defaults?', 'Remove all local sound assignments on this device? Your original files stay untouched.',
        [['Restore.', () => { bank.reset(); reopen(); }, 'gold'], ['Cancel.', reopen]], '', 'system', reopen);
    }
    function reopen() { bank.openEffects(sound, back); }
    this.refresh = refresh;
    select.onchange = refresh;
    select.onkeydown = e => { if (/^[1-5m]$/i.test(e.key)) e.stopPropagation(); };
    input.onchange = async () => { if (input.files.length) { startAudio(); await bank.load(await expandAudioInputs22(input.files), select.value, sound.ctx); if (typeof Ambient21 === 'object') Ambient21.sync(); } };
    dirInput.onchange = async () => { if (dirInput.files.length) { startAudio(); await bank.load(await expandAudioInputs22(dirInput.files), '', sound.ctx); if (typeof Ambient21 === 'object') Ambient21.sync(); } };
    buttons[2].onclick = preview;
    refresh();
  };
})();

// === Zone-Aware Fallout 2 Music Bank (Yard / Pump House / Optional Combat) ===
class MusicBank16 {
  static zones = {
    yard: {
      label: 'Vault City / Outer Zones',
      fallback: 'Gold Slouch (Redding)',
      aliases: [
        ['24redd', 'Gold Slouch (Redding)'],
        ['14redd', 'Gold Slouch (Redding)'],
        ['goldslouch', 'Gold Slouch (Redding)'],
        ['07desert', 'Desert Wind'],
        ['desertwind', 'Desert Wind'],
        ['18modoc', 'Dream Town (Modoc)'],
        ['dreamtown', 'Dream Town (Modoc)'],
        ['22vcity', 'All-Clear Signal (Vault City)'],
        ['allclearsignal', 'All-Clear Signal (Vault City)'],
        ['01hub', 'A Trader’s Life (NCR)'],
        ['atraderslife', 'A Trader’s Life (NCR)'],
        ['17arroyo', 'Beyond the Canyon (Arroyo)'],
        ['beyondthecanyon', 'Beyond the Canyon (Arroyo)'],
        ['23world', 'California Revisited'],
        ['21sf', 'Many Contrasts (San Francisco)'],
        ['yard', 'Vault City / Outer Zones']
      ]
    },
    room: {
      label: 'Indoor / Annex',
      fallback: 'Uses outdoor track',
      aliases: [
        ['12junktn', 'Industrial Junk (Gecko)'],
        ['industrialjunk', 'Industrial Junk (Gecko)'],
        ['08vats', 'Vats of Goo'],
        ['vatsofgoo', 'Vats of Goo'],
        ['13carvrn', 'Underground Troubles'],
        ['13cavern', 'Underground Troubles'],
        ['undergroundtroubles', 'Underground Troubles'],
        ['10labone', 'City of Lost Angels'],
        ['cityoflostangels', 'City of Lost Angels'],
        ['14necro', 'City of the Dead'],
        ['16follow', 'Followers’ Credo'],
        ['metallicmonks', 'Metallic Monks'],
        ['vaultofthefuture', 'Vault of the Future'],
        ['room', 'Indoor / Annex'],
        ['pumphouse', 'Indoor / Annex']
      ]
    },
    combat: {
      label: 'Combat (optional)',
      fallback: 'Uses area track',
      aliases: [
        ['05raider', 'Khans of New California'],
        ['05raiders', 'Khans of New California'],
        ['khansofnewcalifornia', 'Khans of New California'],
        ['03wrldmp', 'Moribund World'],
        ['moribundworld', 'Moribund World'],
        ['19reno', 'Biggest Little City'],
        ['alarm1', 'Station Alarm'],
        ['alarm2', 'Station Alarm 2'],
        ['combat', 'Combat']
      ]
    }
  };

  static match(name) {
    const key = s => String(s || '').toLowerCase().replace(/[\s_.-]/g, '');
    const base = String(name || '').split(/[\\/]/).pop();
    const stem = key(base.replace(/(?:\.acm)?\.[a-z0-9]+$/i, ''));
    if (!stem) return null;
    for (const [zone, def] of Object.entries(this.zones)) {
      for (let rank = 0; rank < def.aliases.length; rank++) {
        const [alias, title] = def.aliases[rank];
        if (stem === alias || stem.startsWith(alias)) return { zone, title, rank };
      }
    }
    return null;
  }

  constructor() {
    this.tracks = new Map();
    this.buffers = new Map();
    this.busy = true;
    this.saved = false;
    this.message = '';
    this.activeZone = 'yard';
    this.current = null;
    this.ready = this.restore();
  }

  async storage(rows) {
    if (!globalThis.indexedDB) throw new Error('Storage unavailable');
    return new Promise((resolve, reject) => {
      const req = indexedDB.open('last-draw-music', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('tracks', { keyPath: 'zone' });
      req.onerror = req.onblocked = () => reject(new Error('Storage unavailable'));
      req.onsuccess = () => {
        const db = req.result;
        try {
          const tx = db.transaction('tracks', rows ? 'readwrite' : 'readonly');
          const store = tx.objectStore('tracks');
          const found = rows ? null : store.getAll();
          tx.oncomplete = () => resolve(found?.result || []);
          tx.onabort = () => reject(tx.error);
          if (rows?.length === 0) store.clear();
          if (rows) for (const row of rows) store.put(row);
        } catch (err) { reject(err); } finally { db.close(); }
      };
    });
  }

  async restore() {
    try {
      const rows = await this.storage();
      for (const row of rows) {
        if (Object.hasOwn(MusicBank16.zones, row.zone) && row.data instanceof ArrayBuffer && row.data.byteLength > 0) {
          this.tracks.set(row.zone, row);
        }
      }
      this.saved = true;
    } catch (_) {
      this.saved = false;
    } finally {
      this.busy = false;
      this.refresh?.();
    }
  }

  async load(files, targetZone, sound) {
    await this.ready;
    if (this.busy) return;
    this.busy = true;
    this.refresh?.();
    const candidates = [];
    for (const file of files) {
      if (!file.size || file.size > 20 * 1024 * 1024) continue;
      if (targetZone && Object.hasOwn(MusicBank16.zones, targetZone)) {
        candidates.push({ file, zone: targetZone, title: file.name.replace(/\.[^.]+$/, ''), rank: 0 });
      } else {
        const m = MusicBank16.match(file.name);
        if (m) candidates.push({ file, zone: m.zone, title: m.title, rank: m.rank });
      }
    }
    candidates.sort((a, b) => a.rank - b.rank);
    const assigned = new Map();
    try {
      for (const { file, zone, title } of candidates) {
        if (assigned.has(zone)) continue;
        try {
          const data = await file.arrayBuffer();
          const probe = globalThis.OfflineAudioContext ? new OfflineAudioContext(1, 1, 44100) : sound?.ctx;
          if (probe) await probe.decodeAudioData(data.slice(0));
          const row = { zone, title, data };
          this.tracks.set(zone, row);
          this.buffers.delete(zone);
          assigned.set(zone, row);
        } catch (_) {}
      }
      this.message = assigned.size + ' track' + (assigned.size === 1 ? '' : 's') + ' assigned. ' + (files.length - assigned.size) + ' skipped.';
      if (assigned.size) {
        await this.storage([...this.tracks.values()]);
        this.saved = true;
        if (sound) this.syncZone(sound, this.activeZone, true);
      }
    } catch (_) {
      this.saved = false;
    } finally {
      this.busy = false;
      this.refresh?.();
      sound?.onTrackChange?.();
    }
  }

  async reset(sound) {
    await this.ready;
    if (this.busy) return;
    this.busy = true;
    this.tracks.clear();
    this.buffers.clear();
    this.stopCurrent(sound);
    this.refresh?.();
    try {
      await this.storage([]);
      this.message = 'Default Gold Slouch score restored.';
      this.saved = true;
    } catch (_) {
      this.saved = false;
      this.message = 'Reset for this session.';
    } finally {
      this.busy = false;
      this.refresh?.();
      if (sound) this.syncZone(sound, this.activeZone, true);
      sound?.onTrackChange?.();
    }
  }

  stopCurrent(sound) {
    if (!this.current) return;
    const prev = this.current;
    this.current = null;
    try {
      const t = sound?.ctx?.currentTime || 0;
      prev.gain.gain.cancelScheduledValues(t);
      prev.gain.gain.setTargetAtTime(0, t, .22);
      setTimeout(() => { try { prev.src.stop(); prev.src.disconnect(); } catch (_) {} }, 900);
    } catch (_) {}
  }

  activeLabel() {
    if (this.current) return 'Playing · ' + this.current.title + ' (' + MusicBank16.zones[this.current.zone].label + ')';
    return null;
  }

  async syncZone(sound, zone, force = false) {
    this.activeZone = zone || 'yard';
    await this.ready;
    if (!sound?.ctx || !sound.enabled) return;
    const wantZone = this.tracks.has(this.activeZone) ? this.activeZone :
      (this.activeZone !== 'yard' && this.tracks.has('yard') ? 'yard' : null);

    if (!wantZone) {
      if (this.current) this.stopCurrent(sound);
      if (sound._baseMusicGain) sound._baseMusicGain.gain.setTargetAtTime(.18, sound.ctx.currentTime, .35);
      sound.onTrackChange?.();
      return;
    }
    if (!force && this.current?.zone === wantZone) return;
    const row = this.tracks.get(wantZone);
    if (!row) return;
    try {
      let buf = this.buffers.get(wantZone);
      if (!buf) {
        buf = await sound.ctx.decodeAudioData(row.data.slice(0));
        this.buffers.set(wantZone, buf);
      }
      if (!sound.ctx || !sound.enabled) return;
      const t = sound.ctx.currentTime;
      if (sound._baseMusicGain) sound._baseMusicGain.gain.setTargetAtTime(0, t, .3);
      if (this.current) this.stopCurrent(sound);
      const src = sound.ctx.createBufferSource();
      const gain = sound.ctx.createGain();
      src.buffer = buf;
      src.loop = true;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.setTargetAtTime(.2, t, .38);
      src.connect(gain).connect(sound.score);
      src.start(t);
      this.current = { zone: wantZone, src, gain, title: row.title };
      sound.music = true;
      sound.trackReady = true;
      sound.onTrackChange?.();
    } catch (_) {}
  }

  openMusic(sound, back) {
    const zones = MusicBank16.zones;
    const options = Object.entries(zones).map(([k]) => '<option value="' + k + '"></option>').join('');
    show('Field menu', 'Fallout 2 music tracks',
      'Assign authentic Fallout 2 soundtrack files (MP3, OGG or WAV) to the Yard, Pump House, and Combat. Select a whole folder with Match by filename (24REDD, 07DESERT, 12JUNKTN, 08VATS, 05RAIDER…).',
      [['Choose folder…', pickDir, 'gold'], ['Choose files / .zip…', pick], ['Restore Gold Slouch.', confirmReset], ['Back.', back]],
      '<label>Zone<select id="mu-zone"><option value="">Match by Fallout 2 track name</option>' + options + '</select></label>' +
      '<input id="mu-files" hidden type="file" accept=".wav,.ogg,.mp3,.flac,.m4a,.zip" multiple>' +
      '<input id="mu-dir" hidden type="file" webkitdirectory directory multiple>' +
      '<p id="mu-status" class="sub" role="status"></p>', 'effects', back);
    const input = $('#mu-files'), dirInput = $('#mu-dir'), select = $('#mu-zone'), status = $('#mu-status');
    const buttons = $('.choices').children, bank = this;
    function refresh() {
      if (!select.isConnected) return;
      for (const option of select.options) {
        if (!option.value) continue;
        const def = zones[option.value], cur = bank.tracks.get(option.value);
        option.textContent = def.label + ' · ' + (cur ? cur.title + ' ✓' : def.fallback);
      }
      buttons[0].disabled = buttons[1].disabled = buttons[2].disabled = bank.busy;
      buttons[0].hidden = !!select.value;
      buttons[1].lastElementChild.textContent = select.value ? 'Choose file.' : 'Choose files / .zip…';
      status.textContent = bank.busy ? 'Reading tracks…' :
        (bank.message + ' ' + bank.tracks.size + ' custom / 3 zones.' + (bank.saved ? '' : ' Session only.')).trim();
    }
    function pickDir() { dirInput.value = ''; dirInput.click(); }
    function pick() { input.multiple = !select.value; input.value = ''; input.click(); }
    function confirmReset() {
      show('Music tracks', 'Restore default score?', 'Remove local music assignments and revert to built-in Gold Slouch (Redding)?',
        [['Restore.', () => { bank.reset(sound); reopen(); }, 'gold'], ['Cancel.', reopen]], '', 'system', reopen);
    }
    function reopen() { bank.openMusic(sound, back); }
    this.refresh = refresh;
    select.onchange = refresh;
    select.onkeydown = e => { if (/^[1-4m]$/i.test(e.key)) e.stopPropagation(); };
    input.onchange = async () => { if (input.files.length) bank.load(await expandAudioInputs22(input.files), select.value, sound); };
    dirInput.onchange = async () => { if (dirInput.files.length) bank.load(await expandAudioInputs22(dirInput.files), '', sound); };
    refresh();
  }
}

const musicBank16 = new MusicBank16();

function syncMusicZone16() {
  if (typeof audio === 'undefined') return;
  const indoor = !!(state?.room || window.SERVANTS_ZONES?.[window.ACTIVE_ZONE_ID]?.indoor);
  const zone = inBattle() ? 'combat' : indoor ? 'room' : 'yard';
  musicBank16.syncZone(audio, zone);
}

'use strict';
// Fallout 2 Community Edition (fallout2-ce) remaster layer for Build 20 (integrated with
// Build 18 10mm pistol + AC gate ticker & Build 19 Silver T-51b, Metal Armor & Peasant civilian).

let yardMode16 = 'move';       // 'move' | 'command' | 'attack'
// Presentation and movement preferences follow the local player, even
// across district/field clients. Difficulty belongs to the saved character.
function localOption2274(key,value) {
  const name='lastdraw.option.'+key;
  try{
    if(value===undefined)return localStorage.getItem(name)==='1';
    localStorage.setItem(name,value?'1':'0');
  }catch{/* Storage may be disabled. Keep the choice for this session. */}
  return !!value;
}
let alwaysRun16 = localOption2274('alwaysRun');
let shiftPeek16 = false;
let meterPrev16 = { hp: '', ac: '' };
let meterArmed16 = false;
let wasCombat16 = false;
let shutterTimer16 = null;
let hoverAP16 = 0;
let worldMouse16 = null;
let lastClick16 = { t: 0, x: 0, y: 0 };
let yardHold16 = null;
let yardMenuOpen16 = false;
let suppressEnemyClick16 = false;
let floats16 = [];
let nextBark16 = 6.5;


function hasWeaponOrFist20() {
  return unarmed(handAction(state)) || (typeof armed18 === 'function' && armed18());
}

// === 1. Procedural Fallout 2 Audio Cues (armor-aware footsteps, shutter, reel, poison, fumble, knockback, loot) ===
(function installAudioCE16() {
  if (typeof Soundscape !== 'function') return;
  const lightBoot = side => {
    const toe = side ? 34 : 24;
    return [
      [0, 38, 2240, 1180, .095, .6, .74], [2, 118, 420, 140, .11, 3, .55],
      [3, 130, side ? 155 : 178, side ? 74 : 82, .125, 2],
      [toe, 96, 360, 145, .088, 2], [toe + 5, 108, 1780, 620, .068, 7, .88]
    ];
  };
  Object.assign(Soundscape.cues, {
    bootStep: lightBoot(false),
    bootStepAlt: lightBoot(true),
    shutterClose: [
      [0, 128, 1680, 420, .14, 18, .78], [10, 136, 460, 210, .082, 24, 'motor'],
      [126, 72, 2650, 740, .19, .5, .86], [128, 210, 162, 54, .27, 2],
      [131, 145, 518, 492, .055, 1, 'plate']
    ],
    reel: [[0, 19, 3180, 1620, .052, .3, .76], [1, 32, 1280, 920, .024, .5]],
    poison: [
      [0, 195, 2850, 920, .11, 18, .92], [12, 240, 210, 98, .12, 22],
      [60, 160, 1640, 640, .078, 14, .85]
    ],
    fumble: [
      [0, 110, 1480, 520, .125, 4, .88], [32, 145, 260, 88, .17, 2],
      [62, 95, 920, 340, .09, 3, .72]
    ],
    knockback: [
      [0, 70, 2200, 680, .24, .5, .82], [2, 290, 152, 46, .42, 2],
      [38, 190, 1340, 390, .16, 12, .91], [54, 150, 340, 118, .14, 4, .55]
    ],
    skillOk: [
      [0, 68, 740, 742, .062, 1], [62, 112, 1108, 1110, .075, 1],
      [64, 90, 2216, 2205, .024, 1]
    ],
    lootOpen: [
      [0, 52, 2480, 1120, .14, .6, .78], [4, 130, 480, 210, .12, 2, .65],
      [48, 86, 1520, 640, .11, 4, .82]
    ],
    lockerOpen: [
      [0, 44, 2900, 1450, .14, .5, 'plate'], [28, 170, 820, 390, .11, 3.5, .72],
      [115, 190, 1680, 740, .09, 6, .62]
    ],
    lockerClose: [
      [0, 72, 1320, 520, .13, 1.4, 'plate'], [45, 95, 420, 165, .16, 1.8, 'plate']
    ],
    locked: [
      [0, 34, 1980, 740, .17, .4, .84], [2, 82, 310, 138, .16, 1.2, 'plate'],
      [78, 38, 1740, 620, .15, .5, .86], [82, 92, 265, 112, .15, 1.5, 'plate']
    ],
    unlock: [
      [0, 22, 1650, 2450, .14, .6],
      [42, 28, 2250, 3450, .15, .5],
      [84, 58, 980, 1520, .12, 1.4]
    ]
  });
  const origPlay = Soundscape.prototype.play;
  Soundscape.prototype.play = function (id, action) {
    if (id === 'reel') {
      if (!this.enabled || !this.ctx || document.hidden) return;
      const t = this.ctx.currentTime;
      if (t - (this.last.reel || 0) < .042) return;
      this.last.reel = t;
      if (this.bank?.play(this, 'reel', action)) return;
      this._oneShot('reel', .97 + .06 * Math.random());
      return;
    }
    if (id === 'step' && typeof playerSkin === 'function' && playerSkin() !== 'T51b') {
      if (!this.enabled || !this.ctx || document.hidden) return;
      const t = this.ctx.currentTime;
      const hasBootWav = !!this.bank?.clips.has('bootStep');
      const gap = player?.running ? .095 : (hasBootWav ? .62 : .14);
      if (t - (this.last.step || 0) < gap) return;
      this.last.step = t;
      const right = action === 'R' || (action !== 'L' && this.otherFoot);
      this.otherFoot = !right;
      const bootId = right ? 'bootStepAlt' : 'bootStep';
      if (this.bank?.play(this, bootId, action)) return;
      const pitch = (state?.sneak ? .86 : player?.running ? 1.12 : 1) * (.96 + .08 * Math.random());
      this._oneShot(bootId, pitch);
      return;
    }
    if (id === 'step' && player?.running) {
      if (this.ctx && this.last.step && this.ctx.currentTime - this.last.step >= .095 && this.ctx.currentTime - this.last.step < .14) {
        this.last.step = this.ctx.currentTime - .15;
      }
    }
    return origPlay.call(this, id, action);
  };
})();

// === 2. Skill, Tool Bonus, Multi-Limb Crippling, Radiation & Combat Helpers ===
function toolSkillBonus2274(skill, explicitBonus = 0, s = state, opts = null) {
  let best = explicitBonus || 0;
  const bag = s?.bag;
  if (bag && typeof goods === 'object') {
    if (skill === 'lockpick') {
      const electronic = !!opts?.electronic;
      for (const [k, qty] of Object.entries(bag)) {
        if (qty <= 0 || !goods[k]) continue;
        const b = electronic ? (goods[k].elecLockBonus || 0) : (goods[k].lockBonus || 0);
        if (b > best) best = b;
      }
    } else if (skill === 'repair') {
      for (const [k, qty] of Object.entries(bag)) {
        if (qty > 0 && goods[k]?.repairBonus > best) best = goods[k].repairBonus;
      }
    }
  }
  return best;
}
window.toolSkillBonus2274 = toolSkillBonus2274;

// Backward-compatible multi-limb crippling (accepts legacy string 'eye'|'arm'|'leg' AND object {eye,leftArm,rightArm,leftLeg,rightLeg})
function crippledMap2274(s = state) {
  const c = s?.crippled;
  if (!c) return { eye: false, leftArm: false, rightArm: false, leftLeg: false, rightLeg: false };
  if (typeof c === 'string') {
    return {
      eye: c === 'eye',
      leftArm: c === 'leftArm',
      rightArm: c === 'arm' || c === 'rightArm',
      leftLeg: c === 'leftLeg',
      rightLeg: c === 'leg' || c === 'rightLeg'
    };
  }
  return {
    eye: !!c.eye,
    leftArm: !!c.leftArm,
    rightArm: !!(c.rightArm || c.arm),
    leftLeg: !!c.leftLeg,
    rightLeg: !!(c.rightLeg || c.leg)
  };
}
function isLimbCrippled2274(limb, s = state) {
  const m = crippledMap2274(s);
  if (limb === 'arm') return m.rightArm || m.leftArm;
  if (limb === 'leg') return m.rightLeg || m.leftLeg;
  return !!m[limb];
}
function crippledArmCount2274(s = state) {
  const m = crippledMap2274(s);
  return (m.rightArm ? 1 : 0) + (m.leftArm ? 1 : 0);
}
function crippledLegCount2274(s = state) {
  const m = crippledMap2274(s);
  return (m.rightLeg ? 1 : 0) + (m.leftLeg ? 1 : 0);
}
function hasCrippledLimb2274(s = state) {
  const m = crippledMap2274(s);
  return m.eye || m.leftArm || m.rightArm || m.leftLeg || m.rightLeg;
}
function crippleLimb2274(limb, s = state) {
  if (!s) return false;
  const m = crippledMap2274(s);
  let key = limb;
  if (limb === 'arm') key = !m.rightArm ? 'rightArm' : (!m.leftArm ? 'leftArm' : 'rightArm');
  else if (limb === 'leg') key = !m.rightLeg ? 'rightLeg' : (!m.leftLeg ? 'leftLeg' : 'rightLeg');
  if (!Object.hasOwn(m, key) || m[key]) return false;
  m[key] = true;
  s.crippled = m;
  return key;
}
function clearCrippled2274(limb = null, s = state) {
  if (!s) return;
  if (!limb) { s.crippled = null; return; }
  const m = crippledMap2274(s);
  if (limb === 'arm') { m.rightArm = false; m.leftArm = false; }
  else if (limb === 'leg') { m.rightLeg = false; m.leftLeg = false; }
  else if (Object.hasOwn(m, limb)) m[limb] = false;
  s.crippled = (m.eye || m.leftArm || m.rightArm || m.leftLeg || m.rightLeg) ? m : null;
}
function moveStepCost2274(s = state) {
  const legs = crippledLegCount2274(s);
  return legs >= 2 ? 8 : legs || s.slow ? 4 : 1;
}
function standCost2274(ap, quick = false) {
  return Math.min(Math.max(0, ap), quick ? 1 : 3);
}
function turnGuard2274(ap, hands, evade) {
  // CE stat.cc checks both weapon animation codes, including the inactive hand.
  if (!evade || hands.some(id => goods[id]?.weapon && goods[id].weapon.animationCode !== 0)) return ap;
  return 2 * ap + Math.floor(skillVal16('unarmed') / 12);
}
function payWalkStep2274(c, price) {
  const free = Math.min(c.freeMoveAP || 0, price);
  if (price - free > c.ap) return false;
  c.freeMoveAP = (c.freeMoveAP || 0) - free;
  c.ap -= price - free;
  return true;
}
window.crippledMap2274 = crippledMap2274;
window.isLimbCrippled2274 = isLimbCrippled2274;
window.crippledArmCount2274 = crippledArmCount2274;
window.crippledLegCount2274 = crippledLegCount2274;
window.hasCrippledLimb2274 = hasCrippledLimb2274;
window.crippleLimb2274 = crippleLimb2274;
window.clearCrippled2274 = clearCrippled2274;
window.moveStepCost2274 = moveStepCost2274;

// A Geiger warning and a delayed illness are separate. Pinned CE
// critter.cc 88–134, 493–651. HP entries adjust *current* health once.
const RAD_STAGES_2274 = [
  {name:'Clear',mods:{},hp:0,desc:'No radiation sickness detected.'},
  {name:'Nausea',mods:{},hp:0,desc:'You feel nauseous.'},
  {name:'Mild',mods:{st:-1},hp:0,desc:'Weakness (−1 ST).'},
  {name:'Advanced',mods:{st:-1,ag:-1,heal:-3},hp:0,desc:'Fatigue (−1 ST/AG, −3 healing rate).'},
  {name:'Critical',mods:{st:-2,en:-1,ag:-2,heal:-5},hp:5,desc:'Burns (−2 ST/AG, −1 EN, −5 HP and healing rate).'},
  {name:'Severe',mods:{st:-4,pe:-3,en:-3,ch:-3,in:-1,ag:-5,heal:-10},hp:15,
    desc:'Severe illness (−4 ST, −3 PE/EN/CH, −1 IN, −5 AG, −15 HP, −10 healing rate).'},
  {name:'Acute',mods:{st:-6,pe:-5,en:-5,ch:-5,in:-3,ag:-6,heal:-10},hp:20,
    desc:'Acute illness (−6 ST/AG, −5 PE/EN/CH, −3 IN, −20 HP, −10 healing rate).'}
];
function radiationStage2274(s = state) {
  const rads=Math.max(0,s?.rads||0),tier=s?.exposure?.tier||0;
  return {...RAD_STAGES_2274[tier],tier,rads,warning:rads>=66};
}
function radMod2274(statKey, s = state) {
  return RAD_STAGES_2274[s?.exposure?.tier||0].mods[statKey]||0;
}
function healingRate2274(s = state) {
  const en = effectiveStat2274('endurance', s);
  const base = Math.max(1, Math.floor(en / 3));
  const traitBonus = typeof hasTrait21 === 'function' && hasTrait21('fastMetabolism', s?.profile) ? 2 : 0;
  const perkBonus = (typeof perkRank2274 === 'function' ? perkRank2274('fasterHealing', s) : 0) * 2;
  return Math.max(0,base + traitBonus + perkBonus + radMod2274('heal',s));
}
function poisonResist2274(s = state) {
  const en = effectiveStat2274('endurance', s);
  const base = typeof hasTrait21 === 'function' && hasTrait21('fastMetabolism', s?.profile) ? 0 : 5 * en;
  const perkBonus = (typeof perkRank2274 === 'function' ? perkRank2274('snakeater', s) : 0) * 25;
  return Math.min(95, Math.max(0, base + perkBonus));
}
function radResist2274(s = state) {
  const en = effectiveStat2274('endurance', s);
  const base = typeof hasTrait21 === 'function' && hasTrait21('fastMetabolism', s?.profile) ? 0 : 2 * en;
  const perkBonus = (typeof perkRank2274 === 'function' ? perkRank2274('radResistance', s) : 0) * 15;
  const chemBonus = typeof chemMod2274 === 'function' ? chemMod2274('radRes', s) : 0;
  const armorBonus = typeof goods === 'object' ? goods[s?.armor]?.radRes || 0 : 0;
  return Math.min(95, Math.max(0, base + perkBonus + chemBonus + armorBonus));
}
window.healingRate2274 = healingRate2274;
window.poisonResist2274 = poisonResist2274;
window.radResist2274 = radResist2274;

function applyRadiation2274(rawRads, source = '', s = state) {
  if (!s || !(rawRads > 0)) return 0;
  let effectiveRaw = rawRads;
  if ((s.bag?.rubberBoots || 0) > 0 && /goo|toxic|sludge|runoff|puddle|floor|cistern|spill/i.test(String(source || ''))) {
    effectiveRaw = Math.floor(effectiveRaw / 2);
  }
  const radRes = radResist2274(s);
  const gained = effectiveRaw - Math.floor(effectiveRaw * radRes / 100);
  if (!gained) return 0;
  const previous = s.rads || 0;
  s.rads = previous + gained;
  (s.exposure ??= {tier:0}).dirty = true;
  if (previous < 66 && s.rads >= 66) {
    if (typeof spawnFloat16 === 'function') spawnFloat16(player, 'RADIATED!', 'poison');
    if (typeof update === 'function') update('Radiation warning · ' + s.rads + ' rem' + (source ? ' from ' + source : '') + '.');
  }
  if (typeof renderStatus16 === 'function') renderStatus16();
  return gained;
}
// Only a new exposure is checked at midnight. A pre-queue save with
// existing rads gets one check, never retroactive hourly damage.
function checkRadiation2274(s=state,rng=Math.random) {
  if (!s.exposure && s.rads>0) s.exposure={tier:0,dirty:true};
  const ex=s.exposure;
  if (!ex?.dirty) return;
  ex.dirty=false;
  const band=[100,200,400,600,1000].filter(n=>s.rads>=n).length;
  const chance=effectiveStat2274('endurance',s)+2-2*band;
  const dice=typeof combatDice2274==='function'?combatDice2274('radiation',rng):rng;
  const roll=1+Math.floor(dice()*10);
  const tier=band+Number(roll>chance);
  if (tier>Math.max(ex.tier||0,ex.pending||0)) {
    if (ex.onset) cancelEvent2274(ex.onset,s);
    ex.pending=tier;
    ex.onset=schedule2274('radiation','@player',(4+Math.floor(dice()*15))*36000,{tier},s);
  }
  return {band,roll,chance,tier};
}
function radiationEvent2274(event,s) {
  const ex=s.exposure, {tier,recover}=event.data;
  if (event.owner!=='@player'||!ex||!tier||!RAD_STAGES_2274[tier]) return;
  if (recover ? ex.recovery!==event.id || tier!==ex.tier : ex.onset!==event.id || tier!==ex.pending) return;
  // Stronger illness first undoes the old vector, including the HP change.
  if (ex.recovery) {
    if (!recover) cancelEvent2274(ex.recovery,s);
    delete ex.recovery;
    s.hp=Math.min(s.maxHP,s.hp+RAD_STAGES_2274[ex.tier].hp);
    ex.tier=0;
  }
  if (!recover) {
    delete ex.onset; delete ex.pending;
    ex.tier=tier;
    const stage=RAD_STAGES_2274[tier];
    s.hp=Math.max(0,s.hp-stage.hp);
    if (['strength','perception','endurance','charisma','intelligence','agility']
      .some(key=>effectiveStat2274(key,s,true)<1)) s.hp=0;
    if (s.hp>0) ex.recovery=schedule2274('radiation','@player',7*864000,{tier,recover:true},s);
    update('Radiation sickness · '+stage.desc);
  } else update('You have recovered from radiation sickness.');
  if (typeof syncChemDefense2274==='function') syncChemDefense2274();
  renderVitals();renderStatus16();
}
function tickRadiation2274(minutes = 0, s = state) {
  if (!s) return;
  const now=gameTicks2274(s);
  if (s.radFlush?.length) {
    let flushed=0;
    s.radFlush=s.radFlush.filter(d=>{
      if (now<(d.tick??d.at*600)) return true;
      const drop=Math.min(s.rads||0,d.amount);
      s.rads=(s.rads||0)-drop;flushed+=drop;
      return false;
    });
    if (flushed) {
      update('RadAway flushes '+flushed+' rem from your system ('+s.rads+' rem remaining).');
      renderStatus16();
    }
  }
  if (s.radiationMinutes) s.radiationMinutes=0;
  if (minutes && s.clockMin%1440===0) checkRadiation2274(s);
}
window.RAD_STAGES_2274 = RAD_STAGES_2274;
window.radiationStage2274 = radiationStage2274;
window.radMod2274 = radMod2274;
window.applyRadiation2274 = applyRadiation2274;
window.tickRadiation2274 = tickRadiation2274;

// MASTER.DAT item 144. Minutes and combat rounds count toward the same two delays.
function queueSuperStimpak2274(target = state, s = state) {
  if (!s) return;
  s.superBacklash ||= [];
  const isPlayer = target === s || target === player || !target;
  const member = !isPlayer && allCompanions2274(s).includes(target);
  const tKey = isPlayer ? 'player' : member ? 'party:' + target.id : (target.key || target.id || 'npc');
  const delay = isPlayer && hasTrait21('chemResistant', s.profile) ? 30 : 60;
  s.superBacklash.push(
    { targetKey: tKey, zoneId: isPlayer ? null : (target.zoneId || window.ACTIVE_ZONE_ID), seconds: delay, dmg: 3 },
    { targetKey: tKey, zoneId: isPlayer ? null : (target.zoneId || window.ACTIVE_ZONE_ID), seconds: delay * 2, dmg: 6 }
  );
}
function tickSuperStimpak2274(minutes = 0, combatTurn = false, s = state) {
  if (!s || !Array.isArray(s.superBacklash) || !s.superBacklash.length) return;
  const nowMin = s.clockMin || 0;
  const keep = [];
  for (const ev of s.superBacklash) {
    // Upgrade old minute deadlines without replaying expired events.
    if (ev.seconds == null) ev.seconds = Math.max(0, (ev.atMin - nowMin + minutes) * 60);
    ev.seconds -= combatTurn ? 5 : minutes * 60;
    if (ev.seconds > 0) { keep.push(ev); continue; }
    if (ev.targetKey === 'player') {
      if (s.hp > 0) {
        s.hp = Math.max(0, s.hp - ev.dmg);
        if (typeof spawnFloat16 === 'function' && typeof player !== 'undefined') spawnFloat16(player, '−' + ev.dmg + ' STIM', 'fumble');
        if (typeof update === 'function') update('Super Stimpak backlash hits you for −' + ev.dmg + ' HP.');
        if (typeof renderVitals === 'function') renderVitals();
        if (s.hp <= 0 && inBattle()) timedDefeat2274(s);
      }
    } else if (ev.targetKey === 'companion' || ev.targetKey.startsWith('party:')) {
      const cp = ev.targetKey === 'companion' ? s.companion :
        (typeof partyOwner2274 === 'function' ? partyOwner2274(ev.targetKey.slice(6), s) :
          allCompanions2274(s).find(m => 'party:' + m.id === ev.targetKey));
      if (cp && !cp.dead && cp.hp > 0) {
        cp.hp = Math.max(0, cp.hp - ev.dmg);
        if (typeof spawnFloat16 === 'function') spawnFloat16(cp, '−' + ev.dmg + ' STIM', 'fumble');
        if (cp.hp <= 0) { cp.downed = true; if (typeof update === 'function') update(cp.name + ' collapses from Super Stimpak backlash!'); }
        else if (typeof update === 'function') update(cp.name + ' suffers −' + ev.dmg + ' HP Super Stimpak backlash.');
      }
    } else {
      const nt = s.npcCombat?.[ev.targetKey] || Object.values(s.npcCombat || {}).find(x => x.id === ev.targetKey && (!ev.zoneId || x.zoneId === ev.zoneId));
      if (nt && !nt.dead && nt.hp > 0) {
        nt.hp = Math.max(0, nt.hp - ev.dmg);
        if (typeof spawnFloat16 === 'function') spawnFloat16(nt, '−' + ev.dmg + ' STIM', 'fumble');
        if (nt.hp <= 0) {
          nt.dead = true; nt.hostile = false; nt.fallT = 0; nt.attackPose = null;
          if (typeof syncNpcVisual === 'function') syncNpcVisual(nt);
          if (typeof recordKill2274 === 'function') recordKill2274(nt,player);
          if (typeof defeatReward === 'function') defeatReward(nt, 'Super Stimpak overdose');
          if (typeof update === 'function') update(nt.name + ' collapses silently from Super Stimpak overdose!');
        } else if (typeof update === 'function') {
          update(nt.name + ' winces from Super Stimpak backlash (−' + ev.dmg + ' HP).');
        }
      }
    }
  }
  s.superBacklash = keep;
}
window.queueSuperStimpak2274 = queueSuperStimpak2274;
window.tickSuperStimpak2274 = tickSuperStimpak2274;

function generalSkillMod2274(id,s=state) {
  return ['firstAid','doctor','sneak','lockpick','steal','traps','science','repair','speech','barter','gambling','outdoorsman'].includes(id)?
    [20,0,-10][s.gameDifficulty??1]||0:0;
}
// skill.cc 235–267 and perk.cc 628–732. These are live additions,
// separate from purchased points and the three starting tags.
const skillPerks2274 = {
  mrFixit:{repair:10,science:10}, medic:{firstAid:10,doctor:10},
  masterThief:{steal:15,lockpick:15}, speaker:{speech:20}, gambler:{gambling:20},
  harmless:{steal:20}, negotiator:{barter:10,speech:10}, salesman:{barter:20},
  thief:{sneak:10,lockpick:10,steal:10,traps:10}, ranger:{outdoorsman:15}, survivalist:{outdoorsman:25}
};
function skillAdjustment2274(id,s=state) {
  let bonus=generalSkillMod2274(id,s);
  for(const perk of new Set(s.perks||[]))bonus+=skillPerks2274[perk]?.[id]||0;
  // Ghost uses the raw tile before Night Vision.
  if (id==='sneak' && s.perks?.includes('ghost') && typeof targetLight2274==='function' &&
      targetLight2274(player,{ambient:true})>45875) bonus+=20;
  return bonus;
}
function skillVal16(id,s=state) {
  try {
    const row=CharacterStats.open(s).skills.find(x=>x.id===id);
    if(!row)return 0;
    return row.permanent==null?Math.min(300,row.value+skillAdjustment2274(id,s)):row.value;
  } catch { return 0; }
}
function die16(faces = 100, rng = Math.random) {
  return 1 + Math.floor(rng() * faces);
}
function baseStrength2274(s = state) {
  if (!s) return 5;
  const p = s.profile;
  const armorBonus = (typeof goods === 'object' && goods?.[s.armor]?.st) ? goods[s.armor].st : 0;
  if (p && Number.isFinite(p.strength)) {
    if (Number.isFinite(s._lastArmorStrength) && p.strength === s._lastArmorStrength && Number.isFinite(s.baseStrength)) {
      return Math.max(1, Math.min(10, s.baseStrength));
    }
    if (armorBonus > 0 && Number.isFinite(s.baseStrength) && p.strength === Math.min(10, s.baseStrength + armorBonus)) {
      return Math.max(1, Math.min(10, s.baseStrength));
    }
    return Math.max(1, Math.min(10, p.strength));
  }
  return Math.max(1, Math.min(10, s.baseStrength ?? 5));
}
window.baseStrength2274 = baseStrength2274;

// The profile holds creation SPECIAL with traits. Gain ranks are stored
// once in perks. Armor, chems, health and the charter are transient.
function naturalStat2274(stat,s=state) {
  const base=stat==='strength'?baseStrength2274(s):s?.profile?.[stat]??5;
  const gain='gain'+stat[0].toUpperCase()+stat.slice(1);
  return Math.min(10,base+Number(!!s?.perks?.includes(gain)));
}
function effectiveStat2274(stat, s = state, raw = false) {
  const map = { strength: 'st', perception: 'pe', endurance: 'en', charisma: 'ch', intelligence: 'in', agility: 'ag', luck: 'lk' };
  const chemKey = map[stat] || stat;
  const chem = typeof chemMod2274 === 'function' ? chemMod2274(chemKey, s) : 0;
  const rad = typeof radMod2274 === 'function' ? radMod2274(chemKey, s) : 0;
  const armorSt = stat === 'strength' && typeof goods === 'object' ? (goods?.[s?.armor]?.st ?? 0) : 0;
  const shadesCh = stat === 'charisma' && s?.bag?.mirroredShades > 0 && s.hands?.includes('mirroredShades') ? 1 : 0;
  const adrenaline=stat==='strength'&&s?.perks?.includes('adrenalineRush')&&s.hp<Math.floor(s.maxHP/2);
  const base=naturalStat2274(stat,s)+armorSt+Number(!!adrenaline);
  const charter = stat === 'charisma' && s?.story?.reclamation_clamp === 'leg' ? -1 :
    stat === 'luck' && s?.story?.loadedDice ? 1 : 0;
  const total = base + chem + rad + shadesCh + charter;
  return raw ? total : Math.max(1, Math.min(10, total));
}
window.effectiveStat2274 = effectiveStat2274;

function playerSequence16() {
  const perkSeq = typeof perkRank2274 === 'function' ? perkRank2274('earlierSequence') * 2 : 0;
  return effectiveStat2274('perception') * 2 + (typeof hasTrait21 === 'function' && hasTrait21('kamikaze') ? 5 : 0) + perkSeq;
}
// Authentic Fallout 2 perception & facing arc (fallout2-ce/src/combat_ai.cc:3499 isWithinPerception + actions.cc:1523 _can_see)
window.fo2CanSee2274 = function fo2CanSee2274(observer, target) {
  if (!observer || !target || observer.blind || observer.ko || observer.stun || observer.dead) return false;
  if (typeof window.traceChannel === 'function' && window.traceChannel(observer, target, 'sight')) return false;
  const face = Number.isFinite(observer.dir) ? observer.dir : (observer.isFoe ? 4 : 2);
  const toTarget = toward(target.x - observer.x, target.y - observer.y);
  const diff = Math.abs(face - toTarget);
  return diff === 0 || diff === 1 || diff === 5;
};
function sneakRadius2274(radius, s=state) {
  if (!s.sneak) return radius;
  if (!s.sneakSuccess) return Math.floor(radius*2/3);
  return Math.max(0, Math.floor(radius/4)-(skillVal16('sneak')>120?1:0));
}
window.fo2PerceptionRadius2274 = function fo2PerceptionRadius2274(observer, target = player, opts = null) {
  if (!observer || !target || observer.blind || observer.ko || observer.stun) return 0;
  const pe = Math.max(1, observer.perception ?? (observer.isFoe || observer.isRat ? 2 : observer.skin === 'Radscorpion' ? 4 : 5));
  const front = !opts?.hearing && window.fo2CanSee2274(observer, target);
  const combat = opts?.inCombat ?? inBattle();
  let radius = front ? Math.min(pe*5,opts?.frontCap??Infinity) : Math.min(combat?pe*2:pe,opts?.backCap??Infinity);
  if (front && target.glass) radius=Math.floor(radius/2);
  return target===player ? sneakRadius2274(radius) : radius;
};
window.fo2Heard2274 = function fo2Heard2274(observer, target = player, combat = inBattle()) {
  if (!observer || observer.ko || observer.stun || observer.dead || !target) return false;
  const pe = Math.max(1,observer.perception??5);
  const radius = target===player ? sneakRadius2274(pe*(combat?2:1)) : pe*(combat?2:1);
  const muffled = window.traceChannel?.(observer,target,'sound')?.opacity||0;
  return soundRange2274(observer,target)<=radius*(1-muffled);
};
window.fo2WithinPerception2274 = function fo2WithinPerception2274(observer, target = player, opts = null) {
  if (!observer || !target || observer.blind || observer.ko || observer.stun || observer.dead) return false;
  if (typeof window.traceChannel === 'function' && window.traceChannel(observer, target, 'sight')) return false;
  const distHex = typeof localRange === 'function'
    ? localRange(observer, target)
    : Math.hypot(observer.x - target.x, (observer.y - target.y) * 1.32) / HEX_DX;
  return distHex <= window.fo2PerceptionRadius2274(observer, target, opts);
};
function sneakRange16(observer = null) {
  return observer ? window.fo2PerceptionRadius2274(observer, player, {frontCap:6,backCap:2}) : sneakRadius2274(6);
}
// skill.cc 452 and random.cc 85. Ordinary skill checks use the signed
// margin. A second percentage is drawn only after the first day.
function percentRoll2274(chance, criticalChance, rng=Math.random, s=state, channel='skill') {
  const dice=typeof combatDice2274==='function'?combatDice2274(channel,rng):rng;
  const roll=die16(100,dice), margin=chance-roll, ok=margin>=0;
  const criticalRoll=(s.clockMin??360)>=1440?die16(100,dice):null;
  const critical=criticalRoll!=null&&criticalRoll<=Math.floor(Math.abs(margin)/10)+(ok?criticalChance:0);
  return {ok,chance,val:chance,roll,margin,critical,criticalRoll};
}
function skillCritical2274(s=state) {
  return (typeof effectiveStat2274==='function'?effectiveStat2274('luck',s):s.profile?.luck??5)+
    (typeof hasTrait21==='function'&&hasTrait21('finesse',s.profile)?10:0)+
    (typeof perkRank2274==='function'?perkRank2274('moreCriticals',s)*5:0)+
    (typeof chemMod2274==='function'?chemMod2274('crit',s):0);
}
function skillRoll16(id,mod=0,rng=Math.random,target=null,opts={}) {
  const own=skillVal16(id);
  const helper=target&&typeof specialist2274==='function'?specialist2274(id,own,target):null;
  const raw=helper?helper.skills[id]:own;
  const tool=opts.tool??(['lockpick','repair'].includes(id)?toolSkillBonus2274(id,0,state,opts):0);
  let chance=raw+mod+tool;
  if(id==='steal')chance=Math.min(95,chance+(state.sneak&&state.sneakSuccess?30:0));
  const chanceCrit=helper?helper.luck??5:skillCritical2274();
  const result=percentRoll2274(chance,chanceCrit,rng,state,'skill/'+id);
  if(helper)update(helper.name+' lends a hand ('+id+' '+raw+'%).');
  return {...result,skill:raw,tool,...(helper?{performer:helper.id}:{})};
}
function attemptSkill2274(id,penalty=0,rng=Math.random,target=null,opts={}) {
  return skillRoll16(id,penalty,rng,target,opts);
}
window.attemptSkill2274 = attemptSkill2274;

// === 3. Mechanical HUD: Rolling Odometers (harmonized with Build 18 gate18/pack18 AC ticker) ===
function rollMeter16(name, value, skipAnim = false) {
  const out = $('#' + name);
  if (!out) return;
  const text = String(Math.max(0, Math.round(value))).padStart(3, '0');
  const prev = meterPrev16[name];
  const prevNum = prev ? Number(prev) : value;
  const animate = !skipAnim && meterArmed16 && prev && prev !== text && !reduced;
  const dir = value >= prevNum ? 'roll-up' : 'roll-down';
  out.innerHTML = text.split('').map((d, i) => {
    const changed = animate && prev[i] !== d;
    if (!changed) return '<em>' + d + '</em>';
    return '<em class="' + dir + '" data-prev="' + prev[i] + '" style="animation-delay:' + (i * 28) + 'ms">' + d + '</em>';
  }).join('');
  out.setAttribute('aria-label', (name === 'hp' ? 'Hit points ' : 'Armor class ') + value);
  meterPrev16[name] = text;
  if (animate && typeof audio !== 'undefined') audio.play('reel');
}

let prevLitAP16 = 0;
function ensureApPips16() {
  const pts = $('#points');
  if (!pts) return null;
  pts.dataset.drain = 'rtl';
  if (pts.children.length !== 10) {
    pts.innerHTML = Array.from({ length: 10 }, (_, i) => '<i data-pip="' + i + '"></i>').join('');
  }
  return pts;
}

function previewAP16(cost = 0) {
  hoverAP16 = cost || 0;
  const pts = ensureApPips16();
  if (!pts || !inBattle()) return;
  const c = state.combat;
  const pips = pts.children;
  const visibleLit = Math.max(0, Math.min(pips.length, c.ap));
  const over = hoverAP16 > c.ap;
  const remaining = Math.max(0, c.ap - hoverAP16);
  const shortCount = Math.min(pips.length, hoverAP16);
  for (let i = 0; i < pips.length; i++) {
    const lit = i < visibleLit;
    let isSpend = false;
    if (!over && hoverAP16 > 0 && lit) {
      if (c.ap > 10 && remaining >= 10) {
        // Pending spend consumes overdrive pips (11..14) from right to left
        isSpend = i >= (remaining - 10) && i < (c.ap - 10);
      } else {
        isSpend = i >= remaining && i < visibleLit;
      }
    }
    pips[i].classList.toggle('spend', isSpend);
    pips[i].classList.toggle('short', over && i >= pips.length - shortCount);
  }
}

function renderStatus16() {
  const host = $('#status16');
  if (!host || !state) return;
  const pills = [];
  if (state.poison > 0) {
    pills.push('<button type="button" class="pill16 poison" data-status="poison" title="Radscorpion venom (severity ' + state.poison + '). Use Radscorpion Antidote or seek medical care."><i></i>POISONED</button>');
  }
  if (radiationStage2274(state).warning) {
    const rs = radiationStage2274(state);
    pills.push('<button type="button" class="pill16 radiated21" data-status="radiated" title="Radiation: ' + rs.rads + ' rem (' + rs.name + '). ' + rs.desc + '"><i></i>RADIATED</button>');
  }
  if (hasCrippledLimb2274()) {
    const m = crippledMap2274();
    const list = [m.eye && 'Eyes', m.rightArm && 'Right Arm', m.leftArm && 'Left Arm', m.rightLeg && 'Right Leg', m.leftLeg && 'Left Leg'].filter(Boolean).join(', ');
    pills.push('<button type="button" class="pill16 crippled21" data-status="crippled" title="Crippled: ' + list + '. Treat with Doctor skill, Doctor’s Bag, or Auto-Doc."><i></i>CRIPPLED</button>');
  }
  if (state.traps?.some(t=>t.armed&&t.carrier==='@player'))
    pills.push('<button type="button" class="pill16 over21" data-status="fuse" title="Drop or disarm a live explosive"><i></i>LIVE FUSE</button>');
  const addictedList = Object.keys(state.chems?.addicted || {});
  if (addictedList.length) {
    const names = addictedList.map(k => goods?.[k]?.name || (k === 'alcohol' ? 'Alcohol' : k)).join(', ');
    pills.push('<button type="button" class="pill16 addicted21" data-status="addicted" title="Chem addiction (' + names + '). Jet requires Jet Antidote. Clinics treat other addictions."><i></i>ADDICTED</button>');
  }
  if (typeof isOverloaded21 === 'function' && isOverloaded21()) {
    pills.push('<button type="button" class="pill16 over21" data-status="over" title="Overloaded (' + totalWeight21() + '/' + carryWeight21() + ' lb) — running disabled. Click to manage Inventory (I)."><i></i>OVERLOADED</button>');
  }
  if (state.sneak) {
    pills.push('<button type="button" class="pill16 sneak" data-status="sneak" title="Sneak active. Click or press X to stand up."><i></i>SNEAK</button>');
  }
  if (typeof readLoads2274 === 'function' && readLoads2274(state, 'geigerCounter').some(m => m?.nextDrain)) {
    pills.push('<button type="button" class="pill16 run" data-status="geiger" title="Geiger Counter active and draining battery. Click to open Inventory."><i></i>GEIGER ON</button>');
  }
  const availPk = typeof availablePerks2274 === 'function' ? availablePerks2274() : 0;
  if (((state.levelUps || 0) > 0 && (state.profile?.skillPoints || 0) > 0) || availPk > 0) {
    pills.push('<button type="button" class="pill16 level21" data-status="level" title="Unspent ' + ((state.profile?.skillPoints || 0) > 0 ? 'Skill Points' : '') + (((state.profile?.skillPoints || 0) > 0 && availPk > 0) ? ' & ' : '') + (availPk > 0 ? (availPk + ' Perk' + (availPk > 1 ? 's' : '')) : '') + ' · Click to open Character Sheet (C)"><i></i>LEVEL UP</button>');
  }
  if (alwaysRun16) {
    pills.push('<button type="button" class="pill16 run" data-status="run" title="Always Run enabled · Click to toggle"><i></i>RUN</button>');
  }
  host.innerHTML = pills.join('');
  host.querySelectorAll('button[data-status]').forEach(btn => {
    btn.onclick = () => {
      if (!ready || modal.open || gate18) return;
      startAudio();
      const s = btn.dataset.status;
      if (s === 'fuse') manageFuse2274();
      else if (s === 'sneak') toggleSneak16();
      else if (s === 'run') { alwaysRun16 = localOption2274('alwaysRun',!alwaysRun16); audio.play('tick'); renderStatus16(); update(alwaysRun16 ? 'Always Run enabled.' : 'Always Run disabled.'); }
      else if (s === 'poison' || s === 'crippled') skill16();
      else if (s === 'radiated' || s === 'level') character();
      else if (s === 'addicted') openPipBoy21('status');
      else if (s === 'over' || s === 'geiger') openInventory();
    };
  });
}

function renderVitalsCE16() {
  const c = state.combat;
  const acVal = pack18?.ac ?? gate18?.value ?? (state.ac + (c?.guard || 0));
  rollMeter16('hp', state.hp, false);
  // While Build 18 gate18 steps AC integer-by-integer every 16ms, avoid CSS-rolling each step.
  rollMeter16('ac', acVal, !!(pack18 || gate18));
  $('#hp').className = state.hp <= state.maxHP * .25 ? 'low' : state.hp <= state.maxHP * .5 ? 'warn' : '';
  const active = inBattle();
  $('#deck').classList.toggle('fighting', active);
  $('#field').classList.toggle('fighting', active);
  $('#field').classList.toggle('enemy-turn37', (active && (c.turn !== 'player' || !!c.action)) || !!gate18 || !!motion20);
  const invAp = (typeof hasPerk2274 === 'function' && hasPerk2274('quickPockets')) ? 2 : 4;
  $('#pack').title = active ? 'Inventory (I) · ' + invAp + ' AP' : 'Inventory (I)';
  for (const m of document.querySelectorAll('#markers .mark')) {
    const pid = m.dataset.zoneProp || m.dataset.id || '';
    const isLootBox = !!(window.COMBAT_LOOT_PROPS_2274 && window.COMBAT_LOOT_PROPS_2274.has(pid)) || (state.room && pid === 'console') || m.dataset.zoneDoor === '1';
    m.inert = active && !m.dataset.zoneActor && !isLootBox;
  }
  $('#actionbar').hidden = !active;

  if (active) {
    clearTimeout(shutterTimer16); shutterTimer16 = null;
    $('#round').hidden = false;
  } else if (wasCombat16 && !reduced) {
    clearTimeout(shutterTimer16);
    $('#next').disabled = true; $('#peace').disabled = true;
    shutterTimer16 = setTimeout(() => { if (!inBattle()) $('#round').hidden = true; shutterTimer16 = null; }, 300);
  } else {
    clearTimeout(shutterTimer16); shutterTimer16 = null;
    $('#round').hidden = true;
  }
  wasCombat16 = active;
  renderStatus16();
  const pts = ensureApPips16();
  if (!active) {
    hoverAP16 = 0; prevLitAP16 = 0;
    if (pts) {
      pts.dataset.ap = '0';
      for (let i = 0; i < pts.children.length; i++) {
        pts.children[i].className = '';
        pts.children[i].style.animationDelay = '';
      }
    }
    $('#ap').textContent = '';
    return;
  }
  $('#round').classList.toggle('hostile', c.turn !== 'player');
  const maxAPNow = typeof effectiveMaxAP2274 === 'function' ? effectiveMaxAP2274() : 10;
  const freeMove = Math.max(0, c.freeMoveAP || 0);
  const actionbar = $('#actionbar');
  if (actionbar) actionbar.title = 'Action Points: ' + c.ap + ' / ' + maxAPNow + (c.ap > 10 ? ' (gold pips = +' + (c.ap - 10) + ' overdrive AP)' : '') + (freeMove > 0 ? ' (+' + freeMove + ' free move AP)' : '');
  const visibleLit = Math.max(0, Math.min(10, c.ap));
  const over10Count = Math.max(0, Math.min(10, c.ap - 10));
  if (pts) {
    pts.dataset.ap = String(c.ap);
    pts.dataset.freeMove = String(freeMove);
    const draining = prevLitAP16 > visibleLit;
    for (let i = 0; i < pts.children.length; i++) {
      const pip = pts.children[i];
      const lit = i < visibleLit;
      const bonus = !lit && i < Math.min(10, visibleLit + freeMove);
      const justSpent = draining && i >= visibleLit && i < prevLitAP16;
      pip.classList.toggle('lit', lit);
      pip.classList.toggle('over10', lit && i < over10Count);
      pip.classList.toggle('bonus', bonus);
      pip.classList.remove('spend', 'short');
      if (justSpent) {
        pip.classList.remove('drain-rtl');
        void pip.offsetWidth;
        pip.style.animationDelay = ((prevLitAP16 - 1 - i) * 35) + 'ms';
        pip.classList.add('drain-rtl');
      } else if (lit) {
        pip.classList.remove('drain-rtl');
        pip.style.animationDelay = '';
      }
    }
  }
  prevLitAP16 = visibleLit;
  $('#ap').textContent = c.ap + ' AP';
  $('#turn').textContent = c.turn === 'player' ? 'Your turn' : 'Enemy';
  $('#enemyHP').textContent = 'Round ' + c.round;
  $('#next').disabled = c.turn !== 'player';
  const engaged = hasAwakeHostile() && !canBreakContact();
  $('#peace').disabled = c.turn !== 'player' || engaged;
  $('#peace').title = engaged ? 'Still in combat · Hostiles engaged' : 'End combat (Enter)';
  if (hoverAP16) previewAP16(hoverAP16);
}

// === 4. Concurrent Overhead Floating Text (text_object.cc) ===
function spawnFloat16(who, text, kind = 'info') {
  if (!who || !text) return;
  if (window.classicHUD32 && kind !== 'bark') return;
  const stack = floats16.filter(fl => fl.who === who && fl.age < .36).length;
  floats16.push({
    who, text, kind, age: 0,
    span: kind === 'bark' ? 2.6 : kind === 'crit' || kind === 'knockback' ? 1.15 : .92,
    lift: stack * 34
  });
  // A rocket can hit eight actors on one tick, with separate reaction labels.
  const limit = state.combat?.action?.arrived ? 24 : 10;
  if (floats16.length > limit) floats16.splice(0, floats16.length - limit);
}

function tickFloats16(dt) {
  if (!dt) return;
  floats16 = floats16.filter(fl => (fl.age += dt) < fl.span);
  if (!ready || state.room || inBattle() || modal.open || state.ending || reduced || gate18) return;
  nextBark16 -= dt;
  if (nextBark16 > 0) return;
  nextBark16 = 10 + Math.random() * 7;
  const pool = [
    [crew[0], state.fed ? 'He’ll love that cola.' : 'Thirty bowls waiting at Dry Lake.'],
    [crew[1], state.reserve ? 'Both lines humming smooth!' : 'Two taps on the relay...'],
    [crew[2], state.antidote ? 'Six doses from that tail.' : 'Twelve beds, no clean water.'],
    [npc, state.primed ? 'Terminal’s waiting on you.' : 'One tank left.'],
    ...(typeof walker19 === 'object' ? [[walker19, 'Long dry walk from Redding…']] : []),
    ...(hasHostile() ? [[state.combat.foe, '*Hiss*']] : [])
  ];
  const [who, line] = pool[Math.floor(Math.random() * pool.length)];
  if (who) spawnFloat16(who, line, 'bark');
}

function paintFloats16() {
  for (const fl of floats16) {
    const fade = Math.min(1, (fl.span - fl.age) / .3);
    const isPlayer = fl.who === player;
    const isFoe = fl.who === state.combat?.foe;
    if(fl.who.isNpc && window.unseenActor(fl.who)) continue;
    const baseY = (fl.who.feet ?? fl.who.y) - armorSize * (fl.who.isRat ? .32 : fl.who.isDog ? .6 : isPlayer ? 1.06 : isFoe ? .86 : .98) - fl.lift;
    const x = fl.who.x + (isPlayer ? -1 : isFoe ? 1 : 0) * (inBattle() ? facing() * duelOffset() : 0);
    const y = baseY - (reduced ? 0 : fl.age * (fl.kind === 'bark' ? 12 : 40));
    ctx.save();
    ctx.globalAlpha = Math.max(0, fade);
    ctx.textAlign = 'center';
    const font = fl.kind === 'crit' ? 'bold 34px CRT' : fl.kind === 'bark' ? '20px CRT' : 'bold 26px CRT';
    ctx.font = font;
    ctx.lineWidth = fl.kind === 'bark' ? 3.5 : 4;
    ctx.strokeStyle = '#141008';
    const colors = {
      crit: '#ffd24a', knockback: '#ffb648', poison: '#88ff52', heal: '#8dff7a',
      fumble: '#ff6f52', miss: '#d8cfb0', bark: '#efe3bd', enemy: '#ffa675', info: '#f9f2bf'
    };
    ctx.fillStyle = colors[fl.kind] || '#f9f2bf';
    ctx.strokeText(fl.text, x, y);
    ctx.fillText(fl.text, x, y);
    ctx.restore();
  }
}

// === 5. Poison & Stealth Mechanics ===
// CE critter.cc uses elapsed game seconds, including five seconds per
// completed combat round. A dose changes the delay of the next event.
function poisonDelay2274(level) {
  return Math.max(1, 505 - 5 * level);
}
function adjustPoison2274(s, amount) {
  const before = s.poison || 0;
  s.poison = Math.max(0, Math.min(9999, before + amount));
  s.poisonSeconds = s.poison ? poisonDelay2274(s.poison) : 0;
  return s.poison - before;
}
function applyPoison16(amount) {
  const dose = amount - Math.floor(amount * poisonResist2274(state) / 100);
  if (dose <= 0 || !adjustPoison2274(state, dose)) return false;
  audio.play('poison');
  spawnFloat16(player, 'POISONED', 'poison');
  renderStatus16();
  return true;
}

// Keep pending antidote doses on the same clock. A cure that lands
// before a venom event cancels or reschedules that event.
function advanceVenom2274(s, seconds, combat = false) {
  const doses = Array.isArray(s.antidoteSeconds) ? s.antidoteSeconds : [];
  let damage = 0;
  while (seconds > 0 && s.hp > 0 && (s.poison > 0 || doses.length)) {
    const due = s.poison > 0 ? s.poisonSeconds || poisonDelay2274(s.poison) : Infinity;
    const step = Math.min(seconds, due, doses[0] ?? Infinity);
    seconds -= step;
    if (s.poison > 0) s.poisonSeconds = due - step;
    for (let i = 0; i < doses.length; ++i) doses[i] -= step;
    if (doses[0] === 0) {
      doses.shift();
      adjustPoison2274(s, -25);
    } else if (due === step) {
      adjustPoison2274(s, -2);
      s.hp--; damage++;
    }
  }
  return damage;
}
function tickPoison16(inCombatTurn = true, seconds = 5) {
  if ((!state.poison && !state.antidoteSeconds?.length) || state.hp <= 0 || state.ending) return;
  const before = state.poison;
  const actual = advanceVenom2274(state, seconds, inCombatTurn);
  if (actual > 0) {
    audio.play('poison');
    spawnFloat16(player, 'POISON −' + actual, 'poison');
    update('You suffer ' + actual + ' hit point' + (actual === 1 ? '' : 's') + ' of poison damage.' + (!state.poison ? ' The poison wears off.' : ''));
  }
  if (before !== state.poison) renderVitals();
  return actual;
}

function sneakInterval2274(skill,success) {
  return success?600:skill>250?100:skill>200?120:skill>170?150:skill>135?200:skill>100?300:skill>80?400:600;
}
function checkSneak2274(rng=Math.random) {
  if(!state.sneak)return;
  const {ok,skill,roll}=skillRoll16('sneak',0,rng);
  state.sneakSuccess=ok;
  state.sneakDue=gameTicks2274()+sneakInterval2274(skill,ok);
  state.sneakCheck={skill,roll};
  return ok;
}
function resumeSneak2274(s=state) {
  delete s.sneakNextCheck;
  if(!s.sneak){s.sneakSuccess=false;delete s.sneakDue;delete s.sneakCheck;return;}
  if(!Number.isSafeInteger(s.sneakDue)){
    // Old wall-clock deadlines have no in-game epoch. Retain the last
    // result, then schedule one check without a free reroll on load.
    s.sneakSuccess=!!s.sneakSuccess;
    s.sneakDue=gameTicks2274(s)+sneakInterval2274(skillVal16('sneak'),s.sneakSuccess);
  }
}
function stopSneak2274(){
  state.sneak=false;resumeSneak2274();renderStatus16();
}
function toggleSneak16() {
  if (!ready || modal.open || state.ending || gate18 || inBattle()&&!canManage()) return;
  startAudio();audio.play('tick');
  if (state.sneak) {
    stopSneak2274();update('You step out of Sneak.');return;
  }
  state.sneak=true;checkSneak2274();
  renderStatus16();spawnFloat16(player,'SNEAK','heal');
  update('Sneak active ('+skillVal16('sneak')+'%). Stay out of sight.');
}

// === 6. Knockback Hex Vector & Fallout 2 Prose Combat Formatting ===
const HEAVY_MODES16 = new Set(['Hammer Punch', 'Haymaker', 'Power Kick', 'Hook Kick', 'Piercing Kick']);

function pushCell16(from, to, maxSteps = 1) {
  const vx = to.x - from.x, vy = to.y - from.y;
  const len = Math.hypot(vx, vy) || 1;
  const nx = vx / len, ny = vy / len;
  let cur = to, moved = 0;
  for (let step = 0; step < maxSteps; step++) {
    let best = null, bestDot = 0.45;
    for (const cand of cur.near) {
      if (cand === player.cell || cand === cur) continue;
      // Authentic Fallout 2 (actions.cc:133 isExitGridAt): knockback never pushes a critter/player onto an exit grid.
      if (window.isPointOnExit2274?.(cand)) continue;
      const dx = cand.x - cur.x, dy = cand.y - cur.y;
      const d = Math.hypot(dx, dy) || 1;
      const dot = (dx * nx + dy * ny) / d;
      if (dot > bestDot) { bestDot = dot; best = cand; }
    }
    if (!best) break;
    cur = best; moved++;
  }
  return { cell: cur, moved, blocked: moved === 0 };
}

function formatCombatLog16(mine, a, hit, effect, extra = '') {
  const tgt = a.target || state.combat?.foe;
  const tgtName = tgt?.name || 'Radscorpion';
  const isNpc = !!tgt?.isNpc;
  const injury = {
    tail: ' The blow cripples its venom tail!',
    claws: ' Its claws are crippled!',
    arms: ' Their arm is crippled!',
    slow: isNpc ? ' Their leg is crippled!' : ' Its legs are crippled!',
    blind: isNpc ? ' The strike leaves them blinded!' : ' The blinding flash leaves it unable to see!',
    stun: isNpc ? ' The blow stuns them!' : ' The blow knocks it senseless!'
  };
  const aimLabel=mine&&a.part&&typeof aimSites2274==='function'?aimSites2274(tgt).find(row=>row[0]===a.part)?.[3]:null;
  const partLabel = aimLabel?.toLowerCase()||{ leftArm: 'left arm', rightArm: 'right arm', leftLeg: 'left leg', rightLeg: 'right leg' }[a.part] || a.part;
  const partText = a.part && a.part !== 'body' && a.part !== 'torso' ? ' in the ' + partLabel : '';
  if (mine) {
    const gun = a.kind === 'pistol';
    const weaponName = goods[a.mode.weapon]?.name || a.mode.name;
    if (!hit.hit) {
      if (hit.fumble === 'drop') return 'You fumble and drop your ' + weaponName + '!';
      if (hit.fumble === 'jam') return 'Your ' + weaponName + ' jams and dumps the remaining rounds from the magazine!';
      if (hit.fumble === 'misfire') return 'Your ' + weaponName + ' misfires and you lose the rest of your turn.';
      if (hit.fumble === 'self') return 'You critically missed and hurt yourself for ' + hit.selfDamage + ' hit point' + (hit.selfDamage === 1 ? '' : 's') + '.';
      if (hit.fumble === 'turn') return 'You critically missed with ' + weaponName + ' and lost the rest of your turn.';
      if (hit.fumble === 'slip') return 'You critically missed with ' + weaponName + ' and stumbled (-2 AP).';
      return 'You missed ' + tgtName + ' with ' + (gun ? 'the ' : '') + weaponName + '.'+extra;
    }
    if (!hit.damage) return (gun ? 'You shoot ' : 'You hit ') + tgtName + partText + ' for no damage.'+extra;
    return (hit.critical ? (gun ? 'You critically shoot ' : 'You critically hit ') : (gun ? 'You shoot ' : 'You hit ')) + tgtName +
      partText + ' for ' + hit.damage + ' hit point' + (hit.damage === 1 ? '' : 's') + '.' +
      (hit.bypass ? (isNpc ? ' The strike bypassed their armor!' : ' The strike bypassed its armor!') : '') + (effect && injury[effect] ? injury[effect] : '') + extra;
  }
  const attName = a.attacker?.name || 'Radscorpion';
  if (a.kind === 'npcShoot') {
    const wName = goods[a.weapon]?.name || 'weapon';
    if (!hit.hit) {
      if (hit.fumble === 'drop') return attName + ' drops the ' + wName + '!';
      if (hit.fumble === 'jam') return attName + '’s ' + wName + ' jams!' + extra;
      return attName + ' misses you with the ' + wName + '.';
    }
    if (!hit.damage) return attName + ' shoots you with the ' + wName + ' for no damage.' + extra;
    return (hit.critical ? attName + ' critically shoots you' : attName + ' shoots you') +
      ' with the ' + wName + ' for ' + hit.damage + ' hit point' + (hit.damage === 1 ? '' : 's') + '.' + extra;
  }
  if (a.kind === 'npcPunch') {
    if(a.attacker?.isRat)return !hit.hit ? attName+' snaps at your boots and misses.' :
      hit.damage ? attName+' bites you for '+hit.damage+' HP.' : attName+' fails to bite through.';
    if (!hit.hit) {
      if (hit.fumble === 'slip') return attName + ' swings wildly and stumbles!' + extra;
      return attName + ' swings at you and misses.';
    }
    if (!hit.damage) return attName + ' punches you for no damage.' + extra;
    return (hit.critical ? attName + ' critically punches you' : attName + ' punches you') +
      ' for ' + hit.damage + ' hit point' + (hit.damage === 1 ? '' : 's') + '.' + extra;
  }
  const verb = a.kind === 'sting' ? 'stings' : 'claws';
  if (!hit.hit) return attName + ' misses.';
  if (!hit.damage) return attName + ' ' + verb + ' you for no damage.' + extra;
  return (hit.critical ? attName + ' critically ' + verb + ' you' : attName + ' ' + verb + ' you') +
    ' for ' + hit.damage + ' hit point' + (hit.damage === 1 ? '' : 's') + '.' + extra;
}

// === 7. Fallout 2 Yard Cursors (Red Hex / actarrow + 40x40 Icon / acrshair / wait2) & Action Drop-Down Bar ===
const ICONS16 = {
  look: '<svg viewBox="0 0 24 24"><circle cx="8" cy="14" r="4"/><circle cx="16" cy="14" r="4"/><path d="M5 11 7 6h3l1 5M19 11l-2-5h-3l-1 5M11 13h2"/></svg>',
  talk: '<svg viewBox="0 0 24 24"><path d="M4 6h16v10H9l-5 4V6Z"/><path d="M8 10h8M8 13h5"/></svg>',
  use: '<svg viewBox="0 0 24 24"><path d="M8 12V6a1.5 1.5 0 0 1 3 0v4m0-5a1.5 1.5 0 0 1 3 0v5m0-4a1.5 1.5 0 0 1 3 0v6c0 4-2.5 6-6 6H9c-2.5 0-4-1.8-4-4.5V10a1.5 1.5 0 0 1 3 0"/></svg>',
  attack: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="7"/><path d="M12 2v5m0 10v5M2 12h5m10 0h5"/></svg>',
  aim: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/></svg>',
  item: '<svg viewBox="0 0 24 24"><rect x="5" y="7" width="14" height="13" rx="2"/><path d="M9 7V5a3 3 0 0 1 6 0v2M5 12h14"/></svg>',
  skill: '<svg viewBox="0 0 24 24"><path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L4 17l3 3 5.3-5.3a4 4 0 0 0 5.4-5.4l-2.3 2.3-2.1-.6-.6-2.1 2-2.6Z"/></svg>',
  push: '<svg viewBox="0 0 24 24"><path d="M4 12h13M13 7l5 5-5 5"/></svg>',
  drop: '<svg viewBox="0 0 24 24"><path d="M12 4v11m0 0-4-4m4 4 4-4M5 19h14"/></svg>',
  unload: '<svg viewBox="0 0 24 24"><path d="M5 7h11v4H9v6H5z"/><path d="M16 12v7m0 0-3-3m3 3 3-3"/></svg>',
  rotate: '<svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 0 1 13.5-5.8L20 9M20 4v5h-5M20 12a8 8 0 0 1-13.5 5.8L4 15M4 20v-5h5"/></svg>',
  cancel: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="m6.5 6.5 11 11"/></svg>'
};
const FO2_ACT_ARROW_SVG16 = `<svg viewBox="0 0 29 23">
  <path d="M1 1 L22 9 L14.5 12.2 L27.2 20.5 L24.8 22.3 L12.2 14.1 L9 21 Z" fill="#a8281a" stroke="#160906" stroke-width="1.5" stroke-linejoin="round"/>
  <path d="M3.2 2.8 L18.5 8.8 L13.2 11.1 L9.4 17.4 Z" fill="#df5b3e" fill-opacity=".75" stroke="none"/>
  <path d="M15.2 12.8 L26.2 20.1 L24.5 21.5 L13.5 14.2 Z" fill="#6b140c" stroke="none"/>
</svg>`;
const FO2_NATIVE_ICONS16 = new Set(['look', 'talk', 'use', 'item', 'skill', 'push', 'drop', 'unload', 'rotate', 'cancel']);
window.FO2_ICONS16 = ICONS16;
window.FO2_ACT_ARROW_SVG16 = FO2_ACT_ARROW_SVG16;
window.FO2_NATIVE_ICONS16 = FO2_NATIVE_ICONS16;

function fo2CssCursorUri2274(entry, scale = 1.6, fallback = 'auto', extraSvg = '') {
  if (!entry?.src) return fallback;
  let dw = Math.max(1, Math.round(entry.w * scale));
  let dh = Math.max(1, Math.round(entry.h * scale));
  const maxDim = Math.max(dw, dh);
  if (maxDim > 64) {
    const k = 64 / maxDim;
    dw = Math.max(1, Math.round(dw * k));
    dh = Math.max(1, Math.round(dh * k));
  }
  const hx = Math.max(0, Math.min(dw - 1, Math.round((entry.hx || 0) * dw / entry.w)));
  const hy = Math.max(0, Math.min(dh - 1, Math.round((entry.hy || 0) * dh / entry.h)));
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${dw}' height='${dh}' viewBox='0 0 ${entry.w} ${entry.h}'>${extraSvg}<image width='${entry.w}' height='${entry.h}' style='image-rendering:pixelated' href='${entry.src}'/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${hx} ${hy}, ${fallback}`;
}

window.applyFO2Cursors2274 = function applyFO2Cursors2274() {
  const pack = window.SERVANTS_FO2_CURSORS;
  if (!pack?.cursors) return false;
  const st = document.documentElement.style;
  const c = pack.cursors;
  if (c.stdarrow) st.setProperty('--cur-arrow', fo2CssCursorUri2274(c.stdarrow, 1.8, 'auto'));
  if (c.hand) {
    const handCur = fo2CssCursorUri2274(c.hand, 1.55, 'auto');
    st.setProperty('--cur-hand', handCur);
    st.setProperty('--cur-grab', handCur);
  }
  if (c.actarrow) {
    st.setProperty('--cur-examine', fo2CssCursorUri2274(c.actarrow, 1.45, 'auto'));
    st.setProperty('--fo2-actarrow-img', `url("${c.actarrow.src}")`);
  }
  if (c.actarrom) st.setProperty('--fo2-actarrom-img', `url("${c.actarrom.src}")`);
  if (c.acrshair) st.setProperty('--fo2-acrshair-img', `url("${c.acrshair.src}")`);
  if (c.crossuse) {
    st.setProperty('--fo2-crossuse-img', `url("${c.crossuse.src}")`);
    st.setProperty('--cur-skill', fo2CssCursorUri2274(c.crossuse, 2, 'crosshair', `<rect width='1' height='1' fill='#ffdc39' fill-opacity='0'/>`));
  }
  if (c.bullseye) st.setProperty('--fo2-bullseye-img', `url("${c.bullseye.src}")`);
  if (c.suparrow) st.setProperty('--cur-up', fo2CssCursorUri2274(c.suparrow, 2, 'auto'));
  if (c.sdnarrow) st.setProperty('--cur-down', fo2CssCursorUri2274(c.sdnarrow, 2, 'auto'));
  if (c.watch) st.setProperty('--cur-wait', fo2CssCursorUri2274(c.watch, 2, 'wait'));
  if (c.wait2) st.setProperty('--fo2-wait2-strip', `url("${c.wait2.src}")`);
  for (const dir of ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw']) {
    if (c['pan_' + dir]) st.setProperty('--cur-pan-' + dir, fo2CssCursorUri2274(c['pan_' + dir], 1.5, 'auto'));
    if (c['pan_' + dir + '_x']) st.setProperty('--cur-pan-' + dir + '-x', fo2CssCursorUri2274(c['pan_' + dir + '_x'], 1.38, 'auto'));
  }
  const acts = pack.actions || {};
  for (const [k, pair] of Object.entries(acts)) {
    if (pair?.n) st.setProperty('--fo2-act-' + k + '-n', `url("${pair.n}")`);
    if (pair?.h_src) st.setProperty('--fo2-act-' + k + '-h', `url("${pair.h_src}")`);
  }
  document.documentElement.classList.add('fo2-cursors-native');
  return true;
};
if (window.SERVANTS_FO2_CURSORS) window.applyFO2Cursors2274();

const NAMES16 = {
  keeper: 'Ma Tibbett', pump: 'Main Pump', hatch: 'Station Doors',
  console: 'Dispatch Terminal', cache: 'Supply Drums', enemy: 'Radscorpion'
};

let cursorEl16 = null, yardMenuEl16 = null, waitCursorEl16 = null;
let yardMenuGeom16 = null;

function ensureYardUI16() {
  if (!cursorEl16) {
    cursorEl16 = document.createElement('div');
    cursorEl16.id = 'cursor16';
    cursorEl16.setAttribute('aria-hidden', 'true');
    cursorEl16.innerHTML = `<div class="arrow16">${FO2_ACT_ARROW_SVG16}</div><span class="act-tile16" data-act=""></span><span class="badge16"></span>`;
    field.append(cursorEl16);
  }
  if (!waitCursorEl16) {
    waitCursorEl16 = document.createElement('div');
    waitCursorEl16.id = 'waitCursor2274';
    waitCursorEl16.setAttribute('aria-hidden', 'true');
    waitCursorEl16.innerHTML = `<svg viewBox="0 0 24 30"><rect x="8.5" y="1" width="7" height="4.2" rx="1.2" fill="#8c6e34" stroke="#161006" stroke-width="1.6"/><circle cx="12" cy="17" r="9.8" fill="#7a6540" stroke="#161006" stroke-width="2"/><circle cx="12" cy="17" r="7" fill="#c4bba6" stroke="#3d311c" stroke-width="1.3"/><line class="watch-hand" x1="12" y1="17" x2="12" y2="11.4" stroke="#1c150c" stroke-width="1.9" stroke-linecap="round"/><circle cx="12" cy="17" r="1.4" fill="#1c150c"/></svg>`;
    field.append(waitCursorEl16);
  }
  if (!yardMenuEl16) {
    yardMenuEl16 = document.createElement('div');
    yardMenuEl16.id = 'yardMenu16';
    yardMenuEl16.hidden = true;
    yardMenuEl16.setAttribute('role', 'menu');
    yardMenuEl16.setAttribute('aria-label', 'Action menu');
    field.append(yardMenuEl16);
  }
  if (window.SERVANTS_FO2_CURSORS && !document.documentElement.classList.contains('fo2-cursors-native')) {
    window.applyFO2Cursors2274();
  }
}

function openItemHoldMenu2274(hostEl, clientX, clientY, acts) {
  if (!hostEl || !acts?.length) return null;
  hostEl.querySelector('.fo2-sub-popup')?.remove();
  const pop = document.createElement('div');
  pop.className = 'popup16 fo2-icon-menu fo2-sub-popup';
  const anchor = document.createElement('div');
  anchor.className = 'yard-anchor16';
  anchor.setAttribute('aria-hidden', 'true');
  anchor.innerHTML = FO2_ACT_ARROW_SVG16;
  pop.append(anchor);
  const close = () => {
    pop.remove();
    hostEl.classList.remove('hold-drag16');
    window.removeEventListener('pointermove', onMove, true);
    window.removeEventListener('pointerup', onUp, true);
  };
  const btns = acts.map((a, idx) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'menuitem');
    b.className = a.cls || '';
    const ik = a.icon || 'use';
    b.dataset.icon = ik;
    if (FO2_NATIVE_ICONS16.has(ik)) b.dataset.fo2Icon = ik;
    b.setAttribute('aria-label', a.label);
    b.title = a.label;
    b.innerHTML = (ICONS16[ik] || ICONS16.use) + '<span class="sr-only">' + a.label + '</span><em class="fo2-tip" aria-hidden="true">' + a.label + '</em>';
    b.onclick = e => { e.stopPropagation(); close(); a.fn(); };
    if (idx === 0) b.classList.add('hot16');
    pop.append(b);
    return b;
  });
  hostEl.append(pop);
  hostEl.classList.add('hold-drag16');
  const b = hostEl.getBoundingClientRect();
  const lx = clientX - b.left, ly = clientY - b.top;
  const colW = pop.offsetWidth || 40, colH = pop.offsetHeight || (acts.length * 40);
  const flipped = lx > b.width - (colW + 60);
  pop.classList.toggle('flipped', flipped);
  const left = Math.max(4, Math.min(b.width - colW - 4, flipped ? (lx - colW - 38) : (lx + 38)));
  const top = Math.max(6, Math.min(b.height - colH - 6, ly));
  pop.style.left = left + 'px';
  pop.style.top = top + 'px';
  anchor.style.top = Math.max(0, Math.min(Math.max(0, colH - 30), ly - top)) + 'px';
  const geom = {
    topY: b.top + top,
    rowH: colH / Math.max(1, acts.length),
    minX: Math.min(clientX, b.left + left) - 68,
    maxX: Math.max(clientX, b.left + left + colW) + 68
  };
  const pickBtn = (cx, cy) => {
    const direct = document.elementFromPoint(cx, cy)?.closest('.fo2-sub-popup button');
    if (direct) return direct;
    if (cx < geom.minX || cx > geom.maxX) return null;
    const idx = Math.max(0, Math.min(btns.length - 1, Math.floor((cy - geom.topY) / Math.max(16, geom.rowH))));
    return btns[idx] || null;
  };
  const onMove = e => {
    const hit = pickBtn(e.clientX, e.clientY);
    btns.forEach(btn => btn.classList.toggle('hot16', btn === hit));
  };
  const onUp = e => {
    const hit = pickBtn(e.clientX, e.clientY);
    close();
    if (hit) hit.click();
  };
  window.addEventListener('pointermove', onMove, true);
  window.addEventListener('pointerup', onUp, true);
  audio.play('tick');
  return close;
}
window.openItemHoldMenu2274 = openItemHoldMenu2274;

// Suppress native OS browser context menu across HUD, modals, and playfield (Fallout 2 captures all right-clicks).
window.addEventListener('contextmenu', e => {
  if (e.target && e.target.closest && e.target.closest('input,textarea,[contenteditable]')) return;
  e.preventDefault();
});

function closeYardMenu16() {
  if (!yardMenuEl16) return;
  yardMenuEl16.hidden = true;
  yardMenuEl16.classList.remove('flipped');
  yardMenuEl16.replaceChildren();
  yardMenuOpen16 = false;
  yardMenuGeom16 = null;
  field.classList.remove('yard-menu-open', 'hold-drag16', 'menu-hover');
}

function setYardMode16(mode, silent = false) {
  const canAttack = hasWeaponOrFist20();
  if (mode === 'attack' && !canAttack) mode = 'move';
  if(mode!=='move')clearFieldSkill();
  yardMode16 = mode;
  if (state.combat) state.combat.attackMode = (mode === 'attack');
  field.classList.toggle('hex-mode', mode === 'move');
  field.classList.toggle('cmd-mode', mode === 'command');
  field.classList.toggle('attack-mode', mode === 'attack' && canAttack && canManage());
  if (mode !== 'move') field.classList.remove('target-hover');
  if (!silent && typeof audio !== 'undefined') audio.play('tick');
  if (mode !== 'attack') previewAP16(0);
  if (ready && !modal.open && !gate18 && typeof renderScene16 === 'function') renderScene16(0);
}

function cycleYardMode16() {
  if (!ready || modal.open || gate18) return;
  startAudio();
  closeYardMenu16();
  const canAttack = hasWeaponOrFist20();
  if (inBattle()) {
    const order = canAttack ? ['attack', 'move', 'command'] : ['move', 'command'];
    const next = order[(order.indexOf(yardMode16) + 1) % order.length];
    setYardMode16(next);
  } else if (yardMode16 === 'attack') {
    setYardMode16('move');
  } else {
    setYardMode16(yardMode16 === 'move' ? 'command' : 'move');
  }
}

function rotatePlayerClockwise2274() {
  if (!ready || !player || player.moving || motion20 || gate18 || modal.open) return false;
  const ring = [[1, 1], [-1, 1], [-1, 0], [-1, -1], [1, -1], [1, 0]];
  const idx = ring.findIndex(([d, r]) => d === (player.dir || 1) && r === (player.row || 0));
  const [nd, nr] = ring[(idx + 1 + ring.length) % ring.length];
  player.dir = nd; player.row = nr;
  audio.play('tick');
  if (typeof renderScene16 === 'function') renderScene16(0);
  return true;
}
window.rotatePlayerClockwise2274 = rotatePlayerClockwise2274;

function examineTarget16(id) {
  if (id === 'player') {
    startAudio(); hint(''); audio.play('tick');
    const nm = state.profile?.name || 'Courier';
    const cond = examineCondition21(state.hp, state.maxHP);
    update('You see: ' + nm + '. ' + cond + ' [HP ' + state.hp + '/' + state.maxHP + ' · AC ' + (state.ac + (state.combat?.guard || 0)) + ']');
    return;
  }
  if(id==='zactor:yardDog')return yardDog.examine();
  startAudio(); hint(''); audio.play('tick');
  const aware = typeof hasPerk2274 === 'function' && hasPerk2274('awareness');
  if (id === 'enemy') {
    const f = state.combat.foe;
    const cond = examineCondition21(f.hp, Rules.foeHP);
    if (!f.hp) { update('You see: Dead adult radscorpion. ' + (f.loot.tail ? 'Its venom tail is intact.' : 'Its tail has been removed.')); return; }
    const inj = [f.tail && 'crippled tail', f.claws && 'crippled claws', f.slow && 'crippled legs', f.blind && 'blinded', f.prone && 'knocked down'].filter(Boolean);
    const awareTxt = aware ? ' [HP ' + f.hp + '/' + Rules.foeHP + ' · AC ' + (Rules.foe?.ac ?? 8) + ']' : '';
    update('You see: Adult Radscorpion. ' + cond + awareTxt + (inj.length ? ' Status: ' + inj.join(', ') + '.' : ''));
    return;
  }
  const ct = typeof resolveTargetById === 'function' ? resolveTargetById(id) : null;
  if(ct?.isWild){
    const awareTxt = aware && !ct.dead ? ' [HP ' + ct.hp + '/' + ct.maxHP + ' · AC ' + (ct.ac ?? 8) + ']' : '';
    return update(ct.name+'. '+(ct.dead?'Dead.':examineCondition21(ct.hp,ct.maxHP)+awareTxt));
  }
  if(ct?.isRat)return rats.examine(ct);
  if (ct && (ct.isNpc || allCompanions2274().includes(ct))) {
    const cond = examineCondition21(ct.hp, ct.maxHP).replace(/^It /, 'They ').replace(/^They is /, 'They are ');
    if (ct.dead) { update('You see: Dead ' + ct.name + '.'); return; }
    const baseDesc = id.startsWith('zactor:')
      ? (window.SERVANTS_ZONES?.[window.ACTIVE_ZONE_ID]?.zoneActors?.find(a => a.id === id.slice(7))?.examine || '')
      : id === 'walker21' ? (window.SERVANTS_NPCS?.walker?.examine || '') : (targets[id]?.examine || '');
    const stripped = baseDesc.replace(/\s*(He|She|They) (is|are) uninjured\.\s*$/i, '').trim();
    const inj = [ct.arms && 'crippled arm', ct.slow && 'crippled leg', ct.blind && 'blinded', ct.prone && 'knocked down', ct.ko > 0 && 'unconscious'].filter(Boolean);
    let gearTxt = '';
    if (aware) {
      const wObj = ct.weapon && goods[ct.weapon];
      const wCap = magazineCapacity18(wObj?.weapon);
      const wName = wObj ? (wObj.name + (wCap > 0 && ct.rounds != null ? ' (' + ct.rounds + '/' + wCap + ')' : '')) : 'Unarmed';
      const armName = ct.armor && goods[ct.armor] ? goods[ct.armor].name : (ct.skin && ['Combat','Metal','Leather','Jacket','T51b','Enclave'].includes(ct.skin) ? ct.skin + ' Armor' : 'No armor');
      gearTxt = ' [HP ' + ct.hp + '/' + ct.maxHP + ' · ' + wName + ' · ' + armName + ' · AC ' + (ct.ac ?? 8) + ']';
    } else if (ct.weapon && goods[ct.weapon]) {
      gearTxt = ' Armed with ' + goods[ct.weapon].name + '.';
    }
    update('You see: ' + ct.name + '. ' + (stripped ? stripped + ' ' : '') + cond + gearTxt + (inj.length ? ' Status: ' + inj.join(', ') + '.' : ''));
    return;
  }
  if (id.startsWith('__drop:')) {
    const dr = state.drops?.[Number(id.slice(7))];
    if (dr && goods[dr.id]) update('You see: ' + goods[dr.id].name + (dr.qty > 1 ? ' ×' + dr.qty : '') + ' lying in the dust.');
    return;
  }
  if (!targets[id]) return;
  const text = state.room ? targets[id].examine :
    id === 'cache'
      ? (!state.story?.lockerUnlocked
        ? (state.story?.jammed?.locker
          ? 'Connar’s steel locker is locked — a snapped pick wire jams the rusted brass padlock.'
          : 'Connar’s steel locker is locked with a scarred brass padlock.')
        : (state.searched && !Object.values(state.cacheBag || {}).some(v => v > 0)
          ? 'Connar’s steel locker stands unlocked and empty.'
          : 'Connar’s steel locker stands unlocked.'))
      : targets[id].examine;
  update('You see: ' + (NAMES16[id] || targets[id]?.name || id) + '. ' + text);
}

function targetSkillAction16(id) {
  if (id === 'keeper') return { label: 'Speech', fn: () => go('keeper') };
  if (id === 'enemy') return { label: 'Outdoorsman', fn: () => examineTarget16('enemy') };
  return null;
}

function openUseItemMenu2274(directTarget) {
  if (!canManage() || modal.open || !directTarget) return;
  if (inBattle()) {
    const cost = (typeof hasPerk2274 === 'function' && hasPerk2274('quickPockets')) ? 2 : 4;
    if ((state.combat?.ap || 0) < cost) { audio.play('denied'); return warn('Not enough Action Points.'); }
  }
  clearFieldSkill();
  startAudio(); audio.play('ui');
  inventory(null, { useOn: directTarget });
}
window.openUseItemMenu2274 = openUseItemMenu2274;

// CE actions.cc actionCheckPush / actionPush. The existing party order and
// the two apron routines own this action. A generic NPC has no push script.
// Recheck the binding, physical reach and turn when the player releases.
function pushHandler2274(t) {
  if (!t || t===player || !(t.hp>0) || t.dead || t.downed || t.ko || t.koUntil || t.loseTurn ||
      t.prone || t.stun || t.hostile || t.separated || t.withdrawn || t.hidden || t.kb || t.nextCell ||
      t.isWild || t.isRat || t.skin==='Radscorpion' || t.zoneId && t.zoneId!==ACTIVE_ZONE_ID ||
      !canManage() || !player.cell?.near?.includes(t.cell) || activeNearest(t.x,t.y)!==t.cell ||
      !isInMeleeReach(t) || window.traceChannel(player,t,'sight')) return null;

  if (!companionsPresentHere2274().includes(t)) {
    if (inBattle() || ACTIVE_ZONE_ID!=='processingGate' || state.room ||
        state.npcCombat?.[npcKey(ACTIVE_ZONE_ID,t.id)]!==t) return null;
    if (crew.some(w=>w.id===t.id)) return pushWorker16;
    if (t.id==='walker21' && !window.frontierExit?.held?.('kess') &&
        !allCompanions2274().some(cp=>cp.id==='kess')) return pushWalker21;
    return null;
  }
  if (followSteps.has(t)) return null;
  if (inBattle()) {
    const c=state.combat, id=combatId2274(t);
    if (!stableTurn2274() || !c.actorOrder?.includes(id)) return null;
    // All supported combat handlers belong to the player's party.
    const source=c.damageBy?.[id];
    if (c.damageBy?.['@player']===id || source==='@player' ||
        allCompanions2274().includes(combatActor2274(source))) return null;
    const left=c.remaining?.includes(id) ? (t.apMax??8)-(c.pushSpent?.[id]||0) :
      c.acted?.includes(id) ? t.guard||0 : 0;
    if (left<moveStepCost2274(t)) return null;
  }
  return stepCompanion2274;
}
function canPush2274(t) {
  return !!pushHandler2274(t);
}
function pushActor2274(target) {
  const handler=pushHandler2274(target);
  return !!handler && !modal.open && handler(target);
}
window.pushActor2274 = pushActor2274;

function clearPush2274(t,p) {
  return !window.isPointOnExit2274(p) && !window.traceChannel(t,p,'move') && freeGround(p,t);
}
function stepCompanion2274(target) {
  const here=target.cell, from=player.cell;
  const dir=toward(here.x-from.x,here.y-from.y);
  const occupied=window.SERVANTS_ZONES?.[ACTIVE_ZONE_ID]?.mapper?.stepOccupancy?.();
  // A closed edge can remove a neighbor. Index by facing, not array slot.
  const byDir=new Map(here.near.map(n=>[toward(n.x-here.x,n.y-here.y),n]));
  let dest;
  for (const offset of [0,1,5,2,4,3]) {
    const p=byDir.get((dir+offset)%6);
    if (p && p!==from && localRange(here,p)===1 && !occupied?.has(p) && clearPush2274(target,p)) {
      dest=p;
      break;
    }
  }
  if (!dest) {
    audio.play('denied');
    update((target.name || 'They') + ' has nowhere to step aside.');
    return false;
  }
  if (inBattle()) {
    // The moving critter pays. A later actor has no active AP counter
    // yet. For an earlier actor, guard holds their remaining movement AP.
    const c=state.combat, id=combatId2274(target), cost=moveStepCost2274(target);
    if (c.remaining.includes(id)) {
      c.pushSpent??={};
      c.pushSpent[id]=(c.pushSpent[id]||0)+cost;
    } else target.guard-=cost;
  }
  startAudio(); audio.play('tick');
  target.cell=dest;
  target.x=dest.x;
  target.y=dest.y;
  target.dir=toward(dest.x-here.x,dest.y-here.y);
  target.moved=true;
  syncCompanionMarker2274();
  renderScene16(0);
  const barks = ['Excuse me.', 'Stepping aside.', 'Easy there.', 'Right behind you.'];
  spawnFloat16(target, barks[Math.floor(Math.random() * barks.length)], 'bark');
  update((target.name || 'Someone') + ' steps aside.');
  return true;
}

// The legacy apron scripts use continuous positions on marked work lanes.
// Preserve their own sidestep and veto. Never fall through to a grid move.
function shiftPatrol2274(t,body,amount) {
  if (!body || body.lesson || t.x!==body.x || t.y!==body.feet) return false;
  const x=body.x+amount<=body.hi ? body.x+amount : body.x-amount;
  const dest={x,y:body.feet};
  if (x<body.lo || !clearPush2274(t,dest)) return false;
  t.cell=activeNearest(x,dest.y);
  body.x=t.x=x;
  return true;
}
function pushWorker16(target) {
  const t=crew.find(w=>w.id===target.id);
  if (!shiftPatrol2274(target,t,28)) return false;
  startAudio(); audio.play('tick');
  t.wait = 2.4;
  placeWorker(t);
  const barks = {
    cook: 'Watch the petitions!',
    fitter: 'Easy there, Thirteen.',
    clerk: 'Mind your distance, servant!'
  };
  spawnFloat16(t, barks[t.id] || 'Excuse me!', 'bark');
  update(t.name + ' steps aside.');
  return true;
}

function lookAtSurface(item,title){
  if(!item.detail)return update(item.examine||('You see '+(title||item.name)+'.'));
  if(item.el?.hidden||!item.el?.isConnected||item.zoneId!==ACTIVE_ZONE_ID||inBattle())return;
  const line=window.readDistrictDetail(item.detail);
  if(line)update(line);
}
function openYardMenu16(id, clientX, clientY, propMeta = null, fromHold = false) {
  ensureYardUI16();
  const isSelf = id === 'player';
  const ct = isSelf ? null : (typeof resolveTargetById === 'function' ? resolveTargetById(id) : null);
  const isZoneNpc = id.startsWith('zactor:');
  const isZoneProp = id.startsWith('zprop:');
  const cleanPropId = isZoneProp ? id.slice(6) : id;
  const isNPC = isZoneNpc || ['keeper', 'cook', 'fitter', 'clerk', 'walker21'].includes(id);
  const isEnemy = id === 'enemy';
  const isCompTarget = !!ct && allCompanions2274().includes(ct);
  if ((isZoneNpc || id.startsWith('companion:')) && !ct) return;
  const title = isSelf ? (state.profile?.name || 'You')
    : (propMeta?.name || ct?.name || (id === 'walker21' ? 'Roxy' : id.startsWith('__drop:') ? (goods[state.drops?.[Number(id.slice(7))]?.id]?.name || 'Dropped item') : (NAMES16[id] || targets[id]?.name || targets[id]?.label || cleanPropId)));
  const acts = [];
  const tMeta = isSelf
    ? { id: 'player', label: title, kind: 'player', actor: player }
    : { id: isCompTarget ? 'companion' : isZoneProp ? cleanPropId : id, label: title, kind: isNPC || isCompTarget ? 'actor' : isEnemy ? 'enemy' : 'prop', actor: ct, prop: propMeta };
  const addLook = () => {
    if (isZoneProp && propMeta) acts.push({ icon: 'look', label: 'Look', fn: () => { audio.play('tick'); lookAtSurface(propMeta, title); } });
    else acts.push({ icon: 'look', label: 'Look', fn: () => examineTarget16(id) });
  };
  const addPushIfValid = () => {
    if ((isCompTarget || isNPC) && canPush2274(ct)) {
      const here = ct.cell;
      acts.push({ icon: 'push', label: 'Push', fn: () => ct.cell === here && pushActor2274(ct) });
    }
  };
  const addBagAndSkill = () => {
    if (id.startsWith('__drop:')) return;
    acts.push({ icon: 'item', label: 'Use Item…', fn: () => openUseItemMenu2274(tMeta) });
    acts.push({ icon: 'skill', label: 'Skilldex…', fn: () => skill16(tMeta) });
  };

  // Authentic Fallout 2 (game_mouse.cc:1079-1135): index 0 is ALWAYS the primary quick-click action!
  // Order: [Primary (Talk / Use / Rotate)] -> [Push (if eligible)] -> [Look] -> [Use Item] -> [Use Skill] -> [Cancel]
  if (isSelf) {
    acts.push({ icon: 'rotate', label: 'Rotate', fn: () => rotatePlayerClockwise2274() });
    addLook();
    addBagAndSkill();
  } else if (isZoneProp && propMeta) {
    if (!propMeta.look && (!inBattle() || window.COMBAT_LOOT_PROPS_2274?.has(cleanPropId))) {
      acts.push({ icon: 'use', label: 'Use', fn: () => { if (typeof window.triggerZonePropClick === 'function') window.triggerZonePropClick(cleanPropId); else window.runZoneAction?.(propMeta.zoneId, cleanPropId, propMeta); } });
    }
    addLook();
    addBagAndSkill();
  } else if (isEnemy) {
    if (state.combat.foe.hp <= 0) acts.push({ icon: 'use', label: 'Loot', fn: () => go('enemy') });
    addLook();
    addBagAndSkill();
  } else if (isCompTarget) {
    if (ct.dead) {
      acts.push({ icon: 'use', label: 'Loot', fn: () => lootCompanion2274(ct) });
      addLook();
    } else if (!inBattle() && !ct.hostile && companionsPresentHere2274().includes(ct)) {
      acts.push({ icon: 'talk', label: 'Combat Control', fn: () => window.approachCompanion2274 ? window.approachCompanion2274(ct, () => openCompanionControl2274(hide, ct)) : openCompanionControl2274(hide, ct) });
      addPushIfValid();
      addLook();
      acts.push({ icon: 'use', label: 'Trade Gear', fn: () => window.approachCompanion2274 ? window.approachCompanion2274(ct, () => openAllyTrade2274(hide, ct)) : openAllyTrade2274(hide, ct) });
    } else {
      addPushIfValid();
      addLook();
    }
    addBagAndSkill();
  } else if (isNPC && ct) {
    if ((ct.isDog || ct.isRat || ct.isWild) && ct.dead) {
      addLook();
      addBagAndSkill();
    } else if (ct.dead) {
      acts.push({ icon: 'use', label: 'Loot', fn: () => go(id) });
      const stacked = Object.values(state.npcCombat || {}).filter(o =>
        o !== ct && o.dead && !o.isDog && !o.isRat && !o.isWild && o.zoneId === window.ACTIVE_ZONE_ID &&
        Math.hypot(o.x - ct.x, o.y - ct.y) <= 110
      ).slice(0, 3);
      for (const o of stacked) {
        const oid = o.zoneId === 'processingGate' && ['keeper', 'cook', 'fitter', 'clerk', 'walker21'].includes(o.id) ? o.id : ('zactor:' + o.id);
        acts.push({ icon: 'use', label: 'Loot ' + o.name, fn: () => go(oid) });
      }
      addLook();
      addBagAndSkill();
    } else {
      if (!ct.isWild && !ct.isRat && !inBattle() && !ct.hostile) {
        acts.push({ icon: ct.isDog ? 'use' : 'talk', label: ct.isDog ? 'Approach' : 'Talk', fn: () => go(id) });
      }
      addPushIfValid();
      addLook();
      addBagAndSkill();
    }
  } else {
    acts.push({ icon: 'use', label: id === 'dose' ? 'Check' : id.startsWith('__drop:') ? 'Pick up' : (id === 'hatch' || id === 'cache') ? 'Open' : 'Use', fn: () => go(id) });
    addLook();
    addBagAndSkill();
  }
  acts.push({ icon: 'cancel', label: 'Cancel', cls: 'cancel16', fn: () => {} });

  yardMenuEl16.replaceChildren();
  yardMenuEl16.setAttribute('aria-label', title + ' actions');
  const anchor = document.createElement('div');
  anchor.className = 'yard-anchor16';
  anchor.setAttribute('aria-hidden', 'true');
  anchor.innerHTML = FO2_ACT_ARROW_SVG16;
  yardMenuEl16.append(anchor);

  acts.forEach((a, idx) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'menuitem');
    b.className = a.cls || '';
    b.dataset.icon = a.icon;
    if (FO2_NATIVE_ICONS16.has(a.icon)) b.dataset.fo2Icon = a.icon;
    b.setAttribute('aria-label', a.label);
    b.title = a.label;
    b.innerHTML = (ICONS16[a.icon] || ICONS16.use) + '<span class="sr-only">' + a.label + '</span><em class="fo2-tip" aria-hidden="true">' + a.label + '</em>';
    b.onclick = e => { e.stopPropagation(); closeYardMenu16(); a.fn(); };
    if (fromHold && idx === 0) b.classList.add('hot16');
    yardMenuEl16.append(b);
  });

  yardMenuEl16.hidden = false;
  yardMenuOpen16 = true;
  field.classList.add('yard-menu-open');
  field.classList.toggle('hold-drag16', !!fromHold);

  const rect = field.getBoundingClientRect();
  const lx = clientX - rect.left, ly = clientY - rect.top;
  const colW = yardMenuEl16.offsetWidth || 40;
  const colH = yardMenuEl16.offsetHeight || (acts.length * 40);
  const flipped = lx > rect.width - (colW + 64);
  yardMenuEl16.classList.toggle('flipped', flipped);
  const rawLeft = flipped ? (lx - colW - 38) : (lx + 38);
  const mx = Math.max(6, Math.min(rect.width - colW - 6, rawLeft));
  const my = Math.max(6, Math.min(rect.height - colH - 6, ly));
  yardMenuEl16.style.left = mx + 'px';
  yardMenuEl16.style.top = my + 'px';
  // Keep the frozen spear-arrow anchor tip locked onto the clicked point's Y offset
  const anchorY = Math.max(0, Math.min(Math.max(0, colH - 32), ly - my));
  anchor.style.top = anchorY + 'px';
  yardMenuGeom16 = {
    rect,
    anchorClientX: clientX,
    anchorClientY: clientY,
    topClientY: rect.top + my,
    leftClientX: rect.left + mx,
    colW,
    colH,
    rowH: colH / Math.max(1, acts.length),
    flipped
  };
  audio.play('tick');
}

function resolveHoldMenuButton16(clientX, clientY) {
  if (!yardMenuOpen16 || !yardMenuEl16) return null;
  const direct = document.elementFromPoint(clientX, clientY)?.closest('#yardMenu16 button');
  if (direct) return direct;
  const btns = [...yardMenuEl16.querySelectorAll('button')];
  if (!btns.length || !yardMenuGeom16) return null;
  // Authentic Fallout 2 vertical hold-drag tracking: moving straight up/down near the frozen arrow or stack steps tile-by-tile
  const g = yardMenuGeom16;
  const minX = Math.min(g.anchorClientX, g.leftClientX) - 70;
  const maxX = Math.max(g.anchorClientX, g.leftClientX + g.colW) + 70;
  if (clientX < minX || clientX > maxX) return null;
  const idx = Math.max(0, Math.min(btns.length - 1, Math.floor((clientY - g.topClientY) / Math.max(16, g.rowH))));
  return btns[idx] || null;
}

function highlightHoldMenu16(clientX, clientY) {
  const btn = resolveHoldMenuButton16(clientX, clientY);
  if (!yardMenuEl16) return null;
  for (const b of yardMenuEl16.querySelectorAll('button')) b.classList.toggle('hot16', b === btn);
  if (btn && !modal.open) {
    const line = $('#hint');
    if (line) {
      line.textContent = btn.getAttribute('aria-label') || '';
      line.hidden = false;
      const old = $('#oldline'); if (old) old.hidden = true;
    }
  }
  return btn;
}

function defaultTargetIcon16(resolvedId, tgt, zoneHover) {
  if (yardMode16 !== 'command') return '';
  if (resolvedId === 'player') return 'rotate';
  if (resolvedId) {
    if (tgt) {
      if (tgt.isRat || tgt.isWild || tgt.isFoe) return (tgt.hp <= 0 || tgt.dead) ? (tgt.isFoe ? 'use' : 'look') : 'look';
      if (tgt.isDog) return tgt.dead ? 'look' : 'use';
      if (tgt.hp <= 0 || tgt.dead) return 'use';
      if (tgt.hostile || inBattle()) return 'look';
      return 'talk';
    }
    return 'use';
  }
  if (zoneHover) {
    const up = String(zoneHover).toUpperCase();
    if (up === 'LOOK' || up === 'EXAMINE' || up === 'ATTACK') return 'look';
    if (up === 'TALK') return inBattle() ? 'look' : 'talk';
    if (up === 'PUSH') return 'push';
    return 'use';
  }
  return '';
}

function reticleTone2274(tgt, hoverCompanion = false) {
  if (hoverCompanion && state?.companion && !state.companion.dead && state.companion.hp > 0) {
    return state.companion.hostile ? 'hostile' : 'ally';
  }
  if (!tgt || tgt.dead || !(tgt.hp > 0)) return 'hostile';
  if (tgt.hostile || tgt.isFoe) return 'hostile';
  const act = state?.combat?.action;
  const helping = act?.attacker === tgt && (act.kind === 'ratStep' || act.kind === 'ratStrike');
  if (tgt === state?.companion || tgt.isAlly || (tgt.id === 'bexCistern' && !!state?.story?.bexCisternAlly) || helping) return 'ally';
  return 'neutral';
}
window.reticleTone2274 = reticleTone2274;

function updateCursorVisual16(e, hit) {
  ensureYardUI16();
  const rect = field.getBoundingClientRect();
  const lx = e.clientX - rect.left, ly = e.clientY - rect.top;
  const flipped = lx > rect.width - 104;
  reticle.style.transform = 'translate3d(' + (lx - 21) + 'px,' + (ly - 21) + 'px,0)';
  cursorEl16.classList.toggle('flipped', flipped);
  cursorEl16.style.transform = 'translate3d(' + (flipped ? (lx - 40) : lx) + 'px,' + ly + 'px,0)';
  if (waitCursorEl16) waitCursorEl16.style.transform = 'translate3d(' + (lx - 12) + 'px,' + (ly - 16) + 'px,0)';
  worldMouse16 = { x: (lx - offsetX) / sceneScale, y: (ly - offsetY) / sceneScale };
  field.classList.add('pointing');

  const badge = cursorEl16.querySelector('.badge16');
  const tile = cursorEl16.querySelector('.act-tile16');
  const zoneHover = window._hoverZoneBadge || '';
  const resolvedId = hit.id || (tracked && tracked.startsWith('zactor:') ? tracked : '');
  const tgt = resolvedId && typeof resolveTargetById === 'function' ? resolveTargetById(resolvedId) : null;
  const cpHere = typeof companionPresentHere === 'function' ? companionPresentHere() : null;
  const hoverCompanion = !!(cpHere && (
    e.target?.closest?.('[data-companion-mark="1"]') ||
    (Math.abs(worldMouse16.x - cpHere.x) <= 44 && worldMouse16.y <= cpHere.y + 14 && worldMouse16.y >= cpHere.y - armorSize * 0.95)
  ));
  const skillAct = selectedSkill();
  const itemAct = window.selectedFieldItem2274?.();
  const skillTargetOn = !!(skillAct || itemAct);
  reticle.dataset.tone = skillTargetOn ? 'neutral' : reticleTone2274(tgt, hoverCompanion);
  field.classList.remove('target-hover');
  let actIcon = '';
  if (yardMode16 === 'command') {
    if (resolvedId === 'player') {
      badge.textContent = 'ROTATE';
    } else if (resolvedId) {
      if (tgt) {
        badge.textContent = (tgt.isRat || tgt.isWild || tgt.isFoe)
          ? ((tgt.hp <= 0 || tgt.dead) && tgt.isFoe ? 'LOOT' : 'LOOK')
          : tgt.isDog ? 'LOOK'
          : (tgt.hp <= 0 || tgt.dead) ? 'LOOT'
          : (tgt.hostile || inBattle()) ? 'EXAMINE' : 'TALK';
      } else {
        badge.textContent = resolvedId === 'dose' ? 'CHECK' : resolvedId.startsWith('__drop:') ? 'PICK UP' : 'USE';
      }
    } else badge.textContent = zoneHover;
    actIcon = defaultTargetIcon16(resolvedId, tgt, zoneHover);
  } else {
    badge.textContent = '';
  }

  if (tile) {
    if (actIcon && !skillTargetOn) {
      if (tile.dataset.act !== actIcon) {
        tile.dataset.act = actIcon;
        if (FO2_NATIVE_ICONS16.has(actIcon)) tile.dataset.fo2Icon = actIcon;
        else delete tile.dataset.fo2Icon;
        tile.innerHTML = ICONS16[actIcon] || '';
      }
    } else if (tile.dataset.act) {
      tile.dataset.act = '';
      delete tile.dataset.fo2Icon;
      tile.innerHTML = '';
    }
  }

  if (skillAct) badge.textContent = skillAct.replace('firstAid', 'First Aid').toUpperCase();
  else if (itemAct) badge.textContent = 'USE ' + (goods[itemAct]?.name || itemAct).toUpperCase();
  const out = reticle.lastElementChild;
  const canPreviewAttack = (field.classList.contains('attack-mode') || yardMode16 === 'attack') && canManage() && !modal.open;
  if (skillTargetOn) {
    previewAP16(0);
    out.dataset.blocked = '0';
    out.textContent = skillAct ? skillAct.replace('firstAid', 'First Aid').toUpperCase() : ('USE ' + (goods[itemAct]?.name || itemAct).toUpperCase());
  } else if (canPreviewAttack && tgt && tgt.hp > 0 && !tgt.dead) {
    const c = state.combat, m = currentMode(handAction(state), tgt);
    const bodyPart = tgt.isNpc&&!tgt.isDog&&!tgt.isRat&&!tgt.isWild&&tgt.skin!=='Radscorpion' ? 'torso' : 'body';
    if (armed18()) {
      if (m.reload) {
        const ok = !inBattle() || m.ap <= c.ap;
        if (inBattle()) previewAP16(m.ap);
        out.dataset.blocked = ok ? '0' : '1';
        out.textContent = ok ? 'RLD' : 'X';
      } else {
        const approach = typeof weaponApproachPath2274 === 'function' ? weaponApproachPath2274(m, tgt) : (m.range <= m.maxRange ? [] : null);
        const moveAP = approach ? attackMoveAP2274(approach.length) : 99;
        const total = moveAP + m.ap;
        const shotOrigin = approach && approach.length ? approach[approach.length - 1] : player;
        const pct = aimChance(bodyPart, tgt, shotOrigin);
        const loaded = !magazineCapacity18(goods[m.weapon].weapon) || m.shots > 0 && weaponState().rounds >= m.shots;
        const ok = approach !== null && (!inBattle() || total <= c.ap) && loaded && !armLocked(m.weapon) &&
          !window.traceChannel?.(shotOrigin, tgt, m.thrust ? 'interact' : 'shot');
        if (inBattle()) previewAP16(approach !== null ? total : 99);
        out.dataset.blocked = ok ? '0' : '1';
        out.textContent = ok ? (m.aimed ? 'AIM ' : '') + pct + '%' : 'X';
      }
    } else {
      const path = meleePathToTarget(tgt);
      const total = (path ? attackMoveAP2274(path.length) : 99) + m.ap;
      const ok = !!path && (!inBattle() || total <= c.ap);
      if (inBattle()) previewAP16(path ? total : 99);
      out.dataset.blocked = ok ? '0' : '1';
      out.textContent = ok ? (m.aimed ? 'AIM ' : '') + aimChance(bodyPart, tgt) + '%' : 'X';
    }
  } else if (inBattle() && state.combat.turn === 'player' && !state.combat.action && !player.moving && yardMode16 === 'move' && hit.cell && !resolvedId) {
    const path = accessiblePath(player.cell, hit.cell);
    const stepCost = moveStepCost2274();
    const rawAP = path.length ? Math.max(0, path.length * stepCost - (state.combat.freeMoveAP || 0)) : 99;
    previewAP16(rawAP);
    out.dataset.blocked = '0';
    out.textContent = '';
  } else {
    previewAP16(0);
    out.dataset.blocked = '0';
    out.textContent = '';
  }
}

// Medical and mechanical skill histories are independent. A slot opens
// when the oldest use is more than 24 *completed* hours old.
function migrateTreatments2274(s=state){
  if(s.treatmentHistory)return;
  // Legacy shift counters have no timestamps. Keep the spent applications
  // and start their recovery at the saved clock. A pristine sheet gets 3/3.
  const stamp=gameTicks2274(s);
  s.treatmentHistory={};
  for(const [id,prior] of [['doctor',2],['firstAid',3]]){
    const spent=Math.max(0,Math.min(prior,prior-(s[id+'Uses']??prior)));
    if(spent)s.treatmentHistory[id]=Array(spent).fill(stamp);
  }
}
function treatmentSlots2274(id,s=state){
  migrateTreatments2274(s);
  const now=gameTicks2274(s),history=s.treatmentHistory?.[id]||[];
  return Math.max(0,3-history.filter(t=>now-t<25*36000).length);
}
function refreshTreatments2274(s=state){
  for(const id of ['firstAid','doctor'])s[id+'Uses']=treatmentSlots2274(id,s);
}
function recordTreatment2274(id,s=state){
  if(!treatmentSlots2274(id,s))return false;
  const used=(s.treatmentHistory??={})[id]??=[];
  used.push(gameTicks2274(s));
  if(used.length>3)used.shift();
  refreshTreatments2274(s);
  return true;
}
function patientDamage2274(t){
  const flags=crippledMap2274(t);
  if(t===state&&state.playerBlind||t.blind)flags.eye=true;
  return ['eye','leftArm','rightArm','rightLeg','leftLeg'].filter(k=>flags[k]);
}
function mendPatient2274(t,key){
  clearCrippled2274(key,t);
  if(key==='eye'){
    if(t===state)state.playerBlind=false;
    else t.blind=false;
  }
  if(t!==state){
    if(key.endsWith('Arm'))t.arms=!!crippledArmCount2274(t);
    if(key.endsWith('Leg'))t.slow=!!crippledLegCount2274(t);
  }
}
function repairPatient2274(t,tool,rng=Math.random){
  if(!isMechanicalTarget2274(t)||inBattle()||t.dead||t.hp<=0||t.hostile||!withinReach(t)||
    t.zoneId&&t.zoneId!==window.ACTIVE_ZONE_ID)return warn('No repairable machine in reach.');
  const flags=patientDamage2274(t);
  if(!flags.length&&!(t.hp<t.maxHP))return warn('Nothing to repair.');
  if(!treatmentSlots2274('repair'))return warn('Rest before attempting another field repair.');
  let fixed=0,hp=0;
  const roll=()=>skillRoll16('repair',0,rng,t,{tool}).ok;
  for(const key of flags)if(roll()){
    mendPatient2274(t,key);
    fixed++;recordTreatment2274('repair');
  }
  if(roll()&&t.hp<t.maxHP){
    hp=Math.min(t.maxHP-t.hp,3+die16(7,rng));
    t.hp+=hp;
    if(!fixed)recordTreatment2274('repair');
  }
  update('Repair · '+fixed+' parts restored, +'+hp+' HP.');
  advanceClock21(30*(1+flags.length));
  return {fixed,hp};
}

// === 8. Real Skilldex Skill Actions ===
function patient2274(target,id){
  if(target==='auto'){
    if(state.hp<state.maxHP||id==='doctor'&&patientDamage2274(state).length)return state;
    return companionsPresentHere2274().find(t=>t.downed||t.hp<t.maxHP||id==='doctor'&&patientDamage2274(t).length)||state;
  }
  if(target==='self'||target===player||target===state)return state;
  if(target==='companion')return companionPresentHere();
  return target;
}
function patientAllowed2274(t){
  if(!t||t.dead||t.hostile||t.hp<=0&&!t.downed||t.isRat||t.isWild||t.skin==='Radscorpion'||isMechanicalTarget2274(t))return false;
  if(t===state)return state.hp>0;
  if(t.zoneId&&t.zoneId!==window.ACTIVE_ZONE_ID)return false;
  if(allCompanions2274().includes(t))return companionsPresentHere2274().includes(t);
  return !!(t.isNpc&&t.key&&state.npcCombat?.[t.key]===t);
}
function patientItem2274(id,t,slot=null){
  const item=goods[id];
  if(!item?.heal||!patientAllowed2274(t)||t!==state&&!withinReach(t))return warn('No suitable patient in reach.');
  if(t.hp>=t.maxHP&&id!=='super')return warn('Already at full health.');
  const use=slot!=null&&state.hands[slot]===id?slot:loose16(state,id)>0?null:state.hands.indexOf(id);
  if(use===-1||!takeCopies2274(state,id,1,use))return warn('No supplies left.');
  const hp=medicalGain2274(item,t);
  t.hp+=hp;
  if(t.downed&&t.hp>0)t.downed=false;
  if(id==='super')queueSuperStimpak2274(t);
  if(item.dose)takeDose2274(id,t);
  if(t.isNpc&&hp>0&&typeof modNpcReaction2274==='function')modNpcReaction2274(t,20);
  audio.play('stimpak');renderVitals();renderSlot();
  spawnFloat16(t===state?player:t,hp?'+'+hp+' HP':'INJECTED','heal');
  update(item.name+' · '+(t===state?'You':t.name)+' +'+hp+' HP.');
  return true;
}
function treatmentGain2274(id,rank,rng){
  const aid=id==='firstAid',min=(aid?1:4)+4*rank,max=(aid?5:10)+10*rank;
  return min+die16(max-min+1,rng)-1;
}
function treatPatient2274(id,target,kit=null,rng=Math.random){
  if(inBattle())return warn('Field treatment is unavailable during combat.');
  if(!canManage())return;
  const t=patient2274(target,id),doctor=id==='doctor',name=doctor?'Doctor':'First Aid';
  if(!patientAllowed2274(t))return warn(isMechanicalTarget2274(t)?'This patient needs Repair.':'No living patient in reach.');
  if(t!==state&&!withinReach(t)){
    const party=allCompanions2274().includes(t);
    hide();
    if(kit)return approachItem2274(kit,party?'companion':t.id,{actor:t});
    return approachSkill(id,party?'companion':t.id,{actor:t});
  }
  if(kit&&(!(state.bag?.[kit]>0)||goods[kit]?.treatment!==id))return warn('Check your medical supplies.');
  refreshTreatments2274();
  if(!treatmentSlots2274(id))return warn(name+' exhausted. Try again after the oldest use reaches 25 hours.');
  const injuries=doctor?patientDamage2274(t):[];
  const minutes=doctor?60*(1+injuries.length):30;
  const point=t===state?player:t;
  const result={id,patient:t===state?'@player':t.id,minutes,healed:0,repaired:[],rolls:[],xp:0,spent:false};
  const bonus=kit?goods[kit].skillBonus:0;
  const dice=k=>typeof combatDice2274==='function'?combatDice2274('treatment/'+k,rng):rng;
  const roll=part=>{
    // skill.cc passes Critical Chance + kit to skillRoll for First Aid
    // and individual limbs. Doctor's final HP roll uses the practitioner's
    // own skill value, with the modifier on the critical roll.
    const r=doctor&&part==='hp'?
      percentRoll2274(skillVal16(id),skillCritical2274()+bonus,rng,state,'skill/doctorHP'):
      skillRoll16(id,skillCritical2274()+bonus,rng,point,{tool:0});
    result.rolls.push({part,...r});
    return r.ok;
  };
  hide();
  for(const part of injuries){
    if(!roll(part))continue;
    mendPatient2274(t,part);
    result.repaired.push(part);
    recordTreatment2274(id);
    result.xp+=50;
  }
  if(t.hp<t.maxHP&&roll('hp')){
    const rank=typeof perkRank2274==='function'?perkRank2274('healer'):0;
    result.healed=Math.min(t.maxHP-t.hp,treatmentGain2274(id,rank,dice('hp')));
    t.hp+=result.healed;
    if(t.downed&&t.hp>0)t.downed=false;
    if(!result.repaired.length)recordTreatment2274(id);
    result.xp+=doctor?50:25;
  }
  if(kit&&result.rolls.length&&die16(10,dice('supplies'))===1){
    result.spent=!!takeCopies2274(state,kit,1,loose16(state,kit)>0?null:state.hands.indexOf(kit));
    if(result.spent)update(goods[kit].name+' supplies ran out.');
  }
  const patient=t===state?'You':t.name;
  const sites={eye:'eyes',leftArm:'left arm',rightArm:'right arm',rightLeg:'right leg',leftLeg:'left leg'};
  const parts=result.repaired.map(k=>sites[k]).join(', ');
  if(result.xp){
    awardXP21(result.xp,name);
    spawnFloat16(point,result.healed?'+'+result.healed+' HP':'MENDED','heal');
  }
  audio.play(result.xp?'skillOk':'denied');
  const text=result.rolls.length?('+'+result.healed+' HP'+(parts?' · treated '+parts:'')+
    (injuries.length>result.repaired.length?' · '+(injuries.length-result.repaired.length)+(injuries.length-result.repaired.length===1?' injury remains':' injuries remain'):'')):'No wounds need treatment.';
  const start=gameTicks2274();
  if(typeof window.workDistrictMinutes==='function'&&!window.mapperSession)window.workDistrictMinutes(minutes,false,{treatment:true});
  else advanceClock21(minutes,{treatment:true});
  result.elapsed=gameTicks2274()-start;
  result.interrupted=result.elapsed<600*minutes||state.hp<=0;
  if(state.hp>0){
    update(name+' · '+patient+' · '+text+' · '+Math.floor(result.elapsed/600)+' min'+(result.interrupted?' (interrupted)':'')+'.');
    renderVitals();renderSlot();renderStatus16();
  }
  return result;
}
function useFirstAid16(target='auto',kit=null,rng=Math.random){return treatPatient2274('firstAid',target,kit,rng);}
function useDoctor16(target='auto',kit=null,rng=Math.random){return treatPatient2274('doctor',target,kit,rng);}

function useRepairOnPump16() {
  if (!state.key && !state.picked) { hide(); return warn('The wheel is locked. Get the key or pick the lock first.'); }
  if (!state.primed) {
    const r = skillRoll16('repair');
    hide();
    if (r.ok) {
      state.primed = true;
      audio.play('skillOk'); audio.play('pump');
      spawnFloat16(player, 'REPAIRED', 'heal');
      update('Repair (' + r.val + '%): You bleed the steam gland and prime the main pump safely.');
      awardXP21(50, 'priming the main pump');
    } else {
      const burn = Math.min(state.hp - 1, 4);
      state.hp -= burn;
      audio.play('denied');
      spawnFloat16(player, '−' + burn + ' HP', 'fumble');
      update('Repair (' + r.val + '%): Steam bursts past the packing (-' + burn + ' HP). Try again or use a wrench.');
    }
    return;
  }
  if (!state.reserve && state.tag) {
    const r = skillRoll16('repair');
    hide();
    if (r.ok) {
      state.bars = 6; state.reserve = true;
      audio.play('skillOk'); audio.play('power');
      spawnFloat16(player, '6 BAR SET', 'heal');
      update('Repair (' + r.val + '%): You balance the 2 and 4 bar valves. Both tanks ready.');
      awardXP21(50, 'balancing the reserve tank');
    } else {
      audio.play('denied');
      update('Repair (' + r.val + '%): The regulator sticks. Set 2 + 4 bar manually.');
    }
    return;
  }
  hide();
  go('pump');
}

function useScienceOnConsole16() {
  const r = skillRoll16('science');
  hide();
  if (!state.tag) {
    if (r.ok) {
      state.tag = true;
      state.bag.tag = state.bag.tag || 1;
      audio.play('skillOk');
      spawnFloat16(player, '6 BAR LOG', 'heal');
      update('Science (' + r.val + '%): You extract the rain-tank telemetry — regulator setpoint is 6 bar (2 + 4).');
      awardXP21(25);
    } else {
      audio.play('denied');
      update('Science (' + r.val + '%): Encrypted maintenance partition. Check the screen inside the pump house.');
    }
  } else {
    audio.play('ui');
    update('Science (' + r.val + '%): Diagnostics nominal. Main line pressure holds steady.');
  }
}

function useLockpick16(where = 'hatch') {
  if (state.key || state.picked) { hide(); return go(where); }
  const r = skillRoll16('lockpick');
  hide();
  if (r.ok) {
    state.picked = true;
    state.key = true;
    audio.play('unlock');
    spawnFloat16(player, 'UNLOCKED', 'heal');
    update('Lockpick (' + r.val + '%): The brass tumblers click open without Ma Tibbett’s key.');
    awardXP21(25, 'picking the brass lock');
  } else {
    audio.play('locked');
    update('Lockpick (' + r.val + '%): The tension wrench slips. Try again or ask Ma Tibbett.');
  }
}

function useSpeechKeeper16() {
  const r = skillRoll16('speech');
  state.persuaded = true;
  if (r.ok) {
    state.bag.shot = (state.bag.shot || 0) + 1;
    audio.play('skillOk');
    spawnFloat16(npc, '+1 STIMPAK', 'heal');
    keeper('Fair enough, courier. Take my spare Stimpak—if that scorpion clips you or you’re crawling into the rain house, you’ll need it.', [
      ...(!state.key ? [['Hand me the key.', takeKey, 'gold']] : []),
      ['Back.', talk], ['Leave.', hide]
    ]);
    update('Speech (' + r.val + '%): Ma Tibbett hands you a spare Stimpak.');
  } else {
    audio.play('denied');
    keeper('Keep your smooth talk for Dry Lake. I’ve got one key and one tank—use ’em.', [
      ...(!state.key ? [['Hand me the key.', takeKey, 'gold']] : []),
      ['Back.', talk], ['Leave.', hide]
    ]);
    update('Speech (' + r.val + '%): Ma Tibbett isn’t swayed.');
  }
}

// === 9. Unified Fallout 2 Yard Input Controller ===
function wantsRun16(explicitRun = false, shiftHeld = false) {
  const rawRun = state.sneak
    ? !!(explicitRun || (shiftHeld && !alwaysRun16))
    : (explicitRun ? true : (shiftHeld ? !alwaysRun16 : alwaysRun16));
  if ((explicitRun || shiftHeld) && rawRun && isOverloaded21()) update('You are overloaded.');
  const wantRun = rawRun && !isOverloaded21() && !isLimbCrippled2274('leg');
  if (wantRun && state.sneak && !(typeof hasPerk2274 === 'function' && hasPerk2274('silentRunning'))) {
    stopSneak2274();
    update('Running broke your Sneak.');
  }
  return wantRun;
}

function wireYardControls16() {
  ensureYardUI16();
  setYardMode16('move', true);

  field.addEventListener('click',e=>{
    const mine=skillMineAt(e);
    if(!mine)return;
    e.preventDefault();e.stopImmediatePropagation();tryFieldSkill('mine',{trap:mine});
  },true);
  window.armHoldMenuRelease2274 = function armHoldMenuRelease2274(clientX, clientY, hitId = '') {
    swipe = { x: clientX, y: clientY, pan, cameraY22, drag: false, hit: { id: hitId }, held: true, shift: false };
    highlightHoldMenu16(clientX, clientY);
  };

  field.addEventListener('pointerdown', e => {
    if (!ready || modal.open || gate18) return;
    if (e.target.closest('#yardMenu16')) return;
    if (yardMenuOpen16) { closeYardMenu16(); return; }
    if (e.button !== 0 || (e.target.closest('button:not(#enemy)') && yardMode16 !== 'move')) return;
    const hit = locate(e);
    const armedSkill = !!(selectedSkill() || window.selectedFieldItem2274?.());
    swipe = { x: e.clientX, y: e.clientY, pan, cameraY22, drag: false, hit, held: false, shift: e.shiftKey };
    // Authentic Fallout 2 (game_mouse.cc:1076): Hold-Click Action Menu ONLY opens in Command Arrow mode!
    if (yardMode16 === 'command' && !armedSkill && hit.id) {
      clearTimeout(yardHold16);
      yardHold16 = setTimeout(() => {
        if (!swipe || swipe.drag) return;
        swipe.held = true;
        openYardMenu16(hit.id, e.clientX, e.clientY, null, true);
      }, 240);
    }
  });

  field.addEventListener('pointermove', e => {
    if (ready && !gate18 && !modal.open && waitCursorEl16 && field.classList.contains('enemy-turn37')) {
      const rect = field.getBoundingClientRect();
      waitCursorEl16.style.transform = 'translate3d(' + (e.clientX - rect.left - 12) + 'px,' + (e.clientY - rect.top - 16) + 'px,0)';
      field.classList.add('pointing');
    }
    if (!ready || motion20 || gate18) { clearSight(); return; }
    if (e.target.closest('#yardMenu16') && !swipe?.held) { field.classList.add('menu-hover'); return; }
    field.classList.remove('menu-hover');
    if (yardMenuOpen16 && swipe?.held) {
      highlightHoldMenu16(e.clientX, e.clientY);
      return;
    }
    if(swipe&&!swipe.held){
      const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y;
      const holdingCmdTarget = yardMode16 === 'command' && !!swipe.hit?.id;
      const dragThresh = holdingCmdTarget ? 18 : 6;
      if(swipe.drag||Math.hypot(dx,dy)>dragThresh){
        clearTimeout(yardHold16);
        if (!holdingCmdTarget) {
          swipe.drag=true;field.classList.add('dragging27');
          pan=swipe.pan+dx;
          cameraY22=swipe.cameraY22-dy/sceneScale;
          fit();hint('');clearSight();pointer=null;return;
        }
      }
    }
    if (e.pointerType === 'touch') { pointer = null; hint(''); return; }
    const prevCell = pointer;
    const prevHint = field.dataset.hoverId16 || '';
    const r = locate(e);
    hint(r.id || '');
    field.dataset.hoverId16 = r.id || '';
    pointer = r.cell;
    updateCursorVisual16(e, r);
    field.style.cursor = '';
    const exitHover = (!r.outside && !r.id && !window._hoverZoneBadge && worldMouse16 && typeof window.exitAtPoint2274 === 'function')
      ? window.exitAtPoint2274(worldMouse16) : null;
    if (exitHover && !modal.open) {
      const line = $('#hint');
      if (line) {
        line.textContent = (exitHover.kind === 'world' ? 'World Map · ' : 'Exit · ') + (exitHover.label || 'Next Area');
        line.hidden = false;
        const old = $('#oldline'); if (old) old.hidden = true;
      }
    }
    const hoverExitId = exitHover?.id || '';
    const prevExitId = field.dataset.hoverExit16 || '';
    field.dataset.hoverExit16 = hoverExitId;
    if ((r.cell !== prevCell || (!r.cell && yardMode16 === 'move') || (r.id || '') !== prevHint || hoverExitId !== prevExitId) && !window._hoverRaf16 && typeof renderScene16 === 'function') {
      window._hoverRaf16 = requestAnimationFrame(() => {
        window._hoverRaf16 = 0;
        if (ready && !modal.open && !gate18) renderScene16(0);
      });
    }
  });

  window.addEventListener('pointermove', e => {
    if (yardMenuOpen16 && swipe?.held) highlightHoldMenu16(e.clientX, e.clientY);
  });

  window.addEventListener('pointerup', e => {
    if (!swipe?.held || !yardMenuOpen16) return;
    clearTimeout(yardHold16);
    const down = swipe; swipe = null;
    if (down.hit?.id === 'enemy') { suppressEnemyClick16 = true; setTimeout(() => { suppressEnemyClick16 = false; }, 0); }
    const btn = resolveHoldMenuButton16(e.clientX, e.clientY);
    if (btn) btn.click();
    else closeYardMenu16();
  });

  field.addEventListener('pointerup', e => {
    clearTimeout(yardHold16);
    const down = swipe; swipe = null;
    if (!down || !ready || gate18) return;
    if (down.held && yardMenuOpen16) {
      if (down.hit?.id === 'enemy') { suppressEnemyClick16 = true; setTimeout(() => { suppressEnemyClick16 = false; }, 0); }
      const btn = resolveHoldMenuButton16(e.clientX, e.clientY);
      if (btn) btn.click();
      else closeYardMenu16();
      return;
    }
    if(down.drag){
      field.classList.remove('dragging27');suppressEnemyClick16=true;setTimeout(()=>{suppressEnemyClick16=false},0);return;
    }
    if (e.target.closest('#yardMenu16') || (e.target.closest('button:not(#enemy)') && yardMode16 !== 'move')) return;
    const hit = locate(e);
    if (hit.outside) return;
    window.cancelCrossing2274?.();
    const nowMs = performance.now();
    const dbl = (nowMs - lastClick16.t < 360) && Math.hypot(e.clientX - lastClick16.x, e.clientY - lastClick16.y) < 34;
    lastClick16 = { t: nowMs, x: e.clientX, y: e.clientY };
    const wantRun = wantsRun16(dbl, !!(e.shiftKey || down.shift));
    const mine=skillMineAt(e);
    if(mine)return tryFieldSkill('mine',{trap:mine});
    const armedSkillOrItem = !!(selectedSkill() || window.selectedFieldItem2274?.());
    if (armedSkillOrItem && hit.id) {
      if (hit.id === 'enemy') { suppressEnemyClick16 = true; setTimeout(() => { suppressEnemyClick16 = false; }, 0); }
      if (tryFieldSkill(hit.id)) return;
    }
    if (yardMode16 !== 'move' && hit.id) {
      if (hit.id === 'enemy') { suppressEnemyClick16 = true; setTimeout(() => { suppressEnemyClick16 = false; }, 0); }
      player.running = wantRun;
      if (yardMode16 === 'attack') {
        const tgt = resolveTargetById(hit.id);
        if (tgt && tgt.hp > 0 && !tgt.dead) attackTarget(false, tgt);
        else if (hit.id === 'cache' && !state.story?.lockerUnlocked) applyFieldItem2274(handAction(state), 'cache');
        else warn('Choose a living target to attack.');
      } else if (yardMode16 === 'command') {
        if (hit.id === 'player') { rotatePlayerClockwise2274(); return; }
        const tgt = resolveTargetById(hit.id);
        // Authentic Fallout 2 (game_mouse.cc:973-1009): Command Arrow NEVER attacks hostiles or opens talk in combat!
        if (tgt && (tgt.hp > 0 && !tgt.dead) && (tgt.isFoe || tgt.hostile || tgt.isRat || tgt.isWild || inBattle())) {
          examineTarget16(hit.id);
        } else if (tgt && allCompanions2274().includes(tgt)) {
          if (tgt.dead) lootCompanion2274(tgt);
          else if (window.approachCompanion2274) window.approachCompanion2274(tgt, () => openCompanionControl2274(hide, tgt));
          else openCompanionControl2274(hide, tgt);
        } else {
          go(hit.id);
        }
      }
      return;
    }
    if (armedSkillOrItem) {
      const box = field.getBoundingClientRect();
      const wx = (e.clientX - box.left - offsetX) / sceneScale;
      const wy = (e.clientY - box.top - offsetY) / sceneScale;
      if (Math.abs(wx - player.x) <= 40 && wy >= player.y - armorSize * 1.05 && wy <= player.y + 18) {
        tryFieldSkill('player');
      } else {
        tryFieldSkill('ground');
      }
      return;
    }
    if (yardMode16 !== 'move') {
      return; // Authentic Fallout 1 & 2: clicking empty ground only walks in Move (red hex) mode, not in Command pointer or Attack crosshair mode.
    }
    if (hit.id === 'enemy') { suppressEnemyClick16 = true; setTimeout(() => { suppressEnemyClick16 = false; }, 0); }
    const box = field.getBoundingClientRect();
    const wx = (e.clientX - box.left - offsetX) / sceneScale;
    const wy = (e.clientY - box.top - offsetY) / sceneScale;
    const clickedExit = typeof window.exitAtPoint2274 === 'function' ? window.exitAtPoint2274({ x: wx, y: wy }) : null;
    const exitCell = clickedExit && typeof window.nearestExitCell2274 === 'function' ? window.nearestExitCell2274(clickedExit, { x: wx, y: wy }) : null;
    if (clickedExit && !exitCell) return warn('No clear route to that crossing.');
    const fallbackCell = state.room ? indoors(wx, wy) : (window.SERVANTS_ZONES?.[window.ACTIVE_ZONE_ID]?.mapper?.cellAt?.(wx, wy) || nearest(wx, wy));
    const targetCell = exitCell || hit.cell || hit.closestCell || fallbackCell;
    if (targetCell) {
      player.running = wantRun;
      pointer = hit.cell || targetCell;
      navigate(targetCell, '', clickedExit);
    }
  });

  field.addEventListener('contextmenu', e => {
    if (!ready || modal.open || gate18) return;
    e.preventDefault();
    clearTimeout(yardHold16); swipe = null;
    if(selectedSkill()||window.selectedFieldItem2274?.()){clearFieldSkill();update('Cancelled.');return}
    if (yardMenuOpen16) { closeYardMenu16(); return; }
    cycleYardMode16();
  });

  field.addEventListener('pointercancel', () => { window.cancelCrossing2274?.(); clearTimeout(yardHold16); swipe = null; clearSight(); });
  field.addEventListener('pointerleave', () => { clearTimeout(yardHold16); swipe = null; pointer = null; worldMouse16 = null; previewAP16(0); hint(''); clearSight(); });
  window.clearHexCursor2274 = function clearHexCursor2274() {
    pointer = null;
    worldMouse16 = null;
    field.classList.remove('pointing');
    previewAP16(0);
  };
  window.addEventListener('blur', () => { clearTimeout(yardHold16); swipe = null; closeYardMenu16(); shiftPeek16 = false; field.classList.remove('shift-peek'); clearSight(); });

  window.addEventListener('keydown', e => {
    if (e.key === 'Shift' && !modal.open && ready && !gate18) {
      shiftPeek16 = true;
      field.classList.toggle('shift-peek', !inBattle());
    }
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || !ready || modal.open || gate18) return;
    if (e.key === 'Home') {
      e.preventDefault();
      stopPan26();cameraY22=player.y-armorSize*.42;pan = ((window.WORLD_W || 1672)/2 - player.x) * sceneScale; fit(); audio.play('tick');
    } else if (e.key.toLowerCase() === 'x' && !e.repeat) {
      e.preventDefault();
      toggleSneak16();
    } else if (e.key === 'Escape' && yardMenuOpen16) {
      e.preventDefault(); e.stopImmediatePropagation(); closeYardMenu16();
    }
  }, true);
  window.addEventListener('keyup', e => {
    if (e.key === 'Shift') {
      shiftPeek16 = false;
      field.classList.remove('shift-peek');
    }
  });
}

'use strict';
// Build 21 · Authentic Fallout 2 Systems Layer (verified against alexbatalov/fallout2-ce)
// Zero non-Fallout-2 inventions (no bullet tracers, no flying casings, no modern sparks).

// 10mm prototypes 29 and 30. CE applies the multiplier before armor and modifies DR only.
const AMMO21 = {
  ammo:   { id: 'ammo',   short: '10mm JHP', acMod: 0, drMod: 25,  dmgMult: 2 },
  ammoAP: { id: 'ammoAP', short: '10mm AP',  acMod: 0, drMod: -25, dmgMult: 0.5 }
};

const TRAITS21 = [
  { id: 'gifted',        name: 'Gifted',          artIdx: 34, icon: 'art/vaultboy/thumbs_up.webp',   desc: '+1 to all seven S.P.E.C.I.A.L. stats (max 10), but −10% to all starting skills and −5 Skill Points per level.' },
  { id: 'goodNatured',   name: 'Good Natured',    artIdx: 21, icon: 'art/vaultboy/charisma.webp',    desc: '+15% to First Aid, Doctor, Speech, and Barter; −10% to all six combat skills.' },
  { id: 'smallFrame',    name: 'Small Frame',     artIdx: 23, icon: 'art/vaultboy/agility.webp',     desc: '+1 Agility (max 10). Carry Weight drops by 10 pounds per point of unmodified Strength.' },
  { id: 'skilled',       name: 'Skilled',         artIdx: 22, icon: 'art/vaultboy/intelligence.webp',desc: '+5 extra Skill Points on every level-up, but you gain a Perk every 4 levels instead of every 3.' },
  { id: 'fastShot',      name: 'Fast Shot',       artIdx: 33, icon: 'art/vaultboy/range.webp',       desc: 'Attacks with a range above 2 hexes cost 1 less AP. You cannot make aimed attacks.' },
  { id: 'heavyHanded',   name: 'Heavy Handed',    artIdx: 3,  icon: 'art/vaultboy/unarmed.webp',     desc: '+4 melee & unarmed damage, but −30 penalty to critical hit severity.' },
  { id: 'finesse',       name: 'Finesse',         artIdx: 0,  icon: 'art/vaultboy/small_guns.webp',  desc: '+10% Critical Chance, but targets gain +30% DR (bypassed on armor-piercing crits).' },
  { id: 'oneHander',     name: 'One Hander',      artIdx: 5,  icon: 'art/vaultboy/throwing.webp',    desc: '+20% to hit with one-handed weapons (10mm pistol, knives), −40% with two-handed weapons.' },
  { id: 'kamikaze',      name: 'Kamikaze',        artIdx: 26, icon: 'art/vaultboy/sequence.webp',    desc: '+5 Sequence for faster combat initiative, but your base Armor Class from Agility is 0 (armor AC still applies).' },
  { id: 'bloodyMess',    name: 'Bloody Mess',     artIdx: 32, icon: 'art/vaultboy/combat.webp',      desc: 'Grisly Fallout 2 combat descriptions and graphic death animations on lethal blows.' },
  { id: 'bruiser',       name: 'Bruiser',         artIdx: 18, icon: 'art/vaultboy/strength.webp',    desc: '+2 Strength (max 10), but −2 Maximum Action Points every combat round.' },
  { id: 'fastMetabolism',name: 'Fast Metabolism', artIdx: 29, icon: 'art/vaultboy/endurance.webp',   desc: '+2 Healing Rate when resting, but your base Poison Resistance and Radiation Resistance start at 0%.' },
  { id: 'jinxed',        name: 'Jinxed',          artIdx: 24, icon: 'art/vaultboy/luck.webp',        desc: 'Bad luck haunts every firefight: 50% of all combat misses—both yours and enemies’—upgrade into critical fumbles.' },
  { id: 'chemReliant',   name: 'Chem Reliant',    artIdx: 6,  icon: 'art/vaultboy/medical.webp',     desc: 'Twice as likely to become addicted to chems, but natural withdrawal recovery takes half as long.' },
  { id: 'chemResistant', name: 'Chem Resistant',  artIdx: 31, icon: 'art/vaultboy/toughness.webp',   desc: 'Half the normal chance to become addicted to chems, but chem effects last half as long.' },
  { id: 'sexAppeal',     name: 'Sex Appeal',      artIdx: 21, icon: 'art/vaultboy/charisma.webp',    desc: 'Stronger impressions in conversation: +15 reaction with NPCs of the opposite sex, −15 with the same sex.' }
];

const ITEM_VALUES21 = {
  metal: 1100, power: 12500, combat: 6500, leather: 700, jacket: 250,
  pistol: 250, ammo: 75/24, ammoAP: 100/24, shot: 175, super: 350, soda: 3,
  wrench: 65, radio: 350, tail: 50, key: 0, tag: 0
};

function defaultMerchants21() {
  // Only real shops own trade stock. Pickpocketing uses the NPC record.
  return {};
}

function boundItem(id) {
  return ['Papers','Access'].includes(goods[id]?.kind);
}

function migrateYard21(s) {
  if (s.yardRevision) return;
  s.yardRevision = 1;
  const story = s.story || {};
  if (story.raidLedgerCopied || story.raidLedgerDelivered) story.raidLedgerRewarded = true;
  // Only remove the exact, unopened seed. Already searched containers
  // can include deposits. Do not touch their contents or owned rounds.
  const seed = {connarLedger:1,jacket:1,pistol:1,ammo:8,wrench:1,caps:15};
  if (!story.lockerUnlocked && !story.stacksStocked && !s.searched &&
      Object.keys(s.cacheBag || {}).length===6 && Object.keys(seed).every(k=>s.cacheBag[k]===seed[k])) {
    s.cacheBag = {connarLedger:1};
  }
  if (!s.cacheBag) s.cacheBag = s.searched || story.lockerUnlocked || story.stacksStocked || s.bag.connarLedger ? {} : {connarLedger:1};
  if (!s.bag.pistol && s.rounds===6 && !story.lockerUnlocked && !s.searched &&
      !s.drops?.some(d=>d.id==='pistol') && !s.correctionsStock?.pistol && !s.annexStock?.pistol) s.rounds=0;
  // Legacy stowed weapons had implicit full magazines before first use.
  s.weapons ||= {};
  for (const [id,n] of Object.entries(s.bag)) {
    const w=goods[id]?.weapon;
    if (n>0 && id!=='pistol' && w?.capacity && !s.weapons[id])
      s.weapons[id]={rounds:w.capacity,ammoType:w.ammo[0],gunMode:0};
  }
  for (const t of Object.values(s.npcCombat || {})) {
    if (t.dead || t.faction!=='vcSecurity') continue;
    const spec=NPC_COMBAT_SPECS[t.id];
    if (!spec) continue;
    t.ac=spec.ac; t.skill=spec.skill; t.apMax=10;
    delete t.loot.combat;
    if (t.id==='keeper') {
      t.loot.ammo=Math.min(3,t.loot.ammo||0);
      if (t.hp===t.maxHP) t.loot.shot ??= 1;
    }
  }
}

// === 2. Authentic Fallout 2 Procedural Audio Additions (Dry-fire click, level-up, ambient wind/hum) ===
(function installAudio21() {
  if (typeof Soundscape !== 'function') return;
  Object.assign(Soundscape.cues, {
    dryFire: [
      [0, 14, 3820, 1850, .14, .4, .75],
      [9, 26, 1420, 620, .09, .5, .62]
    ],
    jam: [
      [0, 28, 2950, 980, .16, .5, .82],
      [22, 46, 620, 260, .14, 2, .7],
      [54, 34, 1840, 880, .1, .8, .68]
    ],
    levelUp: [
      [0, 90, 523, 525, .07, 1],
      [85, 95, 659, 661, .075, 1],
      [170, 115, 784, 786, .085, 1],
      [260, 220, 1046, 1048, .09, 1]
    ],
    armorClang: [
      [0, 48, 2640, 1320, .16, .5, .8],
      [4, 150, 940, 580, .11, 2, 'plate']
    ],
    capClink: [
      [0, 32, 3420, 2760, .065, .3, .55],
      [34, 38, 4120, 3280, .058, .3, .52]
    ],
    explosion: [
      [0, 360, 145, 34, .34, 3, 'noise'],
      [12, 260, 420, 95, .24, 2, 'noise'],
      [35, 190, 920, 180, .14, 1.5, 'noise']
    ],
    stimpak: [
      [0, 65, 2200, 1400, .09, 1, 'noise'],
      [55, 85, 920, 1340, .08, 1]
    ]
  });
  if (typeof EffectBank === 'object' && EffectBank.events) {
    EffectBank.events.dryFire = ['WAG1XXXE', 'WAE1XXXE', 'WAJ1XXXE', 'dryFire', 'emptyClick'];
    EffectBank.events.jam = ['WAG1XXXJ', 'jam', 'misfire'];
    EffectBank.events.levelUp = ['LEVELUP', 'levelUp', 'level'];
    EffectBank.events.armorClang = ['HMXXXXAP2', 'armorClang', 'ricochet'];
    EffectBank.events.capClink = ['IBARTR1', 'capClink', 'barter'];
    EffectBank.events.explosion = ['WHK1XXX1', 'WHG1XXX1', 'explosion', 'boom'];
    EffectBank.events.stimpak = ['ISTIMPK', 'stimpak', 'skillOk'];
    EffectBank.events.windAmb = ['WIND1', 'WIND2', 'AMBDESRT', 'windAmb'];
    EffectBank.events.pumpAmb = ['AMBPUMP', 'AMBMACH', 'pumpAmb'];
  }
})();

// Gentle Fallout 2 wasteland ambient bed (desert wind outdoors, muffled machinery indoors).
const Ambient21 = (() => {
  let node = null, gain = null, filter = null, mode = '';
  function isIndoor() {
    return !!(state?.room || window.SERVANTS_ZONES?.[window.ACTIVE_ZONE_ID]?.indoor);
  }
  function ensure() {
    if (!audio?.ctx || !audio.enabled || !wantSound || document.hidden) { stop(); return; }
    const target = isIndoor() ? 'room' : 'yard';
    if (node && mode === target) return;
    stop();
    try {
      const ctxA = audio.ctx;
      const wb32 = target === 'yard' && typeof buildWindBuffer32 === 'function' ? buildWindBuffer32(ctxA) : null;
      if (!wb32 && audio.suppliedEffectsOnly) return;
      const src = ctxA.createBufferSource();
      if (wb32) {
        src.buffer = wb32; src.loop = true;
        const g = ctxA.createGain(); g.gain.value = 0.24;
        src.connect(g); g.connect(audio.out || ctxA.destination);
        src.start();
        node = src; filter = null; gain = g; mode = target;
        return;
      }
      const len = ctxA.sampleRate * 3;
      const buf = ctxA.createBuffer(1, len, ctxA.sampleRate);
      const d = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.025 * white) / 1.025;
        d[i] = last * 2.4;
      }
      src.buffer = buf; src.loop = true;
      const f = ctxA.createBiquadFilter();
      f.type = target === 'room' ? 'lowpass' : 'bandpass';
      f.frequency.value = target === 'room' ? 145 : 420;
      f.Q.value = target === 'room' ? 1.8 : 0.85;
      const g = ctxA.createGain();
      g.gain.value = target === 'room' ? 0.042 : 0.026;
      src.connect(f); f.connect(g); g.connect(audio.out || ctxA.destination);
      src.start();
      node = src; filter = f; gain = g; mode = target;
    } catch { stop(); }
  }
  function stop() {
    if (node) { try { node.stop(); node.disconnect(); } catch {} }
    if (filter) { try { filter.disconnect(); } catch {} }
    if (gain) { try { gain.disconnect(); } catch {} }
    node = filter = gain = null; mode = '';
  }
  return { sync: ensure, stop, isIndoor, mode: () => mode };
})();

// === 3. Encumbrance, Traits & XP Helpers ===
function hasTrait21(id, profile = state?.profile) {
  return !!(state?.traits?.includes(id) || profile?.[id]);
}

function stackWeight(id, count, owner = null) {
  const item = goods[id];
  const weight = weights16[id] ?? item?.weight ?? 0;
  // CE itemGetWeight halves each power suit separately. Loose ammo and
  // loaded ammo each count in boxes, including their own partial box.
  const base = Math.ceil(count / (item?.box || 1)) * (id === 'power' ? Math.floor(weight / 2) : weight);
  if (!count || !item?.weapon || !owner) return base;
  const mag = id === 'pistol' && (owner.hands || owner.rounds != null && !owner.weapons?.pistol) ? owner : owner.weapons?.[id];
  let total = base;
  for (const load of [mag, ...(owner.extraLoads?.[id] || [])].slice(0, count)) {
    if (load?.rounds && item.weapon.ammo?.includes(load.ammoType)) total += stackWeight(load.ammoType, load.rounds);
  }
  return total;
}
function totalWeight21(s = state) {
  if (!s?.bag) return 0;
  const live=(s.traps||[]).reduce((n,t)=>n+(t.armed&&t.carrier==='@player'?stackWeight(t.id,1,s):0),0);
  return order(s).reduce((n, k) => n + stackWeight(k, s.bag[k] || 0, s), live);
}

// CE trait.cc subtracts raw Strength, before traits, chems or armor.
function smallFramePenalty2274(naturalSt, traits) {
  if (!traits.includes('smallFrame')) return 0;
  return 10 * Math.max(1, naturalSt - traitStatBonus2274('strength', traits));
}
function carryWeight21(s = state) {
  const st = typeof effectiveStat2274 === 'function'
    ? effectiveStat2274('strength', s)
    : Math.max(1, Math.min(10, (s?.profile?.strength ?? s?.baseStrength ?? 5) + (typeof chemMod2274 === 'function' ? chemMod2274('st', s) : 0)));
  const perkBonus = (typeof perkRank2274 === 'function' ? perkRank2274('strongBack', s) : 0) * 50
    + (typeof hasPerk2274 === 'function' && hasPerk2274('packRat', s) ? 50 : 0);
  const traits = s?.traits ?? ['smallFrame', 'gifted', 'bruiser'].filter(id => s?.profile?.[id]);
  return 25 + 25 * st - smallFramePenalty2274(baseStrength2274(s), traits) + perkBonus;
}

function isOverloaded21(s = state) {
  return totalWeight21(s) > carryWeight21(s);
}

function syncTraitsToProfile21() {
  if (!state?.profile) return;
  const t = new Set(state.traits || []);
  const prevSF = !!state.profile.smallFrame;
  const nowSF = t.has('smallFrame');
  let ag = state.profile.agility ?? 10;
  if (nowSF && !prevSF) ag = Math.min(10, ag + 1);
  if (!nowSF && prevSF) ag = Math.max(1, ag - 1);
  const prevBr = !!state.profile.bruiser;
  const nowBr = t.has('bruiser');
  let st = state.profile.strength ?? 5;
  if (nowBr && !prevBr) {
    st = Math.min(10, st + 2);
    if (Number.isFinite(state.baseStrength)) state.baseStrength = Math.min(10, state.baseStrength + 2);
  }
  if (!nowBr && prevBr) {
    st = Math.max(1, st - 2);
    if (Number.isFinite(state.baseStrength)) state.baseStrength = Math.max(1, state.baseStrength - 2);
  }
  state.profile = {
    ...state.profile,
    strength: st,
    agility: ag,
    gifted: t.has('gifted'),
    goodNatured: t.has('goodNatured'),
    skilled: t.has('skilled'),
    kamikaze: t.has('kamikaze'),
    fastShot: t.has('fastShot'),
    heavyHanded: t.has('heavyHanded'),
    smallFrame: nowSF,
    finesse: t.has('finesse'),
    oneHander: t.has('oneHander'),
    bloodyMess: t.has('bloodyMess'),
    bruiser: nowBr,
    fastMetabolism: t.has('fastMetabolism'),
    jinxed: t.has('jinxed'),
    chemReliant: t.has('chemReliant'),
    chemResistant: t.has('chemResistant'),
    sexAppeal: t.has('sexAppeal'),
    criticalChance: (state.profile.luck ?? 5) + (t.has('finesse') ? 10 : 0)
  };
  const def = protection(state);
  state.ac = def.ac;
  if (state.combat) {
    if (t.has('fastShot')) {
      for (const mag of [state, ...Object.values(state.weapons || {}), ...Object.values(state.extraLoads || {}).flat()]) {
        if (mag.gunMode === 1 || mag.gunMode === 4) mag.gunMode = 0;
      }
    }
    state.combat.modes = [0, 0];
  }
  renderSlot();
  renderVitals();
}

function awardXP21(amount, reason = '', {exact=false}={}) {
  if (!state || !amount) return;
  const swiftRanks = typeof perkRank2274 === 'function' ? perkRank2274('swiftLearner', state) : 0;
  const awarded = exact ? amount : amount + Math.trunc(amount * swiftRanks * 5 / 100);
  state.xpEarned = (state.xpEarned || 0) + awarded;
  spawnFloat16(player, '+' + awarded + ' XP', 'heal');
  if (reason) update('You gain ' + awarded + ' experience points' + (reason ? ' for ' + reason : '') + '.');
  while ((state.profile?.level || 1) < 99) {
    const curLevel = state.profile?.level || 5;
    const baseXP = state.profile?.xp ?? CharacterStats.xpForLevel(curLevel);
    const totalXP = baseXP + state.xpEarned;
    const nextNeed = CharacterStats.xpForLevel(curLevel + 1);
    if (totalXP < nextNeed) break;
    const newLevel = curLevel + 1;
    const eduBonus = (typeof perkRank2274 === 'function' ? perkRank2274('educated') : 0) * 2;
    const traitSkillMod = (hasTrait21('skilled') ? 5 : 0) - (hasTrait21('gifted') ? 5 : 0);
    // character_editor.cc caps unspent training at each level. Leave any
    // excess already awarded under an older save's rules available to spend.
    const held = state.profile?.skillPoints ?? 0;
    const natIn = typeof naturalStat2274 === 'function' ? naturalStat2274('intelligence') : (state.profile?.intelligence ?? 5);
    const gainPts = Math.min(Math.max(0, 99 - held), 5 + 2 * natIn + eduBonus + traitSkillMod);
    const offer = newLevel % (hasTrait21('skilled') ? 4 : 3) === 0;
    state.levelUps = (state.levelUps || 0) + 1;
    state.xpEarned = totalXP - CharacterStats.xpForLevel(newLevel);
    state.profile = {
      ...state.profile,
      level: newLevel,
      xp: CharacterStats.xpForLevel(newLevel),
      skillPoints: held + gainPts,
      // CE has one pending selection. Carry forward any larger legacy balance.
      ...(offer ? { pendingPerks: Math.max(1, availablePerks2274()) } : {})
    };
    const lifeBonus = (typeof perkRank2274 === 'function' ? perkRank2274('lifegiver') : 0) * 4;
    const natEn = typeof naturalStat2274 === 'function' ? naturalStat2274('endurance') : (state.profile?.endurance ?? 5);
    const hpBonus = Math.floor(natEn / 2) + 2 + lifeBonus;
    state.maxHP += hpBonus;
    state.hp = Math.min(state.maxHP, state.hp + hpBonus);
    if (typeof advanceCompanions2274 === 'function') advanceCompanions2274(newLevel);
    audio.play('levelUp');
    spawnFloat16(player, 'LEVEL ' + newLevel + '!', 'crit');
    const perkNote = (typeof availablePerks2274 === 'function' && availablePerks2274() > 0) ? ' New Perk ready!' : '';
    update('You have gained a level! Level ' + newLevel + ' (+' + gainPts + ' skill points, +' + hpBonus + ' max HP).' + perkNote + ' Press C to train.');
    renderVitals();
  }
}

// === 4. Authentic Fallout 2 Examine Condition & Ranged Combat Math (fallout2-ce combat.cc) ===
function examineCondition21(hp, maxHP) {
  if (hp <= 0) return 'It is dead.';
  const ratio = hp / Math.max(1, maxHP);
  if (ratio >= 1) return 'It is uninjured.';
  if (ratio >= 0.75) return 'It is slightly wounded.';
  if (ratio >= 0.45) return 'It is wounded.';
  if (ratio >= 0.15) return 'It is severely wounded.';
  return 'It is almost dead.';
}

function crittersInLineOfFire21(target = null, shooter = player) {
  const tgt = target || (typeof activeTarget === 'function' ? activeTarget() : state?.combat?.foe);
  if (!player || !tgt || state.room) return 0;
  const ax = shooter.x, ay = shooter.y, bx = tgt.x, by = tgt.y;
  const abx = bx - ax, aby = by - ay, len2 = abx * abx + aby * aby;
  if (len2 < 1) return 0;
  let blockers = 0;
  const actors = getZoneHumanCombatants();
  if (yardDog.here()) actors.push(state.dog);
  actors.push(...companionsPresentHere2274());
  if (shooter !== player) actors.push(player);
  for (const a of new Set(actors)) {
    if (a===shooter || a===tgt || a.dead || a.prone || a.ko || a===state) continue;
    const px = a.x, py = a.y;
    const t = ((px - ax) * abx + (py - ay) * aby) / len2;
    if (t <= .08 || t >= .92) continue;
    const cx = ax + abx * t, cy = ay + aby * t;
    if (Math.hypot(px - cx, py - cy) < (a.isDog ? 25 : 42)) blockers++;
  }
  return blockers;
}

function rangedChance21(mode, part, profile, penaltyMap, target = null, trace = null) {
  const tgt = target || (typeof activeTarget === 'function' ? activeTarget() : null);
  if (tgt && window.traceChannel(player,tgt,mode.thrust?'interact':'shot')) return 0;
  const item = goods[mode.weapon], w = item.weapon;
  const scoped = w.perk === 'Scope Range' || mode.weapon === 'huntingRifle' && weaponState(mode.weapon).attachment;
  const stats = {
    skill: typeof state!=='undefined' && profile===state.profile && typeof skillVal16==='function' ? skillVal16(mode.skill) : profile.skills?.[mode.skill] ?? skillVal16(mode.skill),
    range: mode.range, maxRange: mode.maxRange, ranged: !mode.thrust,
    pe: effectiveStat2274('perception') + 2 * (typeof perkRank2274 === 'function' ? perkRank2274('sharpshooter') : 0),
    strength: effectiveStat2274('strength'), minST: item.minST,
    handling: typeof hasPerk2274 === 'function' && hasPerk2274('weaponHandling'),
    perk: scoped ? 'Scope Range' : w.perk,
    handed: hasTrait21('oneHander', profile) ? (w.twoHanded ? -40 : 20) : 0,
    ac: (tgt?.ac ?? 8) + (tgt?.guard || 0), ammoAC: AMMO21[mode.ammoType]?.acMod,
    size: tgt?.sizeBonus ?? (tgt?.multiHex || tgt?.skin === 'Radscorpion' || tgt?.isFoe ? 15 : 0),
    aim: penaltyMap[part] || 0, prone: tgt?.prone || tgt?.ko,
    light: targetLight2274(tgt,w), blind: isLimbCrippled2274('eye'),
    cover: mode.thrust ? 0 : window.coverAC2274(mode.originCell || player, tgt),
    bodies: mode.thrust ? 0 : crittersInLineOfFire21(tgt, mode.originCell || player), mine: true
  };
  return attackOdds2274(stats,trace);
}
// combat.cc 4330–4498. Retain the signed total for diagnostics. Only
// the displayed percentage has a zero floor.
function attackOdds2274(o, trace) {
  let raw = 0;
  const add = (key,delta) => {
    raw += delta;
    if (trace) trace.push({key,delta,total:raw});
  };
  add('skill',o.skill);
  if (o.ranged) {
    const factor = o.perk === 'Scope Range' ? 5 : o.perk === 'Long Range' ? 4 : 2;
    const gap = o.range ?? 1, pe = o.pe ?? 5;
    const units = factor === 5 && gap < 8 ? gap + 8 : gap - factor * (pe - (o.mine ? 2 : 0));
    add('range',Math.max(-2*pe,units)*(o.blind && units>0 ? -12 : -4));
    add('bodies',-10*(o.bodies||0));
    add('cover',-(o.cover||0));
  }
  add('handed',o.handed||0);
  add('strength',-20*Math.max(0,(o.minST||0)-(o.strength??5)-(o.handling?3:0)));
  add('accurate',o.perk==='Accurate'?20:0);
  add('armor',-Math.max(0,(o.ac||0)+(o.ammoAC||0)));
  add('location',-Math.trunc((o.aim||0)/(o.ranged?1:2)));
  add('size',o.size||0);
  add('light',o.mine?-darkPenalty2274(o.light):0);
  add('blind',o.blind?-25:0);
  add('prone',o.prone?40:0);
  add('difficulty',o.difficulty||0);
  const allowed = !(o.range > o.maxRange);
  return allowed ? Math.max(0,Math.min(95,Math.floor(raw))) : 0;
}
function darkPenalty2274(light=65536) {
  return light<=26214 ? 40 : light<=39321 ? 25 : light<=52428 ? 10 : 0;
}
function targetLight2274(t,w={}) {
  if (w.perk==='Night Sight' || t && window.isLitByFlare2274?.(t)) return 65536;
  const z=window.SERVANTS_ZONES?.[window.ACTIVE_ZONE_ID];
  const ambient=t?.lightIntensity ?? (t && z?.mapper?.targetLight?.(t)) ??
    (state.room || z?.indoor ? 65536 : window.isNight2274?.() ? 16384 : 65536);
  const vision=!w.ambient&&typeof perkRank2274==='function' ? perkRank2274('nightVision') : 0;
  return Math.min(65536,ambient+vision*13107);
}
function combatSettings2274(attacker,s=state) {
  const party=attacker===s||attacker===player||attacker===s.companion||s.party?.includes(attacker);
  const d=party ? 1 : s.combatDifficulty??1;
  return {hit:[-20,0,20][d]??0,damage:[75,100,125][d]??100};
}

// Authentic Fallout 2 per-damage-type armor DT/DR resolution (Normal, Laser, Plasma, Fire, Electrical, Explosive, EMP).
const RADSCORPION_RESIST_2274 = {
  normal: [4, 20], laser: [0, 20], fire: [0, 10], plasma: [0, 10], electrical: [0, 10], explosive: [0, 20], emp: [0, 100]
};
function isMechanicalTarget2274(target) {
  if (!target || target === state) return false;
  if (target.isRobot || target.robot || target.turret) return true;
  const skin = String(target.skin || '');
  const id = String(target.id || '');
  return /robot|turret|eyebot|mrhandy|sentry|robobrain/i.test(skin + ' ' + id);
}
function defenseForType2274(target, dmgType = 'normal', fallbackDT = null, fallbackDR = null) {
  const type = dmgType === 'explode' ? 'explosive' : (dmgType || 'normal');
  // The original armor records include EMP protection. A suit does not
  // turn the human wearing it into a robot.
  if (type === 'emp') {
    const override = target?.resist?.emp;
    if (override) return {dt: override[0], dr: Math.min(100, override[1])};
    if (isMechanicalTarget2274(target)) return {dt: 0, dr: 0};
    return {dt: target?.armor === 'power' ? 15 : 0, dr: 100};
  }
  if (target === state) {
    const a = goods?.[state?.armor];
    // Authentic Fallout 2: Toughness & Psycho apply ONLY to Normal damage
    const tough = type === 'normal' ? ((typeof perkRank2274 === 'function' ? perkRank2274('toughness', state) : 0) * 10) : 0;
    const psycho = type === 'normal' && typeof chemMod2274 === 'function' ? chemMod2274('dr', state) : 0;
    const pair = a?.resist?.[type];
    if (pair) return { dt: pair[0] + (state.story?.reclamation_clamp === 'leg' ? 1 : 0),
      dr: Math.min(90, Math.max(0, pair[1] + tough + psycho)) };
    const dt = fallbackDT ?? state?.dt ?? (a?.dt ?? 0);
    const dr = fallbackDR ?? (type === 'normal' ? (state?.dr ?? Math.min(90, (a?.dr ?? 0) + tough + psycho)) : (a?.dr ?? 0));
    return { dt, dr: Math.min(90, Math.max(0, dr)) };
  }
  if (target?.isNpc) {
    const pair = target.resist?.[type] || goods?.[target.armor]?.resist?.[type];
    if (pair) return { dt: pair[0], dr: Math.min(90, Math.max(0, pair[1])) };
    if (target.skin === 'Radscorpion' && RADSCORPION_RESIST_2274[type]) {
      const [dt, dr] = RADSCORPION_RESIST_2274[type];
      return { dt: type === 'normal' ? (fallbackDT ?? target.dt ?? dt) : dt, dr: type === 'normal' ? (fallbackDR ?? target.dr ?? dr) : dr };
    }
    return { dt: fallbackDT ?? (target.dt ?? 0), dr: fallbackDR ?? (target.dr ?? 10) };
  }
  const scorp = RADSCORPION_RESIST_2274[type];
  if (scorp) {
    return {
      dt: type === 'normal' ? (fallbackDT ?? scorp[0]) : scorp[0],
      dr: type === 'normal' ? (fallbackDR ?? scorp[1]) : scorp[1]
    };
  }
  return { dt: fallbackDT ?? 4, dr: fallbackDR ?? 20 };
}
window.defenseForType2274 = defenseForType2274;

function applyAmmoAndTraitsDamage21(mode, rawDamage, baseDT, bypass, profile, target = null, multiplier = 1) {
  let raw = rawDamage;
  const isRanged = mode.id === 'pistol' || !!mode.throwing;
  if (!isRanged && !mode._heavyApplied && hasTrait21('heavyHanded', profile)) raw += 4;
  if (!isRanged && !mode._hthDmgApplied && typeof perkRank2274 === 'function') {
    raw += perkRank2274('bonusHthDmg', state) * 2;
  }
  if (mode.id === 'pistol' && typeof perkRank2274 === 'function') {
    raw += perkRank2274('bonusRangedDmg', state) * 2;
  }
  const dmgType = mode.energy || 'normal';
  const perkFlatBonus = mode._flatBonusApplied ? 0 :
    (dmgType === 'fire' && typeof hasPerk2274 === 'function' && hasPerk2274('pyromaniac', state) ? 5 : 0) +
    ((dmgType === 'explode' || dmgType === 'explosive') && mode.id !== 'pistol' && !mode.throwing && typeof hasPerk2274 === 'function' && hasPerk2274('demolitionExpert', state) ? 10 : 0) +
    (typeof hasPerk2274 === 'function' && hasPerk2274('livingAnatomy', state) && !isMechanicalTarget2274(target) && !(typeof criticalFamily2274 === 'function' && criticalFamily2274(target) === 16) && !target?.isAlien && target?.skin !== 'Alien' ? 5 : 0);
  const def = dmgType === 'normal'
    ? { dt: baseDT, dr: target===state||target?.isNpc||target?.dr!=null ? (target.dr ?? 10) : 20 }
    : defenseForType2274(target, dmgType, baseDT, target===state||target?.isNpc||target?.dr!=null ? (target.dr ?? 10) : 20);
  if (dmgType === 'emp' && def.dr >= 100) return 0;
  const ammo = mode.id === 'pistol' ? AMMO21[mode.ammoType] : null;
  const damage = Rules.normalDamage(raw, def, {
    ammo, multiplier, penetrating: mode.penetrating,
    bypass: bypass && dmgType !== 'emp', finesse: hasTrait21('finesse', profile)
  });
  return damage + perkFlatBonus;
}

// === 5. Wasteland Clock, Sky Tint & Authentic Fallout 2 Pip-Boy 2000 ===
const PIPBOY_MONTHS_2274 = [
  ['JANUARY', 'JAN', 31], ['FEBRUARY', 'FEB', 28], ['MARCH', 'MAR', 31], ['APRIL', 'APR', 30],
  ['MAY', 'MAY', 31], ['JUNE', 'JUN', 30], ['JULY', 'JUL', 31], ['AUGUST', 'AUG', 31],
  ['SEPTEMBER', 'SEP', 30], ['OCTOBER', 'OCT', 31], ['NOVEMBER', 'NOV', 30], ['DECEMBER', 'DEC', 31]
];
// Authentic Fallout 2 pipboy.cc gHolidayDescriptions table
const PIPBOY_HOLIDAYS_2274 = [
  [0, 1, 'Happy New Year!'],
  [1, 14, "Happy Valentine's Day!"],
  [3, 1, "April Fool's!"],
  [6, 4, 'Happy Independence Day!'],
  [9, 6, 'Happy Shipping Day!'],
  [9, 31, 'Happy Halloween!'],
  [10, 28, 'Happy Thanksgiving!'],
  [11, 25, 'Merry Christmas!']
];

function formatClock21(mins = state?.clockMin ?? 360) {
  let dayOffset = Math.floor(mins / 1440);
  let year = 2274;
  let monthIdx = 6; // July
  let day = 25 + dayOffset;
  while (day > PIPBOY_MONTHS_2274[monthIdx][2]) {
    day -= PIPBOY_MONTHS_2274[monthIdx][2];
    monthIdx++;
    if (monthIdx >= 12) { monthIdx = 0; year++; }
  }
  while (day < 1) {
    monthIdx--;
    if (monthIdx < 0) { monthIdx = 11; year--; }
    day += PIPBOY_MONTHS_2274[monthIdx][2];
  }
  const [monthFull, monthAbbr] = PIPBOY_MONTHS_2274[monthIdx];
  const m = ((mins % 1440) + 1440) % 1440;
  const hh = String(Math.floor(m / 60)).padStart(2, '0');
  const mm = String(m % 60).padStart(2, '0');
  const hol = PIPBOY_HOLIDAYS_2274.find(([mo, dy]) => mo === monthIdx && dy === day);
  return {
    date: monthFull + ' ' + day + ', ' + year,
    time: hh + ':' + mm,
    hhmm: hh + mm,
    hour: Math.floor(m / 60),
    day,
    monthIdx,
    monthAbbr,
    year,
    holiday: hol ? hol[2] : ''
  };
}

let pipIdleTimer2274 = null;
let pipSaverRaf2274 = 0;
let pipSaverCleanup2274 = null;

function stopPipBoyIdle2274() {
  if (pipIdleTimer2274) { clearTimeout(pipIdleTimer2274); pipIdleTimer2274 = null; }
  if (pipSaverRaf2274) { cancelAnimationFrame(pipSaverRaf2274); pipSaverRaf2274 = 0; }
  if (pipSaverCleanup2274) { pipSaverCleanup2274(); pipSaverCleanup2274 = null; }
}
window.stopPipBoyIdle2274 = stopPipBoyIdle2274;

function buildPipBoyDrums2274(str) {
  return [...String(str)].map(ch => '<span class="pip21-drum">' + ch + '</span>').join('');
}

function buildPipBoyShell2274(tab, crtInnerHtml, clk = formatClock21()) {
  const dayStr = String(clk.day ?? 25).padStart(2, '0');
  const monStr = String(clk.monthAbbr || 'JUL').slice(0, 3).toUpperCase();
  const yrStr = String(clk.year ?? 2274).padStart(4, '0');
  const timeDigits = String(clk.hhmm || (clk.time || '06:00').replace(':', '')).padStart(4, '0');
  return '<div class="pip21-shell">' +
    '<div class="pip21-clock" aria-label="Pip-Boy Date ' + clk.date + ' ' + clk.time + '">' +
      '<div class="pip21-odo pip21-odo-day" aria-hidden="true">' + buildPipBoyDrums2274(dayStr) + '</div>' +
      '<div class="pip21-odo pip21-odo-mon" aria-hidden="true"><span class="pip21-drum">' + monStr + '</span></div>' +
      '<div class="pip21-odo pip21-odo-year" aria-hidden="true">' + buildPipBoyDrums2274(yrStr) + '</div>' +
      '<div class="pip21-odo pip21-odo-time" aria-hidden="true">' + buildPipBoyDrums2274(timeDigits) + '</div>' +
    '</div>' +
    '<div class="pip21-tubes" aria-hidden="true"></div>' +
    '<div class="pip21-tabs" role="tablist">' +
      '<button type="button" data-ptab="rest" class="' + (tab === 'rest' ? 'on' : '') + '" title="Alarm Clock — Rest (Z)" aria-label="Alarm Clock">' +
        '<span class="pip21-sr">ALARM CLOCK</span>' +
      '</button>' +
      '<button type="button" data-ptab="status" class="' + (tab === 'status' ? 'on' : '') + '" title="Status & Quests" aria-label="Status">' +
        '<span class="pip21-led" aria-hidden="true"></span><span class="pip21-sr">STATUS</span>' +
      '</button>' +
      '<button type="button" data-ptab="map" class="' + (tab === 'map' ? 'on' : '') + '" title="Automaps" aria-label="Automaps">' +
        '<span class="pip21-led" aria-hidden="true"></span><span class="pip21-sr">AUTOMAPS</span>' +
      '</button>' +
      '<button type="button" data-ptab="archives" class="' + (tab === 'archives' ? 'on' : '') + '" title="Archives & Holodisks" aria-label="Archives">' +
        '<span class="pip21-led" aria-hidden="true"></span><span class="pip21-sr">ARCHIVES</span>' +
      '</button>' +
    '</div>' +
    '<button type="button" class="pip21-clues" data-pip-clues="1" title="CLUES module damaged beyond repair" aria-label="Clues module damaged">' +
      '<span class="pip21-sr">CLUES (Damaged)</span>' +
    '</button>' +
    '<button type="button" class="pip21-hwbtn pip21-closebtn" data-pip-close="1" title="Close Pip-Boy (Esc / P)" aria-label="Close Pip-Boy">' +
      '<span class="pip21-led" aria-hidden="true"></span><span class="pip21-sr">CLOSE</span>' +
    '</button>' +
    '<div class="pip21-crt-wrap">' +
      '<div class="pip21-crt">' + crtInnerHtml + '</div>' +
      '<canvas class="pip21-saver" width="480" height="540" aria-label="Pip-Boy 2000 Screensaver"></canvas>' +
    '</div>' +
  '</div>';
}
window.buildPipBoyShell2274 = buildPipBoyShell2274;

function pipBoySplashHtml2274(clk = formatClock21()) {
  return '<div class="pip21-splash">' +
    (clk.holiday ? '<div class="pip21-holiday">' + clk.holiday + '</div>' : '') +
    '<svg viewBox="0 0 220 218" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<circle cx="110" cy="94" r="80" stroke="#36d436" stroke-width="2.2" stroke-dasharray="6 4"/>' +
      '<circle cx="110" cy="94" r="70" stroke="#248a24" stroke-width="1.4"/>' +
      '<path d="M84 48 C84 30 136 30 136 48 L138 66 C138 86 126 96 110 96 C94 96 82 86 82 66 Z" stroke="#58ff58" stroke-width="2.4" fill="rgba(48,220,48,.09)"/>' +
      '<path d="M82 48 C88 32 118 26 135 39 C124 38 102 42 86 52 Z" stroke="#58ff58" stroke-width="2" fill="rgba(64,255,64,.16)"/>' +
      '<circle cx="99" cy="62" r="3.2" fill="#58ff58"/><circle cx="121" cy="62" r="3.2" fill="#58ff58"/>' +
      '<path d="M97 76 Q110 86 123 76" stroke="#58ff58" stroke-width="2.3" stroke-linecap="round"/>' +
      '<path d="M74 152 L80 110 C82 102 92 98 110 98 C128 98 138 102 140 110 L146 152" stroke="#58ff58" stroke-width="2.4" fill="rgba(48,220,48,.08)"/>' +
      '<path d="M100 100 L110 118 L120 100 M110 118 L110 152" stroke="#36d436" stroke-width="2"/>' +
      '<path d="M142 116 L164 106 L166 86 C166 79 174 79 174 87 L174 112 L150 128" stroke="#58ff58" stroke-width="2.4" stroke-linejoin="round" fill="rgba(48,220,48,.1)"/>' +
      '<line x1="34" y1="184" x2="186" y2="184" stroke="#36d436" stroke-width="1.8"/>' +
      '<text x="110" y="206" text-anchor="middle" fill="#6eff5e" font-family="monospace" font-size="14" font-weight="700" letter-spacing="3">ROBCO INDUSTRIES</text>' +
    '</svg>' +
    '<div class="pip21-splash-title">PIP-BOY 2000</div>' +
    '<div class="pip21-splash-sub">PERSONAL INFORMATION PROCESSOR · MODEL 2000-VC<br>VAULT-TEC APPROVED · © 2077 ROBCO INDUSTRIES</div>' +
    '<div class="pip21-log" style="margin-top:.4cqw">' + clk.date + ' · ' + clk.time + '</div>' +
  '</div>';
}
window.pipBoySplashHtml2274 = pipBoySplashHtml2274;

function startPipBoyScreensaver2274(cv) {
  if (!cv || !cv.isConnected || reduced) return;
  if (pipSaverRaf2274) { cancelAnimationFrame(pipSaverRaf2274); pipSaverRaf2274 = 0; }
  cv.classList.add('on');
  const g = cv.getContext('2d');
  const W = cv.width, H = cv.height;
  // Authentic Fallout 2 pipboyRenderScreensaver: 16 falling phosphor bombs drifting diagonally down-left
  const bombs = Array.from({ length: 16 }, (_, idx) => ({
    x: ((idx * 97 + 40) % (W + 80)) - 10,
    y: ((idx * 73 + 25) % (H - 50)),
    vx: -(0.85 + (idx % 4) * 0.22),
    vy: 1.25 + (idx % 5) * 0.24,
    sc: 0.78 + (idx % 3) * 0.2
  }));
  const drawBomb = (x, y, s) => {
    g.save();
    g.translate(x, y);
    g.rotate(0.58);
    g.scale(s, s);
    g.strokeStyle = '#48ff48';
    g.fillStyle = 'rgba(48,255,48,.16)';
    g.lineWidth = 1.6;
    // Bomb body
    g.beginPath();
    g.ellipse(0, 0, 7, 13, 0, 0, Math.PI * 2);
    g.fill(); g.stroke();
    // Tail fins
    g.beginPath();
    g.moveTo(-5, -11); g.lineTo(-9, -19); g.lineTo(9, -19); g.lineTo(5, -11);
    g.stroke();
    g.beginPath(); g.moveTo(0, -13); g.lineTo(0, -20); g.stroke();
    // Nose band
    g.beginPath(); g.moveTo(-6, 5); g.lineTo(6, 5); g.stroke();
    g.restore();
  };
  const step = () => {
    if (!cv.isConnected || !cv.classList.contains('on')) { pipSaverRaf2274 = 0; return; }
    g.fillStyle = 'rgba(2, 12, 3, 0.28)';
    g.fillRect(0, 0, W, H);
    for (const b of bombs) {
      b.x += b.vx; b.y += b.vy;
      if (b.y > H + 30 || b.x < -30) { b.x = 60 + Math.random() * (W + 80); b.y = -24; }
      drawBomb(b.x, b.y, b.sc);
    }
    g.fillStyle = '#38d838';
    g.font = 'bold 13px monospace';
    g.textAlign = 'center';
    g.fillText('PIP-BOY 2000 STANDBY · MOVE OR PRESS ANY KEY', W / 2, H - 18);
    pipSaverRaf2274 = requestAnimationFrame(step);
  };
  g.fillStyle = '#020c03';
  g.fillRect(0, 0, W, H);
  pipSaverRaf2274 = requestAnimationFrame(step);
}

function mountPipBoyShell2274(onTab) {
  stopPipBoyIdle2274();
  modal.dataset.plate = 'ui_pipboy2000_plate';
  const shell = pane.querySelector('.pip21-shell');
  if (!shell) return;
  // Clear native <dialog>.showModal() auto-focus ring from top-left Alarm Bell when opening other tabs
  if (modal.contains(document.activeElement)) document.activeElement.blur();
  requestAnimationFrame(() => {
    if (document.activeElement && modal.contains(document.activeElement) && !tabFocus) {
      document.activeElement.blur();
    }
  });
  pane.querySelectorAll('[data-ptab]').forEach(b => {
    b.onclick = () => onTab(b.dataset.ptab);
  });
  const closeBtn = pane.querySelector('[data-pip-close]');
  if (closeBtn) closeBtn.onclick = () => { audio.play('ui'); hide(); };
  const cluesBtn = pane.querySelector('[data-pip-clues]');
  if (cluesBtn) {
    cluesBtn.onclick = () => {
      audio.play('denied');
      const crt = pane.querySelector('.pip21-crt');
      if (!crt) return;
      let toast = crt.querySelector('.pip21-toast');
      if (!toast) {
        toast = document.createElement('div');
        toast.className = 'pip21-toast';
        crt.prepend(toast);
      }
      toast.textContent = 'ERR 0x04 — CLUES module socket damaged beyond repair. Contact Vault-Tec Robotics.';
      crt.scrollTop = 0;
    };
  }
  const saver = pane.querySelector('.pip21-saver');
  const armIdle = () => {
    if (pipIdleTimer2274) clearTimeout(pipIdleTimer2274);
    if (saver && saver.classList.contains('on')) {
      saver.classList.remove('on');
      if (pipSaverRaf2274) { cancelAnimationFrame(pipSaverRaf2274); pipSaverRaf2274 = 0; }
    }
    if (!reduced && saver && shell.isConnected) {
      pipIdleTimer2274 = setTimeout(() => {
        if (modal.open && saver.isConnected) startPipBoyScreensaver2274(saver);
      }, 60000);
    }
  };
  const onActivity = () => armIdle();
  shell.addEventListener('pointerdown', onActivity);
  shell.addEventListener('pointermove', onActivity);
  shell.addEventListener('wheel', onActivity, { passive: true });
  window.addEventListener('keydown', onActivity);
  pipSaverCleanup2274 = () => {
    shell.removeEventListener('pointerdown', onActivity);
    shell.removeEventListener('pointermove', onActivity);
    shell.removeEventListener('wheel', onActivity);
    window.removeEventListener('keydown', onActivity);
  };
  window.triggerPipBoySaver2274 = () => { if (saver && saver.isConnected) startPipBoyScreensaver2274(saver); };
  armIdle();
}
window.mountPipBoyShell2274 = mountPipBoyShell2274;

// Local automaps share the player's discoveries. Store small horizontal
// strips in world coordinates, independent of zoom, canvas size and camera.
// A half-hex sample lets the mask follow the staggered floor at doorways.
function automapRoom2274(z,p) {
  return z.mapper?.roomAt?.(p) || window.districtRoom2274?.(z,p)?.id;
}
function rememberMap2274() {
  const z=window.SERVANTS_ZONES?.[window.ACTIVE_ZONE_ID];
  if(!z||!player?.cell||!state)return;
  const map=z.mapper?.scene?.map;
  const key=window.ACTIVE_ZONE_ID+'@'+(map?.elevation??z.elevation??0);
  const survey=(state.automap??={})[key]??={rows:{},rooms:[]};
  const room=automapRoom2274(z,player.cell);
  if(room&&!survey.rooms.includes(room))survey.rooms.push(room);
  const col=Math.floor(player.cell.x/42),row=Math.floor(player.cell.y/16);
  // This chart uses a local neighborhood, not the original 200x200 grid.
  const cols=Math.ceil(z.width/42),rows=Math.ceil(z.height/16);
  for(let y=Math.max(0,row-12);y<=Math.min(rows-1,row+12);y++){
    const span=12-Math.ceil(Math.abs(y-row)/2);
    const a=Math.max(0,col-span),b=Math.min(cols,col+span+1);
    if(b<=a)continue;
    const line=survey.rows[y]||'';
    if(line.length>=b&&!line.slice(a,b).includes('0'))continue;
    survey.rows[y]=line.slice(0,a).padEnd(a,'0')+'1'.repeat(b-a)+line.slice(b);
  }
  return survey;
}
function motionContacts2274(z) {
  // The scanner can see living creatures under roofs. A hidden or retired
  // actor, trap, item or corpse is not a live contact (automap.cc 524).
  const party=companionsPresentHere2274();
  const all=new Set([...getZoneHumanCombatants(z.id),...party]);
  if(foeAlive())all.add(state.combat.foe);
  const dog=yardDog.here();
  if(dog)all.add(dog);
  return [...all].filter(t=>t&&!t.dead&&!t.hidden&&!t.withdrawn&&!t.separated&&t.hp>0&&
    Number.isFinite(t.x)&&Number.isFinite(t.y)&&(!t.zoneId||t.zoneId===z.id)&&
    (!t.waitingZone||t.waitingZone===z.id)&&!t.hiddenWhen?.()&&(!t.showWhen||t.showWhen()));
}
function scanControls2274(pip=false) {
  return '<button type="button" data-scan '+(pip?'class="pip21-mini-btn"':'')+
    ' aria-keyshortcuts="S">S · Scan</button> <span data-sweep role="status"></span>';
}
function mountAutomap2274(cv,request) {
  const button=pane.querySelector('[data-scan]'),status=pane.querySelector('[data-sweep]');
  const owner=state,zone=window.ACTIVE_ZONE_ID;
  let active=false;
  const paint=()=>renderPipAutomap2274(cv,active);
  function scan(copy){
    if(active||!cv.isConnected||state!==owner||window.ACTIVE_ZONE_ID!==zone)return;
    const id='motionSensor';
    const hand=state.hands.findIndex((item,i)=>item===id&&(copy==null||loadIndex2274(state,id,i)===copy));
    if(hand<0||!(state.bag[id]>0)){
      status.textContent=state.bag[id]?'Equip the sensor in a hand.':'No motion sensor equipped.';
      return;
    }
    const unit=useDevice2274(id,hand);
    if(!unit){status.textContent='No charges left.';return;}
    active=true;
    button.disabled=true;
    status.textContent='Sweep active · '+unit.charges+' charges left';
    paint();
  }
  button.onclick=()=>scan();
  paint();
  if(request?.sensor)scan(request.copy);
  return paint;
}
function renderPipAutomap2274(cv,scan=false) {
  const z=window.SERVANTS_ZONES?.[window.ACTIVE_ZONE_ID];
  if(!cv||!z)return;
  const survey=rememberMap2274();
  if(!survey)return;
  const g=cv.getContext('2d'),w=cv.width,h=cv.height;
  const m=z.mapper,map=m?.scene?.map;
  const pip=cv.classList.contains('pip21-automap-cv');
  const knownRoom=id=>!id||survey.rooms.includes(id)||!!state.story?.seenRooms?.[z.id+'/'+id];
  const seen=p=>{
    if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.hidden||
      typeof p.hiddenWhen==='function'&&p.hiddenWhen()||typeof p.showWhen==='function'&&!p.showWhen())return false;
    const room=automapRoom2274(z,p);
    return knownRoom(room)&&(survey.rows[Math.floor(p.y/16)]?.[Math.floor(p.x/42)]==='1'||
      !!room&&!!state.story?.seenRooms?.[z.id+'/'+room]);
  };
  // Fit the discovered part of a large district. A scan can show remote
  // points without writing them or their surroundings to the saved map.
  const contacts=scan?motionContacts2274(z):[];
  const rows=Object.entries(survey.rows);
  let left=player.x,right=left,top=player.y,bottom=top;
  function include(x,y){
    left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
  }
  for(const [y,bits] of rows){
    include(bits.indexOf('1')*42,y*16);
    include(bits.length*42,y*16+16);
  }
  for(const t of contacts)include(t.x,t.y);
  const width=Math.min(z.width,Math.max(1672,right-left+220));
  const height=Math.min(z.height,Math.max(941,bottom-top+150));
  const scale=Math.min((w-10)/width,(h-10)/height);
  const ox=(w-width*scale)/2-scale*Math.max(0,Math.min(z.width-width,(left+right-width)/2));
  const oy=(h-height*scale)/2-scale*Math.max(0,Math.min(z.height-height,(top+bottom-height)/2));
  g.save();
  g.fillStyle=pip?'#031103':'#0f1916';g.fillRect(0,0,w,h);
  g.save();g.translate(ox,oy);g.scale(scale,scale);
  // Clip before drawing the plate, including pre-rendered survey floors.
  g.beginPath();
  for(const [y,bits] of rows){
    let start=-1;
    for(let x=bits.indexOf('1');x<=bits.length;x++){
      if(bits[x]==='1'&&knownRoom(automapRoom2274(z,{x:x*42+21,y:y*16+8}))){
        if(start===-1)start=x;
      }else if(start!==-1){
        g.rect(start*42,y*16,(x-start)*42,16);start=-1;
      }
    }
  }
  for(const b of z.buildings||[]){
    if(!window.knownRoom(z,b)||!b.interiorPoly?.length)continue;
    const [start,...rest]=b.interiorPoly;
    g.moveTo(...start);
    for(const p of rest)g.lineTo(...p);
    g.closePath();
  }
  g.clip();
  g.fillStyle=pip?'#0d3814':'#263c34';g.fillRect(0,0,z.width,z.height);
  g.filter=pip?'grayscale(1) sepia(1) hue-rotate(68deg) saturate(3.2) contrast(1.38) brightness(.52)':
    'grayscale(1) contrast(1.3) brightness(.5)';
  const plate=$('#plate');
  if(m?.ground?.surveyFloor)m.ground.surveyFloor(g);
  else if(plate?.naturalWidth||plate?.width&&!plate.src)g.drawImage(plate,0,0,z.width,z.height);
  g.filter='none';
  g.fillStyle=pip?'#68ff5c38':'#b0c1a057';g.strokeStyle=pip?'#68ff5c':'#dbd6b2';g.lineWidth=4;
  for(const e of m?.scene?.groundObjects||[]){
    if(!e.solid||!seen(e.o))continue;
    for(const shape of e.shapes){
      g.beginPath();for(const p of shape)g.lineTo(p.x,p.y);g.closePath();g.fill();
      if(e.p.layer==='walls')g.stroke();
    }
  }
  g.restore();
  if(pip){
    g.strokeStyle='rgba(54,212,54,.14)';
    for(let x=45;x<w;x+=45){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke();}
    for(let y=38;y<h;y+=38){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke();}
  }
  function mark(p,label,color,live=false){
    if(!live&&!seen(p))return;
    const x=ox+p.x*scale,y=oy+p.y*scale;
    if(x<0||x>w||y<0||y>h)return;
    g.fillStyle=color;g.strokeStyle='#0c120b';g.lineWidth=pip?3:4;
    g.beginPath();g.arc(x,y,pip?5:7,0,7);g.stroke();g.fill();
    if(!label)return;
    g.font=pip?'bold 12px monospace':'bold 16px Panel, sans-serif';g.textAlign='center';
    const pad=g.measureText(label).width/2+5;
    const tx=Math.max(pad,Math.min(w-pad,x)),ty=Math.max(16,y-12);
    g.strokeText(label,tx,ty);g.fillText(label,tx,ty);
  }
  if(window.mapperSession&&map){
    for(const e of map.exits||[]){
      const door=z.zoneProps['way-'+e.id];
      if(door&&!e.hidden&&!door.hidden&&!door.hiddenWhen?.()&&(!door.showWhen||door.showWhen()))
        mark(door.goal,e.label,'#a7dc8d');
    }
    for(const o of map.objects)if(o.landmark)mark(o,o.landmark,'#dedabe');
  }else{
    if(z.id==='processingGate'&&!state.story?.workStreet){
      for(const [id,label] of Object.entries({cache:'Locker',hatch:'Annex',console:'Terminal'}))
        mark(targets[id],label,'#98ef6a');
    }else if(z.id==='processingAnnex'){
      for(const [id,label] of Object.entries({hatch:'Exit',console:'Intake',pump:'Conduit'}))
        mark(fittings[id],label,'#98ef6a');
    }else for(const p of Object.values(z.zoneProps||{}))mark(p,p.name?.split(' ')[0],'#98ef6a');
    for(const e of z.exits||[])mark(e,e.label||'EXIT',e.kind==='world'?'#ff7848':'#68ff7c');
  }
  for(const t of contacts)mark(t,null,t.hostile||t===state.combat.foe?'#ff3b30':'#4ce0ff',true);
  mark(player,'You','#ffcd51',true);
  g.restore();
}
window.renderPipAutomap2274=renderPipAutomap2274;

function syncSky21() {
  let el = $('#sky21');
  if (!el && $('#world')) {
    el = document.createElement('div');
    el.id = 'sky21';
    el.setAttribute('aria-hidden', 'true');
    $('#world').append(el);
  }
  if (!el) return;
  const skyZone=window.SERVANTS_ZONES?.[window.ACTIVE_ZONE_ID];
  const inside=state?.room||skyZone?.indoor||skyZone?.mapper?.lighting;
  const minute=((state.clockMin%1440)+1440)%1440;
  // Synchronize lighting with guard curfew. Leave interior lamps independent.
  const period=inside?'':minute<360||minute>=1200?'night21':
    minute<480?'dawn21':minute>=1050?'dusk21':'';
  const strength=period==='dawn21'?.48*(480-minute)/120:
    period==='dusk21'?.17+.46*(minute-1050)/150:period==='night21'?.74:0;
  if(el.className!==period)el.className=period;
  el.style.opacity=String(strength);
}

// A single short, non-interactive transition even when one action advances
// several clock ticks. A popover keeps it above the native Pip-Boy dialog.
let clockCurtain21;
function timePassage21(){
  if(reduced||!document.body||document.hidden)return;
  if(!clockCurtain21){
    const el=clockCurtain21=document.createElement('div');
    el.id='clockCurtain21';el.setAttribute('aria-hidden','true');
    if(el.showPopover)el.popover='manual';
    document.body.append(el);
  }
  const el=clockCurtain21;
  if(el.getAnimations().length)return;
  if(el.showPopover&&!el.matches(':popover-open'))el.showPopover();
  const fade=el.animate([{opacity:0},{opacity:.99,offset:.27},{opacity:.99,offset:.5},{opacity:0}],
    {duration:740,easing:'ease-in-out'});
  fade.onfinish=fade.oncancel=()=>{if(el.hidePopover&&el.matches(':popover-open'))el.hidePopover()};
}
function advanceClock21(minutes, options = {}) {
  if (!state || !(minutes > 0) || !Number.isFinite(minutes)) return 0;
  if (minutes >= 10) timePassage21();
  return advanceTicks2274(Math.round(minutes * 600), options).poison;
}
// CE uses ten ticks per second. Keep the minute visible to existing scripts
// and save the remainder. Never start a second clock for combat or travel.
function gameTicks2274(s = state) {
  return (s.clockMin ?? 360) * 600 + (s.clockTick || 0);
}
function nextTick2274(s, now, end) {
  let next = end;
  const deadline = t => { if (t > now && t < next) next = t; };
  const seconds = n => deadline(now - now % 10 + n * 10);
  if (s.poison) seconds(s.poisonSeconds || poisonDelay2274(s.poison));
  if (s.antidoteSeconds?.length) seconds(s.antidoteSeconds[0]);
  for (const d of s.superBacklash || []) d.seconds == null ? deadline(d.atMin*600) : seconds(d.seconds);
  for (const d of s.radFlush || []) deadline(d.tick ?? d.at * 600);
  for (const d of s.flares || []) deadline(d.untilTick ?? d.until * 600);
  for (const m of Object.values(s.merchants || {})) {
    if (m && !m.personalNpc && !m.isAlly) deadline(((m._lastRestockMin ?? s.clockMin) + 4320)*600);
  }
  for (const sheet of [s.chems?.active,s.chems?.legacyUntil])
    for (const t of Object.values(sheet||{})) deadline(t*600);
  for (const d of s.chems?.radXDoses || []) { deadline(d.half * 600); deadline(d.end * 600); }
  for (const d of s.events2274 || []) deadline(d.due);
  if (s.sneak) deadline(s.sneakDue);
  const day = Math.floor(now / 864000) * 864000;
  for (const hour of [7,8,18,21,24]) deadline(day + hour * 36000);
  return next;
}
function schedule2274(kind, owner, delay, data = {}, s = state) {
  if (!Number.isSafeInteger(delay) || delay <= 0) throw Error('Invalid game time');
  const id = s.eventSerial = (s.eventSerial || 0) + 1;
  (s.events2274 ??= []).push({id,kind,owner,due:gameTicks2274(s)+delay,data});
  s.events2274.sort((a,b)=>a.due-b.due || a.id-b.id);
  return id;
}
function cancelEvent2274(id, s = state) {
  if (s.events2274) s.events2274 = s.events2274.filter(e => e.id !== id);
}
function advanceTicks2274(ticks, {rest = false, combat = false, treatment = false} = {}) {
  if (!Number.isSafeInteger(ticks) || ticks < 0) throw Error('Invalid elapsed time');
  const s = state, start = gameTicks2274(s), end = start + ticks;
  let now = start, poison = 0, interrupted = false;
  if (s.merchants && typeof tickMerchantRestock2274 === 'function') tickMerchantRestock2274();
  while (now < end && state === s && s.hp > 0 && !s.ending) {
    const to = nextTick2274(s, now, end), before = s.hp;
    const seconds = Math.floor(to / 10) - Math.floor(now / 10);
    const minutes = Math.floor(to / 600) - Math.floor(now / 600);
    now = to;
    s.clockMin = Math.floor(now / 600); s.clockTick = now % 600;
    if (s.weapons?.geigerCounter) tickGeiger2274(s, now);
    // On ties an antidote precedes poison. Injury precedes recovery.
    if (seconds) poison += tickPoison16(combat, seconds) || 0;
    if (seconds && s.hp > 0) tickSuperStimpak2274(seconds / 60, false);
    if (s.hp > 0) {
      tickRadiation2274(minutes);
      if (typeof tickChems2274 === 'function') tickChems2274();
      if (typeof tickFlares2274 === 'function') tickFlares2274(minutes);
      if (minutes && typeof tickMerchantRestock2274 === 'function') tickMerchantRestock2274();
    }
    while (s.hp > 0 && s.events2274?.[0]?.due <= now) {
      const event = s.events2274.shift();
      applyTimedEvent2274(event,s);
    }
    if (s.sneak && s.sneakDue <= now && typeof checkSneak2274 === 'function') checkSneak2274();
    if (minutes && s.story?.districtLife) window.notifyDistrictLife?.('clock',minutes);
    if (s.hp <= 0 || s.ending || (rest && s.hp < before && s.hp <= 5) ||
        (treatment && (s.hp < before || inBattle() || typeof hasEngagedHostile==='function'&&hasEngagedHostile()))) { interrupted = true; break; }
  }
  if (s.treatmentHistory && typeof refreshTreatments2274==='function') refreshTreatments2274(s);
  if (s.hp <= 0) timedDefeat2274(s);
  if (Math.floor(start/600) !== s.clockMin) syncSky21();
  return {elapsed:now-start,poison,interrupted:interrupted || now < end};
}
function applyTimedEvent2274(event,s) {
  // Missing or retired owners never fall back to the player.
  if (event.kind === 'fuse' && typeof fireFuse2274 === 'function') fireFuse2274(event,s);
  if (event.kind === 'recover' && typeof recoverActor2274 === 'function') recoverActor2274(event,s);
  if (event.kind === 'chem' && event.data?.partyDose && typeof expirePartyDose2274 === 'function')
    return expirePartyDose2274(event,s);
  if (event.kind === 'radiation') return radiationEvent2274(event,s);
  if (['chem','withdrawal'].includes(event.kind) && typeof doseStage2274 === 'function') doseStage2274(event,s);
}
function timedDefeat2274(s) {
  if (s.timedDefeat) return;
  s.timedDefeat = true;
  if (inBattle()) {
    if (s.combat.action?.kind !== 'down') {
      s.combat.faceDown = true; nextAction('down',.67); audio.play('defeat');
    }
    return;
  }
  if (typeof show !== 'function') return;
  // Let the interrupted operation close its own menu first.
  queueMicrotask(()=>{
    if (state !== s || s.hp > 0) return;
    hide(); audio.play('defeat');
    const load = () => window.openFieldRecords2274 ? window.openFieldRecords2274() : openSaveLoad21('load',menu);
    show('Servants of the Gate   /   Defeated','You have died','Return to a saved game.',
      [['Load game.',load,'gold']], '', 'defeatPanel',load);
  });
}

let pipTab21 = 'status';

function canRest21() {
  if (inBattle()) return { ok: false, why: 'You cannot rest during combat.' };
  if (hasEngagedHostile()) return { ok: false, why: 'You cannot rest while hostiles are nearby.' };
  if (window.ACTIVE_ZONE_ID === 'processingGate' && !state.room && foeAlive()) {
    const path = findPath(player.cell, state.combat.foe.cell);
    if (path.length && path.length <= 5) return { ok: false, why: 'You cannot rest with a hostile radscorpion nearby.' };
  }
  if (typeof getZoneHumanCombatants === 'function') {
    const threat = getZoneHumanCombatants().find(t => !t.dead && t.hp > 0 && !(t.ko > 0) &&
      (t.hostile || t.isWild || t.isRat || t.skin === 'Radscorpion' || t.faction === 'creature') &&
      typeof localRange === 'function' && localRange(t, player) <= 8);
    if (threat) return { ok: false, why: 'You cannot rest with hostiles or wild creatures nearby.' };
  }
  return { ok: true };
}

// pipboy.cc accumulates minutes for the current Pip-Boy session. The
// party heals on complete three-hour boundaries, using individual rates.
let pipRestMinutes2274 = 0;
function restElapsed2274(minutes, advance, {until = '', carry = 0} = {}) {
  const s = state, startTick=gameTicks2274(s);
  const members = allCompanions2274(s).filter(m => !m.dead && !m.downed && m.hp > 0);
  const needsCare = () => s.hp < s.maxHP || (until === 'party' && members.some(m => m.hp < m.maxHP));
  let elapsed = 0, healed = 0, poisonDmg = 0, interrupted = false;
  while (elapsed < minutes && s.hp > 0 && (!until || needsCare())) {
    let step = Math.min(minutes - elapsed, 180 - carry);
    // Integer-minute campaign clock. Wake on the first poison event
    // taking the player to five HP or less, before awarding recovery.
    if (s.poison > 0 && s.hp <= 5 + Math.ceil(s.poison / 2)) {
      step = Math.min(step, Math.ceil((s.poisonSeconds || poisonDelay2274(s.poison)) / 60));
    }
    const tick = gameTicks2274(s), health = s.hp;
    const damage = advance(step) || 0;
    const actual = gameTicks2274(s) - tick;
    poisonDmg += damage;
    elapsed += Math.ceil(actual / 600);
    carry += Math.floor(actual / 600);
    if (actual < step*600 || s.hp <= 0 || (s.hp < health && s.hp <= 5)) {
      interrupted = true;
      carry = 0;
      break;
    }
    if (carry < 180) continue;
    carry = 0;
    const rate = healingRate2274(s);
    const gain = Math.min(Math.max(0, s.maxHP - s.hp), rate);
    s.hp += gain;
    healed += gain;
    for (const m of members) {
      if (m.dead || m.downed || m.hp <= 0 || m.hp >= m.maxHP) continue;
      const en = m.endurance ?? m.profile?.endurance;
      // Original campaign companions without an authored stat retain
      // the established shared rate until they have their own sheet.
      const ownRate = m.healingRate ?? (en == null ? rate : Math.max(1, Math.floor(en / 3)));
      m.hp = Math.min(m.maxHP, m.hp + ownRate);
    }
  }
  return {elapsed, elapsedTicks:gameTicks2274(s)-startTick, carry, healed, poisonDmg, interrupted};
}

function restAlarm2274(minutes, until = '') {
  // Keep the campaign's one-day limit so summons and deadlines can run.
  const report = restElapsed2274(until ? 1440 : minutes, n => {
    const damage = advanceClock21(n,{rest:true});
    tickChems2274();
    return damage;
  }, {until, carry: pipRestMinutes2274});
  pipRestMinutes2274 = report.carry;
  return report;
}

function restPipBoy21(minutes, untilHealed = false) {
  const gate = canRest21();
  if (!gate.ok) { audio.play('denied'); update(gate.why); openPipBoy21('rest'); return; }
  const {elapsed, elapsedTicks, healed, poisonDmg, interrupted} = restAlarm2274(minutes, untilHealed ? 'self' : '');
  if (elapsed) {
    audio.play(interrupted ? 'denied' : 'skillOk');
    update('Rested ' + (elapsedTicks%600?elapsedTicks/10+' s.':elapsed+' min.') + (healed ? ' Recovered ' + healed + ' HP.' : '') + (poisonDmg ? ' Suffered ' + poisonDmg + ' poison damage.' : ''));
    renderVitals();
  }
  if (interrupted) return hide();
  openPipBoy21('rest');
}

function openPipBoy21(tab = pipTab21) {
  if (!ready || gate18) return;
  pipTab21 = tab;
  startAudio(); audio.play('ui');
  const [goal, goalId] = objective();
  const clk = formatClock21();
  const quests = [
    { title: 'Speak with Ma Tibbett & get Station Key', done: !!(state.key || state.picked), note: 'Ma Tibbett holds the brass station key by the bunker doors (or use Lockpick).' },
    { title: 'Prime the Main Pump', done: !!state.primed, note: 'Use the red handwheel on the left with a wrench or Repair skill.' },
    { title: 'Optional · Restore Reserve Rain Tank (6 Bar)', done: !!state.reserve, note: state.tag ? 'Balance the 2 and 4 bar valves at the pump.' : 'Check the rain-tank screen inside the pump house (or Science on terminal).' },
    { title: 'Optional · Radscorpion Venom for Mercy Clinic', done: !!state.antidote, note: state.bag.tail ? 'Deliver the scorpion tail to Nurse Ceniceros.' : 'Defeat the radscorpion and loot its tail.' },
    { title: 'Dispatch Station 07 Water', done: !!state.ending, note: 'Choose Dry Lake, Mercy Clinic, or both tanks at the green Dispatch Terminal.' }
  ];

  let body = '';
  if (tab === 'status') {
    body = '<h4>Status · Pump Station 07</h4>' +
      quests.map(q => '<div class="pip21-quest ' + (q.done ? 'done21' : '') + '"><strong>' + (q.done ? '✓ ' : '▸ ') + q.title + '</strong><span>' + q.note + '</span></div>').join('') +
      '<h4>Recent Log</h4>' +
      state.history.slice(-8).reverse().map(x => '<p class="pip21-log">* ' + x + '</p>').join('');
  } else if (tab === 'map') {
    body = '<h4>Automap · ' + (state.room ? 'Pump House' : 'Station Yard') + '</h4>' +
      '<canvas class="auto16" width="836" height="470" aria-label="Pip-Boy Automap"></canvas>' +
      '<p class="pip21-log">Gold · You &nbsp; Green · Sites &nbsp; '+scanControls2274(true)+'</p>';
  } else if (tab === 'archives') {
    body = '<h4>Archives &amp; Holodisks</h4>' +
      '<div class="pip21-archive"><b>05:40 · SHIFT TRANSFER NOTICE</b>At 05:40 a courier died wearing your number. At 06:00 you got the shift. Dry Lake paid in advance for Pump Station 07’s last tank. Mercy Clinic has twelve patients and a cracked cistern.</div>' +
      '<div class="pip21-archive"><b>PUMP STATION 07 · OPERATING MANUAL</b>Main line requires brass key unlock and steam-gland bleed before dispatch. Reserve rain tank line is isolated behind the blast doors; pressure setpoint is printed on the indoor maintenance screen.</div>' +
      (state.tag ? '<div class="pip21-archive"><b>HOLODISK · RAIN-TANK TELEMETRY (6 BAR)</b>Recovered setpoint: engage the 2 bar and 4 bar regulator valves simultaneously to equalize reserve flow to 6 bar.</div>' : '');
  } else {
    const restGate = canRest21();
    const hr = healingRate2274(state);
    body = '<h4>Alarm Clock · Rest</h4>' +
      '<p class="pip21-log">Healing Rate: ' + hr + ' HP per 3 hours rested.' + (state.poison ? ' Poison severity: ' + state.poison + '.' : '') + '</p>' +
      (!restGate.ok ? '<p class="pip21-log" style="color:#ff7e5e">! ' + restGate.why + '</p>' : '') +
      '<div class="pip21-restgrid">' +
      [['Rest 10 minutes', 10, false], ['Rest 30 minutes', 30, false], ['Rest 1 hour', 60, false], ['Rest 3 hours', 180, false], ['Rest 6 hours', 360, false], ['Rest until healed', 0, true]]
        .map(([lbl, mins, uh]) => '<button type="button" data-rest="' + mins + '" data-uh="' + (uh ? '1' : '0') + '"' + (restGate.ok ? '' : ' disabled') + '>' + lbl + '</button>').join('') +
      '</div>';
  }

  const html = buildPipBoyShell2274(tab, body, clk);

  const choices = [
    ...(goalId && !inBattle() ? [[goal, () => { hide(); go(goalId); }, 'gold']] : []),
    ...(tab === 'map' ? [[gridOn ? 'Hide yard grid.' : 'Show yard grid.', () => { hide(); toggleGrid(); }]] : []),
    ['Close Pip-Boy.', hide]
  ];
  show('PIP-BOY 2000   /   ROBCO INDUSTRIES', 'Personal Information Processor', '', choices, html, 'pip21');
  mountPipBoyShell2274(nextTab => openPipBoy21(nextTab));
  pane.querySelectorAll('[data-rest]').forEach(b => {
    b.onclick = () => restPipBoy21(Number(b.dataset.rest), b.dataset.uh === '1');
  });
  if (tab === 'map') {
    mountAutomap2274($('.auto16'));
  }
}

// === 6. Classic Fallout 2 Barter System (inventory.cc barter formula + Faction Reputation modifier) ===
function merchantRepScore2274(merchantId) {
  const rep = state?.story?.rep;
  if (!rep) return 0;
  if (merchantId === 'bram') return Math.round(((rep.stacks || 0) + (rep.vaultCity || 0)) / 2);
  // Preserve the old quote in a save with no teamster history.
  if (['caravanDay2','caravanUnder','bramUnder'].includes(merchantId))
    return (rep.vaultCity || 0)+(rep.caravan || 0);
  return rep.vaultCity || 0;
}

function merchantReactionAdj2274(merchantId) {
  if (!state) return 0;
  const actor = typeof resolveMerchantActor2274 === 'function' ? resolveMerchantActor2274(merchantId, state.merchants?.[merchantId]) : null;
  const key = actor?.key || merchantId;
  const stored = state.npcReaction?.[key] || 0;
  let mod = stored;
  if (hasTrait21('sexAppeal') && actor) {
    const pSex = femaleClaimant(state.profile) ? 'female' : 'male';
    const nSex = typeof npcSex2274 === 'function' ? npcSex2274(actor) : 'male';
    mod += (pSex !== nSex ? 15 : -15);
  }
  if (!mod) return 0;
  // reaction.cc reactionTranslateValue and inventory.cc 5091.
  return mod > 10 ? -15 : mod <= -10 ? 25 : 0;
}

const USED_PRICES21 = {pistol:39,jacket:28,wrench:9,spear:20,sharpenedSpear:30,throwingSpear:18,leather:95,smg10:145,combat:365,plasmaPistol:440,laserRifle:620};
// inventory.cc 4673, party_member.cc 1182. A waiter or an incapacitated
// companion cannot help negotiate. Keep each follower's own skill sheet.
function partySkill2274(id, own = skillVal16(id)) {
  let value = Math.max(0, own);
  for (const cp of companionsPresentHere2274()) {
    if (cp.waitingZone || cp.hostile || cp.downed || cp.ko || cp.stun || cp.prone ||
        cp.hidden || !(cp.hp > 0)) continue;
    if (Number.isFinite(cp.skills?.[id])) value = Math.max(value, cp.skills[id]);
  }
  return value;
}
// The used counter keeps its existing local appraisal. A clip is one
// price per full box, plus the integer value of the remaining rounds.
function tradeCost2274(id, count, merchantId) {
  const item = goods[id];
  const value = (merchantId === 'bram' ? USED_PRICES21[id] : null) ?? item?.value ?? ITEM_VALUES21[id] ?? 10;
  // Keep the existing one-cap appraisal for zero-value shop sundries.
  return item?.box ? Math.floor(count * Math.round(value * item.box) / item.box) : Math.max(1, value) * count;
}
function tradeStack2274(owner, id, count, merchantId) {
  let cost = tradeCost2274(id, count, merchantId);
  if (count && magazineCapacity18(goods[id]?.weapon)) {
    for (const index of freeLoads2274(owner, id).slice(0, count)) {
      const mag = readLoad2274(owner, id, index);
      if (mag.rounds) cost += tradeCost2274(mag.ammoType, mag.rounds, merchantId);
    }
  }
  return cost;
}
function barterAsk2274(value, caps, merchantBarter = 40, merchantId = 'keeper', skill = partySkill2274('barter')) {
  const rep = merchantRepScore2274(merchantId);
  // Local standing is the campaign's scripted barter modifier.
  const standing = rep >= 0 ? -Math.min(20, rep * 4) : Math.min(25, -rep * 5);
  const perk = hasPerk2274('masterTrader') ? 25 : 0;
  const mod = (100 + standing + merchantReactionAdj2274(merchantId) - perk) * .01;
  const balanced = (160 + merchantBarter) / (160 + skill) * (value * 2);
  return Math.trunc((mod < 0 ? .0099999998 : mod) * balanced + caps);
}
function merchantBuyPrice21(itemId, merchantBarter = 40, merchantId = 'keeper') {
  return barterAsk2274(tradeCost2274(itemId, 1, merchantId), 0, merchantBarter, merchantId);
}
function playerSellPrice21(itemId, merchantBarter = 40, merchantId = 'keeper') {
  return tradeCost2274(itemId, 1, merchantId);
}

// Periodic Fallout 2 merchant restocking (every 3 in-game days = 4320 min; replenishes baseline consumables, ammo & caps only)
const RESTOCK_CONSUMABLES_2274 = new Set(['ammo','ammoAP','shells12','fmj223','smallCell','fusionCell','shot','super','soda','antidote','radX','radAway','healingPowder','beer','whiskey','flare','dynamite']);
function tickMerchantRestock2274(s = state) {
  if (!s?.merchants || typeof defaultMerchants21 !== 'function') return;
  const nowMin = s.clockMin ?? 360;
  const defaults = defaultMerchants21();
  for (const [id, m] of Object.entries(s.merchants)) {
    if (!m || m.personalNpc || m.isAlly) continue;
    const base = defaults[id];
    if (m._baseCaps == null) m._baseCaps = base?.caps ?? m.caps ?? 150;
    if (m._baseBag == null) m._baseBag = base?.bag ? { ...base.bag } : { ...(m.bag || {}) };
    if (m._lastRestockMin == null) { m._lastRestockMin = nowMin; continue; }
    if (nowMin - m._lastRestockMin < 4320) continue;
    m._lastRestockMin = nowMin;
    m.caps = Math.max(m.caps || 0, m._baseCaps);
    m.bag ??= {};
    for (const [k, qty] of Object.entries(m._baseBag)) {
      if (qty > 0 && RESTOCK_CONSUMABLES_2274.has(k)) {
        m.bag[k] = Math.max(m.bag[k] || 0, qty);
      }
    }
  }
}
window.tickMerchantRestock2274 = tickMerchantRestock2274;

function resolveMerchantActor2274(merchantId, merch, opts = {}) {
  if (opts?.actor) return opts.actor;
  if (merchantId === 'companion' || merchantId === 'ally' || opts?.ally) return state?.companion || null;
  if (merch?.actorKey && state?.npcCombat?.[merch.actorKey]) return state.npcCombat[merch.actorKey];
  const map = {
    bram: ['outerCourtyard', 'courtyardTrader', 'LongHairJacket'],
    bramUnder: ['outerCourtyard', 'courtyardTrader', 'LongHairJacket'],
    caravanDay2: ['outerCourtyard', 'caravanScout', 'LongHairJacket'],
    caravanUnder: ['outerCourtyard', 'caravanScout', 'LongHairJacket'],
    keeper: ['processingGate', 'keeper', 'Vault'],
    clerk: ['processingGate', 'clerk', 'Skirt']
  };
  const entry = map[merchantId];
  if (entry) {
    const [zId, aId, portraitHint] = entry;
    const ct = state?.npcCombat?.[typeof npcKey === 'function' ? npcKey(zId, aId) : (zId + ':' + aId)];
    const zActor = window.SERVANTS_ZONES?.[zId]?.zoneActors?.find(a => a.id === aId) ||
      (aId === 'keeper' ? window.SERVANTS_NPCS?.keeper : (typeof targets === 'object' ? targets[aId] : null));
    if (ct) return { ...zActor, ...ct, key: ct.key || (zId + ':' + aId), zoneId: ct.zoneId || zId, portrait: ct.portrait || portraitHint };
    if (zActor) return { ...zActor, key: zId + ':' + aId, zoneId: zId, portrait: zActor.portrait || portraitHint };
    return { id: aId, key: zId + ':' + aId, zoneId: zId, skin: portraitHint, portrait: portraitHint };
  }
  if (typeof merchantId === 'string' && merchantId.startsWith('npc:')) {
    return state?.npcCombat?.[merchantId.slice(4)] || null;
  }
  return { skin: merch?.skin || 'LongHairJacket', portrait: merch?.portrait || merch?.skin || 'LongHairJacket', dead: !!merch?.dead, hp: merch?.hp };
}
window.resolveMerchantActor2274 = resolveMerchantActor2274;

function openAllyTrade2274(backFn = hide, targetCp = null) {
  const cp = targetCp || state?.companion;
  if (!cp) return;
  if (typeof ensureCompanionInventory2274 === 'function') ensureCompanionInventory2274(cp);
  return openBarter21('companion', backFn, { ally: true, actor: cp });
}
window.openAllyTrade2274 = openAllyTrade2274;

function openBarter21(merchantId = 'keeper', backFn = hide, opts = {}) {
  if (!ready || inBattle() || gate18) return;
  const isAlly = !!(opts?.ally || merchantId === 'companion' || merchantId === 'ally');
  const history = opts.history || replyHistory2274;
  const origin = window.ACTIVE_ZONE_ID;
  let merch = null;
  if (isAlly) {
    const cp = opts?.actor || state.companion;
    if (!cp) return;
    if (typeof ensureCompanionInventory2274 === 'function') ensureCompanionInventory2274(cp);
    merch = {
      name: cp.name,
      barter: 0,
      get caps() { return cp.caps || 0; },
      set caps(v) { cp.caps = Math.max(0, Math.floor(v || 0)); },
      bag: cp.bag,
      isAlly: true,
      companion: cp
    };
  } else if (opts.stock) {
    merch = opts.stock;
  } else {
    if (!state.merchants) state.merchants = defaultMerchants21();
    tickMerchantRestock2274();
    merch = state.merchants[merchantId];
    if (!merch) return;
  }
  const npcActor = resolveMerchantActor2274(merchantId, merch, opts);
  const npcDead = !!(npcActor?.dead || (typeof npcActor?.hp === 'number' && npcActor.hp <= 0));
  const npcDowned = !npcDead && !!(npcActor?.downed || npcActor?.prone || (npcActor?.ko > 0));
  startAudio(); audio.play('ui');

  const pOffer = {}, mOffer = {};
  let pCaps = 0, mCaps = 0;
  let hoverLog = isAlly
    ? 'Click items to move to the offer table (large stacks & cash open quantity selector; Shift-click for all).'
    : npcDead
      ? (merch.name + ' is deceased and cannot conduct barter.')
      : 'Click items to place on the barter table (4+ stacks & Money open quantity selector; Shift-click for all, right-click to inspect).';
  let scrollState = { p: 0, m: 0 };
  let panelMode = 'barter'; // 'barter' | 'inspect'
  let barterCmd = false;
  let qtyPrompt = null; // { mode:'add'|'rem', side:0|1, key:string, max:number, value:number }
  const QTY_PROMPT_THRESHOLD = 4;

  const partner = merch.companion || merch;
  function stack(side, k, n) {
    return tradeStack2274(side ? partner : state, k, n, isAlly ? null : merchantId);
  }
  function table(side, key, delta = 0) {
    const offer = side ? mOffer : pOffer;
    let value = 0;
    for (const [k, n] of Object.entries(offer)) value += stack(side, k, n + (k === key ? delta : 0));
    if (key && !offer[key]) value += stack(side, key, delta);
    if (!side) return value + pCaps;
    return isAlly ? value + mCaps : barterAsk2274(value, mCaps, merch.barter, merchantId);
  }
  // A quantity preview is the change in the entire table, including
  // partial boxes, different magazines and the last fractional cap.
  function offerValue(key, side, n) {
    if (key === 'caps') return Math.abs(n);
    return Math.abs(table(side, key, n) - table(side));
  }
  function calcTotals() {
    return { pVal:table(0), mVal:table(1) };
  }
  function hasAnyOffer() {
    return pCaps > 0 || mCaps > 0 || Object.keys(pOffer).length > 0 || Object.keys(mOffer).length > 0;
  }
  function fmtDollar(n) {
    return '$' + Math.max(0, Math.round(n || 0));
  }
  function renderPortrait(cv) {
    if (!cv) return;
    const isComp = isAlly && merch.companion;
    const target = isComp ? merch.companion : npcActor;
    renderNpcPortrait2274(cv, target || { skin: 'LongHairJacket' }, {
      mode: isComp ? 'full' : 'head',
      weapon: isComp ? merch.companion.weapon : null,
      dead: npcDead,
      downed: npcDowned,
      dir: 3
    });
  }
  function addOffer(side, k, qty = 1) {
    if (npcDead) { audio.play('denied'); return; }
    qty = Math.max(1, Math.floor(qty || 1));
    if (k === 'caps') {
      const avail = side === 0 ? Math.max(0, (state.caps ?? 0) - pCaps) : Math.max(0, (merch.caps ?? 0) - mCaps);
      if (avail <= 0) { audio.play('denied'); return; }
      const step = Math.min(avail, qty);
      if (side === 0) pCaps += step; else mCaps += step;
      audio.play('capClink');
      hoverLog = (side === 0 ? 'Offered ' : 'Requested ') + fmtDollar(step) + '.';
      render();
      return;
    }
    const avail = side === 0 ? (loose16(state, k) - (pOffer[k] || 0)) : ((merch.bag[k] || 0) - (mOffer[k] || 0));
    if (avail <= 0) { audio.play('denied'); return; }
    const step = Math.min(avail, qty);
    const value = offerValue(k, side, step);
    if (side === 0) pOffer[k] = (pOffer[k] || 0) + step;
    else mOffer[k] = (mOffer[k] || 0) + step;
    audio.play('tick');
    hoverLog = (goods[k]?.name || k) + ' ×' + step + (isAlly ? ' staged for ally transfer.' : ' (' + fmtDollar(value) + ').');
    render();
  }
  function remOffer(side, k, qty = 1) {
    if (k === 'caps') {
      const cur = side === 0 ? pCaps : mCaps;
      if (cur <= 0) return;
      const step = qty === true ? cur : Math.min(cur, Math.max(1, Math.floor(qty || 1)));
      if (side === 0) pCaps = Math.max(0, pCaps - step);
      else mCaps = Math.max(0, mCaps - step);
      audio.play('tick');
      hoverLog = 'Removed ' + fmtDollar(step) + ' from the counter.';
      render();
      return;
    }
    const map = side === 0 ? pOffer : mOffer;
    if (!map[k]) return;
    const step = qty === true ? map[k] : Math.min(map[k], Math.max(1, Math.floor(qty || 1)));
    map[k] -= step;
    if (map[k] <= 0) delete map[k];
    audio.play('tick');
    hoverLog = 'Removed ' + (goods[k]?.name || k) + ' ×' + step + ' from the counter.';
    render();
  }
  function openQtyPicker(mode, side, key, max, initialVal) {
    if (npcDead) { audio.play('denied'); return; }
    max = Math.max(1, Math.floor(max || 0));
    if (max <= 1) {
      if (mode === 'add') addOffer(side, key, 1);
      else remOffer(side, key, 1);
      return;
    }
    const val = Math.max(1, Math.min(max, Math.floor(initialVal || 1)));
    qtyPrompt = { mode, side, key, max, value: val };
    audio.play('tick');
    render();
  }
  function stageItemAction(side, key, avail, { shiftKey = false, forcePicker = false } = {}) {
    if (key !== 'caps' && (!Object.hasOwn(goods, key) || (!isAlly && boundItem(key)))) return;
    if (npcDead || avail <= 0) { audio.play('denied'); return; }
    if (shiftKey || avail === 1) return addOffer(side, key, avail);
    const shouldPick = forcePicker || key === 'caps' || avail >= QTY_PROMPT_THRESHOLD;
    if (!shouldPick) return addOffer(side, key, 1);
    let defVal = 1;
    if (key === 'caps') {
      const t = calcTotals();
      const gap = side === 0 ? (t.mVal - t.pVal) : (t.pVal - t.mVal);
      defVal = gap > 0 ? Math.min(avail, gap) : Math.min(avail, 10);
    } else {
      defVal = Math.min(avail, Math.max(1, Math.min(avail, 1)));
    }
    openQtyPicker('add', side, key, avail, defVal);
  }
  function unstageItemAction(side, key, stagedQty, { shiftKey = false } = {}) {
    if (stagedQty <= 0) return;
    if (shiftKey || stagedQty === 1) return remOffer(side, key, stagedQty);
    if (key === 'caps' || stagedQty >= QTY_PROMPT_THRESHOLD) {
      return openQtyPicker('rem', side, key, stagedQty, stagedQty);
    }
    remOffer(side, key, 1);
  }
  function clearOffers() {
    qtyPrompt = null;
    for (const k of Object.keys(pOffer)) delete pOffer[k];
    for (const k of Object.keys(mOffer)) delete mOffer[k];
    pCaps = 0; mCaps = 0;
    audio.play('tick');
    hoverLog = 'Cleared barter table.';
    render();
  }
  function interrupted() {
    const actor = npcActor?.key && state.npcCombat?.[npcActor.key] || npcActor;
    return origin !== window.ACTIVE_ZONE_ID || state.ending || inBattle() ||
      actor && (actor.dead || actor.hostile || actor.downed || actor.ko > 0 || actor.hp <= 0);
  }
  function executeTrade() {
    if (interrupted()) return hide();
    if (npcDead) { audio.play('denied'); return; }
    const t = calcTotals();
    if (qtyPrompt || !hasAnyOffer() || !isAlly && (!pCaps && !Object.keys(pOffer).length ||
        [...Object.keys(pOffer), ...Object.keys(mOffer)].some(boundItem))) { audio.play('denied'); return; }
    if (!isAlly && t.pVal < t.mVal) {
      audio.play('denied');
      hoverLog = 'Insufficient offer — add ' + fmtDollar(t.mVal - t.pVal) + ' more in goods or money.';
      render();
      return;
    }
    const complete = planGoods2274(state, partner, pOffer, mOffer, pCaps, mCaps);
    if (!complete) {
      audio.play('denied');
      const activeGeiger = pOffer.geigerCounter > 0 && readLoads2274(state, 'geigerCounter').some(m => m?.nextDrain);
      hoverLog = activeGeiger
        ? 'Switch off your active Geiger Counter in Inventory before trading it.'
        : 'Check the offered quantities and both carrying limits.';
      render();
      return;
    }
    complete();
    opts.settled?.();
    pCaps = 0; mCaps = 0;
    if (isAlly && merch.companion) {
      const cp = merch.companion;
      for (const [k, n] of Object.entries(pOffer)) cp.playerGiven[k] = (cp.playerGiven[k] || 0) + n;
      for (const [k, n] of Object.entries(mOffer)) {
        if (!cp.bag[k]) {
          if (cp.customWeapon === k) cp.customWeapon = null;
          if (cp.weapon === k) cp.weapon = null;
          if (cp.armor === k) cp.armor = null;
          if (cp.customArmor === k) cp.customArmor = null;
        }
        if (cp.playerGiven[k] > n) cp.playerGiven[k] -= n;
        else delete cp.playerGiven[k];
      }
      for (const offer of [pOffer, mOffer]) for (const k of Object.keys(offer)) delete offer[k];
      if (typeof companionAutoEquip2274 === 'function') {
        companionAutoEquip2274(cp, { keepCurrentIfUsable: false, silent: true });
      }
      audio.play('pickup');
      const sum = typeof companionInventorySummary2274 === 'function' ? companionInventorySummary2274(cp) : null;
      hoverLog = 'Gear exchanged with ' + cp.name + (sum ? (' · Equipped: ' + sum.weaponName + ' / ' + sum.armorName + '.') : '.');
      update(hoverLog);
      renderVitals();
      render();
      return;
    }
    for (const offer of [pOffer, mOffer]) for (const k of Object.keys(offer)) delete offer[k];
    audio.play('capClink');
    hoverLog = 'Trade completed with ' + merch.name + '.';
    update(hoverLog);
    renderVitals();
    render();
  }

  function render() {
    const prevP = pane.querySelector('.b21-well-player');
    const prevM = pane.querySelector('.b21-well-npc');
    if (prevP) scrollState.p = prevP.scrollTop;
    if (prevM) scrollState.m = prevM.scrollTop;

    const { pVal, mVal } = calcTotals();
    const pBar = isAlly ? skillVal16('barter') : partySkill2274('barter');
    const fair = !npcDead && hasAnyOffer() && (isAlly || pVal >= mVal);
    const pAvail = id => loose16(state, id) - (pOffer[id] || 0);
    const mAvail = id => (merch.bag[id] || 0) - (mOffer[id] || 0);
    const pCapsAvail = Math.max(0, (state.caps ?? 0) - pCaps);
    const mCapsAvail = Math.max(0, (merch.caps ?? 0) - mCaps);
    const cpSummary = isAlly && typeof companionInventorySummary2274 === 'function' ? companionInventorySummary2274(merch.companion) : null;

    const packList = typeof playerPackList2274 === 'function'
      ? playerPackList2274(state)
      : [...order(state).filter(id => id !== 'key' && id !== 'tag' && loose16(state, id) > 0), ...(state.caps > 0 ? ['caps'] : [])];
    const mItemKeys = Object.keys(merch.bag).filter(id => goods[id] && mAvail(id) > 0);

    const mCashTile = mCapsAvail > 0
      ? `<button type="button" class="b21-slot b21-cash" data-mcash="1" draggable="true" title="Money · Click to pick amount, Shift-click all"><span class="lootArt money24" aria-hidden="true"></span><b class="b21-qty">x${mCapsAvail}</b><span class="b21-label">Money</span></button>`
      : '';

    const pTiles = packList.map(id => {
      if (id === 'caps') {
        if (pCapsAvail <= 0) return '';
        return `<button type="button" class="b21-slot b21-cash" data-pcash="1" draggable="true" title="Money · Click to pick amount, Shift-click all"><span class="lootArt money24" aria-hidden="true"></span><b class="b21-qty">x${pCapsAvail}</b><span class="b21-label">Money</span></button>`;
      }
      const qty = pAvail(id);
      if (qty <= 0 || !goods[id]) return '';
      const personal = !isAlly && boundItem(id);
      const price = offerValue(id, 0, 1);
      if (personal) {
        return `<button type="button" class="b21-slot b21-personal" data-pinv="${id}" title="${goods[id].name} · Personal papers/access (not for sale)">
          ${icon(id)}
          ${qty > 1 ? `<b class="b21-qty">x${qty}</b>` : ''}
          <span class="b21-label">${goods[id].name}</span>
          <em class="b21-price b21-nosale">PERSONAL</em>
        </button>`;
      }
      return `<button type="button" class="b21-slot" data-padd="${id}" draggable="true" title="${goods[id].name} · ${isAlly ? 'Value ' + fmtDollar(price) : 'Offer ' + fmtDollar(price)} · ${qty >= QTY_PROMPT_THRESHOLD ? 'Click to choose quantity' : 'Click +1'}, Shift+Click All">
        ${icon(id)}
        ${qty > 1 ? `<b class="b21-qty">x${qty}</b>` : ''}
        <span class="b21-label">${goods[id].name}</span>
        ${isAlly ? '' : `<em class="b21-price">${fmtDollar(price)}</em>`}
      </button>`;
    }).join('');

    const mTiles = mCashTile + mItemKeys.map(id => {
      const qty = mAvail(id);
      const price = offerValue(id, 1, 1);
      const isEqWep = isAlly && merch.companion?.weapon === id;
      const isEqArm = isAlly && merch.companion?.armor === id;
      const eqTag = (isEqWep || isEqArm) ? '<i class="b21-eq">EQ</i>' : '';
      return `<button type="button" class="b21-slot" data-madd="${id}" draggable="true" title="${goods[id].name} · ${isAlly ? 'Ally Gear' : 'Ask ' + fmtDollar(price)} · ${qty >= QTY_PROMPT_THRESHOLD ? 'Click to choose quantity' : 'Click +1'}, Shift+Click All">
        ${icon(id)}
        ${qty > 1 ? `<b class="b21-qty">x${qty}</b>` : ''}
        ${eqTag}
        <span class="b21-label">${goods[id].name}</span>
        ${isAlly ? '' : `<em class="b21-price">${fmtDollar(price)}</em>`}
      </button>`;
    }).join('');

    const pOfferTiles = (pCaps > 0
      ? `<button type="button" class="b21-offer-slot offer-chip" data-pcaps="1" title="Click to adjust amount · Shift/Right-click to clear"><span class="lootArt money24" aria-hidden="true"></span><b class="b21-qty">x${pCaps}</b><span class="b21-label">${fmtDollar(pCaps)}</span></button>`
      : '') + Object.entries(pOffer).filter(([, n]) => n > 0).map(([k, n]) =>
        `<button type="button" class="b21-offer-slot offer-chip" data-prem="${k}" title="${goods[k].name} ×${n} · ${n >= QTY_PROMPT_THRESHOLD ? 'Click to pick amount' : 'Click -1'}, Shift/Right-click clear">${icon(k)}${n > 1 ? `<b class="b21-qty">x${n}</b>` : ''}<span class="b21-label">${goods[k].name}</span></button>`
      ).join('');

    const mOfferTiles = (mCaps > 0
      ? `<button type="button" class="b21-offer-slot offer-chip" data-mcaps="1" title="Click to adjust amount · Shift/Right-click to clear"><span class="lootArt money24" aria-hidden="true"></span><b class="b21-qty">x${mCaps}</b><span class="b21-label">${fmtDollar(mCaps)}</span></button>`
      : '') + Object.entries(mOffer).filter(([, n]) => n > 0).map(([k, n]) =>
        `<button type="button" class="b21-offer-slot offer-chip" data-mrem="${k}" title="${goods[k].name} ×${n} · ${n >= QTY_PROMPT_THRESHOLD ? 'Click to pick amount' : 'Click -1'}, Shift/Right-click clear">${icon(k)}${n > 1 ? `<b class="b21-qty">x${n}</b>` : ''}<span class="b21-label">${goods[k].name}</span></button>`
      ).join('');

    const diff = pVal - mVal;
    const balanceStatus = npcDead
      ? `<span class="short21">TARGET DECEASED</span>`
      : isAlly
        ? `<span class="ok21">${hasAnyOffer() ? 'READY TO TRANSFER' : 'FREE ALLY GEAR EXCHANGE'}</span>`
        : !hasAnyOffer()
          ? `<span class="b21-muted">OFFER BALANCED ($0)</span>`
          : diff >= 0
            ? `<span class="ok21">DEAL FAIR (+${fmtDollar(diff)})</span>`
            : `<span class="short21">SHORT ${fmtDollar(-diff)}</span>`;

    const allyStatsHtml = isAlly && cpSummary ? `
      <div class="b21-ally-card">
        <div><strong>HP</strong> ${cpSummary.hp}/${cpSummary.maxHP} &nbsp; <strong>AC</strong> ${cpSummary.ac} (${cpSummary.dt}/${cpSummary.dr}%)</div>
        <div><strong>WEP</strong> ${cpSummary.weaponName}${magazineCapacity18(goods[cpSummary.weapon]?.weapon) ? ' [' + cpSummary.ammoLoaded + '+' + cpSummary.ammoReserve + ']' : ''}</div>
        <div><strong>ARM</strong> ${cpSummary.armorName} &nbsp; <strong>WT</strong> ${cpSummary.weight}/${cpSummary.carryMax} LB</div>
      </div>` : '';

    const traderTitle = merch.name.split(' — ')[0];
    const traderSub = merch.name.includes(' — ') ? merch.name.split(' — ').slice(1).join(' — ') : (isAlly ? 'Party Companion' : window.mapperSession ? 'Local trader' : 'Vault City Trader');
    const heroName = pBar > skillVal16('barter') ? 'PARTY' : (state.heroName || state.name || 'SERVANT').toUpperCase();

    const qtyModalHtml = qtyPrompt ? (() => {
      const q = qtyPrompt;
      const isCash = q.key === 'caps';
      const itemName = isCash ? 'Money' : (goods[q.key]?.name || q.key);
      const artHtml = isCash ? '<span class="lootArt money24" aria-hidden="true"></span>' : icon(q.key);
      const total = offerValue(q.key, q.side, q.mode === 'add' ? q.value : -q.value);
      const totalStr = isAlly ? 'FREE TRANSFER' : fmtDollar(total);
      const heading = q.mode === 'add'
        ? (q.side === 0 ? 'OFFER QUANTITY' : (isAlly ? 'TAKE QUANTITY' : 'REQUEST QUANTITY'))
        : 'REMOVE QUANTITY';
      return `
        <div class="b21-qty-backdrop" role="dialog" aria-modal="true" aria-label="Move items quantity selector">
          <div class="b21-qty-box">
            <div class="b21-qty-head">
              <span>${heading}</span>
              <span class="b21-qty-avail">MAX ${q.max}</span>
            </div>
            <div class="b21-qty-item">
              <div class="b21-qty-art">${artHtml}</div>
              <div class="b21-qty-info">
                <strong>${itemName}</strong>
                <span class="b21-qty-sub">${isAlly ? 'Companion Gear Exchange' : (isCash ? 'Currency · $1 each' : 'Basket value')}</span>
                <span class="b21-qty-total">TOTAL: <b id="b21-qty-sum">${totalStr}</b></span>
              </div>
            </div>
            <div class="b21-qty-controls">
              <button type="button" class="b21-qstep" data-qstep="-10">-10</button>
              <button type="button" class="b21-qstep" data-qstep="-1">−</button>
              <input id="b21-qty-input" type="number" min="1" max="${q.max}" value="${q.value}" inputmode="numeric" aria-label="Quantity">
              <button type="button" class="b21-qstep" data-qstep="1">+</button>
              <button type="button" class="b21-qstep" data-qstep="10">+10</button>
            </div>
            <div class="b21-qty-presets">
              <button type="button" class="b21-qpreset" data-qset="1">1</button>
              <button type="button" class="b21-qpreset" data-qset="${Math.max(1, Math.floor(q.max / 2))}">HALF (${Math.max(1, Math.floor(q.max / 2))})</button>
              <button type="button" class="b21-qpreset" data-qset="${q.max}">ALL (${q.max})</button>
            </div>
            <div class="b21-qty-actions">
              <button type="button" id="b21-qty-ok" class="b21-qbtn b21-qbtn-ok"><i class="b21-rivet" aria-hidden="true"></i><span>CONFIRM</span></button>
              <button type="button" id="b21-qty-cancel" class="b21-qbtn"><i class="b21-rivet b21-rivet-red" aria-hidden="true"></i><span>CANCEL</span></button>
            </div>
          </div>
        </div>`;
    })() : '';

    const html = `
      <div class="b21-shell b21-plate ${isAlly ? 'b21-ally' : ''} ${npcDead ? 'b21-dead' : ''}" data-plate="ui_barter_plate">
        <!-- ROW 1: TOP LEFT CRT TELEMETRY & BALANCE -->
        <section class="b21-zone b21-crt-left" aria-label="Trade telemetry and balance">
          <div class="b21-crt-row">
            <span class="b21-badge">${isAlly ? 'ALLY GEAR TRADE' : window.mapperSession ? 'LOCAL TRADE' : 'FALLOUT 2 BARTER'}</span>
            <span class="b21-meta">${heroName} · BARTER ${pBar}%</span>
          </div>
          <div class="b21-balance-box">
            <div class="b21-balance-row">
              <span>VALUE BALANCE</span>
              <strong class="${diff >= 0 || isAlly ? 'ok21' : 'short21'}">${isAlly ? 'FREE TRANSFER' : (diff >= 0 ? '+' : '−') + fmtDollar(Math.abs(diff))}</strong>
            </div>
            <div class="b21-balance-note">${balanceStatus}</div>
          </div>
          <div class="b21-crt-foot">
            <span>CARRY ${totalWeight21()}/${carryWeight21()} LB</span>
            <span>CASH ${fmtDollar(state.caps ?? 0)}</span>
          </div>
        </section>

        <!-- ROW 1: TOP CENTER TALKING-HEAD / PORTRAIT VIEWPORT -->
        <section class="b21-zone b21-portrait-wrap" aria-label="${merch.name} portrait">
          <canvas class="b21-portrait ${isAlly ? 'b21-portrait-full' : 'b21-portrait-head'}" width="220" height="240" aria-label="${merch.name} portrait"></canvas>
          <div class="b21-portrait-name">${traderTitle}</div>
        </section>

        <!-- ROW 1: TOP RIGHT TRADER / ALLY TELEMETRY CRT -->
        <section class="b21-zone b21-crt-right" aria-label="${isAlly ? 'Companion details' : 'Trader details'}">
          <div class="b21-crt-row">
            <span class="b21-trader-title">${traderTitle}</span>
            <span class="b21-meta">${isAlly ? 'COMPANION' : ('BARTER ' + merch.barter + '%')}</span>
          </div>
          ${allyStatsHtml || `
            <div class="b21-trader-card">
              <div class="b21-trader-sub">${traderSub}</div>
              <div class="b21-trader-stats">
                <span>STATUS <strong class="${npcDead ? 'short21' : 'ok21'}">${npcDead ? 'DECEASED' : 'READY TO DEAL'}</strong></span>
                <span>TILL <strong class="ok21">${fmtDollar(merch.caps ?? 0)}</strong></span>
              </div>
              <div class="b21-trader-hint">Click: Add / Pick Qty (4+) · Shift: All · R-Click: Inspect</div>
            </div>
          `}
        </section>

        <!-- ROW 2 · COL 1: FAR LEFT PLAYER INVENTORY WELL -->
        <div class="b21-zone b21-pane-head b21-head-player">
          <span>YOUR PACK</span>
          <output class="b21-cash-led" data-side="player-total">${fmtDollar(state.caps ?? 0)}</output>
        </div>
        <div class="b21-zone b21-well b21-well-player" data-drop="p-pack" aria-label="Your pack inventory">
          ${pTiles || '<span class="b21-empty">No tradeable items</span>'}
        </div>
        <div class="b21-zone b21-pane-foot b21-foot-player">
          <span>WT ${totalWeight21()}/${carryWeight21()} LB</span>
          <span class="b21-foot-val">STAGED ${fmtDollar(pVal)}</span>
        </div>

        <!-- ROW 2 · LEFT SCROLL ARROW SOCKETS -->
        <button type="button" class="b21-zone b21-arr b21-arr-pu" data-bscroll="p:-1" aria-label="Scroll your pack up">▲</button>
        <button type="button" class="b21-zone b21-arr b21-arr-pd" data-bscroll="p:1" aria-label="Scroll your pack down">▼</button>

        <!-- ROW 2 · COL 2: CENTER-LEFT WOODEN SLAT PLAYER OFFER BAY -->
        <div class="b21-zone b21-offer-head b21-offer-head-p">
          <span>YOUR OFFER</span>
          <span class="b21-offer-sub">${(() => { const c = Object.keys(pOffer).length + (pCaps > 0 ? 1 : 0); return c + (c === 1 ? ' SLOT' : ' SLOTS'); })()}</span>
        </div>
        <div class="b21-zone b21-offer-tray b21-offer-p" data-drop="p-offer" aria-label="Your offer table">
          ${pOfferTiles || '<span class="b21-empty">Click or drag items onto the counter</span>'}
        </div>
        <div class="b21-zone b21-offer-led b21-offer-led-p">
          <span class="b21-led-tag">OFFER</span>
          <output class="b21-led">${fmtDollar(pVal)}</output>
        </div>

        <!-- ROW 2 · COL 3: CENTER-RIGHT WOODEN SLAT TRADER/ALLY OFFER BAY -->
        <div class="b21-zone b21-offer-head b21-offer-head-m">
          <span>${isAlly ? (panelMode === 'inspect' ? 'ALLY LOADOUT' : 'ALLY OFFER') : 'TRADER OFFER'}</span>
          <span class="b21-offer-sub">${(() => { const c = Object.keys(mOffer).length + (mCaps > 0 ? 1 : 0); return c + (c === 1 ? ' SLOT' : ' SLOTS'); })()}</span>
        </div>
        <div class="b21-zone b21-offer-tray b21-offer-m" data-drop="m-offer" aria-label="${isAlly ? 'Ally offer table' : 'Trader offer table'}">
          ${panelMode === 'inspect' && allyStatsHtml
            ? `<div class="b21-ally-inspect">${allyStatsHtml}<div class="b21-ally-note">Equipped items are marked EQ in Ally Pack. Click BARTER to resume staging items.</div></div>`
            : (mOfferTiles || `<span class="b21-empty">${isAlly ? 'Select items from ally pack' : 'Select items from trader stock'}</span>`)}
        </div>
        <div class="b21-zone b21-offer-led b21-offer-led-m">
          <span class="b21-led-tag">${isAlly ? 'TAKE' : 'ASK'}</span>
          <output class="b21-led">${fmtDollar(mVal)}</output>
        </div>

        <!-- ROW 2 · RIGHT SCROLL ARROW SOCKETS -->
        <button type="button" class="b21-zone b21-arr b21-arr-mu" data-bscroll="m:-1" aria-label="Scroll trader stock up">▲</button>
        <button type="button" class="b21-zone b21-arr b21-arr-md" data-bscroll="m:1" aria-label="Scroll trader stock down">▼</button>

        <!-- ROW 2 · COL 4: FAR RIGHT TRADER / ALLY INVENTORY WELL -->
        <div class="b21-zone b21-pane-head b21-head-npc">
          <span>${isAlly ? 'ALLY PACK' : 'TRADER STOCK'}</span>
          <output class="b21-cash-led" data-side="npc-total">${fmtDollar(merch.caps ?? 0)}</output>
        </div>
        <div class="b21-zone b21-well b21-well-npc" data-drop="m-pack" aria-label="${isAlly ? 'Ally pack inventory' : 'Trader stock inventory'}">
          ${mTiles || '<span class="b21-empty">' + (isAlly ? 'Pack empty' : 'Sold out') + '</span>'}
        </div>
        <div class="b21-zone b21-pane-foot b21-foot-npc">
          <span>${isAlly && cpSummary ? ('WT ' + cpSummary.weight + '/' + cpSummary.carryMax + ' LB') : ('BARTER ' + merch.barter + '%')}</span>
          <span class="b21-foot-val">ASK ${fmtDollar(mVal)}</span>
        </div>

        <!-- ROW 3: MECHANICAL SWITCH ESCUTCHEONS (OFFER / BALANCE / CLEAR | TALK / BARTER / DONE) -->
        <button type="button" id="b21-offer" class="b21-zone b21-btn b21-btn-offer ${fair ? 'lit' : ''}" ${fair ? '' : 'disabled'}>
          <i class="b21-rivet" aria-hidden="true"></i><span>${isAlly ? 'OFFER / SWAP' : 'OFFER'}</span>
        </button>
        <button type="button" id="b21-bal" class="b21-zone b21-btn b21-btn-bal" ${npcDead ? 'disabled' : ''}>
          <i class="b21-rivet" aria-hidden="true"></i><span>${isAlly ? 'AUTO-EQUIP' : 'BALANCE $'}</span>
        </button>
        <button type="button" id="b21-clear" class="b21-zone b21-btn b21-btn-dim b21-btn-clear" ${hasAnyOffer() ? '' : 'disabled'}>
          <span>CLEAR</span>
        </button>
        <button type="button" id="b21-talk" class="b21-zone b21-btn b21-btn-talk">
          <i class="b21-rivet" aria-hidden="true"></i><span>TALK</span>
        </button>
        <button type="button" id="b21-mode" class="b21-zone b21-btn b21-btn-mode ${panelMode === 'barter' ? 'lit' : ''}">
          <i class="b21-rivet" aria-hidden="true"></i><span>${isAlly ? (panelMode === 'barter' ? 'GEAR' : 'BARTER') : 'BARTER'}</span>
        </button>
        <button type="button" id="b21-done" class="b21-zone b21-btn b21-btn-done">
          <i class="b21-rivet b21-rivet-red" aria-hidden="true"></i><span>DONE</span>
        </button>

        <!-- ROW 4: FULL-WIDTH RECESSED FALLOUT 2 CRT MESSAGE MONITOR -->
        <div class="b21-zone b21-log" aria-live="polite">
          <div class="b21-log-line">${hoverLog}</div>
          <div class="b21-log-prev">${(state.history?.[state.history.length - 1] || 'Servants of the Gate · Vault City Trade Network')}</div>
        </div>
        ${qtyModalHtml}
      </div>`;

    show((isAlly ? 'Party Trade   /   ' : 'Barter   /   ') + merch.name, isAlly ? 'Ally Gear Exchange' : 'Barter Console', '', [], html, 'barter21');

    // Render NPC/Ally Portrait (renders fallen/dead pose if dead or hp <= 0!)
    renderPortrait(pane.querySelector('.b21-portrait'));

    // Restore scroll positions & sync lit gold scroll arrows
    const wellP = pane.querySelector('.b21-well-player');
    const wellM = pane.querySelector('.b21-well-npc');
    if (wellP) wellP.scrollTop = scrollState.p;
    if (wellM) wellM.scrollTop = scrollState.m;

    const syncScrollArrows = () => {
      const pairs = [['p', wellP], ['m', wellM]];
      for (const [side, el] of pairs) {
        const up = pane.querySelector(`[data-bscroll="${side}:-1"]`);
        const dn = pane.querySelector(`[data-bscroll="${side}:1"]`);
        if (!el) continue;
        const canUp = el.scrollTop > 2;
        const canDn = el.scrollTop + el.clientHeight < el.scrollHeight - 2;
        if (up) up.classList.toggle('can-scroll', canUp);
        if (dn) dn.classList.toggle('can-scroll', canDn);
      }
    };
    if (wellP) wellP.onscroll = () => { scrollState.p = wellP.scrollTop; syncScrollArrows(); };
    if (wellM) wellM.onscroll = () => { scrollState.m = wellM.scrollTop; syncScrollArrows(); };
    requestAnimationFrame(syncScrollArrows);

    const logEl = pane.querySelector('.b21-log-line');
    const setLog = txt => { hoverLog = txt; if (logEl) logEl.textContent = txt; };

    const shell = pane.querySelector('.b21-shell');
    if (shell) {
      shell.classList.toggle('command16', barterCmd);
      shell.oncontextmenu = e => {
        e.preventDefault();
        barterCmd = !barterCmd;
        shell.classList.toggle('command16', barterCmd);
        audio.play('tick');
        setLog(barterCmd ? 'Command cursor — click to examine or hold on an item for actions. Right-click for Hand.' : 'Hand cursor — click or drag items to trade.');
      };
    }

    const wireBarterItem = (b, k, side, onHandClick, dragPayload) => {
      let holdTimer = null, didHold = false;
      b.onpointerdown = e => {
        if (e.button !== 0 || !barterCmd || qtyPrompt) return;
        didHold = false;
        clearTimeout(holdTimer);
        const cx = e.clientX, cy = e.clientY;
        holdTimer = setTimeout(() => {
          didHold = true;
          const acts = [{ icon: 'look', label: 'Examine', fn: () => { setLog(goods[k].name + ' · Wt ' + (goods[k].weight ?? 0) + ' lb · ' + (goods[k].description || '')); audio.play('tick'); } }];
          if (side === 0 && magazineCapacity18(goods[k]?.weapon) && weaponState(k).rounds > 0) {
            acts.push({ icon: 'unload', label: 'Unload', fn: () => { if (unload18(k)) { audio.play(weaponSfx2274(k).reload); render(); } else audio.play('denied'); } });
          }
          if (side === 0 && !boundItem(k) && (!state.room || activeGrid().length > 0)) {
            acts.push({ icon: 'drop', label: 'Drop', fn: () => { if (dropItem21(k, 1, -1)) { audio.play('drop'); render(); } else audio.play('denied'); } });
          }
          acts.push({ icon: 'cancel', label: 'Cancel', cls: 'cancel16', fn: () => {} });
          openItemHoldMenu2274(shell, cx, cy, acts);
        }, 240);
      };
      b.onpointerup = b.onpointerleave = b.onpointercancel = () => { clearTimeout(holdTimer); };
      b.onclick = e => {
        if (didHold) { didHold = false; return; }
        if (barterCmd) {
          setLog(goods[k].name + ' · Wt ' + (goods[k].weight ?? 0) + ' lb · ' + (goods[k].description || ''));
          audio.play('tick');
          return;
        }
        onHandClick(e);
      };
      b.onpointerenter = () => setLog(goods[k].name + ' · Wt ' + (goods[k].weight ?? 0) + ' lb · ' + (goods[k].description || ''));
      if (dragPayload) b.ondragstart = e => { if (barterCmd) { e.preventDefault(); return; } e.dataTransfer?.setData('text/plain', dragPayload); };
    };

    // Wire inventory click / hover / right-click / drag
    pane.querySelectorAll('[data-padd]').forEach(b => {
      const k = b.dataset.padd;
      wireBarterItem(b, k, 0, e => stageItemAction(0, k, pAvail(k), { shiftKey: e.shiftKey }), 'p:' + k);
    });
    pane.querySelectorAll('[data-pinv]').forEach(b => {
      const k = b.dataset.pinv;
      wireBarterItem(b, k, 0, () => { audio.play('denied'); setLog(goods[k].name + ' cannot be sold to merchants.'); }, null);
    });
    pane.querySelectorAll('[data-madd]').forEach(b => {
      const k = b.dataset.madd;
      wireBarterItem(b, k, 1, e => stageItemAction(1, k, mAvail(k), { shiftKey: e.shiftKey }), 'm:' + k);
    });
    const pcash = pane.querySelector('[data-pcash]');
    if (pcash) {
      pcash.onclick = e => {
        if (barterCmd) { setLog('Currency · ' + fmtDollar(pCapsAvail) + ' available.'); audio.play('tick'); return; }
        stageItemAction(0, 'caps', pCapsAvail, { shiftKey: e.shiftKey, forcePicker: true });
      };
      pcash.ondragstart = e => { if (barterCmd) { e.preventDefault(); return; } e.dataTransfer?.setData('text/plain', 'p:caps'); };
    }
    const mcash = pane.querySelector('[data-mcash]');
    if (mcash) {
      mcash.onclick = e => {
        if (barterCmd) { setLog((isAlly ? 'Ally' : 'Merchant') + ' currency · ' + fmtDollar(mCapsAvail) + ' available.'); audio.play('tick'); return; }
        stageItemAction(1, 'caps', mCapsAvail, { shiftKey: e.shiftKey, forcePicker: true });
      };
      mcash.ondragstart = e => { if (barterCmd) { e.preventDefault(); return; } e.dataTransfer?.setData('text/plain', 'm:caps'); };
    }
    pane.querySelectorAll('[data-prem]').forEach(b => {
      const k = b.dataset.prem;
      b.onclick = e => {
        if (barterCmd) { setLog(goods[k].name + ' · ' + (goods[k].description || '')); audio.play('tick'); return; }
        unstageItemAction(0, k, pOffer[k] || 0, { shiftKey: e.shiftKey });
      };
    });
    pane.querySelectorAll('[data-mrem]').forEach(b => {
      const k = b.dataset.mrem;
      b.onclick = e => {
        if (barterCmd) { setLog(goods[k].name + ' · ' + (goods[k].description || '')); audio.play('tick'); return; }
        unstageItemAction(1, k, mOffer[k] || 0, { shiftKey: e.shiftKey });
      };
    });
    const pc = pane.querySelector('[data-pcaps]');
    if (pc) {
      pc.onclick = e => { if (!barterCmd) unstageItemAction(0, 'caps', pCaps, { shiftKey: e.shiftKey }); };
    }
    const mc = pane.querySelector('[data-mcaps]');
    if (mc) {
      mc.onclick = e => { if (!barterCmd) unstageItemAction(1, 'caps', mCaps, { shiftKey: e.shiftKey }); };
    }

    // Wire Quantity Picker popup controls when open
    if (qtyPrompt) {
      const q = qtyPrompt;
      const inp = $('#b21-qty-input');
      const sumEl = $('#b21-qty-sum');
      const setQtyVal = v => {
        const clamped = Math.max(1, Math.min(q.max, Math.floor(Number(v) || 1)));
        q.value = clamped;
        if (inp && Number(inp.value) !== clamped) inp.value = String(clamped);
        if (sumEl && !isAlly) sumEl.textContent = fmtDollar(offerValue(q.key, q.side, q.mode === 'add' ? clamped : -clamped));
      };
      const confirmQty = () => {
        const chosen = Math.max(1, Math.min(q.max, Math.floor(Number(inp?.value ?? q.value) || 1)));
        const snap = { ...q };
        qtyPrompt = null;
        if (snap.mode === 'add') addOffer(snap.side, snap.key, chosen);
        else remOffer(snap.side, snap.key, chosen);
      };
      const cancelQty = () => { qtyPrompt = null; audio.play('tick'); render(); };
      if (inp) {
        inp.focus();
        inp.select();
        inp.oninput = () => {
          const raw = Math.floor(Number(inp.value) || 0);
          if (raw >= 1) {
            q.value = Math.min(q.max, raw);
            if (sumEl && !isAlly) sumEl.textContent = fmtDollar(offerValue(q.key, q.side, q.mode === 'add' ? q.value : -q.value));
          }
        };
        inp.onkeydown = e => {
          if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); confirmQty(); }
          else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cancelQty(); }
        };
      }
      pane.querySelectorAll('[data-qstep]').forEach(btn => {
        btn.onclick = () => { audio.play('tick'); setQtyVal(q.value + Number(btn.dataset.qstep)); };
      });
      pane.querySelectorAll('[data-qset]').forEach(btn => {
        btn.onclick = () => { audio.play('tick'); setQtyVal(Number(btn.dataset.qset)); };
      });
      const okBtn = $('#b21-qty-ok');
      const cancelBtn = $('#b21-qty-cancel');
      if (okBtn) okBtn.onclick = confirmQty;
      if (cancelBtn) cancelBtn.onclick = cancelQty;
      const backdrop = pane.querySelector('.b21-qty-backdrop');
      if (backdrop) {
        backdrop.onclick = e => { if (e.target === backdrop) cancelQty(); };
        backdrop.onkeydown = e => {
          if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cancelQty(); }
        };
      }
    }

    // Drag-and-drop onto offer trays (dragging any stack > 1 opens Quantity Picker!)
    pane.querySelectorAll('[data-drop]').forEach(zone => {
      zone.ondragover = e => { e.preventDefault(); zone.classList.add('over'); };
      zone.ondragleave = () => zone.classList.remove('over');
      zone.ondrop = e => {
        e.preventDefault(); zone.classList.remove('over');
        const payload = e.dataTransfer?.getData('text/plain') || '';
        const [src, key] = payload.split(':');
        if (!key) return;
        if (zone.dataset.drop === 'p-offer' && src === 'p') {
          const av = key === 'caps' ? pCapsAvail : pAvail(key);
          stageItemAction(0, key, av, { forcePicker: av > 1 });
        } else if (zone.dataset.drop === 'm-offer' && src === 'm') {
          const av = key === 'caps' ? mCapsAvail : mAvail(key);
          stageItemAction(1, key, av, { forcePicker: av > 1 });
        }
      };
    });

    // Mechanical ▲ / ▼ scroll buttons
    pane.querySelectorAll('[data-bscroll]').forEach(btn => {
      btn.onclick = () => {
        const [side, dir] = btn.dataset.bscroll.split(':');
        const el = side === 'p' ? wellP : wellM;
        if (!el) return;
        el.scrollTop = Math.max(0, el.scrollTop + Number(dir) * 140);
        scrollState[side] = el.scrollTop;
        syncScrollArrows();
        audio.play('tick');
      };
    });

    // Left controls: OFFER / BALANCE (or AUTO-EQUIP) / CLEAR
    $('#b21-offer').onclick = executeTrade;
    $('#b21-bal').onclick = () => {
      if (npcDead) { audio.play('denied'); return; }
      if (isAlly && merch.companion) {
        if (typeof companionAutoEquip2274 === 'function') {
          const eq = companionAutoEquip2274(merch.companion);
          audio.play(eq?.weapon && typeof weaponSfx2274 === 'function' ? weaponSfx2274(eq.weapon).reload : 'tick');
          hoverLog = merch.companion.name + ' equipped best gear: ' + (eq?.weapon ? goods[eq.weapon]?.name : 'Unarmed') + ' / ' + (eq?.armor ? goods[eq.armor]?.name : 'Default') + '.';
          render();
        }
        return;
      }
      pCaps = 0; mCaps = 0;
      const t = calcTotals();
      if (t.mVal > t.pVal) pCaps = Math.min(state.caps ?? 0, t.mVal - t.pVal);
      else if (t.pVal > t.mVal) mCaps = Math.min(merch.caps, t.pVal - t.mVal);
      audio.play('capClink');
      hoverLog = 'Balanced table with money.';
      render();
    };
    const clearBtn = $('#b21-clear');
    if (clearBtn) clearBtn.onclick = clearOffers;

    // Right controls: TALK / BARTER / DONE
    $('#b21-talk').onclick = function () {
      if (!modal.open || !this.isConnected) return;
      audio.play('ui');
      if (interrupted() || !backFn) return hide();
      replyHistory2274 = history;
      window.inDialogueReply2274 = !!history;
      try { backFn(); } finally { replyHistory2274 = null; window.inDialogueReply2274 = false; }
    };
    $('#b21-mode').onclick = () => {
      audio.play('tick');
      if (isAlly) {
        panelMode = panelMode === 'barter' ? 'inspect' : 'barter';
        hoverLog = panelMode === 'inspect' ? 'Inspecting companion combat stats & equipped loadout.' : 'Returned to ally trade table.';
        render();
      } else {
        setLog('Barter active · Party Barter ' + pBar + '% vs ' + merch.name + ' (' + merch.barter + '%).');
      }
    };
    $('#b21-done').onclick = () => { audio.play('ui'); hide(); };
  }
  render();
}
window.openBarter21 = openBarter21;

// === 7. Supply Drums Split Loot Container & Ground Drops ===

function ensureDropsLayer21() {
  let el = $('#drops21');
  if (!el && $('#world')) {
    el = document.createElement('div');
    el.id = 'drops21';
    el.setAttribute('aria-hidden', 'true');
    $('#world').insertBefore(el, $('#scene'));
  }
  return el;
}

function localDrop21(drop) {
  return (drop.zoneId || 'processingGate') === window.ACTIVE_ZONE_ID;
}

function renderDrops21() {
  const host = ensureDropsLayer21();
  if (!host) return;
  if (!(state?.drops?.length)) { host.replaceChildren(); return; }
  host.innerHTML = state.drops.map((dr, i) => !localDrop21(dr) ? '' :
    `<div class="drop21" data-drop="${i}" style="left:${dr.x}px;top:${dr.y}px">${window.servantsWorldIcon(dr.id, icon)}${dr.qty > 1 ? '<em>×' + dr.qty + '</em>' : ''}</div>`
  ).join('');
}

function dropItem21(id, qty = 1, fromSlot = -1) {
  if (!state || !goods[id] || qty < 1) return false;
  if (id === 'bondReceipt' || id === 'key' || id === 'tag') {
    audio.play('denied');
    if (id === 'bondReceipt') update('Your Vault City bond plate is riveted to your collar — you cannot drop it.');
    return false;
  }
  const loads = takeCopies2274(state, id, qty, fromSlot);
  if (!loads) {
    if (id === 'geigerCounter' && readLoads2274(state, 'geigerCounter').some(m => m?.nextDrain)) {
      warn('Switch off the active Geiger Counter before dropping it.');
    }
    return false;
  }
  if (!state.drops) state.drops = [];
  const off = (state.drops.length % 4) * 14 - 18;
  state.drops.push({ id, qty, loads, zoneId: window.ACTIVE_ZONE_ID, x: Math.round(player.x + off), y: Math.round(player.y + 8), cellIdx: activeGrid().indexOf(player.cell) });
  renderDrops21();
  update('Dropped ' + goods[id].name + (qty > 1 ? ' ×' + qty : '') + ' on the ground.');
  return true;
}

function hitDrop21(wx, wy) {
  if (!state?.drops?.length) return -1;
  for (let i = state.drops.length - 1; i >= 0; i--) {
    const dr = state.drops[i];
    if (localDrop21(dr) && Math.hypot(wx - dr.x, wy - dr.y) < 34) return i;
  }
  return -1;
}

function pickupDrop21(index) {
  if (!state?.drops?.[index] || motion20 || gate18) return;
  if (inBattle() && (state.combat.turn !== 'player' || state.combat.action || player.moving)) return;
  const dr = state.drops[index];
  if (!localDrop21(dr)) return;
  const cell = activeNearest(dr.x, dr.y);
  if (!cell) return warn('No path to dropped gear.');
  const pickup = () => {
    const pile = {bag: {}};
    receiveCopies2274(pile, dr.id, dr.qty, dr.loads);
    return planGoods2274(state, pile, {}, {[dr.id]: dr.qty});
  };
  const collect = () => {
    const cur = state.drops.indexOf(dr);
    if (cur < 0) return;
    const finish = pickup();
    if (!finish) return warn('That is too heavy to carry.');
    finish();
    state.drops.splice(cur, 1);
    renderDrops21();
    audio.play('pickup');
    update('Picked up ' + goods[dr.id].name + (dr.qty > 1 ? ' ×' + dr.qty : '') + '.');
    renderVitals(); renderSlot();
  };
  const playKneel = () => {
    if (!pickup()) return warn('That is too heavy to carry.');
    if (inBattle() && !spend(2)) return;
    player.dir = Math.sign(dr.x - player.x) || player.dir || 1;
    player.row = Math.sign(dr.y - player.y) || 0;
    if (!reduced && typeof playMotion37 === 'function' && playMotion37('pickup', collect, null, { allowBattle: true, allowRoom: true })) return;
    collect();
  };
  if (player.cell === cell || cell.near.includes(player.cell)) return playKneel();
  const path = closePath(player.cell, cell) || findPath(player.cell, cell);
  if (!path?.length) return warn('No path to dropped gear.');
  if (inBattle()) {
    const stepCost = moveStepCost2274();
    const moveCost = Math.max(0, path.length * stepCost - (state.combat.freeMoveAP || 0));
    if (moveCost + 2 > state.combat.ap) return warn('Need ' + (moveCost + 2) + ' AP to reach and pick that up.');
    return navigate(path[path.length - 1], '__drop:' + index);
  }
  window.cancelCrossing2274?.();
  if (typeof maleMotion !== 'undefined' && maleMotion.beginStep) maleMotion.beginStep();
  route = path;
  plan = '__drop:' + index;
  player.moving = true;
}

// === 8. Interactive Male Peasant Civilian ("Dusty") without modifying Build 19 `targets` or `crew` ===
function hitWalker21(wx, wy) {
  if (state?.room || typeof walker19 !== 'object' || !walker19) return false;
  return wx > walker19.x - 42 && wx < walker19.x + 42 && wy > walker19.feet - 155 && wy < walker19.feet + 14;
}

function talkWalker21() {
  if (!ready || inBattle() || state.room) return;
  startAudio(); audio.play('talk');
  const line = state.ending
    ? 'Word travels fast across the flats. Folks at Dry Lake and Mercy are watching the pipeline.'
    : state.primed
      ? 'Heard the main pump kick over. Better than listening to that radscorpion rattle out by the drums.'
      : 'Just passing through from Redding with dry canteens. Ma Tibbett won’t pour a drop till somebody primes that rusted wheel.';
  show('Station yard   /   Drifter', 'Dusty', '', [
    ['Ask about the radscorpion.', () => {
      show('Station yard   /   Drifter', 'Dusty', '', [['Back.', talkWalker21], ['Leave.', hide]],
        '“Came up out of the dry creek at dawn. If you’ve got 10mm AP or a heavy boot, aim for the tail or eyes once you’re close enough.”', 'dialogue', null, {focus:walker19});
    }],
    ['Ask about the spare armor.', () => {
      show('Station yard   /   Drifter', 'Dusty', '', [['Back.', talkWalker21], ['Leave.', hide]],
        '“You’re hauling a whole armory on your back, courier. Ma Tibbett will buy extra armor if you barter with her—or drop what slows you down.”', 'dialogue', null, {focus:walker19});
    }],
    ['Leave.', hide, 'gold']
  ], '“' + line + '”', 'dialogue', null, {focus:walker19});
}

function pushWalker21(target) {
  if (!shiftPatrol2274(target,walker19,34)) return false;
  startAudio(); audio.play('tick');
  walker19.pause = 2.1;
  walker19.pose = 0;
  spawnFloat16(walker19, 'Watch where you shove, Thirteen.', 'bark');
  update('Roxy steps out of your way.');
  return true;
}

// === 9. Classic Fallout 2 Save / Load Slots (10 slots) + F6 Quick Save / F7 Quick Load ===
const SAVE_PREFIX21 = 'lastdraw21.slot.';
const SAVE_SLOTS21 = 10;
let saveLoadCursor2274 = 0;

function captureThumb21() {
  try {
    const cv = document.createElement('canvas');
    cv.width = 224; cv.height = 133;
    const g = cv.getContext('2d');
    const bg = $('#plate');
    if (bg) g.drawImage(bg, 0, 0, 224, 133);
    if (canvas) g.drawImage(canvas, 0, 0, 224, 133);
    return cv.toDataURL('image/jpeg', 0.72);
  } catch { return ''; }
}

// A record is legal only between actions. Travel and foreign imports
// keep their own stricter, settled-world boundary.
function stableTurn2274(allowPanel = false) {
  if (!ready || !state || state.hp <= 0 || state.ending || gate18 || motion20 || !player || player.moving ||
      window.mapperSession?.busy || modal.open && !(allowPanel && modal.classList.contains('save21'))) return false;
  const c = state.combat;
  if (!c?.active) return true;
  if (c.turn !== 'player' || c.ap <= 0 || c.action || c.queue || c.pendingLoot || c.opening || c.activeEnemy ||
      c.blasts?.length || c.bursts?.length || c.reaction || state.playerStun > 0) return false;
  return ![c.foe, ...Object.values(state.npcCombat || {}), ...allCompanions2274()].some(t =>
    t && (t.kb || t.nextCell || t.attackPose || followSteps.get(t)?.combat));
}
function combatId2274(actor) {
  if (!actor) return null;
  if (actor === player || actor === state) return '@player';
  if (actor === state.combat.foe || actor.isFoe) return '@foe';
  if (allCompanions2274().includes(actor)) return '@party/' + actor.id;
  return actor.key || Object.keys(state.npcCombat || {}).find(k => state.npcCombat[k] === actor) || null;
}
function combatActor2274(id) {
  if (!id) return null;
  if (id === '@player') return player;
  if (id === '@foe') return state.combat.foe;
  if (id.startsWith('@party/')) return allCompanions2274().find(cp => cp.id === id.slice(7));
  return state.npcCombat?.[id] || null;
}
function turnRecord2274(c = state.combat) {
  const foe = {...c.foe, cellIdx: cells.indexOf(c.foe.cell), cell: undefined, kb: undefined};
  const saved = {active: !!c.active, round: c.round || 0, turn: c.turn || 'free',
    ap: c.ap || 0, freeMoveAP: c.freeMoveAP || 0, guard: c.guard || 0, enemyAP: c.enemyAP || 0,
    attacks: c.attacks || 0, attackMode: !!c.attackMode, modes: (c.modes || [0, 0]).slice(), foe};
  if (c.active) Object.assign(saved, {turnVersion: 1, targetId: combatId2274(c.target), initiative: c.initiative ?? null,
    actorOrder: [...(c.actorOrder || [])], remaining: [...(c.remaining || [])], acted: [...(c.acted || [])],
    openingPair: [...(c.openingPair || [])], damageBy: {...c.damageBy}, victims: [...(c.victims || [])]});
  if (c.active && c.pushSpent && Object.keys(c.pushSpent).length) saved.pushSpent={...c.pushSpent};
  return saved;
}
function resumeTurn2274(saved, roster) {
  if (roster) {
    for (const cp of allCompanions2274()) {
      const original = roster.find(r => r.id === cp.id);
      if (original) Object.assign(cp, structuredClone(original), {cell: null, movingPose: 0});
      if (cp.zoneId === window.ACTIVE_ZONE_ID) cp.cell = activeNearest(cp.x, cp.y);
    }
  }
  if (!saved?.active) return;
  const c = state.combat, cell = c.foe.cell;
  Object.assign(c, saved, {action: null, queue: null, target: null, enemyQueue: [], activeEnemy: null,
    pushSpent: saved.pushSpent && {...saved.pushSpent},
    opening: false, bursts: [], blasts: [], notice: null, checkpoint: null, foe: {...saved.foe, cell, kb: null}});
  c.target = combatActor2274(saved.targetId);
  if (saved.targetId && !c.target) throw Error('Missing combat target.');
  if (c.target?.dead) c.target = null;
  c.checkpoint = duelSnapshot();
  c.checkpoint.savedTurn = {...turnRecord2274(c), foe: c.foe, target: c.target};
  setYardMode16(c.attackMode ? 'attack' : 'move', true);
  syncMusicZone16();renderSlot();renderVitals();
}
// A v21 Buffout dose could add up to 15 temporary HP. Never extend
// the exception past the original deadline, even if another dose overlaps.
function validSavedHealth2274(s, minute=s.clockMin) {
  const ch=s.chems, end=ch?.legacyUntil?.buffout ?? ch?.active?.buffout;
  const extra=ch?.tempHP?.buffout;
  if (extra!=null && !(extra===15 && Number.isInteger(minute) && Number.isInteger(end) &&
      end>minute && end<=minute+360 && ch.active?.buffout>=end)) return false;
  return Number.isInteger(s.hp) && s.hp>0 && Number.isInteger(s.maxHP) && s.maxHP>0 &&
    s.hp<=s.maxHP+(extra||0);
}
function validDevices2274(s){
 for(const id of ['geigerCounter','motionSensor']){
  const first=s.weapons?.[id],extra=s.extraLoads?.[id];
  if(first===undefined&&extra===undefined)continue;
  if(!first||!Array.isArray(extra??[])||(extra?.length||0)>=(s.bag[id]||0))return false;
  for(const m of [first,...(extra||[])]){
   if(!Number.isSafeInteger(m?.charges)||m.charges<0||m.charges>goods[id].deviceCharges)return false;
   if(m.nextDrain!=null&&(id!=='geigerCounter'||!Number.isSafeInteger(m.nextDrain)||m.nextDrain<=0))return false;
  }
 }
 return true;
}
function validAutomap2274(areas) {
  if(areas===undefined)return true;
  const record=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
  return record(areas)&&Object.entries(areas).every(([k,a])=>
    /^[a-zA-Z0-9_-]+@-?\d{1,2}$/.test(k)&&record(a?.rows)&&Array.isArray(a.rooms)&&
    a.rooms.every(id=>typeof id==='string'&&id.length<=160)&&
    Object.entries(a.rows).every(([y,line])=>/^\d{1,4}$/.test(y)&&typeof line==='string'&&
      line.length<=1024&&/^[01]*1$/.test(line)));
}
function validDistrictSlot2274(data) {
  const s = data?.state, c = s?.combat, p = data?.player;
  const zone = window.SERVANTS_ZONES[data?.zoneId || (s?.room ? 'processingAnnex' : 'processingGate')];
  if (data?.v !== 21 || !s || !c?.foe || !p || !zone || !validSavedHealth2274(s) ||
      !Number.isFinite(p.x) || !Number.isFinite(p.y) || p.x < 0 || p.y < 0 || p.x > zone.width || p.y > zone.height ||
      !s.bag || !Object.entries(s.bag).every(([k,n]) => Object.hasOwn(goods,k) && Number.isInteger(n) && n >= 0 && n <= 1000000) ||
      !Array.isArray(s.hands) || s.hands.length !== 2 || !s.hands.every(h => !h || s.bag[h] > 0) ||
      !validDevices2274(s) || !validAutomap2274(s.automap) ||
      s.party && !Array.isArray(s.party) || s.events2274 && !Array.isArray(s.events2274)) return false;
  const party = [s.companion, ...(s.party || [])].filter(Boolean);
  if (new Set(party.map(t => t.id)).size !== party.length) return false;
  if (c.pushSpent!==undefined && (!c.active || !c.pushSpent || typeof c.pushSpent!=='object' ||
      Array.isArray(c.pushSpent) || !Array.isArray(c.remaining) ||
      !Object.entries(c.pushSpent).every(([id,n])=>c.remaining.includes(id) && Number.isInteger(n) && n>0 &&
        party.some(t=>'@party/'+t.id===id && n<=(t.apMax??8))))) return false;
  if (!c.active) return true;
  const ref = id => typeof id === 'string' && (id === '@player' || id === '@foe' ||
    party.some(t => '@party/' + t.id === id) || Object.hasOwn(s.npcCombat || {}, id));
  return (!c.turnVersion || c.turnVersion === 1) && c.turn === 'player' && !c.action && !c.queue &&
    [c.ap,c.round,c.guard || 0,c.freeMoveAP || 0].every(v => Number.isInteger(v) && v >= 0 && v < 1000000) &&
    !c.reaction && !c.activeEnemy && !c.opening && !c.pendingLoot && !c.bursts?.length && !c.blasts?.length &&
    (!c.targetId || ref(c.targetId)) && ['actorOrder','remaining','acted','openingPair','victims'].every(k =>
      c[k] == null || Array.isArray(c[k]) && c[k].every(ref) && new Set(c[k]).size === c[k].length) &&
    (!c.turnVersion || c.ap > 0 && c.round > 0 && Array.isArray(c.modes) && c.modes.length === 2 &&
      c.modes.every(n => Number.isInteger(n) && n >= 0 && n <= 100) &&
      Array.isArray(c.remaining) && c.remaining.every(id => c.actorOrder?.includes(id) && !c.acted?.includes(id))) &&
    Object.entries(c.damageBy || {}).every(([target,source]) => ref(target) && ref(source));
}
function serializeGame21(label = '', thumbnail = true) {
  const clk = formatClock21();
  return {
    v: 21, zoneId: window.ACTIVE_ZONE_ID,
    savedAt: new Date().toLocaleString(),
    label: label || (window.SERVANTS_ZONES?.[window.ACTIVE_ZONE_ID]?.title || 'Vault City'),
    dateStr: clk.date + ' ' + clk.time,
    area: window.SERVANTS_ZONES[window.ACTIVE_ZONE_ID].title,
    hp: state.hp, maxHP: state.maxHP, level: state.profile?.level || 5,
    thumb: thumbnail ? captureThumb21() : '', currentCast: true,
    state: {
      ...state,
      companion: state.companion ? {
        ...state.companion,
        cell: undefined, movingPose: 0,
        bag: { ...(state.companion.bag || {}) },
        playerGiven: { ...(state.companion.playerGiven || {}) },
        weapons: Object.fromEntries(Object.entries(state.companion.weapons || {}).map(([wk, wv]) => [wk, { ...wv }]))
      } : null,
      party: (state.party || []).filter(Boolean).map(cp => ({
        ...cp,
        cell: undefined, movingPose: 0,
        bag: { ...(cp.bag || {}) },
        playerGiven: { ...(cp.playerGiven || {}) },
        weapons: Object.fromEntries(Object.entries(cp.weapons || {}).map(([wk, wv]) => [wk, { ...wv }]))
      })),
      npcCombat: Object.fromEntries(Object.entries(state.npcCombat || {}).map(([k, v]) => [k, { ...v, cell: undefined, attackPose: null, movingPose: 0, hitT: 0, loot: { ...(v.loot || {}) } }])),
      combat: turnRecord2274()
    },
    player: {
      x: player.x, y: player.y, dir: player.dir, row: player.row,
      cellIdx: (state.room ? house : cells).indexOf(player.cell)
    }
  };
}

function saveSlot21(slotIdx = 0, label = '') {
  if (!stableTurn2274(true)) {
    warn('Finish the exchange before saving.'); return false;
  }
  try {
    const data = serializeGame21(label || (slotIdx === 0 ? 'Quick Save' : 'Slot ' + slotIdx));
    const key = SAVE_PREFIX21 + slotIdx, text = JSON.stringify(data);
    if (text.length > 2400000 || !validDistrictSlot2274(data)) throw Error('Invalid record.');
    const previous = localStorage.getItem(key);
    if (previous) {
      let good = false;
      try { good = validDistrictSlot2274(JSON.parse(previous)); } catch {}
      localStorage.setItem(key + (good ? '.previous' : '.damaged'), previous);
    }
    localStorage.setItem(key, text);
    if (localStorage.getItem(key) !== text) throw Error('Incomplete write.');
    audio.play('skillOk');
    update('Game saved (' + data.label + ').');
    return true;
  } catch {
    audio.play('denied');
    warn('Unable to write save slot.');
    return false;
  }
}

function readSlot21(slotIdx) {
  for (const suffix of slotIdx < 0 ? [''] : ['', '.previous']) {
    try {
      const raw = localStorage.getItem(SAVE_PREFIX21 + slotIdx + suffix);
      if (!raw || raw.length > 2400000) continue;
      const data = JSON.parse(raw);
      if (validDistrictSlot2274(data)) return {...data, recovered: !!suffix};
    } catch {}
  }
  return null;
}

function loadSlot21(slotIdx = 0) {
  const data = readSlot21(slotIdx);
  if (!data || data.v !== 21 || !data.state) {
    audio.play('denied');
    warn(slotIdx === 0 ? 'No Quick Save found (press F6 to save).' : 'Empty save slot.');
    return false;
  }
  clearFieldSkill(); cancel18(); motion20 = null; closeYardMenu16(); hide();
  const s = data.state;
  migrateYard21(s);
  migrateLoads2274(s);
  const savedZone = Object.hasOwn(window.SERVANTS_ZONES, data.zoneId) ? data.zoneId :
    (s.room ? 'processingAnnex' : 'processingGate');
  // Older automaps could save a detained player outside the reachable wing.
  // Preserve the sentence and locker, but make the officer and relay reachable.
  const stranded = s.story?.imprisoned && (savedZone !== 'vcDowntown' ||
    Math.hypot(data.player.x-745,data.player.y-420)>160);
  const zoneId = stranded ? 'vcDowntown' : savedZone;
  state = {
    ...newLoadout(),
    ...s,
    appearance: Appearance.clean(s.appearance),
    bag: { ...s.bag },
    hands: (s.hands || [null, null]).slice(),
    reserved: (s.reserved || [0, 0]).slice(),
    traits: (s.traits || []).slice(),
    perks: (s.perks || []).slice(),
    companion: s.companion ? {
      ...s.companion,
      bag: s.companion.bag ? { ...s.companion.bag } : undefined,
      playerGiven: s.companion.playerGiven ? { ...s.companion.playerGiven } : undefined,
      weapons: s.companion.weapons ? Object.fromEntries(Object.entries(s.companion.weapons).map(([wk, wv]) => [wk, { ...wv }])) : undefined
    } : null,
    party: Array.isArray(s.party) ? s.party.filter(Boolean).map(cp => ({
      ...cp,
      bag: cp.bag ? { ...cp.bag } : undefined,
      playerGiven: cp.playerGiven ? { ...cp.playerGiven } : undefined,
      weapons: cp.weapons ? Object.fromEntries(Object.entries(cp.weapons).map(([wk, wv]) => [wk, { ...wv }])) : undefined
    })) : [],
    chems: s.chems ? structuredClone(s.chems) : { active: {}, addicted: {} },
    treatmentHistory: s.treatmentHistory&&structuredClone(s.treatmentHistory),
    traps: (s.traps || []).map(tr => ({ ...tr })),
    drops: (s.drops || []).map(d => ({ ...d })),
    npcCombat: Object.fromEntries(Object.entries(s.npcCombat || {}).map(([k, v]) => [k, { ...v, cell: null, attackPose: null, movingPose: 0, hitT: 0, loot: { ...(v.loot || {}) } }])),
    history: (s.history || []).slice(),
    combat: {
      ...s.combat, death: null, faceDown: false,
      action: null, queue: null, target: null, enemyQueue: [], activeEnemy: null, checkpoint: null, bursts: [], notice: null,
      foe: { isFoe: true, kind: 'radscorpion', id: 'enemy', name: 'Radscorpion', maxHP: Rules.foeHP, ac: 8, dt: 1, dr: 20, sizeBonus: 15, ...s.combat.foe, cell: null, kb: null, loot: { ...(s.combat.foe.loot || {}) } }
    }
  };
  // Pre-frontier slots may store the dossier field at the root.
  if(state.profile)state.profile.sex??=s.sex??'male';
  restorePartyStats2274(state);
  Appearance.apply(state.appearance);
  // Rebuild the saved zone before looking up a cell. Old saves predate the trimetric grid.
  if (typeof resetZoneActorHomes === 'function') resetZoneActorHomes();
  for (const nt of Object.values(state.npcCombat || {})) {
    const z = window.SERVANTS_ZONES?.[nt.zoneId];
    const a = z?.zoneActors?.find(v => v.id === nt.id);
    // Resting locals follow revised shop and freight positions. A prior
    // combat move, wound, death or flight remains part of the save.
    // Before activation this may still be the detached roster. The
    // connected post migration already ran. Preserve the saved shift.
    const stationed = nt.zoneId==='outerCourtyard' && state.story?.courtBuildings && state.story.courtPosts;
    if (a && !stationed && !nt.grazing && !nt.dead && !nt.hostile && !nt.moved &&
        ['outerCourtyard','vcSpittoon','vcVault8'].includes(nt.zoneId) && !a.patrol)
      Object.assign(nt,{x:a.x,y:a.y});
    if (a && cityCast.has(a.skin)) {
      if (!nt.dead && !nt.hostile && !nt.moved && a.skin !== nt.skin)
        Object.assign(nt,{x:a.x, y:a.y, dir:a.dir});
      nt.skin = a.skin;
    }
    if (a) { a.x = nt.x; a.y = nt.y; a.dir = nt.dir; }
  }
  // Restoring normally bypasses district arrivals. The pre-survey cell
  // address would put a prisoner behind the wrong walls on VCTYDWTN.
  window.travelToZone(zoneId, stranded
    ? window.SERVANTS_ZONES[zoneId]?.entryFrom?.(null, [745,420]) || [745,420]
    : [data.player.x, data.player.y], true);
  for (const nt of Object.values(state.npcCombat || {})) syncNpcVisual(nt);
  const cell = !stranded && data.zoneId && (state.room ? house : cells)[data.player.cellIdx];
  // A changed footprint can renumber the grid. Keep travelToZone's legal
  // nearest cell if this save indexed an older layout.
  if (cell && cell.x === data.player.x && cell.y === data.player.y)
    Object.assign(player, {cell, x: data.player.x, y: data.player.y});
  player.dir = data.player.dir; player.row = data.player.row;
  floats16 = [];
  const c = state.combat;
  resumeSneak2274();
  if (c.active) resumeTurn2274(s.combat, [s.companion, ...(s.party || [])].filter(Boolean));
  stopPan26();cameraY22=player.y-armorSize*.49;pan=(window.WORLD_W/2-player.x)*sceneScale;fit();
  positionFoe(); syncDose20(); renderDrops21(); syncSky21(); syncMusicZone16();
  renderSlot(); renderVitals(); renderScene16(0);
  audio.play('skillOk');
  update((data.recovered ? 'Recovered previous save (' : 'Game loaded (') + data.label + ').');
  return true;
}

function formatSaveClock2274(rec) {
  const mins = rec?.state?.clockMin;
  if (Number.isFinite(mins)) {
    const clk = formatClock21(mins);
    return String(clk.day).padStart(2, '0') + ' ' + clk.monthAbbr + ' ' + clk.year + '   ' + clk.hhmm;
  }
  return rec?.dateStr || '';
}

function openSaveLoad21(mode = 'save', backFn = menu) {
  if (!ready || gate18 || motion20) return;
  startAudio(); audio.play('ui');
  const isSave = mode === 'save';
  const liveSnap = isSave ? captureThumb21() : '';
  const esc = s => String(s ?? '').replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const readAll = () => Array.from({ length: SAVE_SLOTS21 }, (_, i) => readSlot21(i));
  let records = readAll();
  let cursor = Math.max(0, Math.min(SAVE_SLOTS21 - 1, saveLoadCursor2274));
  // In Load mode, if current cursor is empty, jump cleanly to the first occupied slot
  if (!isSave && !records[cursor]) {
    const firstUsed = records.findIndex(Boolean);
    if (firstUsed >= 0) cursor = firstUsed;
  }
  const slotPrefix = isSave ? 'SAVE GAME' : 'LOAD GAME';
  const titleText = isSave ? 'SAVE GAME' : 'LOAD GAME';
  const rowsHtml = records.map((rec, i) => {
    const num = String(i + 1).padStart(2, '0');
    const desc = rec ? esc(rec.label || rec.area || 'Saved Game') : '- EMPTY -';
    const qtag = i === 0 ? '<span class="sl-qtag">F6/F7</span>' : '';
    return `<button type="button" class="save21-slot${rec ? '' : ' empty'}${i === cursor ? ' sel' : ''}" data-slot="${i}" role="option" aria-selected="${i === cursor}">` +
      `<span class="sl-hdr"><span>[   ${slotPrefix} ${num}:   ]</span>${qtag}</span>` +
      `<span class="sl-desc">${desc}</span>` +
    `</button>`;
  }).join('');
  const html =
    `<div class="sl2274-shell" data-mode="${mode}">` +
      `<div class="sl2274-title">${titleText}</div>` +
      `<button type="button" class="sl2274-arrow sl2274-up" data-slnav="-1" title="Previous slot (Up Arrow)" aria-label="Previous save slot"></button>` +
      `<button type="button" class="sl2274-arrow sl2274-dn" data-slnav="1" title="Next slot (Down Arrow)" aria-label="Next save slot"></button>` +
      `<div class="sl2274-slots" role="listbox" aria-label="${titleText} slots">${rowsHtml}</div>` +
      `<div class="sl2274-preview" aria-label="Save slot preview"></div>` +
      `<div class="sl2274-info" aria-live="polite"></div>` +
      `<button type="button" class="sl2274-hwbtn sl2274-done" data-slact="done" title="${isSave ? 'Save to selected slot (Enter)' : 'Load selected slot (Enter)'}"><span class="sl2274-led" aria-hidden="true"></span><span>DONE</span></button>` +
      `<button type="button" class="sl2274-hwbtn sl2274-cancel" data-slact="cancel" title="Cancel (Esc)"><span class="sl2274-led" aria-hidden="true"></span><span>CANCEL</span></button>` +
      `<button type="button" class="sl2274-util sl2274-switch" data-slact="switch" title="Switch between Save and Load">${isSave ? 'LOAD GAME' : 'SAVE GAME'}</button>` +
      `<button type="button" class="sl2274-util sl2274-del" data-slact="delete" title="Clear selected save slot (Del)">DELETE</button>` +
    `</div>`;
  show(isSave ? 'Save Game' : 'Load Game', titleText, '', [], html, 'save21');
  modal.dataset.plate = 'ui_saveload_plate';
  const shell = pane.querySelector('.sl2274-shell');
  const slotEls = [...shell.querySelectorAll('.save21-slot')];
  const prevEl = shell.querySelector('.sl2274-preview');
  const infoEl = shell.querySelector('.sl2274-info');
  const doneBtn = shell.querySelector('[data-slact="done"]');
  const delBtn = shell.querySelector('[data-slact="delete"]');
  let promptEl = null;

  const closePrompt = () => {
    if (promptEl) { promptEl.remove(); promptEl = null; }
  };

  const renderSelected = () => {
    saveLoadCursor2274 = cursor;
    slotEls.forEach((el, i) => {
      const sel = i === cursor;
      el.classList.toggle('sel', sel);
      el.setAttribute('aria-selected', sel ? 'true' : 'false');
    });
    const rec = records[cursor];
    if (rec?.currentCast && rec.thumb) {
      prevEl.innerHTML = `<div class="sl2274-photo-wrap"><img class="sl2274-photo" src="${rec.thumb}" alt="Slot ${cursor + 1} preview"></div>`;
    } else if (isSave && liveSnap) {
      prevEl.innerHTML = `<div class="sl2274-photo-wrap"><img class="sl2274-photo" src="${liveSnap}" alt="Current view"><span class="sl2274-live-badge">LIVE</span></div>`;
    } else {
      prevEl.innerHTML = `<div class="sl2274-cover" aria-label="Empty slot cover"><span>13</span></div>`;
    }
    if (rec) {
      const charName = esc(rec.state?.profile?.name || 'Courier');
      const lvl = esc('Level ' + (rec.level || 1));
      const clkLine = esc(formatSaveClock2274(rec));
      const areaLine = esc(rec.area || 'Vault City');
      const subLine = esc('HP ' + rec.hp + '/' + rec.maxHP + (rec.savedAt ? ' · ' + rec.savedAt : ''));
      infoEl.innerHTML = `<div class="sl-inf-top"><strong>${charName}</strong><span class="sl-lvl">${lvl}</span></div><span class="sl-clk">${clkLine}</span><span>${areaLine}</span><small>${subLine}</small>`;
    } else {
      infoEl.innerHTML = `<span>Empty.</span>`;
    }
    if (doneBtn) doneBtn.disabled = !isSave && !rec;
    if (delBtn) delBtn.disabled = !rec;
  };

  const showConfirmPrompt = (heading, copy, yesLabel, onYes) => {
    closePrompt();
    const wrap = document.createElement('div');
    wrap.className = 'sl2274-prompt-bg';
    wrap.innerHTML =
      `<div class="sl2274-prompt" role="alertdialog" aria-modal="true">` +
        `<h3>${esc(heading)}</h3>` +
        `<p>${esc(copy)}</p>` +
        `<div class="sl2274-pbtns">` +
          `<button type="button" class="sl2274-pbtn" data-pbtn="yes"><span class="dot" aria-hidden="true"></span><span>${esc(yesLabel)}</span></button>` +
          `<button type="button" class="sl2274-pbtn" data-pbtn="no"><span class="dot" aria-hidden="true"></span><span>NO</span></button>` +
        `</div>` +
      `</div>`;
    shell.appendChild(wrap);
    promptEl = wrap;
    wrap.querySelector('[data-pbtn="yes"]').onclick = () => { audio.play('ui'); closePrompt(); onYes(); };
    wrap.querySelector('[data-pbtn="no"]').onclick = () => { audio.play('ui'); closePrompt(); };
    wrap.querySelector('[data-pbtn="yes"]').focus();
  };

  const showDescriptionPrompt = () => {
    closePrompt();
    const existing = records[cursor];
    const defaultDesc = existing?.label || (cursor === 0 ? 'Quick Save' : (window.SERVANTS_ZONES?.[window.ACTIVE_ZONE_ID]?.title || 'Vault City'));
    const wrap = document.createElement('div');
    wrap.className = 'sl2274-prompt-bg';
    wrap.innerHTML =
      `<div class="sl2274-prompt" role="dialog" aria-modal="true" aria-label="Save description">` +
        `<h3>DESCRIPTION</h3>` +
        `<input type="text" class="sl2274-input" maxlength="30" spellcheck="false" autocomplete="off" aria-label="Save description">` +
        `<div class="sl2274-pbtns">` +
          `<button type="button" class="sl2274-pbtn" data-pbtn="done"><span class="dot" aria-hidden="true"></span><span>DONE</span></button>` +
          `<button type="button" class="sl2274-pbtn" data-pbtn="cancel"><span class="dot" aria-hidden="true"></span><span>CANCEL</span></button>` +
        `</div>` +
      `</div>`;
    shell.appendChild(wrap);
    promptEl = wrap;
    const inp = wrap.querySelector('.sl2274-input');
    inp.value = String(defaultDesc).slice(0, 30);
    const submitSave = () => {
      const label = inp.value.trim() || String(defaultDesc).slice(0, 30);
      closePrompt();
      if (saveSlot21(cursor, label)) {
        window.removeEventListener('keydown', onKey, true);
        hide();
      }
    };
    wrap.querySelector('[data-pbtn="done"]').onclick = () => { audio.play('ui'); submitSave(); };
    wrap.querySelector('[data-pbtn="cancel"]').onclick = () => { audio.play('ui'); closePrompt(); };
    inp.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); audio.play('ui'); submitSave(); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); audio.play('ui'); closePrompt(); }
    });
    inp.focus();
    inp.select();
  };

  const commitSlot = () => {
    const rec = records[cursor];
    if (isSave) {
      if (!stableTurn2274(true)) {
        audio.play('denied');
        warn('Finish the exchange before saving.');
        return;
      }
      if (rec) {
        showConfirmPrompt('SAVE GAME', 'Save game already exists, overwrite?', 'YES', showDescriptionPrompt);
      } else {
        showDescriptionPrompt();
      }
    } else {
      if (!rec) { audio.play('denied'); return; }
      window.removeEventListener('keydown', onKey, true);
      loadSlot21(cursor);
    }
  };

  const requestDelete = () => {
    const rec = records[cursor];
    if (!rec) return;
    showConfirmPrompt('DELETE SAVE', 'Erase saved game in Slot ' + String(cursor + 1).padStart(2, '0') + '?', 'YES', () => {
      localStorage.removeItem(SAVE_PREFIX21 + cursor);
      localStorage.removeItem(SAVE_PREFIX21 + cursor + '.previous');
      audio.play('tick');
      window.removeEventListener('keydown', onKey, true);
      openSaveLoad21(mode, backFn);
    });
  };

  const moveCursor = delta => {
    const next = Math.max(0, Math.min(SAVE_SLOTS21 - 1, cursor + delta));
    if (next === cursor) return;
    cursor = next;
    audio.play('tick');
    renderSelected();
  };

  const exitPanel = () => {
    window.removeEventListener('keydown', onKey, true);
    audio.play('ui');
    if (backFn) backFn(); else hide();
  };

  slotEls.forEach((el, i) => {
    el.addEventListener('click', () => {
      if (cursor !== i) { cursor = i; audio.play('tick'); renderSelected(); }
    });
    el.addEventListener('dblclick', () => {
      cursor = i; renderSelected(); commitSlot();
    });
  });
  shell.querySelector('[data-slnav="-1"]')?.addEventListener('click', () => moveCursor(-1));
  shell.querySelector('[data-slnav="1"]')?.addEventListener('click', () => moveCursor(1));
  shell.querySelector('.sl2274-slots')?.addEventListener('wheel', e => {
    if (promptEl) return;
    e.preventDefault();
    moveCursor(e.deltaY > 0 ? 1 : -1);
  }, { passive: false });
  doneBtn?.addEventListener('click', () => { audio.play('ui'); commitSlot(); });
  shell.querySelector('[data-slact="cancel"]')?.addEventListener('click', exitPanel);
  shell.querySelector('[data-slact="switch"]')?.addEventListener('click', () => {
    window.removeEventListener('keydown', onKey, true);
    openSaveLoad21(isSave ? 'load' : 'save', backFn);
  });
  delBtn?.addEventListener('click', () => { audio.play('ui'); requestDelete(); });

  const onKey = e => {
    if (!modal.open || !shell.isConnected) { window.removeEventListener('keydown', onKey, true); return; }
    if (promptEl) {
      if (e.target && e.target.tagName === 'INPUT') return;
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); audio.play('ui'); closePrompt(); }
      else if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); promptEl.querySelector('[data-pbtn="yes"],[data-pbtn="done"]')?.click(); }
      return;
    }
    if (e.key === 'ArrowUp') { e.preventDefault(); moveCursor(-1); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); moveCursor(1); }
    else if (e.key === 'Home') { e.preventDefault(); if (cursor !== 0) { cursor = 0; audio.play('tick'); renderSelected(); } }
    else if (e.key === 'End') { e.preventDefault(); if (cursor !== SAVE_SLOTS21 - 1) { cursor = SAVE_SLOTS21 - 1; audio.play('tick'); renderSelected(); } }
    else if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); commitSlot(); }
    else if (e.key === 'Delete') { e.preventDefault(); requestDelete(); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); exitPanel(); }
  };
  window.addEventListener('keydown', onKey, true);
  onExit = exitPanel;
  if (modal.contains(document.activeElement)) document.activeElement.blur();
  renderSelected();
}

// === 10. Character Sheet Traits Inspection (Authentic Fallout 2: traits are locked after Character Creation) ===
function openTraits21(backFn = () => character()) {
  if (!ready) return;
  startAudio(); audio.play('ui');
  const chosen = (state.traits || []).map(id => TRAITS21.find(t => t.id === id)).filter(Boolean);
  const body = chosen.length
    ? '<div class="tr22-grid">' + chosen.map(t => `
        <article class="tr22-card">
          <div class="tr22-vb-wrap"><img class="tr22-vb" src="${t.icon || 'art/vaultboy/thumbs_up.webp'}" alt="${t.name} Vault Boy"></div>
          <div class="tr22-info">
            <header><strong>✓ ${t.name}</strong><span>ACTIVE TRAIT</span></header>
            <p>${t.desc}</p>
          </div>
        </article>`).join('') + '</div>'
    : '<div class="tr22-empty"><img class="tr22-vb" src="art/vaultboy/thumbs_up.webp" alt="Vault Boy"><p>No optional Traits were selected for this character.</p></div>';
  const html = '<div class="tr22-shell"><p class="tr22-sub">Choose up to two Traits during Character Creation. The Mutate! perk lets you change one.</p>' + body + '</div>';
  show('Character   /   Traits', 'Active Traits (' + chosen.length + '/2)', '', [
    ['Return to Character.', () => backFn ? backFn() : hide(), 'gold']
  ], html, 'traits22', () => backFn ? backFn() : hide());
}

// === 10b. Authentic Fallout 2 Perks (20 Mechanically Wired Multi-Rank Perks), Faction Reputation & Karma Engine ===
const PERKS2274 = [
  { id: 'awareness',       name: 'Awareness',          maxRank: 1, minLevel: 3, reqText: 'PE 5',
    req: s => effectiveStat2274('perception',s) >= 5,
    icon: 'art/vaultboy/perk_awareness.webp', artIdx: 19,
    effectShort: 'Exact enemy HP, weapon & AC on hover',
    desc: 'Hovering any enemy reveals exact hit points, equipped weapon, and Armor Class.' },
  { id: 'bonusMove',       name: 'Bonus Move',         maxRank: 2, minLevel: 6, reqText: 'AG 5',
    req: s => effectiveStat2274('agility',s) >= 5,
    icon: 'art/vaultboy/perk_bonus_move.webp', artIdx: 35,
    effectShort: '+2 free movement AP / rank each turn',
    desc: 'For each rank, gain +2 free movement-only Action Points at the start of every combat round.' },
  { id: 'toughness',       name: 'Toughness',          maxRank: 3, minLevel: 3, reqText: 'EN 6, LK 6',
    req: s => effectiveStat2274('endurance',s) >= 6 && effectiveStat2274('luck',s) >= 6,
    icon: 'art/vaultboy/perk_toughness.webp', artIdx: 31,
    effectShort: '+10% Normal DR per rank (up to +30%)',
    desc: 'Permanently adds +10% Normal Damage Resistance per rank, stacking cleanly with armor.' },
  { id: 'quickPockets',    name: 'Quick Pockets',      maxRank: 1, minLevel: 3, reqText: 'AG 5',
    req: s => effectiveStat2274('agility',s) >= 5,
    icon: 'art/vaultboy/perk_quick_pockets.webp', artIdx: 10,
    effectShort: 'Inventory in combat costs 2 AP (was 4)',
    desc: 'Opening Inventory during combat costs 2 Action Points instead of 4 Action Points.' },
  { id: 'ghost',           name: 'Ghost',              maxRank: 1, minLevel: 6, reqText: 'Sneak 60%',
    req: s => skillVal16('sneak',s) >= 60,
    icon: 'art/vaultboy/perk_ghost.webp', artIdx: 8,
    effectShort: '+20% Sneak on bright tiles',
    desc: 'Gain 20 points of Sneak above 70% local light.' },
  { id: 'smoothTalker',    name: 'Smooth Talker',      maxRank: 3, minLevel: 3, reqText: 'IN 4',
    req: s => effectiveStat2274('intelligence',s) >= 4,
    icon: 'art/vaultboy/perk_smooth_talker.webp', artIdx: 14,
    effectShort: '+1 dialogue IN per rank',
    desc: 'Counts as +1 Intelligence per rank for dialogue checks and Vault City deduction options.' },
  { id: 'educated',        name: 'Educated',           maxRank: 3, minLevel: 6, reqText: 'IN 6',
    req: s => effectiveStat2274('intelligence',s) >= 6,
    icon: 'art/vaultboy/perk_educated.webp', artIdx: 22,
    effectShort: '+2 Skill Points / level per rank',
    desc: 'Gain two Skill Points now and two more per rank on every future level-up.' },
  { id: 'strongBack',      name: 'Strong Back',        maxRank: 3, minLevel: 3, reqText: 'ST 6, EN 6',
    req: s => effectiveStat2274('strength',s) >= 6 && effectiveStat2274('endurance',s) >= 6,
    icon: 'art/vaultboy/perk_strong_back.webp', artIdx: 25,
    effectShort: '+50 lbs Carry Weight per rank',
    desc: 'Permanently increases Carry Weight by +50 lbs per rank (up to +150 lbs).' },
  { id: 'earlierSequence', name: 'Earlier Sequence',   maxRank: 3, minLevel: 3, reqText: 'PE 6',
    req: s => effectiveStat2274('perception',s) >= 6,
    icon: 'art/vaultboy/perk_earlier_sequence.webp', artIdx: 26,
    effectShort: '+2 Sequence per rank',
    desc: 'React faster when violence breaks out: permanently adds +2 Sequence per rank.' },
  { id: 'healer',          name: 'Healer',             maxRank: 2, minLevel: 3, reqText: 'PE 7, AG 6, IN 5, First Aid 40%',
    req: s => effectiveStat2274('perception',s) >= 7 && effectiveStat2274('agility',s) >= 6 && effectiveStat2274('intelligence',s) >= 5 && skillVal16('firstAid',s) >= 40,
    icon: 'art/vaultboy/perk_healer.webp', artIdx: 6,
    effectShort: 'First Aid and Doctor heal more per rank',
    desc: 'Each rank raises the minimum healing by 4 HP and the maximum by 10 HP on successful treatment.' },
  { id: 'empathy',         name: 'Empathy',            maxRank: 1, minLevel: 6, reqText: 'PE 7, IN 5',
    req: s => effectiveStat2274('perception',s) >= 7 && effectiveStat2274('intelligence',s) >= 5,
    icon: 'art/vaultboy/perk_empathy.webp', artIdx: 21,
    effectShort: 'Highlights NPC dialogue reaction tones',
    desc: 'Read a listener’s reaction before speaking. Blue signals approval, green is neutral and red warns of anger.' },
  { id: 'actionBoy',       name: 'Action Boy',         maxRank: 2, minLevel: 12, reqText: 'AG 5',
    req: s => effectiveStat2274('agility',s) >= 5,
    icon: 'art/vaultboy/perk_action_boy.webp', artIdx: 20,
    effectShort: '+1 permanent Max AP per rank',
    desc: 'Permanently increases Maximum Action Points by +1 per rank for every combat turn.' },
  { id: 'lifegiver',       name: 'Lifegiver',          maxRank: 2, minLevel: 12, reqText: 'EN 4',
    req: s => effectiveStat2274('endurance',s) >= 4,
    icon: 'art/vaultboy/perk_lifegiver.webp', artIdx: 29,
    effectShort: '+4 Max HP now & +4 HP / rank on level-up',
    desc: 'Gain +4 Max HP immediately and +4 additional Hit Points per rank every time you gain a level.' },
  { id: 'moreCriticals',   name: 'More Criticals',     maxRank: 3, minLevel: 6, reqText: 'LK 6',
    req: s => effectiveStat2274('luck',s) >= 6,
    icon: 'art/vaultboy/perk_more_criticals.webp', artIdx: 24,
    effectShort: '+5% Critical Chance per rank',
    desc: 'Permanently increases your base Critical Hit Chance by +5% per rank (up to +15%).' },
  { id: 'dodger',          name: 'Dodger',             maxRank: 1, minLevel: 9, reqText: 'AG 6',
    req: s => effectiveStat2274('agility',s) >= 6,
    icon: 'art/vaultboy/perk_dodger.webp', artIdx: 23,
    effectShort: '+5 permanent Armor Class',
    desc: 'Harder to pin down in a firefight: permanently adds +5 to your Armor Class.' },
  { id: 'sharpshooter',    name: 'Sharpshooter',       maxRank: 1, minLevel: 9, reqText: 'PE 7, IN 6',
    req: s => effectiveStat2274('perception',s) >= 7 && effectiveStat2274('intelligence',s) >= 6,
    icon: 'art/vaultboy/perk_sharpshooter.webp', artIdx: 0,
    effectShort: '+2 effective PE for ranged accuracy',
    desc: 'Better distance sighting adds +2 effective Perception when computing ranged hit chance (+8% at range).' },
  { id: 'weaponHandling',  name: 'Weapon Handling',    maxRank: 1, minLevel: 12, reqText: 'AG 5, ST ≤ 6',
    req: s => effectiveStat2274('agility',s) >= 5 && effectiveStat2274('strength',s) <= 6,
    icon: 'art/vaultboy/perk_strong_back.webp', artIdx: 25,
    effectShort: '+3 effective ST for weapon Min ST checks',
    desc: 'You can handle heavier firearms and melee weapons with ease: +3 effective Strength when checking weapon minimum Strength requirements.' },
  { id: 'masterTrader',    name: 'Master Trader',      maxRank: 1, minLevel: 12, reqText: 'CH 7, Barter 75%',
    req: s => effectiveStat2274('charisma',s) >= 7 && skillVal16('barter',s) >= 75,
    icon: 'art/vaultboy/perk_master_trader.webp', artIdx: 15,
    effectShort: '25% discount when buying from merchants',
    desc: 'Sharp wasteland haggling slashes merchant asking prices by 25% across every barter table.' },
  { id: 'betterCriticals', name: 'Better Criticals',   maxRank: 1, minLevel: 9, reqText: 'PE 6, LK 6, AG 4',
    req: s => effectiveStat2274('perception',s) >= 6 && effectiveStat2274('luck',s) >= 6 && effectiveStat2274('agility',s) >= 4,
    icon: 'art/vaultboy/perk_better_criticals.webp', artIdx: 32,
    effectShort: '+20 bonus on critical hit severity table',
    desc: 'Your critical hits strike deadlier vitals: +20% shift on the Fallout 2 critical severity table.' },
  { id: 'bonusRof',        name: 'Bonus Rate of Fire', maxRank: 1, minLevel: 15, reqText: 'AG 7, IN 6, PE 6',
    req: s => effectiveStat2274('agility',s) >= 7 && effectiveStat2274('intelligence',s) >= 6 && effectiveStat2274('perception',s) >= 6,
    icon: 'art/vaultboy/perk_bonus_rof.webp', artIdx: 33,
    effectShort: '−1 AP cost on all ranged firearm/energy attacks',
    desc: 'Faster trigger discipline reduces the AP cost of all firearm and energy weapon attacks by 1 AP (min 2).' },
  { id: 'bonusHth',        name: 'Bonus HtH Attacks',  maxRank: 1, minLevel: 15, reqText: 'AG 6',
    req: s => effectiveStat2274('agility',s) >= 6,
    icon: 'art/vaultboy/perk_bonus_hth.webp', artIdx: 3,
    effectShort: '−1 AP cost on melee & unarmed attacks',
    desc: 'Mastered close-quarters cadence reduces the AP cost of all unarmed and melee weapon strikes by 1 AP (min 2).' },
  // === Tier 2 Classic Fallout 2 Perks (25 Mechanically Wired Perks) ===
  { id: 'bonusHthDmg',     name: 'Bonus HtH Damage',   maxRank: 3, minLevel: 3, reqText: 'AG 6, ST 6',
    req: s => effectiveStat2274('agility',s) >= 6 && effectiveStat2274('strength',s) >= 6,
    icon: 'art/vaultboy/unarmed.webp', artIdx: 3,
    effectShort: '+2 melee & unarmed damage per rank',
    desc: 'Years of hard scrabbling add +2 damage per rank to every unarmed and melee weapon attack.' },
  { id: 'bonusRangedDmg',  name: 'Bonus Ranged Damage',maxRank: 2, minLevel: 6, reqText: 'AG 6, LK 6',
    req: s => effectiveStat2274('agility',s) >= 6 && effectiveStat2274('luck',s) >= 6,
    icon: 'art/vaultboy/small_guns.webp', artIdx: 0,
    effectShort: '+2 damage per shot on ranged weapons / rank',
    desc: 'Each rank adds 2 damage to every bullet or beam that hits.' },
  { id: 'fasterHealing',   name: 'Faster Healing',     maxRank: 3, minLevel: 3, reqText: 'EN 6',
    req: s => effectiveStat2274('endurance',s) >= 6,
    icon: 'art/vaultboy/perk_healer.webp', artIdx: 29,
    effectShort: '+2 Healing Rate per rank when resting',
    desc: 'Your body mends wounds far more rapidly: +2 permanent Healing Rate per rank whenever you rest.' },
  { id: 'quickRecovery',   name: 'Quick Recovery',     maxRank: 1, minLevel: 6, reqText: 'AG 5',
    req: s => effectiveStat2274('agility',s) >= 5,
    icon: 'art/vaultboy/walking.webp', artIdx: 35,
    effectShort: 'Stand up from knockdown for 1 AP (was 3)',
    desc: 'You roll cleanly back onto your feet after being knocked prone, spending only 1 Action Point instead of 3.' },
  { id: 'stonewall',       name: 'Stonewall',          maxRank: 1, minLevel: 3, reqText: 'ST 6',
    req: s => effectiveStat2274('strength',s) >= 6,
    icon: 'art/vaultboy/perk_toughness.webp', artIdx: 31,
    effectShort: 'Resist knockback and halve the distance',
    desc: 'You have about an even chance to hold your ground. If pushed, you travel half as far.' },
  { id: 'nightVision',     name: 'Night Vision',       maxRank: 1, minLevel: 3, reqText: 'PE 6',
    req: s => effectiveStat2274('perception',s) >= 6,
    icon: 'art/vaultboy/perception.webp', artIdx: 19,
    effectShort: 'See better in low light',
    desc: 'Your eyes adapt to gloom. You see up to 20 percentage points more light when aiming.' },
  { id: 'cautiousNature',  name: 'Cautious Nature',    maxRank: 1, minLevel: 3, reqText: 'PE 6',
    req: s => effectiveStat2274('perception',s) >= 6,
    icon: 'art/vaultboy/outdoorsman.webp', artIdx: 17,
    effectShort: '+3 effective PE for encounters & spotting traps',
    desc: 'You stay alert on open trails and in dark corridors: +3 effective Perception when spotting ambushes and floor traps.' },
  { id: 'comprehension',   name: 'Comprehension',      maxRank: 1, minLevel: 3, reqText: 'IN 6',
    req: s => effectiveStat2274('intelligence',s) >= 6,
    icon: 'art/vaultboy/perk_educated.webp', artIdx: 22,
    effectShort: '1.5× skill points gained from Skill Books',
    desc: 'You absorb technical manuals far more thoroughly, gaining 50% more skill points from every Skill Book you read.' },
  { id: 'swiftLearner',    name: 'Swift Learner',      maxRank: 3, minLevel: 3, reqText: 'IN 4',
    req: s => effectiveStat2274('intelligence',s) >= 4,
    icon: 'art/vaultboy/intelligence.webp', artIdx: 22,
    effectShort: '+5% Experience Points per rank',
    desc: 'You learn rapidly from every ordeal: permanently gain +5% bonus Experience Points per rank from all sources.' },
  { id: 'silentRunning',   name: 'Silent Running',     maxRank: 1, minLevel: 6, reqText: 'AG 6, Sneak 50%',
    req: s => effectiveStat2274('agility',s) >= 6 && skillVal16('sneak',s) >= 50,
    icon: 'art/vaultboy/perk_ghost.webp', artIdx: 8,
    effectShort: 'Running no longer breaks Sneak mode',
    desc: 'Move swiftly through shadowed corridors without giving yourself away: running keeps Sneak active.' },
  { id: 'radResistance',   name: 'Rad Resistance',     maxRank: 2, minLevel: 6, reqText: 'EN 6, IN 4',
    req: s => effectiveStat2274('endurance',s) >= 6 && effectiveStat2274('intelligence',s) >= 4,
    icon: 'art/vaultboy/endurance.webp', artIdx: 31,
    effectShort: '+15% permanent Radiation Res. per rank',
    desc: 'Better shielding habits and constitution add +15% permanent Radiation Resistance per rank.' },
  { id: 'flowerChild',     name: 'Flower Child',       maxRank: 1, minLevel: 3, reqText: 'EN 5',
    req: s => naturalStat2274('endurance',s) >= 5,
    icon: 'art/vaultboy/endurance.webp', artIdx: 31,
    effectShort: 'Half chem addiction chance & withdrawal time',
    desc: 'With this Perk, you are half as likely to get addicted to chems, and suffer half the withdrawal time of a normal person.' },
  { id: 'snakeater',       name: 'Snakeater',          maxRank: 2, minLevel: 6, reqText: 'EN 3',
    req: s => effectiveStat2274('endurance',s) >= 3,
    icon: 'art/vaultboy/medical.webp', artIdx: 29,
    effectShort: '+25% permanent Poison Res. per rank',
    desc: 'Hardened against wasteland venoms: permanently adds +25% Poison Resistance per rank.' },
  { id: 'magneticPersonality', name: 'Magnetic Personality', maxRank: 1, minLevel: 6, reqText: 'CH ≤ 9',
    req: s => effectiveStat2274('charisma',s) < 10,
    icon: 'art/vaultboy/charisma.webp', artIdx: 21,
    effectShort: '+1 active companion party slot (max 5)',
    desc: 'People naturally rally behind you: increases your maximum active companion limit by +1 (up to 5).' },
  { id: 'packRat',         name: 'Pack Rat',           maxRank: 1, minLevel: 6, reqText: 'Any',
    req: () => true,
    icon: 'art/vaultboy/carry_weight.webp', artIdx: 25,
    effectShort: '+50 lbs permanent Carry Weight',
    desc: 'Methodical packing lets you haul an extra +50 lbs of salvage, ammo, and rations without slowing down.' },
  { id: 'pyromaniac',      name: 'Pyromaniac',         maxRank: 1, minLevel: 9, reqText: 'Big Guns 75%',
    req: s => skillVal16('bigGuns',s) >= 75,
    icon: 'art/vaultboy/big_guns.webp', artIdx: 1,
    effectShort: '+5 bonus damage with fire weapons',
    desc: 'You know exactly how to maximize incendiary fuel mixtures: +5 bonus damage on Flamer and Molotov attacks.' },
  { id: 'demolitionExpert',name: 'Demolition Expert',  maxRank: 1, minLevel: 9, reqText: 'AG 4, Traps 75%',
    req: s => effectiveStat2274('agility',s) >= 4 && skillVal16('traps',s) >= 75,
    icon: 'art/vaultboy/traps.webp', artIdx: 11,
    effectShort: '+10 explosive damage & safe trap disarming',
    desc: 'Master of fuses and charges: +10 damage on all explosives and zero risk of premature detonation when disarming traps.' },
  { id: 'lightStep',       name: 'Light Step',         maxRank: 1, minLevel: 9, reqText: 'AG 5, LK 5',
    req: s => effectiveStat2274('agility',s) >= 5 && effectiveStat2274('luck',s) >= 5,
    icon: 'art/vaultboy/walking.webp', artIdx: 35,
    effectShort: 'Halves chance of triggering floor traps',
    desc: 'Sure-footed awareness halves your chance of tripping concealed mines and floor traps as you walk.' },
  { id: 'mutatePerk',      name: 'Mutate!',            maxRank: 1, minLevel: 9, reqText: 'Any',
    req: () => true,
    icon: 'art/vaultboy/karma.webp', artIdx: 34,
    effectShort: 'Replace one permanent Trait with another',
    desc: 'Wasteland radiation has altered your physiology: swap one of your optional Traits for a different Trait permanently.' },
  { id: 'livingAnatomy',   name: 'Living Anatomy',     maxRank: 1, minLevel: 12, reqText: 'Doctor 60%',
    req: s => skillVal16('doctor',s) >= 60,
    icon: 'art/vaultboy/doctor.webp', artIdx: 7,
    effectShort: '+10% Doctor & +5 damage vs living targets',
    desc: 'Deep anatomical insight permanently raises Doctor by +10% and adds +5 damage against all living creatures and humans.' },
  { id: 'hthEvade',        name: 'HtH Evade',          maxRank: 1, minLevel: 12, reqText: 'Unarmed 75%',
    req: s => skillVal16('unarmed',s) >= 75,
    icon: 'art/vaultboy/perk_dodger.webp', artIdx: 31,
    effectShort: '+2 AC per unused AP plus Unarmed ÷ 12',
    desc: 'With both hands free of drawn weapons, gain 2 Armor Class per unused AP plus 1 per 12 points of Unarmed until your next turn. A power fist qualifies.' },
  { id: 'tagPerk',         name: 'Tag!',               maxRank: 1, minLevel: 12, reqText: 'Three tagged skills',
    req: s => (s.profile?.tags?.length || 3) < 4,
    icon: 'art/vaultboy/thumbs_up.webp', artIdx: 28,
    effectShort: 'Tag a fourth skill (2× training)',
    desc: 'Double past and future training in one more skill. Its starting rating stays the same.' },
  { id: 'pickpocket',      name: 'Pickpocket',         maxRank: 1, minLevel: 15, reqText: 'AG 8, Steal 80%',
    req: s => effectiveStat2274('agility',s) >= 8 && skillVal16('steal',s) >= 80,
    icon: 'art/vaultboy/steal.webp', artIdx: 10,
    effectShort: 'Ignore item size and facing when stealing',
    desc: 'Item size and the direction the owner faces no longer penalize theft. Repeated attempts still get harder.' },
  { id: 'silentDeath',     name: 'Silent Death',       maxRank: 1, minLevel: 18, reqText: 'AG 10, Sneak 80%, Unarmed 80%',
    req: s => effectiveStat2274('agility',s) >= 10 && skillVal16('sneak',s) >= 80 && skillVal16('unarmed',s) >= 80,
    icon: 'art/vaultboy/sneak.webp', artIdx: 8,
    effectShort: '2× melee/unarmed damage sneaking from behind',
    desc: 'An undetected first melee or unarmed strike from behind doubles normal damage. Critical hits use their own multiplier.' },
  { id: 'sniper',          name: 'Sniper',             maxRank: 1, minLevel: 24, reqText: 'AG 8, PE 8, Small Guns 80%',
    req: s => effectiveStat2274('agility',s) >= 8 && effectiveStat2274('perception',s) >= 8 && skillVal16('smallGuns',s) >= 80,
    icon: 'art/vaultboy/perk_sharpshooter.webp', artIdx: 0,
    effectShort: 'Ranged hits upgrade to Criticals on Luck roll',
    desc: 'A hit with a firearm or energy weapon becomes a critical hit on a successful Luck check (d10 ≤ LK).' },
  { id: 'slayer',          name: 'Slayer',             maxRank: 1, minLevel: 24, reqText: 'AG 8, ST 8, Unarmed 80%',
    req: s => effectiveStat2274('agility',s) >= 8 && effectiveStat2274('strength',s) >= 8 && skillVal16('unarmed',s) >= 80,
    icon: 'art/vaultboy/melee_weapons.webp', artIdx: 4,
    effectShort: 'Every unarmed & melee hit becomes a Critical Hit',
    desc: 'Walk the path of the master fighter: every successful unarmed or melee hit automatically becomes a Critical Hit.' },
  // These entries use the supplied table's positive ranks and the local
  // campaign's live consumers. A perk without a consumer is not offered.
  {id:'hereAndNow',name:'Here and Now',maxRank:1,minLevel:3,confirm:true,
    reqText:'Below Level 99',req:s=>(s.profile?.level||1)<99&&experienceGap2274(s)>0,
    icon:'art/vaultboy/thumbs_up.webp',effectShort:'Advance one level',
    desc:'Receive exactly the experience needed for the next level. Normal training, health and companion advancement apply.'},
  ...['strength','perception','endurance','charisma','intelligence','agility','luck'].map((stat,index)=>{
    const label=stat[0].toUpperCase()+stat.slice(1),code=['ST','PE','EN','CH','IN','AG','LK'][index];
    return {id:'gain'+label,name:'Gain '+label,maxRank:1,minLevel:12,confirm:true,stat,
      reqText:code+' below 10',req:s=>naturalStat2274(stat,s)<10&&effectiveStat2274(stat,s)<10,
      icon:'art/vaultboy/'+stat+'.webp',artIdx:index,effectShort:'+1 '+code,
      desc:'Permanently add one point of '+label+'. The bonus follows you through equipment changes and illness. Previous level awards stay the same.'};
  }),
  {id:'mrFixit',name:'Mr. Fixit',maxRank:1,minLevel:12,reqText:'Repair or Science 40%',
    req:s=>skillVal16('repair',s)>=40||skillVal16('science',s)>=40,
    icon:'art/vaultboy/repair.webp',effectShort:'+10% Repair and Science',
    desc:'You understand the machinery as well as the theory. Both technical skills improve.'},
  {id:'medic',name:'Medic',maxRank:1,minLevel:12,reqText:'First Aid or Doctor 40%',
    req:s=>skillVal16('firstAid',s)>=40||skillVal16('doctor',s)>=40,
    icon:'art/vaultboy/medical.webp',effectShort:'+10% First Aid and Doctor',
    desc:'A steady hand helps you patch up fresh wounds and treat serious injuries.'},
  {id:'masterThief',name:'Master Thief',maxRank:1,minLevel:12,reqText:'Steal and Lockpick 50%',
    req:s=>skillVal16('steal',s)>=50&&skillVal16('lockpick',s)>=50,
    icon:'art/vaultboy/lockpick.webp',effectShort:'+15% Steal and Lockpick',
    desc:'Locks and pockets both yield to a practiced touch.'},
  {id:'speaker',name:'Speaker',maxRank:1,minLevel:9,reqText:'Speech 50%',req:s=>skillVal16('speech',s)>=50,
    icon:'art/vaultboy/perk_smooth_talker.webp',effectShort:'+20% Speech',desc:'You can keep a crowd listening and win over a reluctant audience.'},
  {id:'gambler',name:'Gambler',maxRank:1,minLevel:6,reqText:'Gambling 50%',req:s=>skillVal16('gambling',s)>=50,
    icon:'art/vaultboy/gambling.webp',effectShort:'+20% Gambling',desc:'You know when to buy in and when to walk away.'},
  {id:'harmless',name:'Harmless',maxRank:1,minLevel:6,reqText:'Steal 50%, Karma 50',
    req:s=>skillVal16('steal',s)>=50&&(s.story?.karma??s.karma??0)>=50,
    icon:'art/vaultboy/karma.webp',effectShort:'+20% Steal',desc:'Your good name helps you get close to an easy mark.'},
  {id:'negotiator',name:'Negotiator',maxRank:1,minLevel:6,reqText:'Barter and Speech 50%',
    req:s=>skillVal16('barter',s)>=50&&skillVal16('speech',s)>=50,
    icon:'art/vaultboy/barter.webp',effectShort:'+10% Barter and Speech',desc:'You know what to offer and how to put it into words.'},
  {id:'salesman',name:'Salesman',maxRank:1,minLevel:6,reqText:'Barter 50%',req:s=>skillVal16('barter',s)>=50,
    icon:'art/vaultboy/barter.webp',effectShort:'+20% Barter',desc:'Even the last thing in your pack can fetch a fair price.'},
  {id:'thief',name:'Thief',maxRank:1,minLevel:3,reqText:'No other requirements',req:()=>true,
    icon:'art/vaultboy/lockpick.webp',effectShort:'+10% Sneak, Lockpick, Steal and Traps',
    desc:'You move quietly, notice tripwires and keep your hands out of sight.'},
  {id:'survivalist',name:'Survivalist',maxRank:1,minLevel:3,reqText:'EN 6, IN 6, Outdoorsman 40%',
    req:s=>effectiveStat2274('endurance',s)>=6&&effectiveStat2274('intelligence',s)>=6&&skillVal16('outdoorsman',s)>=40,
    icon:'art/vaultboy/outdoorsman.webp',effectShort:'+25% Outdoorsman',desc:'You read the weather and spot signs of trouble along the trail.'},
  {id:'heaveHo',name:'Heave Ho!',maxRank:3,minLevel:6,reqText:'ST below 9',req:s=>effectiveStat2274('strength',s)<9,
    icon:'art/vaultboy/throwing.webp',effectShort:'+2 ST per rank for throwing range',
    desc:'Use up to 10 Strength for a throw, subject to the range of the object. Your other attacks are unchanged.'},
  {id:'adrenalineRush',name:'Adrenaline Rush',maxRank:1,minLevel:6,reqText:'ST below 10',req:s=>effectiveStat2274('strength',s)<10,
    icon:'art/vaultboy/strength.webp',effectShort:'+1 ST below half HP',desc:'The extra strength lasts until you recover to half your maximum hit points, rounded down.'},
  {id:'presence',name:'Presence',maxRank:3,minLevel:3,reqText:'CH 6',req:s=>effectiveStat2274('charisma',s)>=6,
    icon:'art/vaultboy/charisma.webp',effectShort:'+10 initial reaction per rank',desc:'You make a better first impression. People still remember what you do.'},
  {id:'cultOfPersonality',name:'Cult of Personality',maxRank:1,minLevel:12,reqText:'CH 10',req:s=>effectiveStat2274('charisma',s)>=10,
    icon:'art/vaultboy/charisma.webp',effectShort:'Favorable personal reputation',
    desc:'People look kindly on your reputation, even when they would usually disapprove. Local disputes and personal grudges still count.'},
  {id:'karmaBeacon',name:'Karma Beacon',maxRank:1,minLevel:9,reqText:'CH 6',req:s=>effectiveStat2274('charisma',s)>=6,
    icon:'art/vaultboy/karma.webp',effectShort:'Karma counts twice for reactions',
    desc:'Word of your good and bad deeds travels fast. Your recorded Karma stays the same.'},
  {id:'ranger',name:'Ranger',maxRank:1,minLevel:6,reqText:'PE 6',req:s=>effectiveStat2274('perception',s)>=6,
    icon:'art/vaultboy/outdoorsman.webp',effectShort:'+15% Outdoorsman and +1 encounter selection',
    desc:'A trained eye helps you recognize signs of life on the road and pick up unusual trails.'},
  {id:'fortuneFinder',name:'Fortune Finder',maxRank:1,minLevel:6,reqText:'LK 8',req:s=>effectiveStat2274('luck',s)>=8,
    icon:'art/vaultboy/luck.webp',effectShort:'Double newly generated roadside cash',
    desc:'Ordinary groups you meet on the road carry twice their usual caps. Stores and fixed rewards are unchanged.'},
  {id:'pathfinder',name:'Pathfinder',maxRank:2,minLevel:6,reqText:'EN 6, Outdoorsman 40%',
    req:s=>effectiveStat2274('endurance',s)>=6&&skillVal16('outdoorsman',s)>=40,
    icon:'art/vaultboy/outdoorsman.webp',effectShort:'25% less walking time per rank',
    desc:'Choose a faster path on your next overland walk. Freight schedules and trips underway keep their original time.'},
  {id:'explorer',name:'Explorer',maxRank:1,minLevel:9,reqText:'No other requirements',req:()=>true,
    icon:'art/vaultboy/wanderer.webp',effectShort:'+2 to encounter selection',
    desc:'Find unusual company on the road. This changes the selection of a meeting only after a successful encounter roll.'},
  {id:'scout',name:'Scout',maxRank:1,minLevel:3,reqText:'PE 7',req:s=>effectiveStat2274('perception',s)>=7,
    icon:'art/vaultboy/perception.webp',effectShort:'See one square farther, +1 encounter selection',
    desc:'See more terrain on the world map as you travel. You can spot landmarks from farther away.'}
];
window.PERKS2274 = PERKS2274;

// interpreter_extra.cc opGiqOption uses one extra point per rank.
// This adjustment is local to dialogue and never affects training.
function dialogueStat2274(key,s=state) {
  return effectiveStat2274(key,s)+(key==='intelligence'?perkRank2274('smoothTalker',s):0);
}
function perkRank2274(id, s = state) {
  if (!Array.isArray(s?.perks)) return 0;
  let n = 0;
  for (const p of s.perks) if (p === id) n++;
  return n;
}
function hasPerk2274(id, s = state) {
  return perkRank2274(id, s) > 0;
}
function availablePerks2274(s = state) {
  const pending = s?.profile?.pendingPerks;
  if (Number.isInteger(pending) && pending >= 0 && pending <= 33) return pending;
  // Legacy saves only recorded the current level and the perks already taken.
  const lv = s?.profile?.level || 1;
  const step = hasTrait21('skilled', s?.profile) ? 4 : 3;
  return Math.max(0, Math.floor(lv / step) - (s?.perks?.length || 0));
}
function canTakePerk2274(pkOrId, s = state) {
  const pk = typeof pkOrId === 'string' ? PERKS2274.find(x => x.id === pkOrId) : pkOrId;
  if (!pk || !s) return { ok: false, reason: 'Unknown perk.' };
  const rank = perkRank2274(pk.id, s);
  const maxRank = pk.maxRank || 1;
  if (rank >= maxRank) return { ok: false, reason: maxRank > 1 ? ('Max rank (' + maxRank + '/' + maxRank + ') reached.') : 'Already active.' };
  const lv = s.profile?.level || 1;
  if (lv < pk.minLevel) return { ok: false, reason: 'Requires Level ' + pk.minLevel + ' (currently Level ' + lv + ').' };
  if (!pk.req(s)) return { ok: false, reason: 'Requires ' + pk.reqText + '.' };
  if (availablePerks2274(s) <= 0) return { ok: false, reason: 'No perk points available.' };
  return { ok: true, reason: 'Requirements met.' };
}
function experienceGap2274(s=state) {
  const level=s?.profile?.level||1;
  if (level>=99) return 0;
  const base=s.profile?.xp??CharacterStats.xpForLevel(level);
  return Math.max(0,CharacterStats.xpForLevel(level+1)-base-(s.xpEarned||0));
}
function learnPerk2274(id) {
  // Spend before changing traits. Skilled changes future offers only.
  const pendingPerks = availablePerks2274() - 1;
  state.profile = { ...state.profile, pendingPerks };
  state.perks ||= [];
  state.perks.push(id);
}
function applyPerkSelection2274(id) {
  if (!state) return false;
  state.perks ||= [];
  const pk = PERKS2274.find(x => x.id === id);
  const chk = canTakePerk2274(pk, state);
  if (!chk.ok) { audio.play('denied'); return false; }
  if (id === 'tagPerk' || id === 'mutatePerk') return false;
  learnPerk2274(id);
  const rank = perkRank2274(id, state);
  if (id === 'hereAndNow') awardXP21(experienceGap2274(), 'Here and Now', {exact:true});
  if (id === 'educated') {
    const held=state.profile.skillPoints??0;
    state.profile.skillPoints=Math.max(held,Math.min(99,held+2));
  }
  if (id === 'lifegiver') {
    state.maxHP = (state.maxHP || 40) + 4;
    state.hp = Math.min(state.maxHP, (state.hp || 0) + 4);
  }
  if (id === 'livingAnatomy') {
    const curDoc = CharacterStats.open(state).skills.find(row=>row.id==='doctor').permanent;
    state.profile ||= { level: 5, strength: 5, agility: 10, unarmed: 75 };
    state.profile.skills = { ...(state.profile.skills || {}), doctor: Math.min(300, curDoc + 10) };
  }
  const def = protection(state);
  Object.assign(state, { ac: def.ac, dt: def.dt, dr: def.dr });
  audio.play('skillOk');
  update('Perk gained: ' + pk.name + (rank > 1 ? ' (Rank ' + rank + '/' + (pk.maxRank || 1) + ')' : '') + '!');
  renderVitals();
  renderSlot();
  return true;
}
// Saves hold permanent ratings. Separate their SPECIAL/trait and perk
// contributions from training before changing a tag or a trait. Using
// skillVal16 here would permanently capture situational bonuses (e.g. night).
function permanentSkillBases2274(profile, traits) {
  const tags = profile.tags ?? ['repair', 'speech', 'outdoorsman'];
  const base = computeInitialSkills2274(profile, tags.slice(0, 3), traits);
  if (hasPerk2274('livingAnatomy')) base.doctor += 10;
  return base;
}
// The clinic awards one of two campaign enhancements at its existing
// story gate. Rebase affected skills without baking live effects into them.
function recordVaultEnhancement2274(stat,cost) {
  if (!state.profile||state.story.vault8ImplantDone||state.caps<cost||
      !['endurance','perception'].includes(stat)) return false;
  const before=CharacterStats.open(state).profile;
  const traits=state.traits||[];
  const next={...before,[stat]:Math.min(10,before[stat]+1)};
  const oldBase=permanentSkillBases2274(before,traits);
  const newBase=permanentSkillBases2274(next,traits);
  const skills={...before.skills};
  for (const [id] of SKILL_META_2274) {
    skills[id]=Math.max(0,Math.min(300,skills[id]+newBase[id]-oldBase[id]));
  }
  state.profile={...state.profile,[stat]:next[stat],skills};
  state.story.vault8ImplantDone=true;
  state.caps-=cost;
  if (stat==='endurance') {
    state.maxHP+=10;
    state.hp=Math.min(state.maxHP,state.hp+10);
  }
  return true;
}
function tagPreview2274() {
  // CE skill.cc doubles trained increases for the fourth tag. Only the
  // original three get the +20 starting bonus.
  const base = permanentSkillBases2274(state.profile, state.traits);
  return Object.fromEntries(CharacterStats.open(state).skills.map(({id, permanent:value}) => [
    id, [value, Math.min(300, value + Math.max(0, value - base[id]))]
  ]));
}
function applyTagPerkChoice2274(skillId) {
  if (!state?.profile || !skillId) return false;
  const chk = canTakePerk2274('tagPerk', state);
  if (!chk.ok) { audio.play('denied'); return false; }
  const curTags = Array.isArray(state.profile.tags) ? state.profile.tags.slice() : ['repair', 'speech', 'outdoorsman'];
  if (curTags.includes(skillId) || curTags.length >= 4) { audio.play('denied'); return false; }
  const meta = SKILL_META_2274.find(r => r[0] === skillId);
  if (!meta) return false;
  const [curVal, nextVal] = tagPreview2274()[skillId];
  learnPerk2274('tagPerk');
  state.profile = {
    ...state.profile,
    tags: [...curTags, skillId],
    skills: { ...(state.profile.skills || {}), [skillId]: nextVal },
    ...(skillId === 'unarmed' ? { unarmed: nextVal } : {})
  };
  audio.play('skillOk');
  update('Perk gained: Tag! ' + meta[1] + ' is now a Tag Skill (' + curVal + '% → ' + nextVal + '%).');
  renderVitals(); renderSlot();
  return true;
}
function applyMutatePerkChoice2274(oldTraitId, newTraitId) {
  if (!state?.profile || !newTraitId) return false;
  const chk = canTakePerk2274('mutatePerk', state);
  if (!chk.ok) { audio.play('denied'); return false; }
  const newMeta = TRAITS21.find(t => t.id === newTraitId);
  if (!newMeta) return false;
  const cur = Array.isArray(state.traits) ? state.traits.slice() : [];
  if (cur.includes(newTraitId)) { audio.play('denied'); return false; }
  if (oldTraitId && !cur.includes(oldTraitId)) { audio.play('denied'); return false; }
  if (!oldTraitId && cur.length) { audio.play('denied'); return false; }
  const nextTraits = oldTraitId ? cur.map(id => id === oldTraitId ? newTraitId : id) : [...cur, newTraitId];
  // Apply the net stat change once. A capped attribute can otherwise lose
  // a point when swapping between two traits which both raise it.
  const before = CharacterStats.open(state).profile;
  const raw = Object.fromEntries(SPECIAL_META_2274.map(([id]) =>
    [id, Math.max(1, before[id] - traitStatBonus2274(id, cur))]));
  const next = effectiveSpecial2274(raw, nextTraits);
  const oldBase = permanentSkillBases2274(before, cur);
  const newBase = permanentSkillBases2274({ ...before, ...next }, nextTraits);
  const skills = { ...before.skills };
  for (const [id] of SKILL_META_2274) {
    skills[id] = Math.max(0, Math.min(300, skills[id] + newBase[id] - oldBase[id]));
  }
  learnPerk2274('mutatePerk');
  state.maxHP += next.strength - before.strength + 2 * (next.endurance - before.endurance);
  state.hp = Math.min(state.hp, state.maxHP);
  state.baseStrength = next.strength;
  state.profile = {
    ...state.profile, ...next, skills, unarmed: skills.unarmed,
    meleeDamage: Math.max(1, next.strength - 5),
    // Already included in next, so sync must not apply these bonuses again.
    smallFrame: nextTraits.includes('smallFrame'), bruiser: nextTraits.includes('bruiser')
  };
  state.traits = nextTraits;
  syncTraitsToProfile21();
  const oldName = oldTraitId ? (TRAITS21.find(t => t.id === oldTraitId)?.name || oldTraitId) : 'Empty Slot';
  audio.play('skillOk');
  update('Perk gained: Mutate! Replaced ' + oldName + ' with ' + newMeta.name + '.');
  return true;
}
function openTagPerkModal2274(backFn) {
  const curTags = Array.isArray(state.profile?.tags) ? state.profile.tags : ['repair', 'speech', 'outdoorsman'];
  const opts = SKILL_META_2274.filter(([id]) => !curTags.includes(id));
  const preview = tagPreview2274();
  const choices = opts.map(([id, lbl]) => [
    lbl + ' (' + preview[id][0] + '% → ' + preview[id][1] + '%)',
    () => { if (applyTagPerkChoice2274(id)) backFn(); }
  ]);
  choices.push(['Cancel.', backFn, 'gold']);
  show('Perk   /   Tag!', 'Choose a 4th Permanent Tag Skill',
    'Double the training already invested in one skill. Each future purchase adds two percentage points.',
    choices, '', 'perks22', backFn);
}
function openMutatePerkModal2274(backFn) {
  const cur = Array.isArray(state.traits) ? state.traits : [];
  let selectedOld = cur[0] || '';
  function pickNew() {
    const oldLbl = selectedOld ? (TRAITS21.find(t => t.id === selectedOld)?.name || selectedOld) : 'Empty Slot';
    const choices = TRAITS21.filter(t => !cur.includes(t.id)).map(t => [
      t.name + ' — ' + t.desc.slice(0, 62) + (t.desc.length > 62 ? '…' : ''),
      () => { if (applyMutatePerkChoice2274(selectedOld || null, t.id)) backFn(); }
    ]);
    choices.push(['Cancel.', backFn, 'gold']);
    show('Perk   /   Mutate!', 'Replace ' + oldLbl + ' With…',
      'Choose a new Fallout 2 Trait to permanently replace ' + oldLbl + '.',
      choices, '', 'perks22', backFn);
  }
  if (cur.length >= 2 || cur.length === 1) {
    const step1 = cur.map(tid => [
      'Replace ' + (TRAITS21.find(t => t.id === tid)?.name || tid),
      () => { selectedOld = tid; pickNew(); }
    ]);
    step1.push(['Cancel.', backFn, 'gold']);
    show('Perk   /   Mutate!', 'Choose Which Trait Slot to Mutate',
      'Select an active Trait to replace permanently.',
      step1, '', 'perks22', backFn);
  } else {
    pickNew();
  }
}
window.applyTagPerkChoice2274 = applyTagPerkChoice2274;
window.applyMutatePerkChoice2274 = applyMutatePerkChoice2274;
function formatPerksList2274(s = state) {
  const counts = new Map();
  for (const id of (s?.perks || [])) counts.set(id, (counts.get(id) || 0) + 1);
  return [...counts.entries()].map(([id, n]) => {
    const pk = PERKS2274.find(x => x.id === id);
    const name = pk ? pk.name : id;
    return n > 1 ? (name + ' (Rank ' + n + ')') : name;
  });
}
function repTier2274(score = 0) {
  if (score >= 6) return 'Idolized';
  if (score >= 3) return 'Liked';
  if (score >= 1) return 'Accepted';
  if (score <= -6) return 'Vilified';
  if (score <= -3) return 'Hated';
  if (score <= -1) return 'Antipathy';
  return 'Neutral';
}
function karmaTitle2274(k = 0) {
  if (k >= 120) return 'Savior of the Stacks';
  if (k >= 50) return 'Defender';
  if (k >= 15) return 'Good Samaritan';
  if (k <= -120) return 'Scourge of Vault City';
  if (k <= -50) return 'Betrayer';
  if (k <= -15) return 'Opportunist';
  return 'Wanderer';
}
function addRep2274(faction, delta) {
  if (!state?.story || !delta) return;
  state.story.rep ??= { vaultCity: 0, stacks: 0, ncr: 0, followers: 0, bos: 0, caravan: 0 };
  state.story.rep[faction] = Math.max(-10, Math.min(10, (state.story.rep[faction] || 0) + delta));
}
const KARMA_BADGES_2274 = [
  { id: 'champion',     name: 'Champion',     icon: 'art/vaultboy/thumbs_up.webp', artIdx: 30,
    desc: 'Your selfless deeds shine across Northern California. Decent citizens react much more warmly (+15 NPC reaction).' },
  { id: 'prizefighter', name: 'Prizefighter', icon: 'art/vaultboy/unarmed.webp',   artIdx: 3,
    desc: 'Courtyard Pit Champion — you flattened “Iron-Jaw” Garrick bare-handed (+5% Unarmed, +10 reaction in the Courtyard & Stacks).' },
  { id: 'berserker',    name: 'Berserker',    icon: 'art/vaultboy/combat.webp',    artIdx: 32,
    desc: 'You have cut down innocent non-combatants. Law-abiding citizens recoil at your bloodstained reputation (−15 NPC reaction).' },
  { id: 'slaver',       name: 'Slaver',       icon: 'art/vaultboy/karma.webp',     artIdx: 30,
    desc: 'Word spread that you sold a freed servant back to Den slavers. The Stacks and Followers despise you (−20 NPC reaction).' },
  { id: 'graveDigger',  name: 'Grave Digger', icon: 'art/vaultboy/wanderer.webp',  artIdx: 30,
    desc: '“They’re dead, they don’t care.” You dug up a buried grave (−10 NPC reaction with decent folk).' }
];
window.KARMA_BADGES_2274 = KARMA_BADGES_2274;

function hasKarmaBadge2274(id, s = state) {
  return Array.isArray(s?.story?.karmaPerks) && s.story.karmaPerks.includes(id);
}
function awardKarmaBadge2274(id, s = state) {
  if (!s?.story || !id) return false;
  const meta = KARMA_BADGES_2274.find(b => b.id === id);
  if (!meta) return false;
  s.story.karmaPerks ||= [];
  if (s.story.karmaPerks.includes(id)) return false;
  s.story.karmaPerks.push(id);
  if (typeof update === 'function') update('Reputation gained: ' + meta.name + '.');
  return true;
}
function addKarma2274(delta) {
  if (!state?.story || !delta) return;
  state.story.karma = (state.story.karma || 0) + delta;
  if (state.story.karma >= 120) awardKarmaBadge2274('champion', state);
}

// Authentic Fallout 2 Per-NPC Reaction / Disposition Engine (react_to_level / GVAR_PLAYER_REPUTATION / Sex Appeal / Karma Perks)
function npcSex2274(npc) {
  if (!npc) return 'male';
  if (npc.sex === 'female' || npc.sex === 'F') return 'female';
  if (npc.sex === 'male' || npc.sex === 'M') return 'male';
  const text = String(npc.skin || '') + ' ' + String(npc.name || '') + ' ' + String(npc.id || '');
  if (/woman|female|girl|lenora|adeline|marsh|marta|trix|roxy|della|jora|mira|nurse|ceniceros|ma tibbett|lin|sara|elena|nadia|ruth|hannah/i.test(text)) return 'female';
  return 'male';
}
function resolveReactionKey2274(npcOrKey) {
  if (!npcOrKey) return '';
  if (typeof npcOrKey === 'string') return npcOrKey;
  return npcOrKey.key || ((npcOrKey.zoneId || window.ACTIVE_ZONE_ID || 'vc') + ':' + (npcOrKey.id || npcOrKey.name || 'npc'));
}
function getNpcReaction2274(npcOrKey, s = state) {
  const key = resolveReactionKey2274(npcOrKey);
  const npc = typeof npcOrKey === 'object' && npcOrKey ? npcOrKey : (s?.npcCombat?.[key] || null);
  const effCh = typeof effectiveStat2274 === 'function' ? effectiveStat2274('charisma', s) : (s?.profile?.charisma ?? 5);
  let score = (effCh - 5) * 5;
  const rep = s?.story?.rep || {};
  const fac = npc?.faction || '';
  if (fac === 'vcSecurity' || fac === 'vcCitizen') score += (rep.vaultCity || 0) * 5;
  else if (fac === 'stacks' || fac === 'stacksBell') score += (rep.stacks || 0) * 5;
  else if (fac === 'ncr') score += (rep.ncr || 0) * 5;
  else if (fac === 'followers') score += (rep.followers || 0) * 5;
  else if (fac === 'bos') score += (rep.bos || 0) * 5;
  else if (fac === 'caravan') score += (rep.caravan || 0) * 5;
  // Initial disposition, reputation and personal history are distinct.
  score+=10*perkRank2274('presence',s);
  const k=(s?.story?.karma||0)*(hasPerk2274('karmaBeacon',s)?2:1);
  const cult=hasPerk2274('cultOfPersonality',s);
  const reputation=amount=>cult?Math.abs(amount):amount;
  if (k >= 50) score += 10;
  else if (k <= -50) score += reputation(-15);
  if (hasTrait21('sexAppeal', s?.profile) && npc) {
    const pSex = femaleClaimant(s?.profile) ? 'female' : 'male';
    const nSex = npcSex2274(npc);
    score += (pSex !== nSex ? 15 : -15);
  }
  const ruthless = fac === 'slaver' || fac === 'enclave' || fac === 'scavenger';
  if (hasKarmaBadge2274('champion', s)) score += reputation(ruthless ? -15 : 15);
  if (hasKarmaBadge2274('prizefighter', s) && (fac === 'stacks' || fac === 'stacksBell' || fac === 'caravan')) score += 10;
  if (hasKarmaBadge2274('graveDigger', s) && !ruthless) score += reputation(-10);
  if (hasKarmaBadge2274('berserker', s) && !ruthless) score += reputation(-15);
  if (hasKarmaBadge2274('slaver', s) && !ruthless) score += reputation(-20);
  if (key && s?.npcReaction?.[key]) score += s.npcReaction[key];
  return Math.max(-100, Math.min(100, Math.round(score)));
}
function modNpcReaction2274(npcOrKey, delta, s = state) {
  if (!s || !delta) return getNpcReaction2274(npcOrKey, s);
  const key = resolveReactionKey2274(npcOrKey);
  if (!key) return 0;
  s.npcReaction ||= {};
  s.npcReaction[key] = Math.max(-100, Math.min(100, (s.npcReaction[key] || 0) + delta));
  return getNpcReaction2274(npcOrKey, s);
}
function reactionTier2274(score = 0) {
  if (score >= 50) return 'Warm';
  if (score >= 15) return 'Friendly';
  if (score > -15) return 'Neutral';
  if (score > -40) return 'Cold';
  return 'Hostile';
}
window.hasKarmaBadge2274 = hasKarmaBadge2274;
window.awardKarmaBadge2274 = awardKarmaBadge2274;
window.npcSex2274 = npcSex2274;
window.getNpcReaction2274 = getNpcReaction2274;
window.modNpcReaction2274 = modNpcReaction2274;
window.reactionTier2274 = reactionTier2274;
window.perkRank2274 = perkRank2274;
window.hasPerk2274 = hasPerk2274;
window.availablePerks2274 = availablePerks2274;
window.canTakePerk2274 = canTakePerk2274;
window.applyPerkSelection2274 = applyPerkSelection2274;
window.formatPerksList2274 = formatPerksList2274;
window.repTier2274 = repTier2274;
window.karmaTitle2274 = karmaTitle2274;
window.addRep2274 = addRep2274;
window.addKarma2274 = addKarma2274;

function openPerks2274(backFn = () => character()) {
  if (!ready || inBattle()) return warn('Perks cannot be chosen during combat.');
  startAudio(); audio.play('ui');
  if (!state.perks) state.perks = [];
  let previewId = PERKS2274.find(pk => canTakePerk2274(pk, state).ok)?.id || state.perks[0] || PERKS2274[0].id;
  let scrollY = 0;

  function render() {
    const prevList = pane.querySelector('.pk22-list');
    if (prevList) scrollY = prevList.scrollTop;
    const avail = availablePerks2274();
    const lv = state.profile?.level || 1;
    const step = hasTrait21('skilled') ? 4 : 3;
    const activePk = PERKS2274.find(x => x.id === previewId) || PERKS2274[0];
    const activeRank = perkRank2274(activePk.id, state);
    const activeMax = activePk.maxRank || 1;
    const activeMeets = lv >= activePk.minLevel && activePk.req(state);
    const activeChk = canTakePerk2274(activePk, state);

    const rowsHtml = PERKS2274.map(pk => {
      const rank = perkRank2274(pk.id, state);
      const maxR = pk.maxRank || 1;
      const meets = lv >= pk.minLevel && pk.req(state);
      const maxed = rank >= maxR;
      const canPick = !maxed && avail > 0 && meets;
      const rankBadge = maxR > 1 ? (rank + '/' + maxR) : (rank ? '✓' : '');
      const statusCls = maxed ? 'maxed' : canPick ? 'ready' : rank > 0 ? 'owned' : !meets ? 'locked' : 'wait';
      const statusTxt = maxed ? 'MAX' : canPick ? 'READY' : rank > 0 ? 'RANK ' + rank : ('LVL ' + pk.minLevel);
      return `<div class="pk22-row ${statusCls} ${pk.id === previewId ? 'sel' : ''}" data-pkrow="${pk.id}">
        <button type="button" class="pk22-btn" data-pk="${pk.id}" ${canPick ? '' : 'disabled'}>
          <span class="pk22-name">${pk.name}${rankBadge ? ' <em class="pk22-rk">' + rankBadge + '</em>' : ''}</span>
          <small class="pk22-req">Lvl ${pk.minLevel} · ${pk.reqText}</small>
        </button>
        <span class="pk22-tag ${statusCls}">${statusTxt}</span>
      </div>`;
    }).join('');

    const html = `
      <div class="pk22-shell">
        <div class="pk22-topbar">
          <span>LEVEL ${lv} · EVERY ${step} LEVELS${step === 4 ? ' (SKILLED)' : ''}</span>
          <span class="pk22-pill ${avail > 0 ? 'ready' : ''}">AVAILABLE: <strong>${avail}</strong></span>
          <span>ACTIVE RANKS: <strong>${state.perks.length}</strong></span>
        </div>
        <div class="pk22-grid">
          <div class="pk22-list" role="list" aria-label="Fallout 2 Perks">${rowsHtml}</div>
          <article class="pk22-paper" aria-live="polite">
            <header>
              <strong>${activePk.name}</strong>
              <span>${activeMax > 1 ? ('Rank ' + activeRank + '/' + activeMax) : (activeRank ? 'Active' : 'Lvl ' + activePk.minLevel)}</span>
            </header>
            <div class="pk22-body">
              <div class="pk22-art"><img class="pk22-vb" src="${activePk.icon}" alt="${activePk.name} Vault Boy"></div>
              <p class="pk22-desc">${activePk.desc}</p>
              <div class="pk22-fx"><strong>Effect:</strong> ${activePk.effectShort}</div>
            </div>
            <footer class="pk22-foot">
              <div class="pk22-reqline ${activeMeets ? 'ok' : 'no'}">
                ${activeMeets ? '✓' : '✗'} Req: Level ${activePk.minLevel}, ${activePk.reqText}
              </div>
              <div class="pk22-hint">${activeChk.ok ? (activePk.confirm?'Select to review and confirm.':'Click perk in list to learn immediately.') : activeChk.reason}</div>
            </footer>
          </article>
        </div>
      </div>`;

    show('Character   /   Perks', 'Choose a Perk', '', [['Done.', () => backFn ? backFn() : hide(), 'gold']], html, 'perks22', () => backFn ? backFn() : hide());
    const listEl = pane.querySelector('.pk22-list');
    if (listEl) listEl.scrollTop = scrollY;

    const updatePreview = id => {
      if (id === previewId) return;
      previewId = id;
      const pk = PERKS2274.find(x => x.id === id);
      if (!pk) return;
      for (const r of pane.querySelectorAll('.pk22-row')) r.classList.toggle('sel', r.dataset.pkrow === id);
      const paper = pane.querySelector('.pk22-paper');
      if (!paper) return;
      const rk = perkRank2274(pk.id, state), mx = pk.maxRank || 1;
      const m = lv >= pk.minLevel && pk.req(state), c = canTakePerk2274(pk, state);
      paper.querySelector('header strong').textContent = pk.name;
      paper.querySelector('header span').textContent = mx > 1 ? ('Rank ' + rk + '/' + mx) : (rk ? 'Active' : 'Lvl ' + pk.minLevel);
      const img = paper.querySelector('.pk22-vb');
      if (img) { img.src = pk.icon; img.alt = pk.name + ' Vault Boy'; }
      paper.querySelector('.pk22-desc').textContent = pk.desc;
      paper.querySelector('.pk22-fx').innerHTML = '<strong>Effect:</strong> ' + pk.effectShort;
      const rl = paper.querySelector('.pk22-reqline');
      rl.className = 'pk22-reqline ' + (m ? 'ok' : 'no');
      rl.textContent = (m ? '✓' : '✗') + ' Req: Level ' + pk.minLevel + ', ' + pk.reqText;
      paper.querySelector('.pk22-hint').textContent = c.ok ? (pk.confirm?'Select to review and confirm.':'Click perk in list to learn immediately.') : c.reason;
    };

    pane.querySelectorAll('[data-pkrow]').forEach(row => {
      const id = row.dataset.pkrow;
      row.onpointerenter = () => updatePreview(id);
      row.onclick = e => {
        if (!e.target.closest('[data-pk]')) { audio.play('tick'); updatePreview(id); }
      };
    });
    pane.querySelectorAll('[data-pk]').forEach(b => {
      const id = b.dataset.pk;
      b.onfocus = () => updatePreview(id);
      b.onclick = () => {
        previewId = id;
        if (id === 'tagPerk') { openTagPerkModal2274(() => openPerks2274(backFn)); return; }
        if (id === 'mutatePerk') { openMutatePerkModal2274(() => openPerks2274(backFn)); return; }
        const selected=PERKS2274.find(pk=>pk.id===id);
        const learn=()=>{if(applyPerkSelection2274(id))render()};
        if (selected.confirm) {
          scrollY=pane.querySelector('.pk22-list')?.scrollTop||0;
          const stat=selected.stat;
          const effect=stat?selected.name+' · '+naturalStat2274(stat)+' → '+(naturalStat2274(stat)+1):
            '+'+experienceGap2274()+' XP · Level '+(state.profile.level+1);
          return show('Character   /   Perks','Confirm perk',effect,[
            ['Take '+selected.name+'.',learn,'gold'],['Cancel.',render]
          ],'','system',render);
        }
        learn();
      };
    });
  }
  render();
}

// === 10c. Classic Fallout 2 Chems, Timed Buffs & Withdrawal Engine ===
function chemCatalogIds2274() {
  return Object.keys(goods).filter(id=>doseSpec2274(id));
}
function doseSpec2274(id) {
  if (id === 'alcohol') return { id: 'alcohol', name: 'Alcohol', withdraw: { pe: -1, ag: -1 } };
  const item=goods[id];
  return item?.chem || item?.dose;
}
function syncChemDefense2274() {
  if (!state || typeof protection !== 'function') return;
  const def = protection(state);
  state.ac = def.ac;
  state.dt = def.dt;
  state.dr = def.dr;
  if (state.combat?.active && state.combat.turn==='player')
    state.combat.ap=Math.min(state.combat.ap,effectiveMaxAP2274());
}
function medication2274(t,s) {
  if (t===s) return s.chems ??= {active:{},addicted:{}};
  return (t.effects??={}).medication ??= {active:{},addicted:{}};
}
function doseOwner2274(t,s) {
  if (t===s) return '@player';
  if (allCompanions2274(s).includes(t)) return '@party/'+t.id;
  return t.key;
}
function doseTarget2274(owner,s) {
  if (owner==='@player') return s;
  if (owner.startsWith('@party/')) return partyOwner2274(owner.slice(7),s);
  const [zone,id]=owner.split(':');
  return s.npcCombat?.[owner] || window.mapperSession?.visit?.regions?.[zone.replace(/^mapper-/,'')]?.actors?.[id];
}
function doseModifiers2274(ch,stat,now) {
  if (!ch) return 0;
  let total=0;
  for (const d of ch.doses||[]) {
    const spec=doseSpec2274(d.id);
    total+=(d.phase?spec?.after:spec)?.[stat]||0;
  }
  // Old M01 saves contain a single expiry per substance and sometimes
  // multiple Rad-X half lives. Never count a compatibility expiry twice.
  if (stat==='radRes') for (const d of ch.radXDoses||[])
    if(now<d.end) total+=now<d.half?50:25;
  for (const [id,end] of Object.entries(ch.active||{})) {
    if (id==='radX' && ch.radXDoses || ch.doses?.some(d=>d.id===id)) continue;
    if (end>now) total+=doseSpec2274(id)?.[stat]||0;
  }
  for (const [id,until] of Object.entries(ch.legacyUntil||{}))
    if (until>now) total+=doseSpec2274(id)?.[stat]||0;
  for (const [id,hooked] of Object.entries(ch.addicted||{})) {
    if (!hooked) continue;
    const stage=ch.withdrawal?.[id];
    if (stage==='active' || !stage && !(ch.active?.[id]>now)) total+=doseSpec2274(id)?.withdraw?.[stat]||0;
  }
  return total;
}
function chemMod2274(stat,s=state) {
  return doseModifiers2274(s?.chems,stat,s?.clockMin??0);
}
function refreshDose2274(t,s) {
  if (t===s) {
    syncChemDefense2274();
    renderVitals();renderStatus16();
  } else if (t.natural || allCompanions2274(s).includes(t)) {
    companionStats2274(t);
  } else {
    // Ordinary residents can receive food or Healing Powder.
    const ch=t.effects.medication;
    ch.basePE??=t.perception??5;
    t.perception=Math.max(1,Math.min(10,ch.basePE+doseModifiers2274(ch,'pe',s.clockMin)));
  }
}
function addictionRisk2274(spec,t=state,s=state) {
  let risk=spec.risk||0;
  if (t===s) {
    if (hasTrait21('chemReliant',s.profile)) risk*=2;
    if (hasTrait21('chemResistant',s.profile)) risk=Math.floor(risk/2);
    if (typeof perkRank2274==='function' && perkRank2274('flowerChild',s)) risk=Math.floor(risk/2);
  }
  return risk;
}
function withdrawalTime2274(t,s) {
  let minutes=10080;
  if (t===s) {
    if (hasTrait21('chemReliant',s.profile)) minutes/=2;
    if (typeof perkRank2274==='function' && perkRank2274('flowerChild',s)) minutes/=2;
  }
  return minutes*600;
}
function endDependency2274(id,t=state,s=state) {
  const ch=medication2274(t,s),owner=doseOwner2274(t,s);
  if (s.events2274) s.events2274=s.events2274.filter(e=>e.kind!=='withdrawal'||e.owner!==owner||e.data.item!==id);
  delete ch.addicted?.[id];delete ch.addictedAt?.[id];delete ch.withdrawal?.[id];
}
// CE item.cc 2740–2845. Tolerance counts outstanding transitions of the
// same PID for this actor, not total swallowed doses or inventory copies.
function takeDose2274(id,t=state,s=state,rng=Math.random) {
  const spec=doseSpec2274(id),owner=doseOwner2274(t,s);
  if (!spec||!owner||t.dead||t.hp<=0) return false;
  const ch=medication2274(t,s),now=gameTicks2274(s),group=spec.group||id;
  ch.active??={};ch.addicted??={};
  const effective=!spec.limit || (s.events2274||[]).filter(e=>e.owner===owner&&e.kind==='chem'&&e.data.item===id).length<spec.limit;
  const rate=t===s&&hasTrait21('chemResistant',s.profile)?300:600;
  if (effective && spec.duration) {
    const doses=ch.doses??=[];
    if (ch.active[id]>s.clockMin && !doses.some(d=>d.id===id) && !(id==='radX'&&ch.radXDoses))
      (ch.legacyUntil??={})[id]=ch.active[id];
    const serial=(s.eventSerial||0)+1;
    const until=now+spec.duration*rate;
    doses.push({id,serial,phase:0,until});
    if (spec.change) schedule2274('chem',owner,spec.change*rate,{item:id,serial,phase:1},s);
    schedule2274('chem',owner,spec.duration*rate,{item:id,serial,phase:2},s);
    ch.active[id]=Math.max(ch.active[id]||0,Math.ceil(until/600));
  }
  if (effective && spec.localRads && t===s) applyRadiation2274(spec.localRads,goods[id].name,s);
  const risk=addictionRisk2274(spec,t,s);
  let hooked=false;
  if (spec.onset && !ch.addicted[group] && risk) {
    const draw=typeof combatDice2274==='function'?combatDice2274('addiction/'+id,rng):rng;
    hooked=1+Math.floor(draw()*100)<=risk;
  }
  if (spec.onset && (hooked||ch.addicted[group])) {
    endDependency2274(group,t,s);
    ch.addicted[group]=true;
    (ch.addictedAt??={})[group]=s.clockMin;
    (ch.withdrawal??={})[group]='waiting';
    schedule2274('withdrawal',owner,spec.onset*600,{item:group,phase:1},s);
  }
  refreshDose2274(t,s);
  return {effective,hooked,next:(spec.change||spec.duration||0)*rate};
}
function doseStage2274(event,s) {
  const t=doseTarget2274(event.owner,s);
  if (!t) return;
  const ch=medication2274(t,s),{item:id,serial,phase}=event.data,spec=doseSpec2274(id);
  if (!spec) return;
  let message='';
  if (event.kind==='withdrawal') {
    if (!ch.addicted?.[id]) return;
    if (phase===1 && ch.withdrawal?.[id]==='waiting') {
      ch.withdrawal[id]='active';
      if (id!=='jet') schedule2274('withdrawal',event.owner,withdrawalTime2274(t,s),{item:id,phase:2},s);
      message=goods[id].name+' withdrawal sets in.';
    } else if (phase===2 && id!=='jet' && ch.withdrawal?.[id]==='active') {
      endDependency2274(id,t,s);
      message='You have overcome your addiction to '+goods[id].name+'.';
    }
  } else {
    const dose=ch.doses?.find(d=>d.serial===serial&&d.id===id);
    if (!dose || phase<=dose.phase) return;
    if (spec.delayedRads && t===s) applyRadiation2274(spec.delayedRads,goods[id].name,s);
    if (phase===1) {
      dose.phase=1;
      message=goods[id].name+' · '+doseText2274(spec.after);
    } else {
      ch.doses=ch.doses.filter(d=>d!==dose);
      const end=Math.max(0,...ch.doses.filter(d=>d.id===id).map(d=>Math.ceil(d.until/600)),
        ...(id==='radX'?ch.radXDoses||[]:[]).map(d=>d.end));
      if (end>s.clockMin) ch.active[id]=end;
      else delete ch.active[id];
      message=goods[id].name+' · one dose wears off.';
    }
  }
  if (message && t===s && !spec.delayedRads) update(message);
  refreshDose2274(t,s);
}
function doseText2274(mods) {
  return ['ap','st','pe','en','ch','in','ag','dr','radRes'].filter(k=>mods?.[k])
    .map(k=>k.toUpperCase()+' '+(mods[k]>0?'+':'')+mods[k]).join(', ');
}
function effectiveMaxAP2274(s = state) {
  const hasAg = Number.isFinite(s?.profile?.agility);
  const ag = hasAg ? effectiveStat2274('agility', s) : null;
  const base = ag !== null ? (5 + Math.floor(ag / 2)) : (typeof Rules === 'object' ? Rules.maxAP : 10);
  const perkAP = typeof perkRank2274 === 'function' ? perkRank2274('actionBoy', s) : 0;
  const bruiserPen = hasTrait21('bruiser', s?.profile) ? 2 : 0;
  return Math.max(2, Math.min(99, base + perkAP + chemMod2274('ap', s) - bruiserPen));
}
function tickChems2274() {
  const ch=state?.chems;
  if (!ch) return;
  const now=state.clockMin||0;
  let expired=false;
  // Legacy bookkeeping only. Events own all new doses, including when
  // their deadline is part-way through a minute.
  if (ch.radXDoses?.length) ch.radXDoses=ch.radXDoses.filter(d=>d.end>now);
  for (const sheet of [ch.active,ch.legacyUntil]) {
    for (const [id,end] of Object.entries(sheet||{})) {
      if (end>now || sheet===ch.active && ch.doses?.some(d=>d.id===id)) continue;
      delete sheet[id];expired=true;
      if (ch.tempHP?.[id]) {
        if (state.hp>0) state.hp=Math.max(1,Math.min(state.maxHP,state.hp-ch.tempHP[id]));
        delete ch.tempHP[id];
      }
      update((goods[id]?.name||id)+' wears off.');
    }
  }
  for (const [id,since] of Object.entries(ch.addictedAt||{})) {
    if (!ch.withdrawal?.[id] && id!=='jet' && ch.addicted?.[id] && !(ch.active?.[id]>now) &&
        (now-since)*600>=withdrawalTime2274(state,state)) {
      endDependency2274(id);expired=true;
    }
  }
  if (expired) refreshDose2274(state,state);
}
function activeChemSummary2274(s=state) {
  const ch=s?.chems,active=[],addicted=[];
  if (!ch) return {active,addicted};
  const ticks=gameTicks2274(s);
  const remaining=due=>{
    const time=Math.max(0,due-ticks);
    return time<600?Math.ceil(time/10)+'s':Math.ceil(time/600)+'m';
  };
  for (const d of ch.doses||[]) {
    const spec=doseSpec2274(d.id);
    const event=s.events2274?.find(e=>e.kind==='chem'&&e.owner==='@player'&&e.data.serial===d.serial);
    active.push(goods[d.id].name+' ('+(doseText2274(d.phase?spec.after:spec)||'delayed')+' · '+remaining(event?.due??d.until)+')');
  }
  for (const [id,end] of Object.entries(ch.active||{}))
    if (goods[id] && !ch.doses?.some(d=>d.id===id) && end>s.clockMin)
      active.push(goods[id].name+' ('+remaining(end*600)+')');
  for (const id of Object.keys(ch.addicted||{})) {
    const addName = goods[id]?.name || (id === 'alcohol' ? 'Alcohol' : null);
    if (!addName||!ch.addicted[id]) continue;
    const event=s.events2274?.find(e=>e.kind==='withdrawal'&&e.owner==='@player'&&e.data.item===id);
    const label=ch.withdrawal?.[id]==='waiting'?'onset':'withdrawal';
    addicted.push(addName+' ('+label+(event?' · '+remaining(event.due):'')+')');
  }
  return {active,addicted};
}
function useChem2274(id,rng=Math.random) {
  const item=goods[id];
  if (!state || state.hp<=0 || (state.bag[id] || 0) <= 0 ||
      !(item?.chem||item?.jetCure||item?.radCure||item?.antidoteChem)) return false;
  const fromPack = modal.open && modal.classList.contains('inventory');
  if (inBattle() && !fromPack && !spend(2)) return false;
  const syncHand = () => {
    if (!fromPack && state.hands[state.active] === id) deduct16(state, id, state.active);
    for (let i = 0; i < 2; i++) {
      if (state.hands[i] === id) {
        const avail = state.bag[id] || 0;
        if (avail <= 0) { state.hands[i] = null; if (state.reserved) state.reserved[i] = 0; }
        else if (state.reserved) state.reserved[i] = Math.min(state.reserved[i] || 1, avail);
      }
    }
  };
  if (goods[id]?.antidoteChem) {
    state.bag[id] -= 1;
    if (!state.bag[id]) delete state.bag[id];
    syncHand();
    const cured = -adjustPoison2274(state, -25);
    const delay = hasTrait21('chemResistant') ? 30 : 60;
    state.antidoteSeconds ??= [];
    state.antidoteSeconds.push(delay, 2 * delay);
    state.antidoteSeconds.sort((a, b) => a - b);
    audio.play('stimpak');
    spawnFloat16(player, 'ANTIDOTE', 'heal');
    renderVitals(); renderSlot(); renderStatus16();
    if (!fromPack) hide();
    update('Used Radscorpion Antidote. Poison reduced by ' + cured + '. Two more doses will take effect shortly.');
    return true;
  }
  if (goods[id]?.jetCure) {
    state.bag[id] -= 1;
    if (!state.bag[id]) delete state.bag[id];
    syncHand();
    state.chems ??= { active: {}, addicted: {} };
    const hadJet = !!state.chems.addicted?.jet;
    endDependency2274('jet');
    syncChemDefense2274();
    audio.play('stimpak');
    spawnFloat16(player, hadJet ? 'JET CURED!' : 'ANTIDOTE', 'heal');
    renderVitals(); renderSlot(); renderStatus16();
    if (!fromPack) hide();
    update(hadJet ? 'Used Dr. Troy’s Jet Antidote — your Jet addiction is cured!' : 'Used Jet Antidote. Your system was already clean of Jet.');
    return true;
  }
  if (goods[id]?.radCure) {
    state.bag[id] -= 1;
    if (!state.bag[id]) delete state.bag[id];
    syncHand();
    state.chems ??= { active: {}, addicted: {} };
    const prevRads = state.rads || 0;
    // MASTER.DAT item 48. Both delays start at injection time.
    const imm = Math.min(prevRads, 25);
    state.rads = prevRads - imm;
    const nowMin = state.clockMin || 0;
    const delay = hasTrait21('chemResistant') ? 60 : 120;
    state.radFlush ||= [];
    for(const [offset,amount] of [[delay,50],[2*delay,75]])
      state.radFlush.push({at:nowMin+offset, tick:gameTicks2274()+offset*600, amount});
    const radAddict=takeDose2274(id,state,state,rng).hooked;
    syncChemDefense2274();
    audio.play('stimpak');
    spawnFloat16(player, prevRads > 0 ? 'RADAWAY IV' : 'RADAWAY', 'heal');
    renderVitals(); renderSlot(); renderStatus16();
    if (!fromPack) hide();
    update(prevRads > 0
      ? 'Used RadAway IV — flushed ' + imm + ' rem immediately. Up to 125 more over ' + (delay / 30) + ' hours (' + state.rads + ' rem currently).' + (radAddict ? ' You feel dependent on RadAway!' : '')
      : 'Used RadAway IV pack. Radiation level nominal (0 rem).');
    return true;
  }
  const spec = goods[id]?.chem;
  if (!spec) return false;
  state.chems ??= { active: {}, addicted: {} };
  state.bag[id] -= 1;
  if (!state.bag[id]) delete state.bag[id];
  syncHand();
  const dose=takeDose2274(id,state,state,rng);
  let healedHp = 0;
  if (spec.healHp && state.hp > 0 && state.hp < state.maxHP) {
    healedHp = Math.min(state.maxHP - state.hp, spec.healHp);
    state.hp += healedHp;
  }
  if (dose.effective && id === 'jet' && inBattle() && state.combat?.turn === 'player')
    state.combat.ap = Math.min(effectiveMaxAP2274(), state.combat.ap + 2);
  audio.play(item.verb === 'DRINK' ? 'pickup' : 'stimpak');
  const tag=healedHp>0?('+'+healedHp+' HP'):(spec.tag||(id==='jet'?'JET +2 AP!':item.name.toUpperCase()+'!'));
  spawnFloat16(player, dose.effective||healedHp>0?tag:'TOLERANCE', 'heal');
  renderVitals(); renderSlot(); renderStatus16();
  if (!fromPack) hide();
  const healStr=healedHp>0?('+'+healedHp+' HP, '):'';
  const effect=dose.effective?healStr+doseText2274(spec)+' for '+dose.next/600+' min.':'No further effect from this dose.';
  update((item.verb==='DRINK'?'Drank ':'Used ')+item.name+' · '+effect+(dose.hooked?' You feel dependent on '+(spec.group==='alcohol'?'Alcohol':item.name)+'!':''));
  return true;
}
function cureAddiction2274() {
  if (!state?.chems?.addicted) return 0;
  // Clinics can treat ordinary addictions. Jet needs its specific antidote.
  const ids=Object.keys(state.chems.addicted).filter(id=>id!=='jet'&&state.chems.addicted[id]);
  for (const id of ids) endDependency2274(id);
  const count=ids.length;
  syncChemDefense2274();
  if (typeof renderVitals === 'function') renderVitals();
  if (typeof renderStatus16 === 'function') renderStatus16();
  return count;
}
window.chemMod2274 = chemMod2274;
window.effectiveMaxAP2274 = effectiveMaxAP2274;
window.tickChems2274 = tickChems2274;
window.activeChemSummary2274 = activeChemSummary2274;
window.useChem2274 = useChem2274;
window.cureAddiction2274 = cureAddiction2274;

// === 10d. Authentic Fallout 2 Pre-Game Character Selection (3 Templates) & Character Editor ===
const CHAR_ARCHETYPES_2274 = [
  { id: 'diplomat', name: 'Nolan', title: 'Vault-Born Diplomat', age: 24, appearance: '',
    desc: 'High IN/CH negotiator, mainframe slicer, and silver-tongued organizer.',
    playstyle: 'Talk past Vault City security, slice Vault 8’s mainframe, win Marta Kowalski’s Ledger petition, or broker an NCR treaty without firing a shot.',
    special: { strength: 4, perception: 6, endurance: 5, charisma: 8, intelligence: 8, agility: 6, luck: 3 },
    tags: ['speech', 'science', 'barter'], traits: ['goodNatured'] },
  { id: 'scout', name: 'Corin', title: 'Tunnel Scout', age: 23, appearance: 'B',
    desc: 'Stealthy marksman, lockpicker, and tunnel infiltrator.',
    playstyle: 'Slip through Maintenance Tunnels after curfew, crack security evidence lockers, lift the Notary Seal, and run Old Sneed’s Gate underground.',
    special: { strength: 5, perception: 7, endurance: 5, charisma: 5, intelligence: 6, agility: 8, luck: 4 },
    tags: ['sneak', 'lockpick', 'smallGuns'], traits: ['finesse'] },
  { id: 'brawler', name: 'Harrow', title: 'Stacks Bruiser', age: 27, appearance: 'A',
    desc: 'Heavy-hitting melee and unarmed fighter built for dirty brawls.',
    playstyle: 'Dominate The Spittoon’s nighttime fighting pit, smash Cistern radscorpions with fists or spears, and spearhead Roxy’s Bell uprising.',
    special: { strength: 8, perception: 5, endurance: 7, charisma: 4, intelligence: 5, agility: 7, luck: 4 },
    tags: ['unarmed', 'meleeWeapons', 'firstAid'], traits: ['heavyHanded'] }
];
window.CHAR_ARCHETYPES_2274 = CHAR_ARCHETYPES_2274;
const APPEARANCE_ORDER_2274 = ['', 'A', 'B', 'C', 'D'];

const SPECIAL_META_2274 = [
  ['strength', 'ST', 'Strength', 'Physical power. Raises Carry Weight, Melee Damage, and weapon minimum-Strength handling.'],
  ['perception', 'PE', 'Perception', 'Awareness and keen senses. Improves Sequence, ranged accuracy at distance, Lockpick, Traps, and medical checks.'],
  ['endurance', 'EN', 'Endurance', 'Stamina and resilience. Governs starting Hit Points, HP per level, Poison Resistance, Healing Rate, and Outdoorsman.'],
  ['charisma', 'CH', 'Charisma', 'Presence and persuasion. Drives Speech, Barter, and how Vault City officials react to you.'],
  ['intelligence', 'IN', 'Intelligence', 'Reasoning and learning. Governs Skill Points earned every level, Science, Repair, and dialogue options (IN ≤ 3 unlocks Low-INT dialogue!).'],
  ['agility', 'AG', 'Agility', 'Speed and coordination. Sets Action Points (5 + AG/2), base Armor Class, Sneak, Steal, and combat weapon skills.'],
  ['luck', 'LK', 'Luck', 'Fate and fortune. Sets base Critical Chance, Gambling odds, and rare Citizenship Exam / wild luck breaks.']
];

const SKILL_META_2274 = [
  ['smallGuns', 'Small Guns', 5, 4, ['agility'], 'Pistols, SMGs, rifles, and shotguns. Reliable across all of Act I.'],
  ['bigGuns', 'Big Guns', 0, 2, ['agility'], 'Heavy military ordnance and sustained suppressive fire weapons.'],
  ['energyWeapons', 'Energy Weapons', 0, 2, ['agility'], 'Pre-war laser and plasma weaponry encountered in high-tech vaults and remnants.'],
  ['unarmed', 'Unarmed', 30, 2, ['agility', 'strength'], 'Fists, kicks, and Spittoon pit fighting. Unlocks advanced Fallout 2 techniques as you train.'],
  ['meleeWeapons', 'Melee Weapons', 20, 2, ['agility', 'strength'], 'Spears, knives, and close-quarters weapons with zero ammo reliance.'],
  ['throwing', 'Throwing', 0, 4, ['agility'], 'Throwing spears, grenades, and Molotov cocktails.'],
  ['firstAid', 'First Aid', 0, 2, ['perception', 'intelligence'], 'Field bandages for minor wounds and stabilizing injured allies without burning Stimpaks.'],
  ['doctor', 'Doctor', 5, 1, ['perception', 'intelligence'], 'Treating serious trauma, crippled limbs, poison, and Vault City medical diagnostics.'],
  ['sneak', 'Sneak', 5, 3, ['agility'], 'Silent movement (X) to slip past curfew patrols, guards, and hostile radscorpions.'],
  ['lockpick', 'Lockpick', 10, 1, ['perception', 'agility'], 'Opening locked lockers, Annex cabinets, security checkpoints, and pre-war crates.'],
  ['steal', 'Steal', 0, 3, ['agility'], 'Pickpocketing passes, keys, and gear — or planting live explosives on enemies.'],
  ['traps', 'Traps', 10, 1, ['perception', 'agility'], 'Spotting and disarming tunnel mines or arming trip-mines cleanly.'],
  ['science', 'Science', 0, 4, ['intelligence'], 'Slicing computers, Auto-Docs, Vault 8’s Central Mainframe, and Enclave logs.'],
  ['repair', 'Repair', 0, 3, ['intelligence'], 'Fixing water conduits, Gecko power manifolds, jammed relays, and pre-war machinery.'],
  ['speech', 'Speech', 0, 5, ['charisma'], 'Persuading guards, Citizens, Councilors, and cell leaders through sharp dialogue.'],
  ['barter', 'Barter', 0, 4, ['charisma'], 'Securing better trader prices, bribes, and caravan discounts.'],
  ['gambling', 'Gambling', 0, 5, ['luck'], 'Bone dice odds, spotting Red’s weighted cubes, and high-stakes Courtyard wagers.'],
  ['outdoorsman', 'Outdoorsman', 0, 2, ['endurance', 'intelligence'], 'Tracking ridge trails, flanking Perimeter patrols, and skirting cavern hazards.']
];

const STAT_RANKS_2274 = ['Very Bad', 'Bad', 'Poor', 'Fair', 'Average', 'Good', 'Very Good', 'Great', 'Excellent', 'Heroic'];

function traitStatBonus2274(statId, traits = []) {
  return (traits.includes('gifted') ? 1 : 0)
    + (statId === 'agility' && traits.includes('smallFrame') ? 1 : 0)
    + (statId === 'strength' && traits.includes('bruiser') ? 2 : 0);
}

function clampDraftForTraits2274(draft) {
  if (!draft?.special) return;
  for (const [id] of SPECIAL_META_2274) {
    const maxBase = 10 - traitStatBonus2274(id, draft.traits);
    if (draft.special[id] > maxBase) draft.special[id] = maxBase;
    if (draft.special[id] < 1) draft.special[id] = 1;
  }
}

function effectiveSpecial2274(baseSpecial, traits = []) {
  const out = {};
  for (const [id] of SPECIAL_META_2274) {
    const raw = (baseSpecial[id] ?? 5) + traitStatBonus2274(id, traits);
    out[id] = Math.max(1, Math.min(10, raw));
  }
  return out;
}

function computeInitialSkills2274(effSpecial, tags = [], traits = []) {
  const combatSet = new Set(['smallGuns', 'bigGuns', 'energyWeapons', 'unarmed', 'meleeWeapons', 'throwing']);
  const socialSet = new Set(['firstAid', 'doctor', 'speech', 'barter']);
  const gifted = traits.includes('gifted');
  const good = traits.includes('goodNatured');
  const out = {};
  for (const [id, , bonus, mult, stats] of SKILL_META_2274) {
    let v = bonus + mult * stats.reduce((sum, k) => sum + (effSpecial[k] ?? 5), 0);
    if (tags.includes(id)) v += 20;
    if (gifted) v -= 10;
    if (good) v += socialSet.has(id) ? 15 : combatSet.has(id) ? -10 : 0;
    out[id] = Math.max(0, Math.min(300, v));
  }
  return out;
}

function computeDerivedPreview2274(effSpecial, traits = []) {
  const hp = 15 + effSpecial.strength + 2 * effSpecial.endurance;
  const ap = Math.max(2, 5 + Math.floor(effSpecial.agility / 2) - (traits.includes('bruiser') ? 2 : 0));
  const ac = traits.includes('kamikaze') ? 0 : effSpecial.agility;
  const cw = 25 + 25 * effSpecial.strength - smallFramePenalty2274(effSpecial.strength, traits);
  const melee = Math.max(1, effSpecial.strength - 5) + (traits.includes('heavyHanded') ? 4 : 0);
  const seq = 2 * effSpecial.perception + (traits.includes('kamikaze') ? 5 : 0);
  const crit = effSpecial.luck + (traits.includes('finesse') ? 10 : 0);
  const heal = Math.max(1, Math.floor(effSpecial.endurance / 3)) + (traits.includes('fastMetabolism') ? 2 : 0);
  const pois = traits.includes('fastMetabolism') ? 0 : 5 * effSpecial.endurance;
  const rad = traits.includes('fastMetabolism') ? 0 : 2 * effSpecial.endurance;
  const spLvl = Math.max(1, 5 + 2 * effSpecial.intelligence + (traits.includes('skilled') ? 5 : 0) - (traits.includes('gifted') ? 5 : 0));
  return { hp, ap, ac, cw, melee, seq, crit, heal, pois, rad, spLvl };
}

function savedSlotCount21() {
  let n = 0;
  for (let i = 0; i < SAVE_SLOTS21; i++) {
    if (readSlot21(i)?.v === 21) n++;
  }
  return n;
}

// The dossier owns identity. Head options belong to the original male
// bank only. Early records use F/M or omit the field altogether.
function femaleClaimant(profile) {
  return profile?.sex === 'female' || profile?.sex === 'F';
}
function applyCharacter2274(draft) {
  const eff = effectiveSpecial2274(draft.special, draft.traits);
  const initSkills = computeInitialSkills2274(eff, draft.tags, draft.traits);
  const cleanName = (draft.name || 'Thirteen').replace(/[<>]/g, '').trim().slice(0, 18) || 'Thirteen';
  const cleanAge = Math.max(16, Math.min(45, Number(draft.age) || 25));
  const female = femaleClaimant(draft);
  const cleanLook = female ? '' : Appearance.clean(draft.appearance);
  const maxHP = 15 + eff.strength + 2 * eff.endurance;
  restart({keepCharacter:false});
  state.appearance = cleanLook;
  Appearance.apply(cleanLook);
  state.baseStrength = eff.strength;
  state.traits = draft.traits.slice();
  state.perks = [];
  state.maxHP = maxHP;
  state.hp = maxHP;
  state.profile = {
    name: cleanName,
    sex: female ? 'female' : 'male',
    age: cleanAge,
    archetype: draft.archetype || 'custom',
    level: 1,
    xp: 0,
    ...eff,
    tags: draft.tags.slice(),
    skills: initSkills,
    skillPoints: 0,
    unarmed: initSkills.unarmed,
    meleeDamage: Math.max(1, eff.strength - 5),
    criticalChance: eff.luck + (draft.traits.includes('finesse') ? 10 : 0),
    gifted: draft.traits.includes('gifted'),
    goodNatured: draft.traits.includes('goodNatured'),
    skilled: draft.traits.includes('skilled'),
    kamikaze: draft.traits.includes('kamikaze'),
    fastShot: draft.traits.includes('fastShot'),
    heavyHanded: draft.traits.includes('heavyHanded'),
    smallFrame: draft.traits.includes('smallFrame'),
    finesse: draft.traits.includes('finesse'),
    oneHander: draft.traits.includes('oneHander'),
    bloodyMess: draft.traits.includes('bloodyMess'),
    bruiser: draft.traits.includes('bruiser'),
    fastMetabolism: draft.traits.includes('fastMetabolism'),
    jinxed: draft.traits.includes('jinxed'),
    chemReliant: draft.traits.includes('chemReliant'),
    chemResistant: draft.traits.includes('chemResistant'),
    sexAppeal: draft.traits.includes('sexAppeal')
  };
  if (female) window.castMotion?.beginClaimant?.();
  syncTraitsToProfile21();
  const def = protection(state);
  Object.assign(state, { ac: def.ac, dt: def.dt, dr: def.dr });
  hide();
  renderVitals(); renderSlot(); renderScene16();
  audio.play('levelUp');
  const tagNames = draft.tags.map(id => SKILL_META_2274.find(r => r[0] === id)?.[1] || id).join(', ');
  update('Vault 13 Intake complete: ' + cleanName + ' (Age ' + cleanAge + ' · Level 1 · Tags: ' + tagNames + '). Three days remain until Lot #09 convenes.');
}

// A new claimant always starts in the issue suit, including when the
// selector was reopened from an armoured save. A restored 2D context has
// lost its pixels and must draw the current heading again.
// The field cache changes asynchronously as nearby crews load. Always
// sample the native issue suit and head for the larger intake portrait.
function intakeBlit2274(g,...args) { g.drawImage(...args); }
function intakePortrait2274(cv,heading,feet,height,identity,redraw,female=false) {
  if (!cv) return;
  cv.removeEventListener("contextrestored", redraw);
  cv.addEventListener("contextrestored", redraw, { once: true });
  const g = cv.getContext('2d');
  if (!g || g.isContextLost?.()) return;
  g.clearRect(0, 0, cv.width, cv.height);
  g.imageSmoothingQuality = 'high';
  if (female) window.castMotion.preview(g,heading,cv.width/2,feet,height);
  else castFrame(g, 'Vault', heading, 0, cv.width/2, feet, height, identity, intakeBlit2274);
}

function openCharSelect2274(opts = {}) {
  if (!ready) return;
  const isBoot = !!opts.isBoot;
  const backFn = typeof opts === 'function' ? opts : (opts.backFn || null);
  if (!isBoot && inBattle()) return warn('Cannot start a new character during combat.');
  let idx = 0;
  let heading = 2;

  function render() {
    const a = CHAR_ARCHETYPES_2274[idx];
    const eff = effectiveSpecial2274(a.special, a.traits);
    const skills = computeInitialSkills2274(eff, a.tags, a.traits);
    const der = computeDerivedPreview2274(eff, a.traits);
    const saves = savedSlotCount21();

    const tabsHtml = CHAR_ARCHETYPES_2274.map((arch, i) =>
      `<button type="button" class="cs22-tab" data-csidx="${i}" aria-pressed="${i === idx}"><strong>${arch.name}</strong><span>${arch.title}</span></button>`
    ).join('');

    const specHtml = SPECIAL_META_2274.map(([id, code, lbl]) => {
      const baseV = a.special[id], effV = eff[id];
      const mark = effV !== baseV ? '*' : '';
      return `<div class="cs22-spec-row"><b>${code}</b><span>${lbl}</span><em>${effV}${mark}</em><small>${STAT_RANKS_2274[effV - 1]}</small></div>`;
    }).join('');

    const taggedRows = SKILL_META_2274.filter(([id]) => a.tags.includes(id));
    const notableRows = SKILL_META_2274
      .filter(([id]) => !a.tags.includes(id))
      .sort((x, y) => skills[y[0]] - skills[x[0]])
      .slice(0, 6);
    const skillListHtml = [
      ...taggedRows.map(([id, lbl]) => `<div class="cs22-skill-row tagged"><span>★ ${lbl}</span><output>${skills[id]}%</output></div>`),
      ...notableRows.map(([id, lbl]) => `<div class="cs22-skill-row"><span>${lbl}</span><output>${skills[id]}%</output></div>`)
    ].join('');

    const traitsHtml = a.traits.length
      ? a.traits.map(tid => {
          const t = TRAITS21.find(x => x.id === tid);
          return t ? `<div class="cs22-trait-item"><strong>${t.name}</strong>${t.desc}</div>` : '';
        }).join('')
      : '<div class="cs22-trait-item"><strong>None</strong>Standard Vault 13 baseline.</div>';

    const html = `
      <div class="cs22-roster" role="tablist" aria-label="Pre-made characters">${tabsHtml}</div>
      <div class="cs22-grid">
        <div class="cs22-card cs22-portrait-box">
          <div class="cs22-portrait-head"><strong>${a.name}</strong><small>Age ${a.age} · Level 1</small></div>
          <div class="cs22-stage" id="cs22-stage" title="Click to rotate character preview">
            <canvas id="cs22-canvas" width="160" height="224" aria-label="${a.name} Vault 13 sprite preview"></canvas>
            <button type="button" class="cs22-turn prev" data-csturn="-1" aria-label="Turn left">◄</button>
            <button type="button" class="cs22-turn next" data-csturn="1" aria-label="Turn right">►</button>
          </div>
          <div class="cs22-dossier"><b>${a.title}</b>${a.playstyle}</div>
        </div>
        <div class="cs22-card">
          <h3>S.P.E.C.I.A.L. &amp; Derived Stats</h3>
          ${specHtml}
          <div class="cs22-derived">
            <div><span>Hit Points</span><strong>${der.hp}/${der.hp}</strong></div>
            <div><span>Action Points</span><strong>${der.ap}</strong></div>
            <div><span>Armor Class</span><strong>${der.ac}</strong></div>
            <div><span>Carry Weight</span><strong>${der.cw} lb</strong></div>
            <div><span>Melee Dmg</span><strong>+${der.melee}</strong></div>
            <div><span>Crit Chance</span><strong>${der.crit}%</strong></div>
            <div><span>Sequence</span><strong>${der.seq}</strong></div>
            <div><span>Skill Pts/Lvl</span><strong>+${der.spLvl}</strong></div>
          </div>
        </div>
        <div class="cs22-card">
          <h3>Tag Skills &amp; Notable Ratings</h3>
          ${skillListHtml}
          <h3 style="margin-top:8px">Optional Traits</h3>
          ${traitsHtml}
        </div>
      </div>`;

    const choices = [
      ['Take ' + a.name, () => {
        applyCharacter2274({
          name: a.name, age: a.age, archetype: a.id, appearance: a.appearance,
          special: { ...a.special }, tags: a.tags.slice(), traits: a.traits.slice()
        });
      }, 'gold'],
      ['Modify ' + a.name, () => {
        openCharCreate2274({ archetype: a, isBoot, backFn: render, cancelFn: backFn });
      }],
      ['Create Custom Character', () => {
        openCharCreate2274({ scratch: true, isBoot, backFn: render, cancelFn: backFn });
      }],
      ...(saves > 0 ? [['Load Saved Game (' + saves + ').', () => openSaveLoad21('load', () => openCharSelect2274({ isBoot, backFn }))]] : []),
      ...(!isBoot ? [['Cancel.', () => backFn ? backFn() : hide()]] : [])
    ];

    show('SERVANTS OF THE GATE   /   VAULT 13 INTAKE (2274)', 'Select Character',
      '', choices, html, 'charselect2274' + (isBoot ? ' bootlock2274' : ''), isBoot ? () => {} : (backFn || hide));

    function drawPreview() {
      intakePortrait2274($('#cs22-canvas'), heading, 206, 190, a.appearance, drawPreview);
    }
    drawPreview();

    pane.querySelectorAll('[data-csidx]').forEach(b => b.onclick = () => {
      startAudio();
      idx = Number(b.dataset.csidx);
      audio.play('tick');
      render();
    });
    pane.querySelectorAll('[data-csturn]').forEach(b => b.onclick = e => {
      e.stopPropagation();
      startAudio();
      heading = (heading + Number(b.dataset.csturn) + 6) % 6;
      audio.play('tick');
      drawPreview();
    });
    const stage = $('#cs22-stage');
    if (stage) stage.onclick = () => { startAudio(); heading = (heading + 1) % 6; audio.play('tick'); drawPreview(); };
  }
  render();
}
window.openCharSelect2274 = openCharSelect2274;

function openCharCreate2274(opts = menu) {
  if (!ready) return;
  const isFn = typeof opts === 'function';
  const isBoot = !isFn && !!opts?.isBoot;
  const backFn = isFn ? opts : (opts?.backFn || null);
  const seedArch = !isFn ? opts?.archetype : null;
  const isScratch = !isFn && !!opts?.scratch;
  if (!isBoot && inBattle()) return warn('Cannot create a new character during combat.');
  startAudio(); audio.play('ui');

  const draft = seedArch ? {
    sex: 'male',
    name: seedArch.name,
    age: seedArch.age || 25,
    archetype: seedArch.id,
    appearance: Appearance.clean(seedArch.appearance),
    special: { ...seedArch.special },
    tags: seedArch.tags.slice(),
    traits: seedArch.traits.slice()
  } : {
    sex: !isScratch && femaleClaimant(state.profile) ? 'female' : 'male',
    name: isScratch ? 'None' : (state.profile?.name || 'Thirteen'),
    age: isScratch ? 25 : (state.profile?.age || 25),
    archetype: 'custom',
    appearance: isScratch ? '' : Appearance.clean(state.appearance),
    special: { strength: 5, perception: 5, endurance: 5, charisma: 5, intelligence: 5, agility: 5, luck: 5 },
    tags: [],
    traits: []
  };
  if (draft.name === 'None') draft.name = 'Thirteen';
  clampDraftForTraits2274(draft);
  const initial = structuredClone(draft);

  let heading = 2;
  let chosen = 'strength';
  let mobileSkills = false;
  let errorFlash = '';

  const pointsLeft = () => 40 - Object.values(draft.special).reduce((a, b) => a + b, 0);
  const digits = n => String(Math.max(0, Math.min(99, Math.round(n)))).padStart(2, '0').split('').map(x => '<b>' + x + '</b>').join('');

  function describeChosen(eff, skills, der) {
    const sIdx = SKILL_META_2274.findIndex(r => r[0] === chosen);
    if (sIdx >= 0) {
      const m = SKILL_META_2274[sIdx];
      const codes = m[4].map(s => SPECIAL_META_2274.find(x => x[0] === s)?.[1] || s).join(' + ');
      const formula = (m[2] ? m[2] + '% + ' : '') + (m[3] > 1 ? m[3] + ' × ' : '') + (m[4].length > 1 && m[3] > 1 ? '(' + codes + ')' : codes);
      const tagged = draft.tags.includes(m[0]);
      return [m[1], sIdx, m[5], skills[m[0]] + '%' + (tagged ? ' · Tagged' : ''), 'Base  ' + formula + (tagged ? '  ·  +20% & 2× growth' : '  ·  Click to Tag')];
    }
    const aIdx = SPECIAL_META_2274.findIndex(r => r[0] === chosen);
    if (aIdx >= 0) {
      const m = SPECIAL_META_2274[aIdx];
      const bonus = traitStatBonus2274(m[0], draft.traits);
      const v = eff[m[0]];
      const note = bonus ? ('Base ' + draft.special[m[0]] + ' + ' + bonus + ' Trait = ' + v + ' (Range ' + (1 + bonus) + '–10)') : ('Base ' + v + ' · Use + or − to adjust');
      return [m[2], 18 + aIdx, m[3], v + '  ·  ' + STAT_RANKS_2274[v - 1], note];
    }
    const tr = TRAITS21.find(t => t.id === chosen);
    if (tr) {
      const on = draft.traits.includes(tr.id);
      return [tr.name, tr.artIdx ?? 34, tr.desc, on ? 'Selected (' + draft.traits.length + '/2)' : 'Optional Trait', 'Traits are permanent once you enter Vault City (up to 2).'];
    }
    const derivedMap = {
      hp: ['Hit Points', 29, 'Starting health (15 + ST + 2 × EN, classic Fallout 2 formula). Determines how much damage you can survive.', der.hp + '/' + der.hp, ''],
      ac: ['Armor Class', 31, 'Reduces enemy hit chance. Base AC equals Agility (0 if Kamikaze).', String(der.ac), ''],
      ap: ['Action Points', 35, 'Combat points per turn (5 + AG / 2' + (draft.traits.includes('bruiser') ? ' − 2 Bruiser' : '') + '). Walking 1 hex costs 1 AP.', String(der.ap), ''],
      cw: ['Carry Weight', 25, 'Maximum gear weight in pounds before becoming Overloaded.', der.cw + ' lb', ''],
      melee: ['Melee Damage', 3, 'Bonus damage added to unarmed and melee strikes.', '+' + der.melee, ''],
      pois: ['Poison Res.', 29, 'Natural resistance against radscorpion venom (' + (draft.traits.includes('fastMetabolism') ? '0% Fast Metabolism' : '5% × EN') + ').', der.pois + '%', ''],
      rad: ['Radiation Res.', 31, 'Natural resistance against wasteland radiation (' + (draft.traits.includes('fastMetabolism') ? '0% Fast Metabolism' : '2% × EN') + ').', der.rad + '%', ''],
      seq: ['Sequence', 26, 'Initiative order in combat (2 × PE' + (draft.traits.includes('kamikaze') ? ' + 5 Kamikaze' : '') + ').', String(der.seq), ''],
      heal: ['Healing Rate', 29, 'Hit points recovered per 3 hours rested via Pip-Boy' + (draft.traits.includes('fastMetabolism') ? ' (+2 Fast Metabolism)' : '') + '.', String(der.heal), ''],
      crit: ['Critical Chance', 33, 'Base chance for a critical strike (LK' + (draft.traits.includes('finesse') ? ' + 10% Finesse' : '') + ').', der.crit + '%', ''],
      splvl: ['Skill Pts / Lvl', 28, 'Skill Points gained each level (5 + 2 × IN' + (draft.traits.includes('skilled') ? ' + 5 Skilled' : '') + (draft.traits.includes('gifted') ? ' − 5 Gifted' : '') + ').', '+' + der.spLvl, ''],
      traits: ['Optional Traits', 34, 'Choose up to two traits. Each changes the way your character plays. Select a trait again to remove it.', draft.traits.length + ' / 2', 'You can leave both slots empty.'],
      charpts: ['Character Points', 28, 'Unspent S.P.E.C.I.A.L. points. Spend all points (00 left) before starting Act I.', pointsLeft() + ' left', 'Lower stats to raise others. IN ≤ 3 unlocks classic Low-INT dialogue.'],
      tagpts: ['Tag Skills', 28, 'Pick 3 specialty skills. Tagged skills receive +20% immediately and advance twice as fast (+2% per Skill Point).', (3 - draft.tags.length) + ' left', 'Click any skill in the list to tag or untag it.'],
      sex: ['Sex', 35, 'Your Vault 13 dossier. Sex has no effect on attribute points, skills or combat rules.', femaleClaimant(draft) ? 'Female' : 'Male', 'Click the figure to rotate.'],
      age: ['Age', 26, 'Your character’s age on the Vault City Acquisition Office bond docket (16–45).', 'Age ' + draft.age, ''],
      name: ['Character Name', 27, 'Enter up to 18 characters on the nameplate.', '', '']
    };
    return derivedMap[chosen] || ['Character Editor', 27, 'Allocate all S.P.E.C.I.A.L. points, choose 3 Tag Skills, and select up to 2 optional Traits.', 'Level 1', ''];
  }

  function render() {
    const prior = document.activeElement;
    const focusKey = prior?.closest('.cr-editor') && prior.matches('button') ?
      prior.getAttributeNames().find(k => k.startsWith('data-')) : null;
    const oldScroll = modal.scrollTop;
    clampDraftForTraits2274(draft);
    const rem = pointsLeft();
    const tagsLeft = 3 - draft.tags.length;
    const eff = effectiveSpecial2274(draft.special, draft.traits);
    const skills = computeInitialSkills2274(eff, draft.tags, draft.traits);
    const der = computeDerivedPreview2274(eff, draft.traits);
    const canBegin = rem === 0 && tagsLeft === 0;

    const specHtml = SPECIAL_META_2274.map(([id, code, lbl]) => {
      const bonus = traitStatBonus2274(id, draft.traits);
      const baseV = draft.special[id];
      const effV = eff[id];
      const maxBase = 10 - bonus;
      const canDec = baseV > 1;
      const canInc = baseV < maxBase && rem > 0;
      return `<div class="cr-ed-specrow ${chosen === id ? 'reading' : ''}" data-ed-entry="${id}">
        <button type="button" class="cr-ed-specbtn" data-ed-entry="${id}" title="${lbl}">
          <strong>${code}</strong>
          <span class="cr-count ${bonus ? 'boosted' : ''}">${digits(effV)}</span>
          <span class="cr-ed-rank">${STAT_RANKS_2274[effV - 1]}</span>
        </button>
        <span class="cr-ed-pm">
          <button type="button" data-sinc="${id}" ${canInc ? '' : 'disabled'} aria-label="Increase ${lbl}" title="Increase ${lbl} (+)">+</button>
          <button type="button" data-sdec="${id}" ${canDec ? '' : 'disabled'} aria-label="Decrease ${lbl}" title="Decrease ${lbl} (−)">−</button>
        </span>
      </div>`;
    }).join('');

    const vitalsRows = [
      ['hp', 'Hit Points', der.hp + '/' + der.hp],
      ['ac', 'Armor Class', der.ac],
      ['ap', 'Action Points', der.ap],
      ['cw', 'Carry Weight', der.cw + ' lb'],
      ['melee', 'Melee Damage', '+' + der.melee]
    ].map(([id, lbl, val]) => `<button type="button" class="${chosen === id ? 'reading' : ''}" data-ed-entry="${id}">${lbl}<output>${val}</output></button>`).join('');

    const detailsRows = [
      ['pois', 'Poison Res.', der.pois + '%'],
      ['rad', 'Radiation Res.', der.rad + '%'],
      ['seq', 'Sequence', der.seq],
      ['heal', 'Healing Rate', der.heal],
      ['crit', 'Critical Chance', der.crit + '%'],
      ['splvl', 'Skill Pts / Lvl', '+' + der.spLvl]
    ].map(([id, lbl, val]) => `<button type="button" class="${chosen === id ? 'reading' : ''}" data-ed-entry="${id}">${lbl}<output>${val}</output></button>`).join('');

    const traitsHtml = TRAITS21.map(t => {
      const on = draft.traits.includes(t.id);
      return `<button type="button" class="cr-ed-trait ${on ? 'on' : ''} ${chosen === t.id ? 'reading' : ''}" data-ctrait="${t.id}" aria-pressed="${on}" title="${t.desc}"><i class="cr-pip" aria-hidden="true"></i><span>${t.name}</span></button>`;
    }).join('');

    const skillsHtml = SKILL_META_2274.map(([id, lbl]) => {
      const on = draft.tags.includes(id);
      return `<button type="button" class="${on ? 'tagged' : ''} ${chosen === id ? 'reading' : ''}" data-tag="${id}" aria-pressed="${on}"><span><i class="cr-pip" aria-hidden="true"></i>${lbl}</span><output>${skills[id]}%</output></button>`;
    }).join('');

    const [cardTitle, cardPic, cardDesc, cardSub, cardNote] = describeChosen(eff, skills, der);
    const noteLine = errorFlash || cardNote || (!canBegin
      ? (rem > 0 && tagsLeft > 0 ? 'Spend ' + rem + ' Char Pt' + (rem === 1 ? '' : 's') + ' & pick ' + tagsLeft + ' Tag Skill' + (tagsLeft === 1 ? '' : 's') + '.'
        : rem > 0 ? 'Spend ' + rem + ' remaining Char Point' + (rem === 1 ? '' : 's') + ' to finish.'
        : 'Pick ' + tagsLeft + ' more Tag Skill' + (tagsLeft === 1 ? '' : 's') + ' to finish.')
      : 'Ready to enter Vault City (2274). Press Done to begin.');

    const data = `<div class="cr-panel cr-editor ${mobileSkills ? 'training' : ''}" role="group" aria-label="Fallout 2 Character Editor">
      <div class="cr-jump"><button type="button" class="ingot" data-ed-page="0" aria-pressed="${!mobileSkills}">Character</button><button type="button" class="ingot" data-ed-page="1" aria-pressed="${mobileSkills}">Skills (${draft.tags.length}/3)</button></div>
      <div class="cr-left">
        <div class="cr-name cr-ed-topbar">
          <label class="ingot cr-ed-namewrap" title="Click to edit character name"><input id="cc-name" type="text" maxlength="18" placeholder="Thirteen" aria-label="Character name"></label>
          <div class="ingot cr-ed-agewrap" data-ed-entry="age">
            <button type="button" class="cr-arrow" data-ccage="-1" ${draft.age <= 16 ? 'disabled' : ''} aria-label="Decrease age">◄</button>
            <span>AGE ${draft.age}</span>
            <button type="button" class="cr-arrow" data-ccage="1" ${draft.age >= 45 ? 'disabled' : ''} aria-label="Increase age">►</button>
          </div>
          ${['male', 'female'].map(sex => {
            const label = sex === 'male' ? 'Male' : 'Female';
            const missing = sex === 'female' && !window.castMotion?.claimantReady?.();
            return `<button type="button" class="ingot cr-ed-sex${sex === draft.sex ? ' on' : ''}" data-ccsex="${sex}" aria-pressed="${sex === draft.sex}" ${missing ? 'disabled title="Vault 13 female artwork unavailable"' : ''}>${label}</button>`;
          }).join('')}
        </div>
        <div class="cr-spec cr-ed-spec">${specHtml}</div>
        <div class="cr-vitals cr-screen">${vitalsRows}</div>
        <div class="cr-details cr-screen">${detailsRows}</div>
        <button type="button" class="cr-xp cr-screen cr-ed-pool ${rem > 0 ? 'need' : ''}" data-ed-entry="charpts">
          <span>CHAR POINTS</span>
          <span class="cr-count">${digits(rem)}</span>
        </button>
        <div class="cr-view cr-ed-view" title="Click figure to rotate · ${femaleClaimant(draft) ? 'Vault 13 issue suit' : 'Use arrows to change appearance'}">
          <canvas id="cc22-canvas" width="170" height="274" role="button" tabindex="0" aria-label="Rotate Vault 13 appearance preview"></canvas>
          <div class="cr-ed-lookbar">
            <button type="button" class="cr-arrow" ${femaleClaimant(draft) ? 'disabled' : ''} data-cclook-step="-1" aria-label="Previous appearance" title="Previous appearance">◄</button>
            <button type="button" class="cr-arrow" ${femaleClaimant(draft) ? 'disabled' : ''} data-cclook-step="1" aria-label="Next appearance" title="Next appearance">►</button>
          </div>
        </div>
        <div class="cr-tabs cr-ed-tabs">
          <button type="button" class="ingot" data-ed-entry="traits">Optional Traits <span>${draft.traits.length} / 2</span></button>
        </div>
        <div class="cr-notes cr-screen cr-ed-traits">${traitsHtml}</div>
      </div>
      <div class="cr-right">
        <button type="button" class="ingot cr-heading" data-ed-entry="tagpts">Skills</button>
        <div class="cr-skills cr-screen cr-ed-skills"><div class="cr-list">${skillsHtml}</div></div>
        <button type="button" class="cr-points ingot ${tagsLeft > 0 ? 'need' : ''}" data-ed-entry="tagpts">
          Tags Left <span class="cr-count" aria-live="polite">${digits(tagsLeft)}</span>
        </button>
        <article class="cr-paper" id="cc22-paper" aria-live="polite">
          <header><strong>${cardTitle}</strong><span>${cardSub}</span></header>
          <div class="cr-paper-body">
            <div class="cr-ink" aria-hidden="true" style="background-position:${20 * (cardPic % 6)}% ${20 * Math.floor(cardPic / 6)}%"></div>
            <p>${cardDesc}</p>
          </div>
          <small class="${errorFlash ? 'warn-note' : ''}">${noteLine}</small>
        </article>
        <div class="cr-footer">
          <button type="button" class="ingot ${canBegin ? '' : 'dim-verb'}" data-ed-verb="Done">Done</button>
          <button type="button" class="ingot" data-ed-verb="Reset">Reset</button>
          <button type="button" class="ingot" data-ed-verb="Back">Back</button>
          ${!isBoot ? '<button type="button" class="ingot" data-ed-verb="Cancel">Cancel</button>' : ''}
        </div>
      </div>
    </div>`;

    show('Character Editor', 'Character', '', [], data, 'record charcreate2274' + (isBoot ? ' bootlock2274' : ''),
      backFn || (() => openCharSelect2274({ isBoot })));

    function drawPreview() {
      intakePortrait2274($('#cc22-canvas'), heading, 248, 224, draft.appearance, drawPreview, femaleClaimant(draft));
    }
    drawPreview();

    const cv = $('#cc22-canvas');
    if (cv) cv.onclick = () => { heading = (heading + 1) % 6; audio.play('tick'); drawPreview(); };

    if (cv) cv.onkeydown = e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault(); e.stopPropagation(); cv.click();
      }
    };
    const nameIn = $('#cc-name');
    if (nameIn) {
      nameIn.value = draft.name;
      const sizeName = () => {
        nameIn.style.fontSize = '';
        if (nameIn.clientWidth && nameIn.scrollWidth > nameIn.clientWidth)
          nameIn.style.fontSize = (parseFloat(getComputedStyle(nameIn).fontSize) * nameIn.clientWidth / nameIn.scrollWidth * .97) + 'px';
      };
      sizeName();
      nameIn.onfocus = () => { nameIn.select(); };
      nameIn.oninput = () => { draft.name = nameIn.value.slice(0, 18); sizeName(); };
    }

    const panel = $('.cr-editor');
    if (!panel) return;
    if (focusKey) {
      const button = panel.querySelector('button[' + focusKey + '="' + prior.getAttribute(focusKey) + '"]');
      const target = button?.disabled ? button.closest('.cr-ed-specrow')?.querySelector('.cr-ed-specbtn') : button;
      target?.focus({preventScroll:true});
      modal.scrollTop = oldScroll;
    }
    panel.onclick = e => {
      const b = e.target.closest('button');
      if (!b || b.disabled) return;
      errorFlash = '';
      if (b.dataset.edPage !== undefined) {
        mobileSkills = b.dataset.edPage === '1';
        audio.play('tick'); render(); return;
      }
      if (b.dataset.ccsex) {
        // Keep the male head in the draft across toggles, never apply it
        // to another rig. Reset and Cancel still own the entire draft.
        draft.sex = b.dataset.ccsex;
        chosen = 'sex'; audio.play('tick'); render(); return;
      }
      if (b.dataset.ccage) {
        draft.age = Math.max(16, Math.min(45, draft.age + Number(b.dataset.ccage)));
        chosen = 'age'; audio.play('tick'); render(); return;
      }
      if (b.dataset.cclookStep) {
        const cur = Math.max(0, APPEARANCE_ORDER_2274.indexOf(draft.appearance));
        draft.appearance = APPEARANCE_ORDER_2274[(cur + Number(b.dataset.cclookStep) + APPEARANCE_ORDER_2274.length) % APPEARANCE_ORDER_2274.length];
        audio.play('tick'); drawPreview(); return;
      }
      if (b.dataset.sdec) {
        const k = b.dataset.sdec;
        if (draft.special[k] > 1) {
          draft.special[k]--; draft.archetype = 'custom'; chosen = k;
          audio.play('tick'); render();
        }
        return;
      }
      if (b.dataset.sinc) {
        const k = b.dataset.sinc;
        const maxBase = 10 - traitStatBonus2274(k, draft.traits);
        if (draft.special[k] < maxBase && pointsLeft() > 0) {
          draft.special[k]++; draft.archetype = 'custom'; chosen = k;
          audio.play('tick'); render();
        }
        return;
      }
      if (b.dataset.tag) {
        const k = b.dataset.tag, idx = draft.tags.indexOf(k);
        if (idx >= 0) draft.tags.splice(idx, 1);
        else if (draft.tags.length < 3) draft.tags.push(k);
        else { audio.play('denied'); errorFlash = 'You can only tag 3 skills. Untag one first.'; chosen = k; render(); return; }
        draft.archetype = 'custom'; chosen = k;
        audio.play('tick'); render(); return;
      }
      if (b.dataset.ctrait) {
        const k = b.dataset.ctrait, idx = draft.traits.indexOf(k);
        if (idx >= 0) draft.traits.splice(idx, 1);
        else if (draft.traits.length < 2) draft.traits.push(k);
        else { audio.play('denied'); errorFlash = 'Maximum 2 Traits allowed. Deselect one first.'; chosen = k; render(); return; }
        clampDraftForTraits2274(draft);
        draft.archetype = 'custom'; chosen = k;
        audio.play('tick'); render(); return;
      }
      if (b.dataset.edVerb) {
        const v = b.dataset.edVerb;
        if (v === 'Reset') {
          // Preserve the chosen preset, not a profile from a prior save.
          Object.assign(draft, structuredClone(initial));
          heading = 2; chosen = 'strength'; mobileSkills = false;
          audio.play('tick'); render(); return;
        }
        if (v === 'Done') {
          if (pointsLeft() > 0 || draft.tags.length !== 3) {
            audio.play('denied');
            errorFlash = pointsLeft() > 0
              ? 'Spend all ' + pointsLeft() + ' remaining Char Point' + (pointsLeft() === 1 ? '' : 's') + ' before beginning.'
              : 'Select ' + (3 - draft.tags.length) + ' more Tag Skill' + (3 - draft.tags.length === 1 ? '' : 's') + ' (3 total).';
            mobileSkills = pointsLeft() === 0;
            chosen = mobileSkills ? 'tagpts' : 'charpts';
            render(); return;
          }
          applyCharacter2274(draft); return;
        }
        audio.play('ui');
        if (v === 'Back') return backFn ? backFn() : openCharSelect2274({ isBoot });
        if (v === 'Cancel') return opts?.cancelFn ? opts.cancelFn() : hide();
        return;
      }
      if (b.dataset.edEntry) {
        chosen = b.dataset.edEntry;
        audio.play('tick'); render();
      }
    };
  }
  render();
}
window.openCharCreate2274 = openCharCreate2274;

// === 11. Classic Fallout 2 F1 Help Overlay ===
function toggleHelp21(force) {
  let el = $('#help21');
  if (!el) {
    el = document.createElement('div');
    el.id = 'help21';
    el.hidden = true;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', 'Fallout 2 Control Reference');
    el.innerHTML = `<div class="help21-sheet">
      <h2><span>Servants of the Gate · Fallout 2 Controls (F1)</span><span>Vault City (2274)</span></h2>
      <div class="help21-cols">
        <div>
          <h3>Yard &amp; Cursors</h3>
          <dl>
            <dt>Left-Click</dt><dd>Walk / Interact / Attack</dd>
            <dt>Double-Click / Shift</dt><dd>Run (disabled if Overloaded)</dd>
            <dt>Right-Click Yard</dt><dd>Cycle Move / Command / Attack</dd>
            <dt>Hold Left-Click</dt><dd>Action Drop-Down Bar</dd>
            <dt>Hold Shift</dt><dd>Highlight targets &amp; loot</dd>
            <dt>Home / F</dt><dd>Recenter / Fullscreen</dd><dt>1–8</dt><dd>Skilldex (1 Sneak · 2 Lock · 3 Steal · 5–8)</dd>
            <dt>G / X</dt><dd>Hex Grid / Toggle Sneak</dd>
          </dl>
        </div>
        <div>
          <h3>Combat &amp; Weapons</h3>
          <dl>
            <dt>A / Click Foe</dt><dd>Start combat / Attack</dd>
            <dt>N / D / Right-Click</dt><dd>Cycle attacks, burst, aim or reload</dd>
            <dt>R</dt><dd>Reload active firearm (2 AP)</dd>
            <dt>B / Q</dt><dd>Swap Item 1 ↔ Item 2 (free)</dd>
            <dt>1–8</dt><dd>Pick body part in Aimed Shot</dd>
            <dt>Space / Enter</dt><dd>End Turn (+AC guard) / End Combat</dd>
          </dl>
        </div>
        <div>
          <h3>Interfaces &amp; Saves</h3>
          <dl>
            <dt>I / C</dt><dd>Inventory (Drag/Drop) / Character &amp; Traits</dd>
            <dt>S</dt><dd>Skilldex (Sneak, First Aid, Doctor, etc.)</dd>
            <dt>P / L / PIP</dt><dd>Pip-Boy 2000 (Quests, Map, Rest)</dd>
            <dt>F4 / F5 · F6 / F7</dt><dd>Save / Load · Quick Save / Quick Load</dd>
            <dt>O / Esc · M</dt><dd>Options Menu · Mute Audio</dd>
            <dt>F1</dt><dd>Toggle this Help Sheet</dd>
          </dl>
        </div>
      </div>
      <div class="help21-foot">
        <span>Tip: Trade with Bram in the Outer Courtyard to buy 10mm AP rounds &amp; gear. Green exit grids travel within Vault City; Brown exit grids leave to the World Map.</span>
        <button type="button" id="help21-close">Close (Esc / F1)</button>
      </div>
    </div>`;
    document.body.append(el);
    el.onclick = e => { if (e.target === el) toggleHelp21(false); };
    $('#help21-close').onclick = () => toggleHelp21(false);
  }
  const showNow = typeof force === 'boolean' ? force : el.hidden;
  el.hidden = !showNow;
  if (showNow) audio?.play('ui');
}

// === 12. Global F1 / F6 / F7 Hotkeys ===
window.addEventListener('keydown', e => {
  if (!ready || gate18 || motion20) return;
  if (e.key === 'F1') {
    e.preventDefault(); e.stopImmediatePropagation();
    toggleHelp21();
  } else if (e.key === 'Escape' && $('#help21') && !$('#help21').hidden) {
    e.preventDefault(); e.stopImmediatePropagation();
    toggleHelp21(false);
  } else if (e.key === 'F4' && !modal.open) {
    e.preventDefault(); e.stopImmediatePropagation();
    openSaveLoad21('save');
  } else if (e.key === 'F5' && !modal.open) {
    e.preventDefault(); e.stopImmediatePropagation();
    openSaveLoad21('load');
  } else if (e.key === 'F6' && !modal.open) {
    e.preventDefault(); e.stopImmediatePropagation();
    saveSlot21(0, 'Quick Save');
  } else if (e.key === 'F7' && !modal.open) {
    e.preventDefault(); e.stopImmediatePropagation();
    loadSlot21(0);
  }
}, true);

'use strict';
// Build 22 · Authentic Fallout 2 Combat Audio Overhaul, Radscorpion Pain Cues,
// Exact fallout2-ce Weapon/Critter Sound Stem Auto-Mapper, & In-Browser .zip Pack Importer.

// === 1. Punchy, Authentic Fallout 2 Procedural Combat Cues ===
// Fixes thin/blurry pistol puff, quiet punch/kick swings, missing Radscorpion hurt cry,
// and layers crisp transient crack/thud/formant synthesis when official .wav files aren't loaded yet.
(function installFallout2AudioOverhaul22() {
  if (typeof Soundscape !== 'function') return;

  // Custom high-impact PCM builders for signature Fallout 2 combat sounds.
  const customBuilders22 = {
    // Colt 6520 10mm Pistol (WA41XXX1 style): crisp mechanical snap + explosive gunpowder bark + outdoor slap-back
    pistol18(rate) {
      const len = Math.floor(rate * 0.56);
      const out = new Float32Array(len);
      let seed = 0x71b3c91;
      const rand = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed / 2147483648; };
      let lp1 = 0, lp2 = 0, hp = 0, prevN = 0, bpLow = 0, bpBand = 0, phaseSub = 0, phaseSnap = 0;
      for (let i = 0; i < len; i++) {
        const t = i / rate;
        const n = rand();
        // 1) Razor-sharp supersonic muzzle crack (0 - 38 ms)
        const crackEnv = t < 0.0005 ? t / 0.0005 : Math.exp(-t / 0.014);
        hp = 0.86 * (hp + n - prevN); prevN = n;
        const crack = (hp * 1.45 + n * 0.65) * crackEnv;

        // 2) Explosive mid-range 10mm bark (850 Hz -> 210 Hz resonant sweep, 0 - 110 ms)
        const barkEnv = t < 0.0012 ? t / 0.0012 : Math.exp(-t / 0.036);
        const fBark = 2 * Math.sin(Math.PI * (240 + 1350 * Math.exp(-t / 0.022)) / rate);
        bpLow += fBark * bpBand;
        bpBand += fBark * (n - bpLow - 0.52 * bpBand);
        const bark = bpBand * 1.9 * barkEnv;

        // 3) Deep gunpowder chest thump (175 Hz -> 46 Hz, 0 - 140 ms)
        const subHz = 46 + 150 * Math.exp(-t / 0.024);
        phaseSub += 2 * Math.PI * subHz / rate;
        const subEnv = t < 0.0015 ? t / 0.0015 : Math.exp(-t / 0.048);
        const sub = Math.sin(phaseSub) * 1.15 * subEnv;

        // 4) Mechanical Colt steel slide snap (2.4 kHz + 4.2 kHz ping at 3 - 40 ms)
        phaseSnap += 2 * Math.PI * (2380 + 850 * Math.exp(-t / 0.008)) / rate;
        const snapEnv = t > 0.003 ? Math.exp(-(t - 0.003) / 0.016) : 0;
        const snap = Math.sin(phaseSnap) * 0.34 * snapEnv;

        // 5) Concrete wasteland slap-back echo tail (55 - 520 ms)
        lp1 += 0.14 * (n - lp1);
        lp2 += 0.055 * (lp1 - lp2);
        const tailEnv = t < 0.035 ? 0 : Math.min(1, (t - 0.035) / 0.015) * Math.exp(-(t - 0.035) / 0.145);
        const slap = (t > 0.095 && t < 0.24 ? Math.exp(-(t - 0.095) / 0.055) * 0.28 : 0);
        const tail = (lp1 * 0.62 + lp2 * 0.55) * (tailEnv * 0.52 + slap);

        let s = crack * 0.95 + bark * 0.72 + sub * 0.85 + snap + tail;
        // Soft punchy saturation keeping crisp transient headroom
        s = Math.tanh(s * 1.65) * 0.94;
        const endFade = i > len - 128 ? (len - 1 - i) / 128 : 1;
        out[i] = s * endFade;
      }
      return out;
    },

    // Crisp 10mm bullet impact on target carapace/flesh (WH41FXX1 style)
    bulletHit(rate) {
      const len = Math.floor(rate * 0.19);
      const out = new Float32Array(len);
      let seed = 0x3b8f125, low = 0, band = 0, ph = 0;
      const rand = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed / 2147483648; };
      for (let i = 0; i < len; i++) {
        const t = i / rate;
        const n = rand();
        const f = 2 * Math.sin(Math.PI * (520 + 2400 * Math.exp(-t / 0.016)) / rate);
        low += f * band; band += f * (n - low - 0.45 * band);
        ph += 2 * Math.PI * (78 + 140 * Math.exp(-t / 0.018)) / rate;
        const thud = Math.sin(ph) * Math.exp(-t / 0.038) * 0.92;
        const crunch = band * Math.exp(-t / 0.028) * 1.45;
        const snap = n * (t < 0.001 ? t / 0.001 : Math.exp(-t / 0.009)) * 0.7;
        const fade = i > len - 64 ? (len - 1 - i) / 64 : 1;
        out[i] = Math.tanh((thud + crunch + snap) * 1.45) * 0.86 * fade;
      }
      return out;
    },

    // Crisp martial-arts punch air-cut swing (HMXXXXAQ style)
    punch(rate) {
      const len = Math.floor(rate * 0.19);
      const out = new Float32Array(len);
      let seed = 0x19d4a2f, low = 0, band = 0, lp = 0;
      const rand = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed / 2147483648; };
      for (let i = 0; i < len; i++) {
        const t = i / rate, u = i / len;
        const n = rand();
        // Fast accelerating air-slice whoosh peaking near u = 0.58
        const env = Math.sin(Math.pow(u, 0.72) * Math.PI);
        const freq = 340 + 1680 * Math.sin(u * Math.PI * 0.92);
        const f = 2 * Math.sin(Math.PI * freq / rate);
        low += f * band; band += f * (n - low - 0.34 * band);
        lp += 0.08 * (n - lp);
        const s = (band * 1.55 + lp * 0.55) * env * 0.92;
        out[i] = Math.tanh(s * 1.35) * 0.82;
      }
      return out;
    },

    // Heavy sweeping boot kick swing (HMXXXXAR style)
    kick(rate) {
      const len = Math.floor(rate * 0.25);
      const out = new Float32Array(len);
      let seed = 0x44c2e19, low = 0, band = 0, lp = 0, ph = 0;
      const rand = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed / 2147483648; };
      for (let i = 0; i < len; i++) {
        const t = i / rate, u = i / len;
        const n = rand();
        const env = Math.sin(Math.pow(u, 0.78) * Math.PI);
        const freq = 210 + 1120 * Math.sin(u * Math.PI * 0.88);
        const f = 2 * Math.sin(Math.PI * freq / rate);
        low += f * band; band += f * (n - low - 0.31 * band);
        lp += 0.06 * (n - lp);
        ph += 2 * Math.PI * (95 + 115 * Math.sin(u * Math.PI)) / rate;
        const body = Math.sin(ph) * 0.22 * env;
        const s = (band * 1.7 + lp * 0.75 + body) * env * 0.96;
        out[i] = Math.tanh(s * 1.4) * 0.86;
      }
      return out;
    },

    // Satisfying meaty Fallout 2 punch hit (HMXXXXZQ style: leather/knuckle slap + deep gut thump + chitin crack)
    impact(rate) {
      const len = Math.floor(rate * 0.26);
      const out = new Float32Array(len);
      let seed = 0x628e411, low = 0, band = 0, ph = 0, ph2 = 0;
      const rand = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed / 2147483648; };
      for (let i = 0; i < len; i++) {
        const t = i / rate, n = rand();
        const slapEnv = t < 0.001 ? t / 0.001 : Math.exp(-t / 0.015);
        const f = 2 * Math.sin(Math.PI * (420 + 2100 * Math.exp(-t / 0.019)) / rate);
        low += f * band; band += f * (n - low - 0.42 * band);
        ph += 2 * Math.PI * (56 + 155 * Math.exp(-t / 0.025)) / rate;
        ph2 += 2 * Math.PI * (120 + 260 * Math.exp(-t / 0.014)) / rate;
        const thump = Math.sin(ph) * Math.exp(-t / 0.058) * 1.25;
        const punchMid = Math.sin(ph2) * Math.exp(-t / 0.028) * 0.65;
        const smack = (band * 1.55 + n * 0.7) * slapEnv;
        const crunch = t > 0.014 ? band * Math.exp(-(t - 0.014) / 0.044) * 0.68 : 0;
        const fade = i > len - 64 ? (len - 1 - i) / 64 : 1;
        out[i] = Math.tanh((thump + punchMid + smack + crunch) * 1.55) * 0.92 * fade;
      }
      return out;
    },

    // Heavy boot kick hit (HMXXXXZR style: deeper sub-thump + heavier shell/bone crunch)
    kickImpact(rate) {
      const len = Math.floor(rate * 0.32);
      const out = new Float32Array(len);
      let seed = 0x8a17c33, low = 0, band = 0, ph = 0, ph2 = 0;
      const rand = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed / 2147483648; };
      for (let i = 0; i < len; i++) {
        const t = i / rate, n = rand();
        const f = 2 * Math.sin(Math.PI * (340 + 1850 * Math.exp(-t / 0.024)) / rate);
        low += f * band; band += f * (n - low - 0.38 * band);
        ph += 2 * Math.PI * (44 + 145 * Math.exp(-t / 0.032)) / rate;
        ph2 += 2 * Math.PI * (96 + 220 * Math.exp(-t / 0.018)) / rate;
        const thump = Math.sin(ph) * Math.exp(-t / 0.075) * 1.45;
        const slam = Math.sin(ph2) * Math.exp(-t / 0.036) * 0.72;
        const smack = (band * 1.65 + n * 0.62) * (t < 0.0012 ? t / 0.0012 : Math.exp(-t / 0.021));
        const crack = t > 0.018 ? band * Math.exp(-(t - 0.018) / 0.056) * 0.85 : 0;
        const fade = i > len - 96 ? (len - 1 - i) / 96 : 1;
        out[i] = Math.tanh((thump + slam + smack + crack) * 1.6) * 0.95 * fade;
      }
      return out;
    },

    // Visceral critical hit crunch (layered sub-slam + double bone/chitin snap)
    critical(rate) {
      const len = Math.floor(rate * 0.38);
      const out = new Float32Array(len);
      let seed = 0x5c3e917, low = 0, band = 0, ph = 0, ph2 = 0;
      const rand = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed / 2147483648; };
      for (let i = 0; i < len; i++) {
        const t = i / rate, n = rand();
        const f = 2 * Math.sin(Math.PI * (480 + 2800 * Math.exp(-t / 0.026)) / rate);
        low += f * band; band += f * (n - low - 0.36 * band);
        ph += 2 * Math.PI * (42 + 175 * Math.exp(-t / 0.034)) / rate;
        ph2 += 2 * Math.PI * (140 + 340 * Math.exp(-t / 0.016)) / rate;
        const thump = Math.sin(ph) * Math.exp(-t / 0.088) * 1.55;
        const crack1 = (band * 1.8 + n * 0.8) * (t < 0.001 ? t / 0.001 : Math.exp(-t / 0.022));
        const crack2 = t > 0.032 ? (band * 1.5 + Math.sin(ph2) * 0.8) * Math.exp(-(t - 0.032) / 0.048) : 0;
        const fade = i > len - 96 ? (len - 1 - i) / 96 : 1;
        out[i] = Math.tanh((thump + crack1 + crack2) * 1.65) * 0.96 * fade;
      }
      return out;
    },

    // Subtle airy whiff follow-through on unarmed miss (no jarring motor whine)
    miss(rate) {
      const len = Math.floor(rate * 0.14);
      const out = new Float32Array(len);
      let seed = 0x22a91b7, low = 0, band = 0;
      const rand = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed / 2147483648; };
      for (let i = 0; i < len; i++) {
        const u = i / len, n = rand();
        const f = 2 * Math.sin(Math.PI * (620 - 380 * u) / rate);
        low += f * band; band += f * (n - low - 0.55 * band);
        out[i] = band * Math.sin(u * Math.PI) * 0.42;
      }
      return out;
    },

    // Authentic Fallout 2 Radscorpion Injured / Pain cry (MASCRPAO / MASCRPAP style:
    // raspy chitinous arthropod shriek + modulated mandible hiss/rattle)
    foeHit(rate) {
      const len = Math.floor(rate * 0.36);
      const out = new Float32Array(len);
      let seed = 0x91e4b3d, low1 = 0, band1 = 0, low2 = 0, band2 = 0, phCar = 0, phMod = 0, phRat = 0;
      const rand = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed / 2147483648; };
      for (let i = 0; i < len; i++) {
        const t = i / rate, u = i / len;
        const n = rand();
        const env = (t < 0.014 ? t / 0.014 : Math.exp(-(t - 0.014) / 0.125)) * (i > len - 96 ? (len - 1 - i) / 96 : 1);
        // Insectoid chitin rattle AM (~58 Hz pulsing)
        phRat += 2 * Math.PI * (62 - 22 * u) / rate;
        const rasp = 0.58 + 0.42 * Math.sin(phRat);
        // FM shrieking vocal tract (downward pitch glide 1450 -> 490 Hz)
        phMod += 2 * Math.PI * (240 - 95 * u) / rate;
        const shriekHz = (490 + 980 * Math.exp(-t / 0.085)) + 165 * Math.sin(phMod);
        phCar += 2 * Math.PI * shriekHz / rate;
        const shriek = Math.sin(phCar) * rasp * 0.56;
        // High raspy hiss formant (2.7 kHz -> 1.1 kHz)
        const f1 = 2 * Math.sin(Math.PI * (1150 + 1750 * Math.exp(-t / 0.09)) / rate);
        low1 += f1 * band1; band1 += f1 * (n - low1 - 0.24 * band1);
        // Lower gritty thorax scrape (580 -> 260 Hz)
        const f2 = 2 * Math.sin(Math.PI * (260 + 360 * Math.exp(-t / 0.11)) / rate);
        low2 += f2 * band2; band2 += f2 * (n - low2 - 0.35 * band2);
        const s = (shriek + band1 * 1.15 * rasp + band2 * 0.72) * env;
        out[i] = Math.tanh(s * 1.55) * 0.88;
      }
      return out;
    }
  };

  // Register bulletHit & foeHit keys on Soundscape.cues so Object.hasOwn checks pass cleanly.
  Soundscape.cues.bulletHit = [[0, 60, 2100, 420, .35, .5, .7]];
  Soundscape.cues.foeHit = [[0, 240, 1850, 520, .35, 8, .35]];
  // Sharper metallic 10mm magazine snap & slide rack on reload18 / draw18
  Soundscape.cues.reload18 = [
    [0, 48, 2240, 880, .34, .6, .58], [4, 72, 520, 210, .26, 1],
    [125, 65, 2980, 1140, .36, .6, .72], [128, 95, 420, 185, .30, 1],
    [225, 58, 3650, 1480, .42, .5, .64], [242, 74, 1420, 740, .28, 1, 'plate']
  ];
  Soundscape.cues.draw18 = [
    [0, 140, 680, 1840, .18, 16, .82], [118, 42, 2740, 1180, .28, .6, .65],
    [136, 62, 740, 420, .22, 1, 'plate']
  ];

  // Override _oneShot to use high-impact custom PCM buffers for the key Fallout 2 combat sounds.
  const origOneShot = Soundscape.prototype._oneShot;
  Soundscape.prototype._oneShot = function (id, pitch = 1) {
    if (Object.hasOwn(customBuilders22, id)) {
      if (!this.samples.has(id)) {
        const pcm = customBuilders22[id](this.ctx.sampleRate);
        const clip = this.ctx.createBuffer(1, pcm.length, this.ctx.sampleRate);
        clip.getChannelData(0).set(pcm);
        this.samples.set(id, clip);
      }
      const source = this.ctx.createBufferSource();
      source.buffer = this.samples.get(id);
      source.playbackRate.value = pitch;
      source.connect(this.mix);
      source.start();
      return;
    }
    return origOneShot.call(this, id, pitch);
  };

  // Update EffectBank with exact fallout2-ce game_sound.cc weapon & radscorpion injured stems!
  if (typeof EffectBank === 'function' && EffectBank.events) {
    // Format: [Display label, Primary Fallout 2 stem, ...priority-ordered fallback aliases]
    // sfxBuildWeaponName: W + (A=Attack, R=Ready/Reload, O=OutOfAmmo, H=Hit) + SoundID ('4'=10mm pistol) + Variant + Material + 1
    Object.assign(EffectBank.events, {
      pistol18:   ['10mm pistol fire',       'WA41XXX1', 'WAG1XXX1', 'WAJ1XXX1', 'WAA1XXX1', 'WAO1XXX1', 'WAS1XXX1', 'pistol'],
      reload18:   ['10mm pistol reload',     'WR41XXX1', 'WRG1XXX1', 'WRJ1XXX1', 'WRA1XXX1', 'WRO1XXX1', 'WAG1XXXR', 'WAJ1XXXR', 'reload'],
      dryFire:    ['10mm empty click',       'WO41XXX1', 'WOG1XXX1', 'WOJ1XXX1', 'WOA1XXX1', 'WOO1XXX1', 'WAG1XXXE', 'WAE1XXXE', 'emptyClick'],
      bulletHit:  ['10mm bullet hit',        'WH41FXX1', 'WHG1FXX1', 'WHJ1FXX1', 'WHA1FXX1', 'WHO1FXX1', 'WH41SXX1', 'WH41MXX1', 'gunHit'],
      draw18:     ['10mm draw / holster',    'HMXXXXAD', 'HAPOWRAD', 'HMXXXXAC', 'HAPOWRAC', 'WAG1XXXD', 'WAJ1XXXD', 'holster'],
      foeHit:     ['Radscorpion injured',    'MASCRPAO', 'MASCRPAP', 'scorpionHit', 'scorpionPain'],
      punch:      ['Punch swing',            'HMXXXXAQ', 'HAPOWRAQ', 'HFXXXXAQ', 'punchSwing'],
      impact:     ['Punch hit',              'HMXXXXZQ', 'HAPOWRZQ', 'HFXXXXZQ', 'punch-impact', 'punchHit'],
      kick:       ['Kick swing',             'HMXXXXAR', 'HAPOWRAR', 'HFXXXXAR', 'kickSwing'],
      kickImpact: ['Kick hit',               'HMXXXXZR', 'HAPOWRZR', 'HFXXXXZR', 'kickHit'],
      jam:        ['Weapon jam / misfire',   'WAG1XXXJ', 'misfire'],
      armorClang: ['Armor deflects blow',    '',         'ricochet'],
      levelUp:    ['Level up chime',         'LEVELUP',  'level'],
      capClink:   ['Bottle caps barter',     'IBARTR1',  'barter']
    });
  }
})();

// === 2. Pure-Browser ZIP Extractor (zero external dependencies) for Fallout 2 Official SFX/Music Packs ===
// Allows dropping/selecting Spriters Resource .zip downloads (Weapons.zip, Humans.zip, Radscorpion.zip, Interface.zip)
// directly in Options -> Sound effects / Music tracks without even unzipping them first!
async function unpackAudioZip22(file) {
  const buf = new Uint8Array(await file.arrayBuffer());
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  // Locate End of Central Directory record (0x06054b50)
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65558); i--) {
    if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) return [];
  const total = view.getUint16(eocd + 10, true);
  let ptr = view.getUint32(eocd + 16, true);
  const decoder = new TextDecoder('utf-8');
  const extracted = [];
  for (let k = 0; k < total && ptr + 46 <= buf.length; k++) {
    if (view.getUint32(ptr, true) !== 0x02014b50) break;
    const method = view.getUint16(ptr + 10, true);
    const compSize = view.getUint32(ptr + 20, true);
    const nameLen = view.getUint16(ptr + 28, true);
    const extraLen = view.getUint16(ptr + 30, true);
    const commentLen = view.getUint16(ptr + 32, true);
    const lfhOff = view.getUint32(ptr + 42, true);
    const name = decoder.decode(buf.subarray(ptr + 46, ptr + 46 + nameLen));
    ptr += 46 + nameLen + extraLen + commentLen;
    if (!/\.(wav|mp3|ogg|flac|m4a)$/i.test(name) || name.endsWith('/')) continue;
    if (lfhOff + 30 > buf.length || view.getUint32(lfhOff, true) !== 0x04034b50) continue;
    const lNameLen = view.getUint16(lfhOff + 26, true);
    const lExtraLen = view.getUint16(lfhOff + 28, true);
    const dataStart = lfhOff + 30 + lNameLen + lExtraLen;
    const raw = buf.subarray(dataStart, dataStart + compSize);
    let bytes = null;
    if (method === 0) {
      bytes = raw;
    } else if (method === 8 && typeof DecompressionStream === 'function') {
      try {
        const ds = new DecompressionStream('deflate-raw');
        const out = await new Response(new Blob([raw]).stream().pipeThrough(ds)).arrayBuffer();
        bytes = new Uint8Array(out);
      } catch { continue; }
    } else continue;
    const baseName = name.split('/').pop();
    const ext = baseName.split('.').pop().toLowerCase();
    const mime = ext === 'wav' ? 'audio/wav' : ext === 'mp3' ? 'audio/mpeg' : ext === 'ogg' ? 'audio/ogg' : 'application/octet-stream';
    const f = new File([bytes], baseName, { type: mime });
    Object.defineProperty(f, 'webkitRelativePath', { value: name });
    extracted.push(f);
  }
  return extracted;
}

async function expandAudioInputs22(fileList) {
  const out = [];
  for (const f of Array.from(fileList || [])) {
    if (/\.zip$/i.test(f.name)) {
      const inner = await unpackAudioZip22(f);
      out.push(...inner);
    } else {
      out.push(f);
    }
  }
  return out;
}

'use strict';
// Build 25 · Ear-Verified Official Fallout 2 Sound Stem Mappings (40/53 events across
// Interface, Humans, Radscorpion & Weapons ZIPs), Separate Holster/Stand-Up/Door Cues,
// Official Wasteland Wind Ambient Hook, & Optional Private Local SFX Bake Loader.

(function installBuild25AudioMappings() {
  if (typeof Soundscape === 'function') {
    // Procedural fallbacks for the newly separated holster18 & foeStand cues
    Soundscape.cues.holster18 = [
      [0, 44, 2420, 980, .24, .6, .68],
      [34, 130, 1520, 560, .16, 12, .84],
      [115, 58, 620, 340, .18, 1, 'plate']
    ];
    Soundscape.cues.foeStand = [
      [0, 90, 980, 1640, .16, 10, .42],
      [68, 120, 1480, 620, .20, 8, .38],
      [155, 85, 740, 420, .14, 6, .55]
    ];
    Soundscape.cues.humanStand = [
      [0, 110, 180, 260, .06, 1.5, .14],
      [75, 130, 220, 140, .06, 1.8, .12]
    ];
    Soundscape.cues.humanKnockback = [
      [0, 140, 110, 185, .18, 1.2, .22],
      [28, 115, 145, 72, .14, 1.1, .18]
    ];
    Soundscape.cues.deathBurst = [
      [0, 95, 420, 140, .28, .9, .86], [80, 95, 390, 130, .28, .9, .86],
      [165, 125, 340, 95, .32, 1.1, .90], [275, 290, 185, 58, .36, 1.4, .74]
    ];
    Soundscape.cues.deathExplode = [
      [0, 180, 260, 44, .44, .7, .94], [40, 240, 620, 110, .30, 1.8, .88],
      [150, 260, 150, 42, .32, 1.4, .68]
    ];
    Soundscape.cues.deathChunk = [
      [0, 140, 320, 90, .34, 1.2, .88], [95, 210, 240, 68, .32, 1.6, .80],
      [210, 220, 140, 48, .26, 1.4, .62]
    ];
    Soundscape.cues.deathHole = [
      [0, 130, 360, 110, .34, 1.0, .86], [110, 260, 190, 56, .34, 1.3, .72]
    ];
    Soundscape.cues.deathForward = [
      [0, 120, 210, 86, .26, 1.1, .56], [90, 190, 125, 48, .28, 1.4, .46]
    ];
    // Distinct authentic Fallout 2 procedural fallback cues for every weapon class (public no-WAV builds)
    Object.assign(Soundscape.cues, {
      pistol223Fire: [
        [0, 95, 4800, 420, .62, .25, .96], [0, 240, 215, 42, .56, .3],
        [8, 175, 1320, 165, .34, 2, .92], [85, 390, 740, 180, .15, 8, .98]
      ],
      pistol223Reload: [
        [0, 45, 2240, 1180, .20, .6, .72], [65, 55, 1820, 940, .18, .6, .7],
        [145, 85, 1160, 520, .22, 1, .65], [225, 75, 2780, 1040, .24, .6, .82]
      ],
      pistol223Dry: [[0, 32, 3100, 1420, .22, .4, .75], [14, 48, 860, 410, .14, .8]],
      pistol223Hit: [[0, 65, 2850, 760, .28, .5, .82], [2, 195, 210, 52, .38, 1]],
      rifleFire: [
        [0, 90, 5400, 580, .64, .2, .98], [0, 250, 245, 46, .54, .3],
        [10, 210, 1540, 190, .36, 2, .94], [110, 440, 690, 160, .16, 10, .99]
      ],
      rifleReload: [
        [0, 75, 2480, 980, .22, 1, .75], [95, 90, 1120, 460, .20, 1, .6],
        [205, 85, 2860, 1180, .24, .8, .85], [295, 75, 720, 340, .22, 1]
      ],
      rifleDry: [[0, 34, 2860, 1280, .22, .4, .78], [16, 54, 780, 380, .15, .8]],
      rifleHit: [[0, 72, 2950, 680, .30, .5, .84], [2, 220, 195, 48, .40, 1]],
      shotgunFire: [
        [0, 130, 3100, 195, .68, .3, .99], [0, 320, 172, 36, .66, .4],
        [12, 260, 920, 125, .42, 3, .96], [130, 420, 540, 140, .18, 12, .98],
        [285, 65, 2180, 960, .18, 1, .76], [355, 72, 1620, 740, .17, 1, .72]
      ],
      shotgunBurst: [
        [0, 120, 3100, 195, .64, .3, .99], [0, 260, 172, 36, .62, .4],
        [135, 120, 3050, 195, .64, .3, .99], [135, 260, 168, 36, .62, .4],
        [270, 140, 2980, 185, .68, .3, .99], [270, 320, 165, 36, .66, .4]
      ],
      smgBurst: [
        [0, 68, 4300, 410, .52, .25, .96], [0, 110, 220, 52, .42, .3],
        [62, 68, 4250, 405, .52, .25, .96], [62, 110, 215, 52, .42, .3],
        [124, 68, 4200, 395, .54, .25, .96], [124, 130, 210, 50, .44, .3]
      ],
      shotgunReload: [
        [0, 62, 1520, 640, .24, 1, .74], [95, 68, 1840, 780, .24, 1, .72],
        [195, 92, 2380, 860, .28, .8, .84], [275, 82, 1180, 480, .26, 1, .68]
      ],
      shotgunDry: [[0, 38, 2240, 920, .24, .5, .74], [18, 58, 620, 290, .18, 1]],
      shotgunHit: [
        [0, 95, 2640, 520, .34, .6, .9], [2, 240, 168, 44, .44, 1],
        [24, 110, 1480, 390, .22, 2, .85]
      ],
      plasmaFire: [
        [0, 260, 780, 118, .44, 4, 'motor'], [0, 210, 1540, 235, .32, 3, 'motor'],
        [4, 240, 3420, 760, .34, 4, .78], [16, 290, 210, 56, .42, 6],
        [55, 260, 1120, 290, .22, 12, .62]
      ],
      plasmaReload: [
        [0, 58, 1860, 940, .18, 1, .68], [75, 195, 340, 1640, .22, 24, 'motor'],
        [110, 160, 680, 2240, .14, 18, 'motor'], [245, 64, 2640, 1520, .18, 1, .7]
      ],
      plasmaDry: [[0, 65, 920, 540, .18, 2, 'motor'], [75, 65, 640, 420, .14, 2, 'motor']],
      plasmaHit: [
        [0, 290, 4200, 1280, .32, 6, .92], [12, 240, 690, 210, .26, 8, 'motor'],
        [45, 220, 2480, 920, .22, 14, .88]
      ],
      laserFire: [
        [0, 165, 3980, 540, .42, .5, 'motor'], [0, 145, 1990, 285, .30, .5, 'motor'],
        [0, 95, 5200, 1840, .26, .4, .68], [32, 155, 2460, 420, .18, 2, 'motor']
      ],
      laserReload: [
        [0, 52, 2280, 1340, .18, .8, .66], [70, 135, 880, 1840, .20, 12, 'motor'],
        [185, 58, 2820, 1760, .16, .8, .72]
      ],
      laserDry: [[0, 52, 1420, 960, .18, 1, 'motor'], [60, 48, 1120, 820, .14, 1, 'motor']],
      laserHit: [
        [0, 195, 4850, 1620, .30, 2, .86], [4, 140, 2140, 680, .22, 2, 'motor']
      ],
      laserPistolFire: [
        [0, 125, 4350, 680, .38, .4, 'motor'], [0, 110, 2180, 340, .26, .4, 'motor'],
        [0, 72, 5400, 2100, .22, .4, .65]
      ],
      laserPistolReload: [
        [0, 46, 2420, 1480, .16, .8, .64], [62, 110, 960, 1920, .18, 10, 'motor']
      ],
      laserPistolDry: [[0, 48, 1520, 1040, .16, 1, 'motor']],
      spearThrust: [
        [0, 155, 580, 1680, .24, 38, .62], [35, 130, 1420, 480, .22, 14, .74]
      ],
      spearThrow: [
        [0, 185, 720, 1940, .26, 42, .58], [55, 165, 1840, 520, .24, 18, .72]
      ],
      spearHit: [
        [0, 68, 2740, 820, .28, .6, .78], [2, 165, 245, 76, .34, 1],
        [18, 95, 1260, 440, .22, 2, .72]
      ]
    });
  }

  if (typeof EffectBank === 'function' && EffectBank.events) {
    // Ear-verified against official Fallout 2 WAVs & alexbatalov/fallout2-ce (art.cc, game_sound.cc).
    // Format: [Display label, Primary Fallout 2 stem, ...priority-ordered fallback aliases]
    Object.assign(EffectBank.events, {
      // Colt 6520 10mm Pistol & H&K MP9 10mm SMG ('H' = authentic Fallout 2 10mm family)
      pistol18:        ['10mm pistol / SMG single', 'WAH1XXX1', 'WAH1XXX2', 'PISTOL'],
      smgBurst:        ['10mm SMG burst',           'WAH2XXX1', 'WAH2XXX2', 'UZI'],
      reload18:        ['10mm reload',              'WRH1XXX1', 'reload'],
      dryFire:         ['10mm empty click',         'WOH1XXX1', 'emptyClick'],
      bulletHit:       ['10mm bullet hit',          'WHC1FXX1', 'WHC1FXX2', 'WH41FXX1', 'gunHit'],
      draw18:          ['Pistol draw',              'HMXXXXHC', 'HMXXXXAD', 'HAPOWRAD', 'draw'],
      holster18:       ['Pistol holster',           'HMXXXXHD', 'HMXXXXAC', 'HAPOWRAC', 'holster'],
      jam:             ['Weapon jam / misfire',     'WOA1XXX1', 'misfire'],

      // .223 Pistol ('D' = heavy handgun / cylinder reload)
      pistol223Fire:   ['.223 pistol fire',         'WAD1XXX1', 'WAD1XXX2', 'WAC1XXX1'],
      pistol223Reload: ['.223 pistol reload',       'WRD1XXX1', 'WRC1XXX1'],
      pistol223Dry:    ['.223 pistol empty',        'WOD1XXX1', 'WOC1XXX1'],
      pistol223Hit:    ['.223 pistol hit',          'WHD1FXX1', 'WHD1FXX2'],

      // Colt Rangemaster Hunting Rifle ('A' = bolt-action rifle)
      rifleFire:       ['Hunting rifle fire',       'WAA1XXX1', 'WAA1XXX2', 'RIFLE'],
      rifleReload:     ['Hunting rifle reload',     'WRA1XXX1'],
      rifleDry:        ['Hunting rifle empty',      'WOA1XXX1'],
      rifleHit:        ['Hunting rifle hit',        'WHA1FXX1', 'WHA1FXX2'],

      // Winchester City-Killer Combat Shotgun ('@' single/burst/reload + 'S' buckshot impact)
      shotgunFire:     ['Combat shotgun single',    'WA@1XXX1', 'WAS1XXX1', 'WA@1XXX2'],
      shotgunBurst:    ['Combat shotgun burst',     'WA@2XXX1', 'WA@2XXX2'],
      shotgunReload:   ['Combat shotgun reload',    'WR@1XXX1', 'WRS1XXX1'],
      shotgunDry:      ['Combat shotgun empty',     'WO@1XXX1', 'WOS1XXX1'],
      shotgunHit:      ['Shotgun buckshot hit',     'WHS1FXX1', 'WHS1FXX2'],

      // Glock 86 Plasma Pistol ('X' = authentic Fallout 2 Plasma Pistol)
      plasmaFire:      ['Plasma pistol fire',       'WAX1XXX1', 'WAX1XXX2'],
      plasmaReload:    ['Plasma pistol reload',     'WRX1XXX1'],
      plasmaDry:       ['Plasma pistol empty',      'WOX1XXX1'],
      plasmaHit:       ['Plasma burn hit',          'WHX1FXX1', 'WHX1FXX2'],

      // Wattz 2000 Laser Rifle ('K') & Wattz 1000 Laser Pistol ('J')
      laserFire:       ['Laser rifle fire',         'WAK1XXX1', 'WAK1XXX2'],
      laserReload:     ['Laser rifle reload',       'WRK1XXX1'],
      laserDry:        ['Laser rifle empty',        'WOK1XXX1'],
      laserHit:        ['Laser burn hit',           'WHZ1FXX1', 'WHZ1FXX2', 'WHY1FXX1'],
      laserPistolFire:   ['Laser pistol fire',      'WAJ1XXX1', 'WAJ1XXX2'],
      laserPistolReload: ['Laser pistol reload',    'WRJ1XXX1'],
      laserPistolDry:    ['Laser pistol empty',     'WOJ1XXX1'],

      // Spear ('8' = authentic Fallout 2 polearm thrust/throw/pierce)
      spearThrust:     ['Spear thrust',             'WA81XXX1', 'SPEAR'],
      spearThrow:      ['Spear throw',              'WA82XXX1', 'WA72XXX1'],
      spearHit:        ['Spear pierce hit',         'WH81FXX1', 'WH81FXX2'],

      // Human combat physical recovery & violent deaths (strictly separate from Radscorpion cues!)
      humanKnockback: ['Human knockback slam', 'HMXXXXYA', 'HMXXXXYB'],
      humanStand:     ['Human stand up',       'HMXXXXCJ', 'HMXXXXCH'],
      deathBurst:     ['Human burst death',    'HMXXXXBG'],
      deathExplode:   ['Human exploded death', 'HMXXXXBL'],
      deathChunk:     ['Human chunked death',  'HMXXXXBF'],
      deathHole:      ['Human big-hole death', 'HMXXXXBD'],
      deathForward:   ['Human fall forward',   'HMXXXXBB'],

      // Radscorpion (all 7 cues verified in Radscorpion.zip)
      scuttle:    ['Scorpion scuttle',       'MASCRPAA', 'MASCP2AA', 'MASCRPAB', 'radscorpion-walk'],
      claw:       ['Scorpion claw',          'MASCRPAQ', 'MASCRPZQ'],
      sting:      ['Scorpion sting',         'MASCP2AQ', 'MASCP2ZQ', 'MASCRPAR'],
      foeHit:     ['Radscorpion injured',    'MASCRPAO', 'MASCP2AO', 'scorpionHit', 'scorpionPain'],
      knockback:  ['Scorpion knockback',     'MASCRPYA', 'slam'],
      foeStand:   ['Scorpion stand up',      'MASCRPCJ', 'MASCP2CJ'],
      death:      ['Scorpion death',         'MASCRPBA', 'MASCRPBE', 'MASCRPZA'],

      // Deflection, Barter currency, Station Door, & Wasteland Desert Wind
      armorClang: ['Armor deflects blow',    'WHA1MXX1', 'WH41MXX1', 'WHC1MXX1', 'ricochet'],
      capClink:   ['Bottle caps barter',     'WINNER',   'IBARTR1',  'barter'],
      door:       ['Station blast door',     'WINDDOOR', 'WINDDOO1'],
      windAmb:    ['Wasteland desert wind',  'WIND1',    'WIND2',    'AMBDESRT']
    });

    // Extend resolve() so holster18 falls back to draw18 & foeStand falls back to scuttle if only one is imported.
    const prevResolve = EffectBank.prototype.resolve;
    EffectBank.prototype.resolve = function (id, action) {
      if (this.clips.has(id)) return id;
      if (id === 'holster18' && this.clips.has('draw18')) return 'draw18';
      if (id === 'foeStand' && this.clips.has('scuttle')) return 'scuttle';
      if (id === 'humanStand' && this.clips.has('bootStep')) return 'bootStep';
      if (id === 'humanKnockback' && this.clips.has('impact')) return 'impact';
      if ((id === 'deathBurst' || id === 'deathExplode' || id === 'deathChunk' || id === 'deathHole' || id === 'deathForward') && this.clips.has('defeat')) return 'defeat';
      if (id === 'sting' && this.clips.has('claw')) return 'claw';
      return prevResolve.call(this, id, action);
    };
  }

  // Optional private local bake hook (undefined in public Git releases; populated only in private local builds).
  let bakedPromise25 = null;
  window.loadBakedSfx25 = function loadBakedSfx25() {
    if (bakedPromise25) return bakedPromise25;
    if (!window.LAST_DRAW_BAKED_SFX || !audio?.ctx || !audio?.bank) return Promise.resolve(0);
    bakedPromise25 = (async () => {
      await audio.bank.ready;
      let added = 0;
      for (const [id, dataUrl] of Object.entries(window.LAST_DRAW_BAKED_SFX)) {
        if (!Object.hasOwn(EffectBank.events, id) || audio.bank.clips.has(id)) continue;
        try {
          const b64 = dataUrl.includes(',') ? dataUrl.slice(dataUrl.indexOf(',') + 1) : dataUrl;
          const bytes = Uint8Array.fromBase64 ? Uint8Array.fromBase64(b64) : Uint8Array.from(atob(b64), c => c.charCodeAt(0));
          const decoded = await audio.ctx.decodeAudioData(bytes.buffer.slice(0));
          const channels = Array.from({ length: Math.min(2, decoded.numberOfChannels) }, (_, i) => decoded.getChannelData(i).slice());
          let peak = 0;
          for (const ch of channels) for (const v of ch) peak = Math.max(peak, Math.abs(v));
          if (peak > .85) for (const ch of channels) for (let i = 0; i < ch.length; i++) ch[i] *= .85 / peak;
          audio.bank.clips.set(id, { id, rate: decoded.sampleRate, channels });
          audio.bank.buffers.delete(id);
          added++;
        } catch (_) {}
      }
      if (added > 0) {
        audio.bank.refresh?.();
        if (typeof Ambient21 === 'object') Ambient21.sync();
      }
      return added;
    })();
    return bakedPromise25;
  };
})();

// === Build 27: Authentic Fallout 2 Audio Mix, Dry Bus, True-Silence Trimming, Scuttle Anti-Overlap & Cursor Sync ===
(function installBuild27AudioAndCursorPolish() {
  const DRY_CUES27 = new Set([
    'ui', 'buttonUp', 'tick', 'select', 'denied', 'skillOk', 'lift', 'pickup', 'drop', 'lootOpen',
    'engage', 'shutterClose', 'victory', 'turn', 'ready', 'reel', 'capClink', 'levelUp',
    'locked', 'unlock', 'lockerOpen', 'lockerClose', 'stimpak', 'bootStep', 'bootStepAlt', 'fumble',
    'pistol18', 'reload18', 'dryFire', 'bulletHit', 'draw18', 'holster18', 'jam', 'armorClang',
    'smgBurst', 'pistol223Fire', 'pistol223Reload', 'pistol223Dry', 'pistol223Hit',
    'rifleFire', 'rifleReload', 'rifleDry', 'rifleHit',
    'shotgunFire', 'shotgunBurst', 'shotgunReload', 'shotgunDry', 'shotgunHit',
    'plasmaFire', 'plasmaReload', 'plasmaDry', 'plasmaHit',
    'laserFire', 'laserReload', 'laserDry', 'laserHit',
    'laserPistolFire', 'laserPistolReload', 'laserPistolDry',
    'spearThrust', 'spearThrow', 'spearHit', 'explosion',
    'punch', 'impact', 'kick', 'kickImpact', 'critical', 'miss', 'dodge', 'recoil', 'brace',
    'foeHit', 'knockback', 'foeStand', 'humanKnockback', 'humanStand',
    'death', 'defeat', 'deathBurst', 'deathExplode', 'deathChunk', 'deathHole', 'deathForward',
    'claw', 'sting'
  ]);
  const TIER1_COMBAT27 = new Set([
    'pistol18', 'smgBurst', 'pistol223Fire', 'rifleFire', 'shotgunFire', 'shotgunBurst',
    'plasmaFire', 'laserFire', 'laserPistolFire', 'explosion',
    'impact', 'kickImpact', 'critical', 'foeHit', 'death', 'defeat',
    'knockback', 'humanKnockback', 'armorClang',
    'deathBurst', 'deathExplode', 'deathChunk', 'deathHole', 'deathForward'
  ]);
  const TIER2_MID27 = new Set([
    'punch', 'kick', 'reload18', 'dryFire', 'jam', 'draw18', 'holster18',
    'pistol223Reload', 'pistol223Dry', 'pistol223Hit',
    'rifleReload', 'rifleDry', 'rifleHit',
    'shotgunReload', 'shotgunDry', 'shotgunHit',
    'plasmaReload', 'plasmaDry', 'plasmaHit',
    'laserReload', 'laserDry', 'laserHit',
    'laserPistolReload', 'laserPistolDry',
    'spearThrust', 'spearThrow', 'spearHit',
    'claw', 'sting', 'recoil', 'brace', 'humanStand', 'stimpak', 'locked', 'unlock', 'lockerOpen', 'lockerClose',
    'engage', 'shutterClose', 'victory', 'turn', 'ready', 'door', 'miss', 'fumble', 'bulletHit'
  ]);
  const STOP_SCUTTLE27 = new Set([
    'claw', 'sting', 'death', 'foeHit', 'knockback', 'shutterClose', 'victory', 'defeat', 'foeStand'
  ]);

  // Trim only true digital-zero leading dead air (>60 ms below -54 dBFS, preserving real creaks/gasps/wind),
  // then normalize active RMS with per-category peak safety caps so all 40 official Fallout 2 WAVs sit evenly in the mix.
  function processClip27(id, rate, rawChannels) {
    let channels = rawChannels.map(ch => ch instanceof Float32Array ? ch.slice() : new Float32Array(ch));
    const len = channels[0]?.length || 0;
    if (!len || !rate) return channels;

    // 1. True leading silence trim (skips ambient wind loop; trims e.g. ICOMBAT1 162ms & ICOMBAT2 127ms digital zeros)
    if (id !== 'windAmb') {
      const silThresh = 0.002;
      let onset = len;
      for (const ch of channels) {
        for (let i = 0; i < onset; i++) {
          if (Math.abs(ch[i]) >= silThresh) { onset = i; break; }
        }
      }
      const minTrim = Math.round(rate * 0.060);
      if (onset < len && onset > minTrim) {
        const lead = Math.round(rate * 0.012);
        const cut = Math.max(0, onset - lead);
        const fade = Math.min(Math.round(rate * 0.004), len - cut);
        channels = channels.map(ch => {
          const out = ch.slice(cut);
          for (let i = 0; i < fade; i++) out[i] *= i / fade;
          return out;
        });
      }
    }

    // 2. Active-RMS loudness leveling with strict peak ceiling & max-gain noise guard
    let peak = 0;
    for (const ch of channels) for (let i = 0; i < ch.length; i++) {
      const a = Math.abs(ch[i]);
      if (a > peak) peak = a;
    }
    if (peak < 1e-5) return channels;

    const actThresh = Math.max(0.002, peak * 0.05);
    let sumSq = 0, actCount = 0;
    for (const ch of channels) for (let i = 0; i < ch.length; i++) {
      const v = ch[i];
      if (Math.abs(v) >= actThresh) { sumSq += v * v; actCount++; }
    }
    const activeRms = actCount > 0 ? Math.sqrt(sumSq / actCount) : peak * 0.25;
    const tier = id === 'windAmb'
      ? { rms: 0.10, cap: 0.45, maxGain: 6.5 }
      : TIER1_COMBAT27.has(id)
        ? { rms: 0.18, cap: 0.90, maxGain: 6.5 }
        : TIER2_MID27.has(id)
          ? { rms: 0.11, cap: 0.72, maxGain: 7.0 }
          : { rms: 0.075, cap: 0.56, maxGain: 7.0 };

    const gain = Math.min(tier.maxGain, tier.rms / Math.max(1e-4, activeRms), tier.cap / peak);
    if (Math.abs(gain - 1) > 0.015) {
      for (const ch of channels) for (let i = 0; i < ch.length; i++) ch[i] *= gain;
    }
    return channels;
  }
  window.processClip27 = processClip27;
  window.DRY_CUES27 = DRY_CUES27;
  window.TIER1_COMBAT27 = TIER1_COMBAT27;
  window.TIER2_MID27 = TIER2_MID27;

  // Route procedural UI/combat one-shots through Soundscape.dry (bypassing concrete slapback echo)
  if (typeof Soundscape === 'function') {
    const prevOneShot27 = Soundscape.prototype._oneShot;
    Soundscape.prototype._oneShot = function (id, pitch = 1) {
      if (this.suppliedEffectsOnly) return;
      if (DRY_CUES27.has(id) && this.dry && this.mix) {
        const origMix = this.mix;
        this.mix = this.dry;
        try { return prevOneShot27.call(this, id, pitch); }
        finally { this.mix = origMix; }
      }
      return prevOneShot27.call(this, id, pitch);
    };
  }

  // Upgrade EffectBank: dry-bus routing, scuttle anti-overlap, and processClip27 on load & IndexedDB restore
  if (typeof EffectBank === 'function') {
    EffectBank.prototype.play = function (sound, id, action) {
      if (!this.clips.size) return false;
      let played = false;
      const fire = (key, delay = 0) => {
        if (!key) return;
        const c = sound.ctx, clip = this.clips.get(key);
        if (!clip) return;
        if (STOP_SCUTTLE27.has(key) && sound._scuttleSrc) {
          try { sound._scuttleSrc.stop(); } catch (_) {}
          sound._scuttleSrc = null;
        }
        let buffer = this.buffers.get(key);
        if (!buffer) {
          buffer = c.createBuffer(clip.channels.length, clip.channels[0].length, clip.rate);
          clip.channels.forEach((data, i) => buffer.getChannelData(i).set(data));
          this.buffers.set(key, buffer);
        }
        const src = c.createBufferSource();
        src.buffer = buffer;
        src.connect(sound.dry || sound.mix);
        if (key === 'scuttle') {
          if (sound._scuttleSrc) {
            try { sound._scuttleSrc.stop(); } catch (_) {}
          }
          sound._scuttleSrc = src;
          src.onended = () => { if (sound._scuttleSrc === src) sound._scuttleSrc = null; };
        }
        const kickTrim = (key === 'kick' && buffer.duration > .75) ? .12 : 0;
        src.start(c.currentTime + delay, kickTrim);
        played = true;
      };
      try {
        fire(this.resolve(id, action));
        if (id === 'ui') fire(this.resolve('buttonUp'), played ? .065 : 0);
      } catch (_) {}
      return played;
    };

    const prevRestore27 = EffectBank.prototype.restore;
    EffectBank.prototype.restore = async function () {
      await prevRestore27.call(this);
      let upgraded = false;
      for (const [id, row] of this.clips.entries()) {
        if (row && row.v27 !== 2 && this.valid(row)) {
          const channels = window.processClip27(id, row.rate, row.channels);
          this.clips.set(id, { id, rate: row.rate, channels, v27: 2 });
          this.buffers.delete(id);
          upgraded = true;
        }
      }
      if (upgraded) {
        try { await this.storage([...this.clips.values()]); } catch (_) {}
      }
    };

    EffectBank.prototype.load = async function (files, target, ctx) {
      await this.ready;
      if (this.busy) return;
      this.busy = true;
      this.refresh?.();
      const loaded = new Map();
      const bestRank = new Map();
      const candidates = [];
      for (const file of files) {
        if (!file.size || file.size > 2 * 1024 * 1024) continue;
        if (target) {
          if (Object.hasOwn(EffectBank.events, target)) candidates.push({ file, id: target, rank: 0 });
        } else {
          const m = EffectBank.matchRanked(file.name);
          if (m && Object.hasOwn(EffectBank.events, m.id)) candidates.push({ file, id: m.id, rank: m.rank });
        }
      }
      candidates.sort((a, b) => a.rank - b.rank);
      try {
        let decoder;
        for (const { file, id, rank } of candidates) {
          if (bestRank.has(id) && bestRank.get(id) <= rank) continue;
          try {
            decoder ??= globalThis.OfflineAudioContext ? new OfflineAudioContext(1, 1, 44100) : ctx;
            const b = await decoder.decodeAudioData(await file.arrayBuffer());
            if (b.duration > 20 || b.numberOfChannels > 2) continue;
            const raw = Array.from({ length: b.numberOfChannels }, (_, i) => b.getChannelData(i));
            const channels = window.processClip27(id, b.sampleRate, raw);
            const row = { id, rate: b.sampleRate, channels, v27: 2 };
            if (!this.valid(row)) continue;
            bestRank.set(id, rank);
            loaded.set(id, row);
            this.clips.set(id, row);
            this.buffers.delete(id);
          } catch (_) {}
        }
        this.message = loaded.size + ' assigned. ' + (files.length - loaded.size) + ' skipped.';
        if (loaded.size) {
          this.last = [...loaded.keys()].at(-1);
          await this.storage([...this.clips.values()]);
          this.saved = true;
        }
      } catch (_) {
        this.saved = false;
      } finally {
        this.busy = false;
        this.refresh?.();
      }
    };
  }

  // Upgrade optional private local bake loader to use processClip27 too
  let bakedPromise27 = null;
  window.loadBakedSfx25 = function loadBakedSfx25() {
    if (bakedPromise27) return bakedPromise27;
    if (!window.LAST_DRAW_BAKED_SFX || !audio?.ctx || !audio?.bank) return Promise.resolve(0);
    bakedPromise27 = (async () => {
      await audio.bank.ready;
      let added = 0;
      for (const [id, dataUrl] of Object.entries(window.LAST_DRAW_BAKED_SFX)) {
        if (!Object.hasOwn(EffectBank.events, id) || audio.bank.clips.has(id)) continue;
        try {
          const b64 = dataUrl.includes(',') ? dataUrl.slice(dataUrl.indexOf(',') + 1) : dataUrl;
          const bytes = Uint8Array.fromBase64 ? Uint8Array.fromBase64(b64) : Uint8Array.from(atob(b64), c => c.charCodeAt(0));
          const decoded = await audio.ctx.decodeAudioData(bytes.buffer.slice(0));
          const raw = Array.from({ length: Math.min(2, decoded.numberOfChannels) }, (_, i) => decoded.getChannelData(i));
          const channels = processClip27(id, decoded.sampleRate, raw);
          audio.bank.clips.set(id, { id, rate: decoded.sampleRate, channels, v27: 2 });
          audio.bank.buffers.delete(id);
          added++;
        } catch (_) {}
      }
      if (added > 0) {
        audio.bank.refresh?.();
        if (typeof Ambient21 === 'object') Ambient21.sync();
      }
      return added;
    })();
    return bakedPromise27;
  };

  // Clear playfield DOM cursors instantly whenever a dialog opens or pointer enters Action Drop-Down Bar
  if (typeof modal !== 'undefined' && modal) {
    new MutationObserver(() => {
      if (modal.open && typeof clearSight === 'function') {
        clearSight();
        if (typeof field !== 'undefined' && field) delete field.dataset.panEdge;
      }
    }).observe(modal, { attributes: true, attributeFilter: ['open'] });
  }
})();

// === Build 29: Seamless Official Fallout 2 Audio (Parallel Boot Pre-Decode, 43/54 Ear-Verified Stems, Zero Synth Miss Bleed & Global Drag-and-Drop ZIP/Folder Loader) ===
(function installBuild29SeamlessAudio() {
  // 1. Ear-verified Interface & Footstep refinements (zero alias collisions across all 54 events; 43/54 auto-mapped from the 4 Fallout 2 archives)
  if (typeof EffectBank === 'function' && EffectBank.events) {
    Object.assign(EffectBank.events, {
      ui:       ['Button press',            'IB1P1XX1', 'IB2P1XX1', 'IB3P1XX1', 'MENUBUT1', 'click'],
      select:   ['Selection / move',        'BUTIN3',   'IIMXXXX1'],
      denied:   ['Action denied',           'IISXXXX1'],
      locked:   ['Locked container / door', 'ILCNTNRB', 'ILCNTNRA', 'ILCNTNRC', 'ILCNTNRD', 'locked'],
      unlock:   ['Unlock container / door', 'INCNTNRB', 'INCNTNRA', 'INCNTNRC', 'INCNTNRD', 'unlock'],
      levelUp:  ['Level up chime',          'IACCUXX1', 'LEVELUP',  'level'],
      reel:     ['Odometer counter roll',   'BUTIN1',   'odometer'],
      bootStep: ['Boot left step',          'HMXXXXAB', 'HMXXXXAT', 'boot-left'],
      miss:     ['Scorpion dodge / miss',   'MASCP2AN', 'MASCRPAN']
    });

    const prevResolve29 = EffectBank.prototype.resolve;
    EffectBank.prototype.resolve = function (id, action) {
      if (this.clips.has(id)) return id;
      if (id === 'fumble') {
        if (this.clips.has('denied')) return 'denied';
        if (this.clips.has('jam')) return 'jam';
      }
      return prevResolve29.call(this, id, action);
    };
  }

  // 2. Extend processClip27 with a gentle gravel-footstep tier for HMXXXXAA.wav (raw peak 0.016, active RMS 0.0028)
  if (typeof window.processClip27 === 'function') {
    const prevProcess27 = window.processClip27;
    window.processClip27 = function processClip29(id, rate, rawChannels) {
      if (id === 'bootStep' || id === 'bootStepAlt') {
        const channels = rawChannels.map(ch => ch instanceof Float32Array ? ch.slice() : new Float32Array(ch));
        let peak = 0;
        for (const ch of channels) for (let i = 0; i < ch.length; i++) {
          const a = Math.abs(ch[i]);
          if (a > peak) peak = a;
        }
        if (peak < 1e-5) return channels;
        const actThresh = Math.max(0.0005, peak * 0.05);
        let sumSq = 0, actCount = 0;
        for (const ch of channels) for (let i = 0; i < ch.length; i++) {
          const v = ch[i];
          if (Math.abs(v) >= actThresh) { sumSq += v * v; actCount++; }
        }
        const activeRms = actCount > 0 ? Math.sqrt(sumSq / actCount) : peak * 0.25;
        const gain = Math.min(16, 0.045 / Math.max(1e-4, activeRms), 0.28 / peak);
        if (Math.abs(gain - 1) > 0.015) {
          for (const ch of channels) for (let i = 0; i < ch.length; i++) ch[i] *= gain;
        }
        return channels;
      }
      return prevProcess27(id, rate, rawChannels);
    };
  }

  // 3. Clean bootStep source tracking (anti-overlap + immediate halt when courier stops walking)
  window.stopFootstep29 = function stopFootstep29() {
    if (typeof audio !== 'undefined' && audio?._stepSrc) {
      try { audio._stepSrc.stop(); } catch (_) {}
      audio._stepSrc = null;
    }
  };

  if (typeof EffectBank === 'function') {
    const prevBankPlay29 = EffectBank.prototype.play;
    EffectBank.prototype.play = function (sound, id, action) {
      if (id === 'bootStep' || id === 'bootStepAlt') {
        if (!this.clips.size) return false;
        const key = this.resolve(id, action);
        if (!key) return false;
        const clip = this.clips.get(key);
        if (!clip || !sound?.ctx) return false;
        try {
          if (sound._stepSrc) {
            try { sound._stepSrc.stop(); } catch (_) {}
            sound._stepSrc = null;
          }
          let buffer = this.buffers.get(key);
          if (!buffer) {
            buffer = sound.ctx.createBuffer(clip.channels.length, clip.channels[0].length, clip.rate);
            clip.channels.forEach((data, i) => buffer.getChannelData(i).set(data));
            this.buffers.set(key, buffer);
          }
          const src = sound.ctx.createBufferSource();
          src.buffer = buffer;
          src.playbackRate.value = (typeof state !== 'undefined' && state?.sneak) ? .84 : (typeof player !== 'undefined' && player?.running) ? 1.24 : 1.0;
          src.connect(sound.dry || sound.mix);
          sound._stepSrc = src;
          src.onended = () => { if (sound._stepSrc === src) sound._stepSrc = null; };
          src.start();
          return true;
        } catch (_) { return false; }
      }
      return prevBankPlay29.call(this, sound, id, action);
    };
  }

  // 4. Parallel OfflineAudioContext boot pre-decoder for private baked builds (all 43 WAVs ready BEFORE the first click!)
  let bakedPromise29 = null;
  window.loadBakedSfx25 = function loadBakedSfx25() {
    if (bakedPromise29) return bakedPromise29;
    if (!window.LAST_DRAW_BAKED_SFX || typeof audio === 'undefined' || !audio?.bank) return Promise.resolve(0);
    const entries = Object.entries(window.LAST_DRAW_BAKED_SFX);
    if (!entries.length) return Promise.resolve(0);
    bakedPromise29 = (async () => {
      await audio.bank.ready;
      const decoder = globalThis.OfflineAudioContext
        ? new OfflineAudioContext(1, 1, 22050)
        : audio.ctx;
      if (!decoder) { bakedPromise29 = null; return 0; }
      let added = 0;
      await Promise.all(entries.map(async ([id, dataUrl]) => {
        if (!Object.hasOwn(EffectBank.events, id) || audio.bank.clips.has(id)) return;
        try {
          const b64 = dataUrl.includes(',') ? dataUrl.slice(dataUrl.indexOf(',') + 1) : dataUrl;
          const bytes = Uint8Array.fromBase64 ? Uint8Array.fromBase64(b64) : Uint8Array.from(atob(b64), c => c.charCodeAt(0));
          const decoded = await decoder.decodeAudioData(bytes.buffer.slice(0));
          const raw = Array.from({ length: Math.min(2, decoded.numberOfChannels) }, (_, i) => decoded.getChannelData(i));
          const channels = window.processClip27(id, decoded.sampleRate, raw);
          audio.bank.clips.set(id, { id, rate: decoded.sampleRate, channels, v27: 1 });
          audio.bank.buffers.delete(id);
          added++;
        } catch (_) {}
      }));
      if (added > 0) {
        audio.bank.message = added + ' official Fallout 2 cues pre-loaded.';
        audio.bank.refresh?.();
        if (typeof Ambient21 === 'object') Ambient21.sync();
      }
      return added;
    })();
    return bakedPromise29;
  };
  // Kick off parallel pre-decoding on the very next microtask (right after any private bake script sets window.LAST_DRAW_BAKED_SFX)
  queueMicrotask(() => { if (window.LAST_DRAW_BAKED_SFX) window.loadBakedSfx25(); });

  // 5. Global Drag-and-Drop Fallout 2 .zip / .wav / folder loader anywhere on the game window
  async function collectDroppedFiles29(dataTransfer) {
    const files = [];
    const items = Array.from(dataTransfer?.items || []);
    const readEntry = entry => new Promise(resolve => {
      if (!entry) return resolve();
      if (entry.isFile) {
        entry.file(f => { files.push(f); resolve(); }, () => resolve());
      } else if (entry.isDirectory) {
        const reader = entry.createReader();
        const readAll = () => reader.readEntries(async batch => {
          if (!batch.length) return resolve();
          for (const child of batch) await readEntry(child);
          readAll();
        }, () => resolve());
        readAll();
      } else resolve();
    });
    if (items.length && items.some(it => typeof it.webkitGetAsEntry === 'function')) {
      for (const it of items) {
        const entry = it.webkitGetAsEntry?.();
        if (entry) await readEntry(entry);
        else { const f = it.getAsFile?.(); if (f) files.push(f); }
      }
    } else {
      files.push(...Array.from(dataTransfer?.files || []));
    }
    return files.filter(f => /\.(zip|wav|ogg|mp3|flac|m4a)$/i.test(f.name));
  }

  let dropOverlay29 = null, dragDepth29 = 0;
  function ensureDropOverlay29() {
    if (dropOverlay29) return dropOverlay29;
    dropOverlay29 = document.createElement('div');
    dropOverlay29.id = 'dropSfx29';
    dropOverlay29.setAttribute('aria-hidden', 'true');
    dropOverlay29.innerHTML = '<div class="drop29-card"><strong>DROP FALLOUT 2 SFX PACKS</strong><span>Weapons.zip · Humans.zip · Radscorpion.zip · Interface.zip · or WAV folders</span></div>';
    document.body.append(dropOverlay29);
    return dropOverlay29;
  }
  const hasFiles29 = e => Array.from(e.dataTransfer?.types || []).includes('Files');

  window.addEventListener('dragenter', e => {
    if (!hasFiles29(e)) return;
    e.preventDefault();
    dragDepth29++;
    ensureDropOverlay29().classList.add('show');
  });
  window.addEventListener('dragover', e => {
    if (!hasFiles29(e)) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
  });
  window.addEventListener('dragleave', e => {
    if (!hasFiles29(e)) return;
    dragDepth29 = Math.max(0, dragDepth29 - 1);
    if (dragDepth29 === 0 && dropOverlay29) dropOverlay29.classList.remove('show');
  });
  window.addEventListener('drop', async e => {
    if (!hasFiles29(e)) return;
    e.preventDefault();
    dragDepth29 = 0;
    if (dropOverlay29) dropOverlay29.classList.remove('show');
    if (typeof audio === 'undefined' || !audio?.bank || typeof expandAudioInputs22 !== 'function') return;
    const dropped = await collectDroppedFiles29(e.dataTransfer);
    if (!dropped.length) return;
    if (typeof startAudio === 'function') startAudio();
    const expanded = await expandAudioInputs22(dropped);
    if (!expanded.length) return;
    await audio.bank.load(expanded, '', audio.ctx);
    if (typeof Ambient21 === 'object') Ambient21.sync();
    const n = audio.bank.clips.size, total = Object.keys(EffectBank.events).length;
    if (n > 0) {
      if (typeof update === 'function') update('Fallout 2 SFX active: ' + n + ' / ' + total + ' official cues loaded.');
      audio.play('skillOk');
    } else if (typeof warn === 'function') {
      warn('No matching Fallout 2 SFX filenames found in dropped files.');
    }
  });
})();

// === Build 32: Classic Fallout 2 Sidecar WAVs (MASCRPZQ, MASCP2ZQ, HMXXXXAA idle, WIND2), Idle Fidget Scheduler & HUD Slot Helpers ===
(function installBuild32Fallout2Authenticity() {
  window.classicHUD32 = localOption2274('classicHUD');

  const EXTRA_STEMS32 = {
    MASCRPZQ: 'clawHit',
    MASCP2ZQ: 'stingHit',
    HMXXXXAA: 'idleHuman',
    WIND2:    'wind2'
  };
  const EXTRA_TIERS32 = {
    clawHit:   { rms: 0.14, cap: 0.80, maxGain: 6.5 },
    stingHit:  { rms: 0.14, cap: 0.80, maxGain: 6.5 },
    idleHuman: { rms: 0.028, cap: 0.16, maxGain: 10.0 },
    wind2:     { rms: 0.10, cap: 0.45, maxGain: 6.5 }
  };

  function matchExtra32(filename) {
    const base = String(filename || '').split('/').pop().replace(/(?:\.acm)?\.[a-z0-9]+$/i, '').toUpperCase();
    return EXTRA_STEMS32[base] || null;
  }

  function levelExtra32(id, rawChannels) {
    const channels = rawChannels.map(ch => ch instanceof Float32Array ? ch.slice() : new Float32Array(ch));
    let peak = 0;
    for (const ch of channels) for (let i = 0; i < ch.length; i++) {
      const a = Math.abs(ch[i]);
      if (a > peak) peak = a;
    }
    if (peak < 1e-5) return channels;
    const actThresh = Math.max(0.0005, peak * 0.05);
    let sumSq = 0, actCount = 0;
    for (const ch of channels) for (let i = 0; i < ch.length; i++) {
      const v = ch[i];
      if (Math.abs(v) >= actThresh) { sumSq += v * v; actCount++; }
    }
    const activeRms = actCount > 0 ? Math.sqrt(sumSq / actCount) : peak * 0.25;
    const tier = EXTRA_TIERS32[id] || { rms: 0.10, cap: 0.65, maxGain: 6.5 };
    const gain = Math.min(tier.maxGain, tier.rms / Math.max(1e-4, activeRms), tier.cap / peak);
    if (Math.abs(gain - 1) > 0.015) {
      for (const ch of channels) for (let i = 0; i < ch.length; i++) ch[i] *= gain;
    }
    return channels;
  }

  function ensureExtras32() {
    if (!audio?.bank) return null;
    audio.bank.extras32 ??= new Map();
    audio.bank.extraBuffers32 ??= new Map();
    return audio.bank.extras32;
  }

  // Play an official sidecar Fallout 2 WAV (clawHit / stingHit / idleHuman) through Soundscape.dry
  window.playExtra32 = function playExtra32(id, gainScale = 1) {
    if (!audio?.enabled || !audio?.ctx || document.hidden) return false;
    const map = ensureExtras32();
    const clip = map?.get(id);
    if (!clip) return false;
    try {
      const c = audio.ctx;
      let buf = audio.bank.extraBuffers32.get(id);
      if (!buf) {
        buf = c.createBuffer(clip.channels.length, clip.channels[0].length, clip.rate);
        clip.channels.forEach((d, i) => buf.getChannelData(i).set(d));
        audio.bank.extraBuffers32.set(id, buf);
      }
      const src = c.createBufferSource();
      src.buffer = buf;
      if (gainScale !== 1) {
        const g = c.createGain();
        g.gain.value = gainScale;
        src.connect(g).connect(audio.dry || audio.mix);
      } else {
        src.connect(audio.dry || audio.mix);
      }
      src.start();
      return true;
    } catch (_) { return false; }
  };

  // Capture the 4 extra official WAVs during normal EffectBank.load() without altering the 54 EffectBank.events count
  if (typeof EffectBank === 'function') {
    const prevLoad32 = EffectBank.prototype.load;
    EffectBank.prototype.load = async function (files, target, ctx) {
      await prevLoad32.call(this, files, target, ctx);
      if (target) return;
      const extras = ensureExtras32();
      if (!extras) return;
      let decoder;
      for (const file of files || []) {
        const eid = matchExtra32(file.name);
        if (!eid || !file.size || file.size > 2 * 1024 * 1024) continue;
        try {
          decoder ??= globalThis.OfflineAudioContext ? new OfflineAudioContext(1, 1, 44100) : (ctx || audio?.ctx);
          if (!decoder) continue;
          const decoded = await decoder.decodeAudioData(await file.arrayBuffer());
          if (decoded.duration > 20 || decoded.numberOfChannels > 2) continue;
          const raw = Array.from({ length: decoded.numberOfChannels }, (_, i) => decoded.getChannelData(i));
          extras.set(eid, { id: eid, rate: decoded.sampleRate, channels: levelExtra32(eid, raw) });
          this.extraBuffers32.delete(eid);
        } catch (_) {}
      }
      if (extras.has('wind2') && typeof Ambient21 === 'object') Ambient21.sync();
    };

    const prevReset32 = EffectBank.prototype.reset;
    EffectBank.prototype.reset = async function () {
      this.extras32?.clear();
      this.extraBuffers32?.clear();
      return prevReset32.call(this);
    };
  }

  // Also pre-decode optional window.LAST_DRAW_BAKED_EXTRAS32 in parallel inside private local bakes
  let bakedExtrasPromise32 = null;
  window.loadBakedExtras32 = function loadBakedExtras32() {
    if (bakedExtrasPromise32) return bakedExtrasPromise32;
    if (!window.LAST_DRAW_BAKED_EXTRAS32 || typeof audio === 'undefined' || !audio?.bank) return Promise.resolve(0);
    const extras = ensureExtras32();
    const entries = Object.entries(window.LAST_DRAW_BAKED_EXTRAS32);
    if (!entries.length) return Promise.resolve(0);
    bakedExtrasPromise32 = (async () => {
      const decoder = globalThis.OfflineAudioContext ? new OfflineAudioContext(1, 1, 44100) : audio.ctx;
      if (!decoder) { bakedExtrasPromise32 = null; return 0; }
      let added = 0;
      await Promise.all(entries.map(async ([eid, dataUrl]) => {
        if (!Object.hasOwn(EXTRA_TIERS32, eid) || extras.has(eid)) return;
        try {
          const b64 = dataUrl.includes(',') ? dataUrl.slice(dataUrl.indexOf(',') + 1) : dataUrl;
          const bytes = Uint8Array.fromBase64 ? Uint8Array.fromBase64(b64) : Uint8Array.from(atob(b64), c => c.charCodeAt(0));
          const decoded = await decoder.decodeAudioData(bytes.buffer.slice(0));
          const raw = Array.from({ length: Math.min(2, decoded.numberOfChannels) }, (_, i) => decoded.getChannelData(i));
          extras.set(eid, { id: eid, rate: decoded.sampleRate, channels: levelExtra32(eid, raw) });
          audio.bank.extraBuffers32.delete(eid);
          added++;
        } catch (_) {}
      }));
      if (added > 0 && typeof Ambient21 === 'object') Ambient21.sync();
      return added;
    })();
    return bakedExtrasPromise32;
  };
  queueMicrotask(() => { if (window.LAST_DRAW_BAKED_EXTRAS32) window.loadBakedExtras32(); });

  // Build alternating combined WIND1 + WIND2 buffer when both desert wind tracks are available
  window.buildWindBuffer32 = function buildWindBuffer32(ctxA) {
    const w1 = audio?.bank?.clips.get('windAmb');
    if (!w1 || !audio.bank.valid(w1)) return null;
    const w2 = audio?.bank?.extras32?.get('wind2');
    if (w2 && w2.channels?.length) {
      const len1 = w1.channels[0].length;
      const ratio = w2.rate / w1.rate;
      const len2 = Math.max(1, Math.round(w2.channels[0].length / ratio));
      const wb = ctxA.createBuffer(w1.channels.length, len1 + len2, w1.rate);
      for (let c = 0; c < w1.channels.length; c++) {
        const out = wb.getChannelData(c);
        out.set(w1.channels[c], 0);
        const src2 = w2.channels[Math.min(c, w2.channels.length - 1)];
        if (w2.rate === w1.rate) {
          out.set(src2, len1);
        } else {
          for (let i = 0; i < len2; i++) {
            const p = i * ratio, j = Math.floor(p), f = p - j;
            out[len1 + i] = (src2[j] || 0) * (1 - f) + (src2[Math.min(src2.length - 1, j + 1)] || 0) * f;
          }
        }
      }
      return wb;
    }
    const wb = ctxA.createBuffer(w1.channels.length, w1.channels[0].length, w1.rate);
    w1.channels.forEach((ch, idx) => wb.getChannelData(idx).set(ch));
    return wb;
  };

  // CE e97087b animation.cc _dude_fidget. Collect only actual field draws.
  // No random draws from sample(), hit tests, portraits or editor previews.
  function fieldFidgets(random = Math.random) {
    let due = 0, at = 0, owner, zone, collecting = false, view;
    const candidates = new Set(), starts = new Map();
    function begin(ms, session, place, enabled, bounds) {
      candidates.clear();
      if (session !== owner || zone !== place || ms < at || !enabled) starts.clear();
      owner = session; zone = place; at = ms; view = bounds; collecting = enabled;
    }
    function see(t, x, y, h) {
      if (!collecting || !t || candidates.size >= 100 || t.hidden || t.dead || t.hp <= 0 ||
          t.prone || t.downed || t.ko || t.resting || t.moving || t.movingPose || t.attackPose ||
          t.hitT > 0 || (t.step && t.step !== -1) || t.escape?.seg || t.clip === 'run' || t.clip === 'walk') return;
      if (x + h/2 >= view.left && x - h/2 <= view.right && y >= view.top && y - h <= view.bottom)
        candidates.add(t);
    }
    function finish() {
      if (!collecting) return;
      collecting = false;
      for (const [t,start] of starts)
        if (!candidates.has(t) || at - start >= 5000) starts.delete(t);
      if (at <= due) return;
      const n = candidates.size;
      const pick = n ? [...candidates][Math.floor(random()*n)] : null;
      const seconds = n ? Math.max(1, Math.min(7, Math.floor(20/n))) : 7;
      due = at + seconds*1000 + Math.floor(random()*3001);
      if (pick) starts.set(pick,at);
      return pick;
    }
    function age(t) {
      return starts.has(t) ? (at-starts.get(t))/1000 : -1;
    }
    function phase(t, seconds) {
      const elapsed = age(t);
      return elapsed >= 0 && elapsed < seconds ? elapsed/seconds : 0;
    }
    return {begin,see,finish,age,phase};
  }
  const fidgets = window.fieldFidgets = fieldFidgets();
  window.beginFidgets = function(ms) {
    const z = sceneScale || 1, left = -offsetX/z, top = -offsetY/z;
    fidgets.begin(ms,state,window.ACTIVE_ZONE_ID,ready && !reduced && !inBattle() &&
      !modal.open && !document.hidden && !state.ending && !player.hidden && state.hp > 0,
      {left,top,right:left+(lastWidth||canvas.width)/z,bottom:top+(lastHeight||canvas.height)/z});
  };
  window.tickIdleFidget32 = function() {
    const t = fidgets.finish();
    if (!t) return;
    if (t === player) {
      window.actorTakes?.humanIdle?.();
      if (audio?.enabled && audio.ctx) window.playExtra32('idleHuman', .65);
    } else if (t === state.combat.foe && audio?.enabled && audio.ctx &&
        window.ACTIVE_ZONE_ID === 'processingGate' && foeAlive() && t.cell &&
        findPath(player.cell,t.cell).length < (state.profile?.perception ?? 5)*2 &&
        audio.bank?.clips.has('scuttle')) audio.play('scuttle');
  };

  // Authentic Fallout 2 20-segment vertical green Ammo Bar (interface.cc interfaceUpdateAmmoBar)
  window.syncSlotVisuals32 = function syncSlotVisuals32(id, isUnarmed) {
    const slot = $('#slot'), artEl = $('#slotart');
    if (!slot) return;
    if (isUnarmed && artEl) {
      artEl.hidden = true;
      artEl.innerHTML = '';
    }
    const SEGMENTS = 20;
    let bar = $('#ammoBar32');
    if (!bar) {
      bar = document.createElement('span');
      bar.id = 'ammoBar32';
      bar.setAttribute('aria-hidden', 'true');
      bar.innerHTML = '<i></i>'.repeat(SEGMENTS);
      slot.append(bar);
    } else if (bar.children.length !== SEGMENTS) {
      bar.innerHTML = '<i></i>'.repeat(SEGMENTS);
    }
    const capacity = !isUnarmed ? magazineCapacity18(goods[id]?.weapon) : 0;
    slot.classList.toggle('has-ammo-gauge', capacity > 0);
    const loaded = capacity > 0 ? (weaponState(id).rounds || 0) : 0;
    const lit = capacity > 0 && loaded > 0 ? Math.max(1, Math.round(SEGMENTS * loaded / capacity)) : 0;
    bar.classList.toggle('low', lit > 0 && lit <= Math.ceil(SEGMENTS / 3));
    bar.classList.toggle('crit', lit > 0 && lit <= Math.ceil(SEGMENTS / 6));
    const pips = bar.children;
    for (let i = 0; i < pips.length; i++) pips[i].classList.toggle('on', i < lit);
  };
})();

if (typeof window.initServantsModule === 'function') window.initServantsModule();
wireYardControls16();
boot().catch(e=>startupProblem(e));

