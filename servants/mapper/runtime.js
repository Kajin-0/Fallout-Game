'use strict';
// Only loaded inside the local mapper playtest, before any game scripts.
// A discarded preview must never read, replace or remove a campaign save.
(() => {
  if(new URL(location.href).searchParams.get('trial')==='227404'){
    let seed=227404;
    Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  }
  const query=new URL(location.href).searchParams;
  window.combatStats=()=>combatPages.stats();
  window.mapperPage=(blob,options)=>{
    const pages=window.mapperSession?.bitmaps||window.frameElement?.firstRoom?.bitmaps||window.mapperDistrict?.pages;
    return pages?.bitmap?pages.bitmap(blob,options):createImageBitmap(blob,options);
  };
  // Only the transient actor/scenery layer moves. Keep map units, the
  // ground canvas and every pick region in the world coordinate system.
  // CSS and Canvas2D translate by opposite *integer* amounts. Re-use the
  // same texture across transfers and an overscan band during small pans.
  const surfaceMode=new URLSearchParams(parent.location.search).get('surface');
  // In a regional journey cap only the moving layer on large maps. Leave
  // the shared floor, zoom and all world positions at native resolution.
  const ward=z=>z?.five&&z.id==='processingGate'
  const localLayer=z=>z?.mapper?.scene?.map?.survey||surfaceMode==='local'||(surfaceMode!=='full'&&
    (ward(z)||window.mapperSession?.options.shared)&&z&&z.width*z.height>1920*1152);
  let viewport;
  // A drag, Home or wheel can move the camera between two engine frames.
  // A stationary scene throttles its own draws. When a jump leaves the
  // overscan band, repaint before presentation without advancing time.
  const panWatch=new MutationObserver(()=>{
    if(!viewport||!lastWidth||!lastHeight||!(sceneScale>0))return;
    const {x,y,w,h}=viewport;
    if(x>0&&x*sceneScale+offsetX>0||y>0&&y*sceneScale+offsetY>0||
      x+w<WORLD_W&&(x+w)*sceneScale+offsetX<lastWidth||
      y+h<WORLD_H&&(y+h)*sceneScale+offsetY<lastHeight)renderScene16(0);
  });
  window.mapperViewport={
    size(z,enabled=localLayer(z)){
      const active=enabled&&(ward(z)||window.mapperSession?.options.direct||z?.mapper?.scene?.map?.survey)&&z?.mapper?.scene?.map?.spatial;
      if(!active){
        if(viewport){
          panWatch.disconnect();
          canvas.style.width=canvas.style.height=canvas.style.transform='';
          ctx.setTransform(1,0,0,1,0,0);
          viewport=null;
        }
        return false;
      }
      // Start at the usual size. The new field dimensions arrive after zone setup.
      const w=Math.min(window.WORLD_W,1920),h=Math.min(window.WORLD_H,1152);
      if(canvas.width!==w)canvas.width=w;
      if(canvas.height!==h)canvas.height=h;
      canvas.style.width=w+'px';
      canvas.style.height=h+'px';
      viewport={x:-1,y:-1,w,h,updates:0};
      panWatch.observe(world,{attributes:true,attributeFilter:['style']});
      this.follow();
      return true;
    },
    follow(){
      if(!viewport)return;
      // Keep a 64-unit overscan on each side for integer canvas moves.
      // Recheck after fit, including resizes that stay in the same zone.
      if(lastWidth&&sceneScale>0){
        const span=64*Math.ceil(lastWidth/sceneScale/64)+128;
        const width=Math.min(window.WORLD_W,Math.max(1920,span));
        if(width!==viewport.w){
          canvas.width=viewport.w=width;
          canvas.style.width=width+'px';
          viewport.x=-1; // resizing resets the context transform
        }
      }
      const {w,h}=viewport;
      const place=(span,limit,start,extent,prior)=>{
        if(limit<=span||!(sceneScale>0)||!extent)return 0;
        const mid=(extent*.5-start)/sceneScale;
        const ideal=Math.max(0,Math.min(limit-span,64*Math.round((mid-span/2)/64)));
        return prior>=0&&Math.abs(mid-(prior+span/2))<64?prior:ideal;
      };
      const x=place(w,window.WORLD_W,offsetX,lastWidth,viewport.x);
      const y=place(h,window.WORLD_H,offsetY,lastHeight,viewport.y);
      if(x===viewport.x&&y===viewport.y)return;
      viewport.x=x;viewport.y=y;viewport.updates++;
      canvas.style.transform='translate3d('+x+'px,'+y+'px,0)';
      ctx.setTransform(1,0,0,1,-x,-y);
    },
    stats:()=>viewport?{...viewport}:null
  };
  const quality=query.get('quality');
  window.mapperFidelity=quality==='source'||quality==='compact'?quality:'normal';
  const firstMotion=new Map();
  if(query.get('animation')!=='eager'){
    window.installMapperBanks=async(pages,family)=>{
      const {shelves}=await import('./motion.mjs');
      // Original districts switch synchronously. Keep their roster in the
      // shared bank. Projects can prepare only their incoming residents.
      const districts=query.has('frontier')?Object.values(SERVANTS_ZONES).flatMap(z=>
        (z.zoneActors||[]).map(a=>({skin:a.skin,weapon:NPC_COMBAT_SPECS[a.id]?.weapon}))):[];
      const low=quality==='compact'||navigator.deviceMemory<=4;
      const shelf=shelves({pages,human:humanSheets,run:runSheets,loader:(name,src,timeout)=>{
        const job=firstMotion.get(src);
        firstMotion.delete(src);
        return job||loadImage(name,src,timeout);
      },goods,family,districts,limit:(low?80:192)*1048576});
      window.mapperBanks=shelf;
      await shelf.initial();
    };
  }
  const memory = new Map();
  Object.defineProperty(window, 'localStorage', {value:{
    getItem: k => memory.get(k) ?? null,
    setItem: (k,v) => memory.set(k,String(v)),
    removeItem: k => memory.delete(k),
    clear: () => memory.clear()
  }});
  // Register before the campaign's capture-phase Load shortcut.
  let exit,current,campaign,backToDistrict;
  if(new URL(location.href).searchParams.has('frontier')){
    window.openDistrict=async hooks=>{
      campaign=hooks;
      const {connect}=await import('./frontier/bridge.mjs');
      return connect(hooks,tell);
    };
  }
  window.addEventListener('keydown', e => {
    const s=window.mapperSession;
    if(s?.options.studySlot&&(e.key==='F6'||e.shiftKey&&e.key==='F7')){
      e.preventDefault();e.stopImmediatePropagation();
      if(!e.repeat&&ready&&!s.busy&&s.api.free())s.options.studySlot(s,e.key==='F6');
      return;
    }
    if(campaign?.preview&&e.key==='F5'){
      e.preventDefault();e.stopImmediatePropagation();
      if(!e.repeat)campaign.preview();
      return;
    }
    if(campaign&&['F2','F4','F5','F6','F7'].includes(e.key)){
      e.preventDefault();e.stopImmediatePropagation();
      if(!e.repeat&&typeof ready!=='undefined'&&ready&&(!modal.open||e.key==='F7'&&modal.classList.contains('bootlock2274'))){
        if(e.key==='F2')return campaign.road();
        if(e.key==='F6')return campaign.quick();
        return campaign.menu(e.key);
      }
      return;
    }
    if(s&&(e.key==='F1'||s.options.direct&&['F4','F5','F6','F7'].includes(e.key))){
      e.preventDefault();e.stopImmediatePropagation();
      if(e.repeat||modal.open)return;
      if(e.key==='F1')return guide();
      if(e.key==='F6')return s.options.save?.();
      return s.options.menu?.(e.key);
    }
    // Standalone previews use the classic in-memory slots. Keep F7
    // for the grid overlay and let Shift+F7 restore a preview quicksave.
    if(!s&&!campaign&&current&&e.key==='F7'&&e.shiftKey){
      e.preventDefault();e.stopImmediatePropagation();
      if(!e.repeat&&ready&&!modal.open&&!gate18&&!motion20)loadSlot21(0);
      return;
    }
    if(e.key==='F7'&&current?.cycleDebug){
      e.preventDefault();e.stopImmediatePropagation()
      if(!e.repeat){update('Overlay · '+(current.cycleDebug()||'off'));renderScene16()}
      return
    }
    if (e.key !== 'F5') return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (!e.repeat) exit?.();
  },true);
  window.setPreviewGait = value => {
    if (player.moving) return false;
    maleMotion.gait.select(value);
    return true;
  };
  const escape=text=>String(text??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  function tell(heading,title,copy,choices,kind='',back,actor,route){
    const scout = route?.latch;
    const speaker = scout ? 'bh-latch' : 'v26-buzzer';
    const take = scout || route?.courier;
    const pack = window.SERVANTS_TALKING_HEADS?.[speaker];
    if (kind === 'dialogue' && take && pack?.version === (scout ? 'r08-scripted' : 'r04-scripted') &&
        pack.frame && pack.lit && !actor?.dead && !actor?.hostile &&
        typeof window.speakFieldHead2274 === 'function') {
      const line = pack.lines?.find(item => item.id === take);
      if (line?.voice) {
        const label = scout ? 'Latch' : take === 'collect' ? title : 'T-09';
        return window.speakFieldHead2274(escape(heading),escape(label),copy,
          choices.map(([label,...rest])=>[escape(label),...rest]),{id:speaker},line);
      }
    }
    // The wire and the key slot have multiple speakers. Only bind an exact
    // spoken quote on its recorded branch, retaining all silent status text.
    const bank = window.SERVANTS_TALKING_HEADS?.lenora;
    if (kind === 'dialogue' && route && bank?.frame && bank.lit && !actor?.dead &&
        !actor?.hostile && typeof window.speakFieldHead2274 === 'function') {
      const quotes = route.quote?.match(/“[^”]+”/gu);
      const line = quotes?.length === 1 && bank.lines.find(item =>
        item.object === route.id && item.node === route.node && item.text === quotes[0]);
      if (line?.voice) {
        return window.speakFieldHead2274(escape(heading),'Lenora Haskell',copy,
          choices.map(([label,...rest])=>[escape(label),...rest]),{id:'lenora'},line);
      }
    }
    // Gecko P02 / W08. Keep narration and quest-specific prefixes visible.
    if (kind === 'dialogue' && actor?.id === 'g-dottie' && !actor.dead &&
        window.SERVANTS_TALKING_HEADS?.[actor.id]?.frame && window.SERVANTS_TALKING_HEADS[actor.id].lit &&
        typeof window.speakFieldHead2274 === 'function') {
      return window.speakFieldHead2274(escape(heading),escape(title),copy,
        choices.map(([label,...rest])=>[escape(label),...rest]),actor);
    }
    if(kind==='dialogue'&&!actor&&route?.id)kind='interaction';
    // A conversation with several people keeps its caption and cannot
    // acquire a personal barter target through a coincidental name match.
    const group=kind==='ensemble';
    if(group)kind='dialogue';
    const head=kind==='interaction'?{focus:current?.scene?.ids.get(route?.id)?.o}:{focus:actor,group};
    show(escape(heading),escape(title),escape(copy).replaceAll('\n','<br>'),
      choices.map(([label,...rest])=>[escape(label),...rest]),'',kind,back,head);
  }
  function storage(fixture,name,stock,tokens,take){
    const room=current;
    const storage={
      take,tokens,image:room.fixtureImage(fixture.id),
      lid(open){
        if(room!==current)return;
        const motion=room.container?.(fixture.id,open);
        if(motion){audio.play('door');renderScene16()}
        return motion;
      }
    };
    loot22('fixture:'+fixture.id,name,stock.bag,false,stock,{storage});
  }
  function clock(){return campaign?.watch?.()||'Day '+(Math.floor(state.clockMin/1440)+1)+' · '+formatClock21().time}
  function road(){return route}
  function changeDoor(id,open){
    current.changeDoor(id,open,[{...player,nextCell:route[0]},...current.actors()]);
    window.rebuildZoneGrid(ACTIVE_ZONE_ID);
    window.refreshZoneMarkers();renderScene16();
    audio.play('door');
  }
  function canJoin(t,reserve=false){
    if(!t||t.dead||t.hp<=0||t.hostile||t.ko||t.downed||mapperSession.visit.away[t.id])return false;
    if(allCompanions2274().some(cp=>cp.id===t.id)||state.story?.train?.reserve?.[t.id])return false;
    // Only the two authored brokers are contracted straight into reserve.
    if(reserve)return t.id==='almonds'||t.id==='souvenir';
    return (!state.companion||!window.frontierExit?.charter)&&
      allCompanions2274().filter(cp=>!cp.dead&&!cp.partyException).length<partyLimit2274();
  }
  function join(t,spec,reserve=false){
    if(!canJoin(t,reserve))return warn('No room for another companion. Check your party first.');
    const bag={...t.loot},weapons=structuredClone(t.weapons||{});
    if(t.weapon){
      bag[t.weapon]??=1;
      const w=goods[t.weapon].weapon;
      if(magazineCapacity18(w))weapons[t.weapon]={...(t.attachment?{attachment:true}:{}),rounds:t.rounds||0,ammoType:w.ammo.includes(t.fieldAmmo)?t.fieldAmmo:w.ammo[0]};
    }
    const recruit={
      id:t.id,name:t.name,skin:t.skin,appearance:t.appearance,portrait:t.skin,scale:t.scale,
      defaultSkin:t.skin,weapon:t.weapon,defaultWeapon:t.weapon,customWeapon:null,customArmor:null,armor:null,
      maxHP:t.maxHP,hp:t.hp,ac:t.ac,dt:t.dt,dr:t.dr,skill:t.skill,faction:t.faction,
      bag,weapons,extraLoads:structuredClone(t.extraLoads||{}),playerGiven:{},carryMax:110,caps:t.caps||0,preferredSkills:['smallGuns','unarmed'],
      distance:'medium',tactic:'defensive',waitingZone:null,dead:false,downed:false,x:t.x,y:t.y,dir:t.dir,
      zoneId:ACTIVE_ZONE_ID,movingPose:0,hitT:0,bark:'I’ve got your back!'
    };
    recruit.stats={...spec?.stats,...t.stats};recruit.skills={...spec?.skills,...t.skills};
    for(const key of ['natural','training','partyDoses','effects','crippled','lastDamage','prone','koUntil','stun',
      'grudge','accidents','armor','customArmor','defaultSkin','powerArmorTrained','attackWho','weaponPref','burstPref',
      'runAway','chemPref','distance','tactic'])if(t[key]!=null)recruit[key]=structuredClone(t[key]);
    if(reserve)recruit.partyException=true;
    companionStats2274(recruit);
    if(!reserve){
      if(state.companion)(state.party??=[]).unshift(state.companion);
      state.companion=recruit;
    }
    mapperSession.visit.away[t.id]=true;
    delete state.npcCombat[t.key];
    window.refreshZoneMarkers();syncCompanionMarker2274();
    if(!reserve)update(t.name+' is with you. Click your companion for orders or trade.');
    return recruit;
  }
  function survey(request){
    const map=current.scene.map;
    show('Area survey  /  '+clock(),escape(map.title),'',[
      [gridOn?'Hide hex grid.':'Show hex grid.',()=>{hide();toggleGrid()}],['Close.',hide,'gold']
    ],'<canvas class="auto16" width="836" height="470" aria-label="Explored roads, buildings and crossings"></canvas>'+
      '<p class="sub">Gold · You &nbsp; Green · Passages &nbsp; Chalk · Buildings &nbsp; '+scanControls2274()+'</p>','system');
    mountAutomap2274($('.auto16'),request);
  }
  function guide(){
    tell('Field notes',mapperSession.root.title,
      (mapperSession.openRoad?'F2 opens the freight roads. ':'')+
      'Click the ground to walk. Shift-click or double-click to run. Move the pointer to an edge to scroll. Home finds you.\n'+
      'Click a person to talk or a fixture to use it. Hold the button for more actions. Gold crossings link areas. G shows the grid.\n'+
      'Right-click to cycle movement, command and attack. Space ends a turn. Enter ends combat. S opens Skilldex. I opens inventory.\n'+
      'L opens your log. C shows your character. '+(mapperSession.options.direct?'F6 saves. F7 loads. Esc opens the field menu.':'F5 goes back to the mapper. Preview changes are temporary.'),
      [['Survey this area.',survey],['Close.',hide]],'system');
  }
  function projectMenu(){
    const s=mapperSession;
    const choices=[['Resume.',hide,'gold'],['Field log.',s.journal],['Area survey.',survey]];
    if(s.openRoad)choices.push(['Regional map  ·  F2',()=>{hide();s.openRoad()}]);
    if(s.options.direct)choices.push(['Save and load.',()=>{hide();s.options.menu?.()}]);
    else choices.push(['Return to editor.',exit]);
    choices.push(['Character.',()=>character(projectMenu)],[alwaysRun16?'Always run · On':'Always run · Off',()=>{
      alwaysRun16=localOption2274('alwaysRun',!alwaysRun16);renderStatus16();projectMenu();
    }],[wantSound?'Mute audio.':'Enable audio.',()=>{toggleSound();projectMenu()}],['Controls.',guide]);
    tell(s.root.title+'  /  '+clock(),'Field menu','',choices,'system');
  }
  // A normal homecoming can use the running district engine. Preserve
  // exactly the dispatch table and DOM handlers that installProject takes
  // over. Never attach the next field on top of the previous closures.
  function districtControls(){
    const plate=$('#plate');
    const names=['merchantRepScore2274','tickDistrictClock','applyFieldSkill',
      'applyFieldItem2274','duelSnapshot','dismissCompanion2274','menu',
      'automap16','openPipBoy21','objective'];
    const original=names.map(k=>[k,window[k]]);
    const buttons=['#menu','#grid','#log'].map(id=>{
      const el=$(id);
      return {el,onclick:el.onclick,title:el.getAttribute('title')};
    });
    return ()=>{
      for(const [k,fn] of original)window[k]=fn;
      for(const {el,onclick,title} of buttons){
        el.onclick=onclick;
        if(title===null)el.removeAttribute('title');
        else el.setAttribute('title',title);
      }
      const floor=$('#plate');
      if(floor!==plate)floor.replaceWith(plate);
    };
  }
  window.leaveMapperField=()=>{
    const s=window.mapperSession;
    if(!s?.options.shared||!backToDistrict)throw Error('No district to return to.');
    const old=s.zone;
    s.retire();
    backToDistrict();
    backToDistrict=current=exit=window.mapperSession=null;
    // travelToZone can still inspect the departing zone until v21 finishes.
    return ()=>{
      if(old.plate)URL.revokeObjectURL(old.plate);
      if(SERVANTS_ZONES[old.id]===old)delete SERVANTS_ZONES[old.id];
    };
  };
  function installProject(s){
    if(!s.options.shared){
      const h=s.root.hero||{};
      state.npcCombat={};state.merchants={};
      Object.assign(state,{caps:h.caps??0,bag:{...h.bag},clockMin:s.visit.minute,hp:h.hp??65,maxHP:h.maxHP??90,
        armor:null,hands:[null,null],reserved:[0,0],active:0,rounds:0,history:[],appearance:h.appearance||''});
      if(h.weapon){
        equip(state,h.weapon);
        const w=goods[h.weapon].weapon;
        if(magazineCapacity18(w))weaponState(h.weapon).rounds=Math.min(magazineCapacity18(w),h.rounds||0);
      }
      if(h.armor)wear(state,h.armor);
    }else{
      if(backToDistrict)throw Error('The last region is still active.');
      backToDistrict=districtControls();
      state.merchants??={};
      state.npcCombat??={};
      s.visit.minute=state.clockMin;
      s.visit.walked=state.story.travelSeconds||0;
    }
    merchantRepScore2274=id=>{
      const a=s.map?.actors?.find(a=>id==='stall-'+a.id);
      return (s.visit.standing[a?.faction]||0)+s.opinion(a);
    };
    s.hydrate?.();
    Appearance.apply(state.appearance);
    window.tickDistrictClock=dt=>{
      s.visit.walked+=Math.min(dt,.1);
      if(s.visit.walked>=5){s.visit.walked-=5;s.api.time(1)}
    };
    const use=window.applyFieldSkill;
    window.applyFieldSkill=(skill,id,meta)=>inBattle()?warn('That skill is unavailable in combat.'):
      s.useSkill(skill,id)||use(skill,id,meta);
    const useItemOn=window.applyFieldItem2274;
    window.applyFieldItem2274=(item,id,meta)=>{
      if(inBattle()||!state.bag[item])return warn('That item is unavailable.');
      const tool=goods[item];
      const selected=tool&&{...tool,id:item};
      if((tool?.lockBonus||tool?.elecLockBonus)&&s.useSkill('lockpick',id,selected))return;
      if(item==='crowbar'&&s.useSkill('bash',id,'crowbar'))return;
      if(tool?.repairBonus&&s.useSkill('repair',id,selected))return;
      return useItemOn(item,id,meta);
    };
    const originalSnapshot=duelSnapshot;
    duelSnapshot=()=>{s.settle();s.remember();return originalSnapshot()};
    const dismiss=dismissCompanion2274;
    dismissCompanion2274=member=>{
      const cp=member||state.companion;
      if(!cp||!s.visit.away[cp.id])return dismiss(cp);
      if(!companionsPresentHere2274().includes(cp))return warn('Meet your companion here first.');
      if(cp.hp<=0||cp.downed)return warn('Get your companion back on their feet first.');
      s.settleLoans(cp);
      const home=s.root.maps.find(m=>m.actors?.some(a=>a.id===cp.id));
      const actor=home?.actors.find(a=>a.id===cp.id);
      dismiss(cp);
      if(!actor||cp.dead||allCompanions2274().includes(cp))return;
      delete s.visit.away[cp.id];
      const zone='mapper-'+home.id;
      const z=SERVANTS_ZONES[zone];
      if(z){
        const t=getNpcCombatant(cp.id,zone);
        if(cp.zoneId===zone){t.x=cp.x;t.y=cp.y;t.dir=cp.dir;t.moved=true;}
        syncNpcVisual(t);
      }
      s.visit.dismissed[actor.id]=s.formerCompanion(cp);
      if(z){s.initRoster();window.refreshZoneMarkers()}
    };
    menu=projectMenu;
    $('#menu').onclick=projectMenu;
    $('#grid').onclick=survey;
    automap16=survey;
    openPipBoy21=s.journal;
    $('#log').onclick=s.journal;
    $('#log').title='Field log (L)';
    $('#grid').title='Area survey (G for grid)';
    objective=()=>[s.zone?.title||s.root.title,''];
  }
  // The initial room is known before the loader starts. Get a head start
  // on large resident portraits and motion banks while the base game loads.
  // A failed speculation just leaves the standard blit fallback in place.
  window.primeMapperCast=()=>{
    const first=window.frameElement?.firstRoom;
    if(!first)return;
    const hero=first.hero||{};
    const item=hero.hands?.[hero.active||0]||hero.weapon,skin=goods[hero.armor]?.skin||'Vault';
    if(window.installMapperBanks&&maleMotion.authored(item)&&quality!=='source'){
      const poses=humanFrames[skin],family=maleMotion.family(item);
      const pages=new Set();
      for(const clip of ['Idle','Ready','Walk']){
        for(const dir of poses?.[family+'/'+clip]||[])for(const cell of dir)if(cell)pages.add(cell[0]);
      }
      for(const i of pages){
        const src=humanSheets[i];
        const job=loadImage('Human motion '+i,src,60000);
        firstMotion.set(src,job);
        job.then(im=>combatPages.prime(im,skin==='Vault' ? .45 : .56)).catch(()=>{});
      }
    }
    const residents=[...new Set((first.map.actors||[]).map(t=>t.skin).filter(cityCast.has))];
    if(!residents.length)return;
    const loaded=cityCast.load();
    loaded.then(()=>first.bitmaps.warm(residents.map(skin=>[cityCast.page(skin)]))).catch(()=>{});
    return loaded;
  };
  function warmMotion(){
    const s=window.mapperSession;
    if(!s||!ready)return;
    const skin=playerSkin(),held=maleMotion.held();
    return s.bitmaps.warm([...maleMotion.runningPages(skin,held).map(im=>[im]),
      [Appearance.page(state.appearance)],[!held&&art.cast[skin]]]);
  }
  function castRequests(map){
    const requests=[];
    for(const t of map.actors||[]){
      const skin=t.skin||'Peasant',img=art.cast[skin];
      if(!img)continue;
      const columns=['Peasant','T51b','Enclave'].includes(skin)?9:17;
      const walking=t.shifts?.length||['patrol','wander','investigate'].includes(t.ai);
      requests.push([img,img.naturalWidth/columns*(walking?9:1)]);
    }
    return requests;
  }
  // The adjacent district owns unique residents. Their full sheets can
  // take hundreds of ms to decode during travelToZone's first paint.
  // Reuse the current frame's bounded bitmap store, never a second copy.
  window.prepareDistrictCast=(id,pages)=>{
    const z=SERVANTS_ZONES[id];
    if(!z||!pages||!ready)return;
    if(window.mapperDistrict?.pending)return;
    // Exterior arrivals see the street before the private rooms. Reserve
    // the dog and street residents before optional head and indoor pages.
    const actors=(z.zoneActors||[]).filter(t=>!t.buildingId);
    const jobs=[],frames=new Map();
    const limit=pages.stats().limit;
    const compact=limit<=144*1048576;
    if(z.dogStops){
      const sheet=yardDog.page(),d=state.dog;
      jobs.push([sheet]);
      if(compact){
        const clip=!d?.dead&&['walk','run'].includes(d?.clip)?d.clip:'idle';
        const dir=Number.isInteger(d?.dir)?d.dir:0;
        frames.set(sheet,dogAtlas.frames[clip].flatMap(f=>f[dir]||f[0]));
      }
    }
    for(const t of actors)if(cityCast.has(t.skin)){
      const sheet=cityCast.page(t.skin);
      jobs.push([sheet]);
      if(compact)frames.set(sheet,cityFrames[t.skin].idle.flat(2));
    }
    jobs.push(...castRequests({actors}));
    for(const t of actors)if(t.appearance)jobs.push([Appearance.page(t.appearance)]);
    const seen=new Set();
    let room=limit*.8;
    const list=jobs.filter(([im,w])=>{
      if(!im?.naturalWidth||seen.has(im))return false;
      seen.add(im);
      const size=4*Math.ceil(w||im.naturalWidth)*im.naturalHeight;
      if(size>room)return false;
      room-=size;
      return true;
    });
    const route=window.mapperDistrict={id,pages,pending:true};
    pages.warm(list,()=>route===window.mapperDistrict&&window.frameElement?.isConnected,frames)
      .catch(()=>{}).finally(()=>{route.pending=false});
  };
  window.primeMapperLocals=()=>{
    const first=window.frameElement?.firstRoom;
    if(first)first.bitmaps.warm(castRequests(first.map)).catch(()=>{});
  };
  function warmCast(map,valid,bitmaps=window.mapperSession.bitmaps){
    const requests=castRequests(map);
    const animation=window.mapperBanks?.ensure(state,map.actors);
    for(const t of map.actors||[]){
      const skin=t.skin||'Peasant';
      if(t.appearance)requests.push([Appearance.page(t.appearance)]);
      if(cityCast.has(skin))requests.push([cityCast.page(skin)]);
      else if(skin==='Rat')requests.push([rats.page()]);
      else if(skin==='Radscorpion')requests.push([art.rad]);
    }
    const prepared=Promise.all([bitmaps.warm(requests,valid),animation]);
    // No wait on the transfer. Keep a bounded set of the resident
    // weapons' flash and shadow cells in the same LRU as the bodies.
    prepared.then(()=>{
      if(valid&&!valid())return;
      const pages=new Map(),seen=new Set();
      let room=bitmaps.stats().limit*.34;
      for(const t of map.actors||[]){
        const id=t.skin+'/'+t.weapon;
        if(!t.weapon||seen.has(id))continue;
        seen.add(id);
        for(const [im,...rect] of maleMotion.shotLayers(t.skin,t.weapon)){
          if(!im?.naturalWidth)continue;
          if(!pages.has(im)){
            const size=im.naturalWidth*im.naturalHeight*4;
            if(room<size)continue;
            room-=size;
            pages.set(im,[]);
          }
          pages.get(im).push(rect);
        }
      }
      if(pages.size)return bitmaps.warm([...pages.keys()].map(im=>[im]),valid,pages);
    }).catch(()=>{}); // Live blit is still valid during a transfer or on a small cache.
    return prepared;
  }
  window.mapperLanding=(map,bitmaps,valid)=>warmCast(map,valid,bitmaps);
  // Keep the supplied outdoor loop out of roofed workrooms, including
  // after mute or tab changes. Never repurpose state.room or zone.indoor
  // for sound. Those also control visibility, movement and permissions.
  let windAttached=false;
  function connectWind(){
    if(windAttached)return;
    windAttached=true;
    const outdoor=Ambient21.sync;
    Ambient21.sync=()=>{
      const m=window.SERVANTS_ZONES?.[window.ACTIVE_ZONE_ID]?.mapper;
      if(m?.windShelter)return Ambient21.stop();
      return outdoor();
    };
  }
  window.startMapperPlay = async (zone,blob,back,session) => {
    exit=back;
    const start=performance.now();
    while (!ready) {
      if (performance.now()-start>60000) throw Error('Servants could not finish loading its banks.');
      await new Promise(requestAnimationFrame);
    }
    // A restore may arrive holding a weapon that has never been seen by
    // this frame. The old scene must remain coherent until every required
    // page is loaded. Adopt the restored state only after that boundary.
    if(session&&window.mapperBanks){
      const spec=session.root.hero||{};
      const gear=session.options.shared?state:session.options.restore?.hero||{...spec,hands:[spec.weapon,null]};
      await mapperBanks.ensure(gear,zone.mapper.scene.map.actors,true,true);
    }
    window.mapperSession=session||null;
    connectWind();
    session?.attach({
      useVertical(item,commit){
        const method=item.exit.vertical.method,up=method==='up',down=method==='down';
        const skin=playerSkin(),weapon=maleMotion.held();
        const clips=[];
        if(up){
          for(const key of ['LadderIn','Climb','LadderOut']){
            const bank=humanFrames[skin]?.['body/'+key];
            if(!bank?.length)return warn('No ladder motion for this outfit.');
            bank.forEach((_,i)=>clips.push([key,i,bank.length]));
          }
        }
        const view=toward(item.goal.x-player.x,item.goal.y-player.y);
        player.dir=view<3?1:-1;
        player.row=view<3?view-1:4-view;
        const lead=(up||down)&&weapon?maleMotion.duration(weapon)/1000:0;
        const dwell=up?clips.length*.095:down?9/11:.26;
        const start=player.cell,owner=state,source=ACTIVE_ZONE_ID;
        // Only the drawing offset moves. Neither root nor collision crosses
        // the hardware. A cancelled motion never dispatches a transfer.
        const act={owner,clock:0,dx:0,dy:0,pose:0,offset:1,verticalStep(dt){
          if(owner!==state||source!==ACTIVE_ZONE_ID||start!==player.cell||
             modal.open||player.moving||state.hp<=0||state.ending){
            motion20=null;
            return;
          }
          act.clock+=dt;
          const t=act.clock-lead;
          if(t<0){
            act.pose=maleMotion.equip(weapon,Math.max(0,Math.round(lead/.08)-1-Math.floor(act.clock/.08)));
          }else if(t<dwell){
            if(up){
              const [key,i,count]=clips[Math.floor(t/.095)];
              const u=key==='LadderIn'?i/(count-1):1;
              act.dx=-28*u;
              act.dy=-18*u-armorSize*.46*(key==='LadderIn'?0:key==='Climb'?i/count:1);
              act.pose=maleMotion.frame('body',key,i);
            }else act.pose=down?400+Math.floor(t*11):0;
          }else{
            motion20=null;
            Promise.resolve(commit()).then(()=>{
              if(!lead||owner!==state||!session.api.free()||maleMotion.held()!==weapon)return;
              const draw={owner,clock:0,dx:0,dy:0,offset:0,pose:maleMotion.equip(weapon,0),verticalStep(dt){
                draw.clock+=dt;
                if(draw.clock>=lead)motion20=null;
                else draw.pose=maleMotion.equip(weapon,Math.floor(draw.clock/.08));
              }};
              motion20=draw;
            });
          }
        }};
        motion20=act;
      },
      syncWind:()=>Ambient21.sync(),
      partWays:()=>dismissCompanion2274(),
      hire:id=>join(getNpcCombatant(id,ACTIVE_ZONE_ID),null,true),
      regroup:()=>{
        placeCompanionNearPlayer(state.companion,true)
        window.refreshZoneMarkers()
        syncCompanionMarker2274()
        warmCast(session.zone.mapper.scene.map).catch(e=>warn(e.message))
        renderScene16()
      },
      partyWitness:kind=>window.Travellers?.witness(kind),
      // A casino check room holds the stacks being worn or carried in
      // the hands only. Unload once per model. Leave all quest goods alone.
      checkGear:()=>{
        const worn=state.armor,hold={}
        const take=(id,n)=>{
          if(!n||!id||state.bag[id]<n)return
          state.bag[id]-=n
          hold[id]=(hold[id]||0)+n
        }
        if(worn&&wear(state,null))take(worn,1)
        for(const i of [0,1]){
          const w=state.hands[i],n=amount16(state,i)
          if(!w||!n||goods[w]?.kind==='Quest')continue
          if(magazineCapacity18(goods[w]?.weapon))unload18(w)
          if(unequip(state,i))take(w,n)
        }
        return hold
      },
      reread:()=>{
        const {dt}=protection(state)
        state.dt=dt
        renderStatus16()
      },
      breachReady:()=>{
        const id=handAction(state),w=goods[id]?.weapon
        return w?.skill==='bigGuns'&&!inBattle()&&!armLocked(id)&&weaponState(id).rounds>=(w.burst||1)
      },
      fireBreach:()=>{
        const id=handAction(state),w=goods[id].weapon,bank=weaponSfx2274(id)
        weaponState(id).rounds-=w.burst||1
        audio.play(w.burst&&bank.burst||bank.fire)
        update('The range mounting comes apart.')
      },
      readyRound:()=>{
        const id=handAction(state);
        return !!goods[id]?.weapon?.capacity&&!armLocked(id)&&weaponState(id).rounds>=1&&!inBattle();
      },
      spendRound:()=>{
        const id=handAction(state);
        weaponState(id).rounds--;
        audio.play(weaponSfx2274(id).fire);
        update('A round through the lens. The lane goes black.');
      },
      warmCast,warmMotion,road,clock,door:changeDoor,join,canJoin,map:survey,hide,storage,show:tell,facing:toward,distance:localRange,
      party:()=>openCompanionControl2274(session.journal),battle:inBattle,canRest:()=>!inBattle()&&!hasEngagedHostile(),
      xp:n=>awardXP21(n,'field work'),sound:id=>audio.play(id),item:id=>goods[id]?.name||id,
      hurt:(n,trap=false)=>{
        state.hp=Math.max(1,state.hp-n);audio.play('impact');
        spawnFloat16(player,'−'+n+' HP','damage');update((trap?'The trap goes off! ':'')+state.hp+' HP left.');
      },
      barter:(id,actor,back)=>openBarter21(id,back,{actor}),
      plate:(still,choices)=>{
        // Existing player dialog, a single scene and subtitles. Portable
        // copies have contact stills from their own maps. A rehearsal
        // with no photo archive can always show the current location.
        const local=document.head.dataset.stills==='1'&&/^[a-z0-9-]+$/.test(still.map);
        show('Servants of the Gate',escape(still.title),'',
          choices.map(([label,...args])=>[escape(label),...args]),
          '<img alt="" style="display:block;margin:auto;width:100%;max-height:39vh;object-fit:contain;filter:sepia(.3)"><p>'+escape(still.copy).replaceAll('\\n','<br>')+'</p>','closing06');
        const img=modal.querySelector('.body img');
        let surface=img;
        if(local)img.src='mapper/album/'+still.map+'.jpg';
        else{
          const frame=document.getElementById('plate');
          const w=frame.naturalWidth||frame.width,h=frame.naturalHeight||frame.height;
          const canvas=document.createElement('canvas');
          canvas.width=896;canvas.height=Math.round(896*h/w);
          canvas.style.cssText=img.style.cssText;
          canvas.getContext('2d').drawImage(frame,0,0,canvas.width,canvas.height);
          img.replaceWith(canvas);
          surface=canvas;
        }
        if(!reduced)surface.animate([{opacity:.16},{opacity:1}],{duration:480});
      },
      victim:id=>{
        const t=getNpcCombatant(id);
        if(!t||t.dead)return;
        Object.assign(t,{dead:true,hp:0,hostile:false,fallT:0,attackPose:null,xpGiven:true});
        maleMotion.settle(t,player);
        syncNpcVisual(t);
        session.seenDeaths();
      },
      pen:()=>{
        const row=modal.querySelector('.choices');
        if(!row)return;
        document.getElementById('clockCurtain21')?.getAnimations().forEach(a=>a.cancel());
        audio.silenceScore(true);
        row.inert=true;
        row.style.visibility='hidden';
        // Let the admission land without a response prompt. No second
        // dialogue, sound, automatic selection or change to world time.
        const copy=modal.querySelector('.th-npc');
        const lines=copy.innerText.split(/\\n+/);
        // Ink, then the price. Keep the whole paragraph in Review.
        const linesMs=2160;
        const stroke=i=>{
          if(!modal.open||!row.isConnected)return;
          if(i<lines.length){
            copy.textContent=lines[i];copy.scrollTop=0;
            return setTimeout(()=>stroke(i+1),linesMs);
          }
          row.inert=false;
          row.style.visibility='';
          row.querySelector('button')?.focus({preventScroll:true});
        };
        stroke(0);
      },
      extract:()=>{
        if(!session?.visit.flags['rescue-pending']||modal.open||motion20||player.moving||state.combat?.action)return false;
        if(inBattle())leaveBattle('The sled closes around you.');
        return true;
      },
      time:(n,options)=>{const damage=advanceClock21(n,options);session.visit.minute=state.clockMin;if(state.hp>0){tickChems2274();session.shift?.()}return damage},
      rest:n=>restElapsed2274(n,m=>session.api.time(m,{rest:true})),
      karma:n=>addKarma2274(n),skill:skillVal16,skillRoll:skillRoll16,toolBonus:toolSkillBonus2274,hasPerk:hasPerk2274,stat:k=>effectiveStat2274(k),
      observe:()=>startCombat(false,null,true),
      fight:t=>{t.hostile=true;t.watch=false;session.sides?.alert(t);return startCombat(true,t)},
      enter:enterRegion, note:update, warn, get state(){return state}, get player(){return player},
      live:()=>!!(ready&&player&&state.hp>0&&!state.ending&&!modal.open),
      canSave:()=>stableTurn2274(),
      saveTurn:()=>turnRecord2274(),
      resumeTurn:(c,party)=>resumeTurn2274(c,party),
      free:()=>!!(player&&!player.moving&&!inBattle()&&!motion20&&!modal.open&&!gate18&&!state.ending&&state.hp>0),
      residents:z=>z.zoneActors.map(a=>state.npcCombat?.[npcKey(z.id,a.id)]||a),
      actor:(id,z)=>getNpcCombatant(id,z),
      freeCell:freeGround,present:()=>getZoneHumanCombatants(),partner:companionPresentHere,
      cover:(a,b)=>window.coverAC2274(a,b),
      say:(t,line)=>{if(!window.unseenActor(t))spawnFloat16(t,line,'bark')},
      draw:()=>renderScene16(), sync:syncNpcVisual,
      sampleWalk109:(...args)=>window.restoredCast?.walk109?.move(...args),
      refresh:()=>{window.rebuildZoneGrid(ACTIVE_ZONE_ID);window.refreshZoneMarkers();renderScene16()}
    });
    if(session){
      installProject(session);
      warmMotion();
      warmCast(zone.mapper.scene.map).catch(e=>warn(e.message));
    }
    await enterRegion(zone,blob,true);
  };
  // Local street travel is synchronous. Keep the resident species pinned
  // with the field cast so a return from the road has no empty first frame.
  const districtStock=[];
  window.prepareDistrictStock=async actor=>{
    districtStock.push(actor);
    const banks=await prepareBodies(districtStock);
    banks.landed?.();
    banks.commitRestored?.();
  };
  async function prepareBodies(crew){
    let landed, models, restored;
    if(window.restoredCast||crew.some(t=>['SuperMutant','Ghoul','Deathclaw','Brahmin','RoadLocal'].includes(t.skin))){
      if(!window.restoredCast)window.restoredCast=(await import('./restored.mjs')).restoredCast();
      restored=window.restoredCast.prepare(crew);
    }
    if(window.roadModels||crew.some(t=>t.skin==='Gecko'||t.skin==='Dog'||t.skin==='Rat')){
      if(!window.roadModels)window.roadModels=(await import('./road_models.mjs')).roadPages();
      models=window.roadModels.prepare(crew,true);
    }
    const {originalRoster}=await import('./original_roster.mjs');
    if(window.sheetCast||crew.some(t=>Object.hasOwn(originalRoster,t.skin))){
      if(!window.sheetCast){
        const {originalCast}=await import('./sheets.mjs');
        window.sheetCast=originalCast(originalRoster,{
          action:()=>state.combat.action,time:()=>now,reduced:()=>reduced,height:()=>armorSize,
          rear:t=>roadImpact.rear(t)
        });
      }
      landed=await sheetCast.prepare(crew,true);
    }
    const [commitModels,commitRestored]=await Promise.all([models,restored]);
    return {landed,commitModels,commitRestored};
  }
  // Map records own identity. Preload the weapon on the returning 109
  // before restoreResidents applies the saved deltas to the field actor.
  function incomingBodies(zone,crew){
    const map=zone.mapper.scene.map,visit=window.mapperSession?.visit;
    return crew.map(actor=>{
      if(actor.skin!=='SuperMutant')return actor;
      const saved=visit?.dismissed?.[actor.id]||state.npcCombat?.[npcKey(zone.id,actor.id)]||
        visit?.regions?.[map.id]?.actors?.[actor.id];
      return saved&&Object.hasOwn(saved,'weapon')?{...actor,weapon:saved.weapon}:actor;
    });
  }
  async function enterRegion(zone,blob,initial=false,escape) {
    const old=window.SERVANTS_ZONES?.[window.ACTIVE_ZONE_ID];
    const crew=zone.mapper.scene.map.actors||[];
    const {landed,commitModels,commitRestored}=await prepareBodies(districtStock.concat(incomingBodies(zone,crew)));
    if(!initial)await window.mapperBanks?.ensure(state,crew);
    if(!zone.mapper.ground){
      zone.plate=URL.createObjectURL(blob);
      const warm=new Image();
      warm.src=zone.plate;
      try{await warm.decode()}catch(e){URL.revokeObjectURL(zone.plate);throw e}
    }

    const m=current=zone.mapper;
    m.followCorners=window.mapperSession?.root.edition===5||!!m.scene.map.exits?.some(e=>e.vertical);
    window.mapperSession?.prepareResidents(zone);
    const appearances=new Map(zone.zoneActors.filter(a=>crew.some(t=>t.id===a.id&&(t.when||window.mapperSession?.evacuated))).map(a=>[a.id,a.hiddenWhen]));
    if(m.scene.map.spatial)m.actors=()=>[
      ...Object.values(state.npcCombat||{}).filter(a=>a.zoneId===zone.id&&!appearances.get(a.id)?.()),
      ...(m.reserved?.()||[]),
      ...companionsPresentHere2274().map(cp=>({...cp,nextCell:followSteps.get(cp)?.to}))
    ].filter(Boolean);
    m.use=(id,itemRef)=>{
      if(m.interact?.(id,itemRef))return;
      const e=m.scene.ids.get(itemRef?.subject);
      if(e?.o.door){
        try {
          m.changeDoor(e.o.id,!e.o.door.open,[{...player,nextCell:route[0]},...m.actors()]);
          window.rebuildZoneGrid(zone.id);window.refreshZoneMarkers();
          update(e.o.door.open?'Door open.':'Door closed.');
          renderScene16();
        } catch(err){warn(err.message)}
        return;
      }
      if(itemRef?.kind==='actor')return update(itemRef.examine||itemRef.name);
      const item=zone.zoneProps[id];
      if (!item || (m.closeTo?!m.closeTo(item,player):!item.accessible||player.x!==item.anchor[0]||player.y!==item.anchor[1])) {
        return warn('No clear approach to the lid.');
      }
      if(!e?.o.container)return update(item.examine||item.name);
      // Authored projects own their stock, locks, traps and first-take
      // effects in field.mjs. Never create a second pocket for them.
      if(window.mapperSession||campaign||e.o.trap||e.o.lock||e.o.action||e.o.contents)
        return warn('This fitting needs its project.');
      if(inBattle()||state.story.imprisoned)return warn('You cannot use that now.');
      const owner=state;
      const valid=()=>state===owner&&current===m&&ACTIVE_ZONE_ID===zone.id&&
        !inBattle()&&!state.ending&&!state.story.imprisoned&&!m.hidden?.(item)&&
        (m.closeTo?m.closeTo(item,player):player.x===item.anchor[0]&&player.y===item.anchor[1]);
      function open(){
        if(!valid())return;
        // Save both sides in the same state. Labels, contents and the
        // transient lid position never determine whether a box is new.
        const key=JSON.stringify([zone.id,e.o.id]);
        const boxes=state.workshopStock??={};
        const stock=boxes[key]??={caps:0,bag:{}};
        const pack={exchange:globalThis.planGoods2274,items:goods,loose:loose16,weight:totalWeight21,limit:carryWeight21};
        const move=(selection,deposit)=>{
          storage.error=valid()&&boxes[key]===stock
            ?m.transfer(state,stock,selection,deposit,pack):'You cannot reach that now.';
          return !storage.error;
        };
        const storage={
          image:m.fixtureImage(e.o.id),
          take:q=>move(q,false),deposit:q=>move(q,true),
          lid(up){
            if(current!==m)return;
            const motion=m.container?.(e.o.id,up);
            audio.play(motion?(up?'lockerOpen':'lockerClose'):(up?'lootOpen':'tick'));
            renderScene16();
            return motion;
          }
        };
        loot22(key,item.name,stock.bag,false,stock,{storage});
      }
      if(!m.closeTo)return open();
      return reachFixture2274({...item,reach:e.rect.h<108?'pickup':'use'},open);
    };
    window.SERVANTS_ZONES[zone.id]=zone;
    window.mapperSession?.restoreResidents?.(zone);
    // The district creates DOM hit targets during travelToZone. A road
    // arrival can change a conditional resident before the first paint.
    // Compare with the same predicates the marker builder uses, including
    // evacuation. No grid rebuild or duplicate work on ordinary crossings.
    const visible=()=>zone.zoneActors.filter(a=>!a.hiddenWhen?.()&&(!a.showWhen||a.showWhen())).map(a=>a.id).join(',');
    const arriving=appearances.size?visible():'';
    hide();
    if(escape)escape();
    if (!window.travelToZone(zone.id,zone.start,true)) throw Error('Servants rejected the playtest zone.');
    // A modular intake is still an Act I district. Its plate stays live.
    if(old?.mapper&&old.id?.startsWith('mapper-')&&old!==zone){
      if(old.plate)URL.revokeObjectURL(old.plate);
      if(old.id!==zone.id){
        delete window.SERVANTS_ZONES[old.id];
        for(const a of Object.values(state.npcCombat||{}))if(a.zoneId===old.id)a.cell=null;
      }
    }
    if(initial&&!window.mapperSession?.options.restore&&!campaign)state.history=[];
    window.mapperSession?.arrive(zone);
    if(!initial&&m.partyPad&&companionPresentHere()){
      const cp=state.companion,q=m.partyPad;
      followSteps.delete(cp);
      Object.assign(cp,{x:q.x,y:q.y,cell:q,movingPose:0});
      syncCompanionMarker2274();
    }
    const savedHero=initial&&window.mapperSession?.options.restore?.hero;
    if(savedHero?.fight)resumeTurn2274(savedHero.fight,[savedHero.companion,...(savedHero.party||[])].filter(Boolean));
    landed?.();
    commitModels?.();
    commitRestored?.();
    if(!initial && old?.id!==zone.id)window.Travellers?.witness('arrival');
    if(appearances.size&&visible()!==arriving)window.refreshZoneMarkers();
    await window.mapperBanks?.ensure(state,crew,true);
    if(window.mapperSession)renderDrops21();
    if(initial){
      if(window.mapperSession?.options.restore)update('Resumed in '+zone.title+'.');
      else update(window.mapperSession?zone.title+'. Click the ground to walk.':'Workshop playtest. Click the ground to walk.');
      if(!window.mapperSession?.options.direct)update('F5 returns to the mapper.');
      if(window.mapperSession?.root.hero?.intro&&!mapperSession.options.restore)update(mapperSession.root.hero.intro);
    }
    if(!m.ground)await document.getElementById('plate').decode();
    renderScene16();
  };
})();
