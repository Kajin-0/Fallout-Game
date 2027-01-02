'use strict';
// === Servants of the Gate — Large Scrolling Map, Trimetric Roof Cutaway, Multi-Zone Actor/Prop, Exit Grid & Wall LOS Engine ===
// Authentic Fallout 2 trimetric projection (yaw 30 deg, pitch 25.66 deg, wall axes +14.04 deg / -36.87 deg, hex step 84x32).
// Preserves Build 37 HUD with ZERO HUD additions.

window.installWorldScrollEngine = function installWorldScrollEngine() {
  window.WORLD_W = 1672;
  window.WORLD_H = 941;
  window.ACTIVE_ZONE_ID = 'processingGate';

  const HEX_W = HEX_DX, HEX_H = HEX_DY;
  const roofAlpha = new Map();
  // An order belongs to one exact path array. Cancelling, redirecting,
  // restoring, pursuit and forced motion all replace that array. Standing
  // on a tile, including a saved endpoint, is never an order to leave.
  const crossings = new WeakMap();
  window.cancelCrossing2274 = () => crossings.delete(route);
  function onExitPt(ex, x, y) {
    if (ex.hexes) return ex.hexes.some(([u,v]) => {
      // The same point-up Voronoi hex as Mapper.hexAt and drawExitGrids.
      const dx = Math.abs(x-u)/HEX_W, dy = Math.abs(y-v)/HEX_H;
      return dx <= .5 && dx + 1.5*dy <= 1;
    });
    if (ex.poly?.length >= 3) return ptInPoly(x, y, ex.poly);
    return Math.hypot(x - ex.x, y - ex.y) <= (ex.radius || 58);
  }
  window.exitAtPoint2274 = function exitAtPoint2274(pt) {
    if (!pt || !Number.isFinite(pt.x) || !Number.isFinite(pt.y)) return null;
    const exits = currentZone()?.exits;
    return exits?.find(ex => onExitPt(ex,pt.x,pt.y)) ||
      exits?.find(ex => ex.margin?.hit?.(pt)) || null;
  };
  window.isPointOnExit2274 = pt => !!window.exitAtPoint2274(pt);
  window.nearestExitCell2274 = function nearestExitCell2274(ex, pt) {
    if (!ex || !currentZone()?.exits?.includes(ex)) return null;
    const start = player.moving && route.length ? route[0] : player.cell;
    const cost = typeof moveStepCost2274 === 'function' ? moveStepCost2274() : (state.crippled==='leg' ? 4 : 1);
    const steps = inBattle() ? Math.floor((state.combat.ap+(state.combat.freeMoveAP||0))/cost) : Infinity;
    const distance = c => (c.x-pt.x)**2+2.4*(c.y-pt.y)**2;
    const candidates = (ex.tiles || activeGrid().filter(c=>onExitPt(ex,c.x,c.y))).slice();
    if (!pt) pt=ex;
    candidates.sort((a,b)=>distance(a)-distance(b));
    let partial;
    for (const c of candidates) {
      if (c===start) return c;
      if (!freeGround(c,null)) continue;
      const path=accessiblePath(start,c);
      if (!path.length) continue;
      if (!distance(c) || path.length<=steps) return c;
      partial??=c;
    }
    return partial;
  };
  function leaveGridCombat() {
    if (!inBattle()) return;
    for (const h of getLivingHostiles()) if (h.isNpc) h.watch=true;
    leaveBattle('Escaped via exit grid.');
  }
  window.armCrossing2274 = (path,ex,cell) => {
    if (!ex || !cell || !onExitPt(ex,cell.x,cell.y)) return;
    // Only an explicit order to this crossing can leave. The walk may be
    // AP-limited, or its first paid contact may precede the selected hex.
    const first=path.length ? path.find(p=>onExitPt(ex,p.x,p.y)) : cell;
    if (!first) return;
    if (path.length) path.length=path.indexOf(first)+1;
    crossings.set(path,{ex,cell:first,zone:currentZone(),combat:inBattle()});
  };
  window.finishCrossing2274 = path => {
    const order = crossings.get(path);
    if (!order) return false;
    crossings.delete(path);
    const {cell,zone,combat}=order;
    let {ex}=order;
    // Opening a public leaf rebuilds the Courtyard graph during a walk.
    // Rebind only that same live district order, at its exact first tile.
    // Never substitute another route, a world exit or a nearby entrance.
    if (!zone.exits.includes(ex)) {
      if (!zone.five || ex.kind!=='town' || !ex.id || !ex.to || ex.link) return false;
      ex=zone.exits.find(e=>e.id===ex.id && e.kind===ex.kind && e.to===ex.to &&
        e.side===ex.side && !e.link && e.tiles?.some(c=>c.x===cell.x && c.y===cell.y));
      if (!ex) return false;
    }
    if (path!==route || path.length || player.cell!==cell || currentZone()!==zone ||
        !onExitPt(ex,cell.x,cell.y) || combat!==inBattle() ||
        !canManage() || modal.open || state.story?.imprisoned || state.combat.queue ||
        state.combat.pendingLoot || window.mapperSession?.busy) return false;
    window.clearHexCursor2274?.();
    if (ex.link) {
      if (combat && !ex.side) { warn('Finish combat first.'); return false; }
      return zone.mapper.crossBorder(ex.link,leaveGridCombat);
    }
    if (ex.kind==='world') {
      if (window.frontierExit?.border) return window.frontierExit.border(ex,leaveGridCombat);
      if (!combat) window.checkZoneExitAccess(ex);
      else warn('Finish combat before checking the road.');
      return false;
    }
    if (!ex.to || !window.SERVANTS_ZONES[ex.to]) return false;
    return window.travelToZone(ex.to,ex.spawn,false,undefined,ex);
  };
  let pendingZoneAction = null;
  const zoneMarkers = [];
  // Rebuilt entries spread actor data. Caching a DOM entry on the actor
  // itself would copy the previous entry into its successor on each visit.
  const actorMarkers = new Map();
  const scenePieces = [];
  const sceneImages = new Map();
  function stageScenery([src,x,y,width,height,depth]) {
    let image = sceneImages.get(src);
    if (!image) {
      image = new Image();
      image.src = src;
      sceneImages.set(src,image);
    }
    scenePieces.push({y:depth,draw:()=>{
      if (image.naturalWidth) ctx.drawImage(image,x,y,width,height);
    }});
  }
  function sizeZoneActor(btn,item) {
    const actor = state?.npcCombat?.[npcKey(window.ACTIVE_ZONE_ID,item.id)];
    if (actor?.dead && cityCast.has(actor.skin)) return cityCast.corpseBox(btn,actor);
    if (!actor?.isDog&&window.sheetCast?.uses(actor)) return sheetCast.marker(btn,actor);
    if (actor?.isDog) return yardDog.marker(btn,actor);
    if (actor?.isWild) return roadFauna.marker(btn,actor);
    if (actor?.isRat) return rats.marker(btn,actor);
    if (item.skin === 'Radscorpion') {
      btn.style.width = '116px';
      btn.style.height = '86px';
      btn.style.marginLeft = '-58px';
      btn.style.marginTop = '-78px';
      return;
    }
    // Keep a fixed interaction height where a cast change would alter a saved target.
    const base = armorSize * (item.scale || 0.90);
    const h = item.fixedTargetHeight ? base : castHeight(item.skin, base);
    const top = Math.max(140, h);
    btn.style.width = '82px';
    btn.style.height = (top + 12) + 'px';
    btn.style.marginLeft = '-41px';
    btn.style.marginTop = -top + 'px';
  }
  window.resizeZoneActors = () => {
    for (const item of zoneMarkers) if (item.id==='yardDog') yardDog.marker(item.el); else if (item.kind === 'actor') sizeZoneActor(item.el,item);
  };

  // Everything is on the floor plane. A sprite's chest offset has no bearing
  // on which side of a wall it stands. A grazing corner is solid both ways.
  function contact(ax, ay, bx, by, cx, cy, dx, dy) {
    const rx=bx-ax, ry=by-ay, sx=dx-cx, sy=dy-cy, ux=cx-ax, uy=cy-ay;
    const den=rx*sy-ry*sx, eps=1e-8;
    if (Math.abs(den)>eps) {
      const t=(ux*sy-uy*sx)/den, u=(ux*ry-uy*rx)/den;
      return t>=-eps && t<=1+eps && u>=-eps && u<=1+eps ? limit(t,0,1) : Infinity;
    }
    const len=rx*rx+ry*ry;
    if (!len || Math.abs(ux*ry-uy*rx)>eps) return Infinity;
    const a=(ux*rx+uy*ry)/len, b=a+(sx*rx+sy*ry)/len;
    return Math.max(a,b)>=0 && Math.min(a,b)<=1 ? Math.max(0,Math.min(a,b)) : Infinity;
  }
  const segCross=(...args)=>Number.isFinite(contact(...args));

  function ptInPoly(x, y, poly) {
    let hit = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [ax, ay] = poly[i], [bx, by] = poly[j];
      if ((ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) hit = !hit;
    }
    return hit;
  }

  function currentZone() {
    return window.SERVANTS_ZONES?.[window.ACTIVE_ZONE_ID] || window.SERVANTS_ZONES?.processingGate;
  }

  function isCustomZone() {
    return window.ACTIVE_ZONE_ID !== 'processingGate' && window.ACTIVE_ZONE_ID !== 'processingAnnex';
  }

  // Only project maps declare independent masks. Preserve the existing
  // district segment semantics for every legacy call.
  window.traceChannel=(a,b,channel,ignore)=>{
    const m=currentZone()?.mapper;
    if(m?.scene.map.spatial)return m.trace(a,b,channel,ignore);
    return channel==='sound'||channel==='cover'?null:window.traceWall(a,b);
  };
  window.coverAC2274=(a,b)=>a&&b?Math.round(60*(window.traceChannel(a,b,'cover')?.opacity||0)):0;
  window.traceWall = function traceWall(a,b,z=currentZone()) {
    if(z?.mapper?.scene.map.spatial)return z.mapper.trace(a,b,'shot');
    let nearest=null;
    function test(x,y,u,v,name) {
      const t=contact(a.x,a.y,b.x,b.y,x,y,u,v);
      if (t<(nearest?.t??Infinity)) nearest={t,x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,name};
    }
    for (const w of z?.walls||[]) test(w.x1,w.y1,w.x2,w.y2,w.name||'Wall');
    for (const i of z?.solidPolys||[]) {
      const poly=z.blockedPolys[i];
      for (let j=0;j<poly.length;j++) test(...poly[j],...poly[(j+1)%poly.length],'Solid cover');
    }
    return nearest;
  };
  window.isLosBlocked=(x,y,u,v)=>window.traceWall({x,y},{x:u,y:v})?.name||false;

  // Resize world container & canvas dynamically for any map dimensions (1672x941, 2600x1480, etc.)
  window.setWorldSize = function setWorldSize(w, h) {
    window.WORLD_W = w || 1672;
    window.WORLD_H = h || 941;
    world.style.width = window.WORLD_W + 'px';
    world.style.height = window.WORLD_H + 'px';
    const area = window.mapperViewport?.size(currentZone());
    if (!area && (canvas.width !== window.WORLD_W || canvas.height !== window.WORLD_H)) {
      canvas.width = window.WORLD_W;
      canvas.height = window.WORLD_H;
    }
    const plate = $('#plate');
    if (plate) {
      plate.style.width = window.WORLD_W + 'px';
      plate.style.height = window.WORLD_H + 'px';
    }
    lastWidth = 0; lastHeight = 0;
  };

  fit = function () {
    fitWorldCamera(currentZone()?.mapper?.limitView);
    for (const t of Object.values(targets)) if (t.marker) {
      const m = t.marker.style;
      m.left = t.x + 'px'; m.top = t.y + 'px';
    }
    for (const zm of zoneMarkers) {
      if(zm.id==='yardDog'){yardDog.marker(zm.el);continue;}
      const actor = zm.kind === 'actor' && state?.npcCombat?.[npcKey(zm.zoneId,zm.id)];
      if (actor) { zm.x = actor.x; zm.y = actor.y; }
      zm.el.style.left = zm.x + 'px';
      zm.el.style.top = zm.y + 'px';
    }
    positionFoe();
  };

  panBy26 = function (dx, dy) {
    const x = offsetX, y = offsetY;
    const W = window.WORLD_W || 1672, H = window.WORLD_H || 941;
    if (field.clientWidth + 0.1 >= W * sceneScale) dx = 0;
    if (field.clientHeight + 0.1 >= H * sceneScale) dy = 0;
    if (!dx && !dy) { window.syncPanBlocked2274?.(); return; }
    pan -= dx; cameraY22 += dy / sceneScale; fit();
    window.syncPanBlocked2274?.();
    if (x === offsetX && y === offsetY) return;
    clearSight(); hint(''); previewAP16(0);
  };

  // Interactive zone marker builder for custom zones (outerCourtyard, maintenanceTunnels, etc.)
  function clearZoneMarkers() {
    window._hoverZoneBadge = '';
    actorMarkers.clear();
    while (zoneMarkers.length) {
      const zm = zoneMarkers.pop();
      zm.el.onpointercancel?.(); // cancel any outstanding long press
      zm.el.remove();
    }
    pendingZoneAction = null;
  }

  // Arrival clears moving before the last planted-foot poses are drawn.
  // Keep a conversation attached to this exact route through that contact.
  function finishingStride() {
    if (player.moving || maleMotion.runPose()) return true;
    const id = maleMotion.held();
    return id && maleMotion.authored(id) && maleMotion.restPose(id).includes('/Stop');
  }
  function faceAndUse(item) {
    const ct = item.kind === 'actor' && typeof getNpcCombatant === 'function' ? getNpcCombatant(item.id, item.zoneId) : null;
    const tx = ct ? ct.x : item.x, ty = ct ? ct.y : item.y;
    const view = toward(tx - player.x, ty - player.y);
    player.dir = view < 3 ? 1 : -1;
    player.row = view < 3 ? view - 1 : 4 - view;
    if (ct && !ct.dead && !ct.hostile && !ct.isDog && !ct.isRat && !ct.isWild) {
      ct.dir = toward(player.x - ct.x, player.y - ct.y);
      if (typeof syncNpcVisual === 'function') syncNpcVisual(ct);
    }
    const m=currentZone()?.mapper;
    // Only the desk, cellmate and emitter are available through Cell B.
    // The old custody script checks identity even when a guard is dead.
    if(m?.district==='vcDowntown'&&state.story?.imprisoned)return m.use(item.id,item);
    if(m?.closeTo && item.goal && !m.closeTo(item,player))return warn('Move close to the clear side first.');
    if(m?.closeTo && ct && !m.atCounter?.(ct,player) && (localRange(player,ct)>1.7||window.traceChannel(player,ct,'interact')))return warn('They moved out of reach.');
    if (ct && !ct.isDog && !ct.isRat && !ct.isWild) {
      // The dialogue layer suspends the next scene draw. Present the
      // stationary facing now, including a talk from an adjacent cell.
      renderScene16();
    }
    if(tryFieldSkill(item.id, item))return;
    if(item.id==='yardDog')return yardDog.interact();
    if (window.actorTakes?.reach?.(m,item))return;
    if (m) return m.use(item.id,item);
    window.runZoneAction(item.zoneId, item.id, item);
  }

  function triggerZoneInteraction(item, event) {
    if (!ready || modal.open || gate18 || motion20 || !player || state.hp <= 0 || state.ending) return;
    window.cancelCrossing2274();
    if(selectedSkill()||window.selectedFieldItem2274?.()){
      if(item.kind==='actor'&&window.unseenActor(item))return;
      return tryFieldSkill(item.id,item);
    }
    if (item.look) return lookAtSurface(item);
    if (item.border) {
      if (yardMode16 !== 'move') return;
      const dest=window.nearestExitCell2274(item.border,item);
      if (!dest) return warn('No clear route to that crossing.');
      player.running=wantsRun16(event.detail>1, !!event.shiftKey);
      return navigate(dest,'',item.border);
    }
    // The desk and emitter can be reached through the Cell B barrier.
    if (state.story?.imprisoned) return faceAndUse(item);
    if (item.kind === 'actor') {
      if(window.unseenActor(item))return;
      const ct = typeof getNpcCombatant === 'function' ? getNpcCombatant(item.id, item.zoneId) : null;
      const atkCursor = yardMode16 === 'attack' || field.classList.contains('attack-mode');
      if(ct?.isWild){
        if(ct.dead)return update(ct.name+' lies still.');
        if(!atkCursor)return examineTarget16('zactor:'+item.id);
        return attackTarget(false,ct);
      }
      if(ct?.isRat){
        if(tryFieldSkill(ct.id))return;
        if(ct.dead||!atkCursor)return rats.examine(ct);
        return attackTarget(false,ct);
      }
      if(ct?.roadDog&&ct.dead)return update(ct.name+' lies still.');
      if(ct?.isDog&&!ct.roadDog){
        if(ct.dead)return yardDog.examine();
        if(!atkCursor&&!inBattle()){
          if(isInMeleeReach(ct))return yardDog.interact();
          const steps=meleePathToTarget(ct);
          if(!steps?.length)return warn('The dog is out of reach.');
          yardDog.stay(Math.min(10,steps.length*.7+1));
          const dest=steps.at(-1);
          navigate(dest);
          if(player.moving)pendingZoneAction={item,dest,path:route};
          return;
        }
      }
      if (ct?.dead) {
        if(currentZone()?.mapper?.hidden&&dist(player.x-ct.x,player.y-ct.y)<=148&&window.traceChannel(player,ct,'interact'))return warn('No clear reach.');
        const dest = nearest(ct.x, ct.y);
        if (inBattle()) return window.queueCombatLoot2274?.(dest, () => openNpcCorpseLoot(ct), 152, true);
        if (dist(player.x - ct.x, player.y - ct.y) <= 148) return openNpcCorpseLoot(ct);
        if (!dest) return;
        player.running = wantsRun16(event.detail > 1, !!event.shiftKey);
        return navigate(dest, 'npcloot:' + ct.key);
      }
      if (atkCursor && ct) return attackTarget(false, ct);
      if (ct?.hostile || inBattle()) {
        return examineTarget16('zactor:' + item.id);
      }
    } else if (yardMode16 === 'attack') {
      const m = currentZone()?.mapper;
      const obj = m?.scene?.ids?.get?.(item.id)?.o;
      if (obj?.door && obj.lock?.level && !obj.door.open) return m.field?.useSkill?.('bash', item.id);
      return warn('Choose a living target to attack.');
    } else if (inBattle()) {
      if (window.COMBAT_LOOT_PROPS_2274?.has(item.id)) {
        const dest = nearest(...(item.anchor || [item.x, item.y + 36]));
        const opensLoot22 = item.id === 'correctionsArmory' && !!state.story?.correctionsArmoryOpen;
        return window.queueCombatLoot2274?.(dest, () => faceAndUse(item), 160, opensLoot22);
      }
      const m = currentZone()?.mapper;
      const obj = m?.scene?.ids?.get?.(item.id)?.o;
      if (obj?.door && !obj.door.locked && !(obj.lock?.level > 0 && !obj.door.open)) {
        const dest = m?.approach && item.goal ? m.approach(item, player.cell) : nearest(...(item.anchor || [item.x, item.y + 36]));
        if (dest) return window.queueCombatLoot2274?.(dest, () => faceAndUse(item), 160, false);
      }
      return warn('Finish combat first.');
    }
    if (item.kind === 'actor') {
      if (typeof window.holdNpcPatrol2274 === 'function') window.holdNpcPatrol2274(item.id, 10);
    }
    const moved = item.kind === 'actor' && state.npcCombat?.[npcKey(item.zoneId, item.id)];
    const origin = route[0] || player.cell;
    const m=currentZone()?.mapper;
    if(item.kind==='actor')m?.hold?.(item.id);
    const dest = m?.talk && moved ? m.talk(moved,origin)
      : m?.approach && item.goal ? m.approach(item,origin)
      : item.kind === 'actor' && typeof window.bestTalkCell2274 === 'function'
      ? window.bestTalkCell2274(moved?.moved ? { x: moved.x, y: moved.y } : { x: item.x, y: item.y }, moved?.moved ? null : item.anchor, origin)
      : (moved?.moved ? nearest(moved.x, moved.y + 36) : nearest(...(item.anchor || [item.x, item.y + 36])));
    if (!dest) return warn('No path to that spot.');
    if (dest === player.cell && !(moved && player.moving && route.length)) {
      route = []; player.moving = false; player.running = false; pendingZoneAction = null;
      if (moved && finishingStride()) {
        pendingZoneAction = { item, dest, path: route };
        return;
      }
      return faceAndUse(item);
    }
    if (origin !== dest && !accessiblePath(origin, dest).length) return warn('No path to that spot.');
    pendingZoneAction = null;
    player.running = wantsRun16(event.detail > 1, !!event.shiftKey);
    navigate(dest);
    if (!player.moving && player.cell === dest) return faceAndUse(item);
    if (player.moving) pendingZoneAction = { item, dest, path: route };
    audio.play('tick');
  }
  window.triggerZoneActorClick = function triggerZoneActorClick(id) {
    const zm = actorMarkers.get(id);
    if (zm) triggerZoneInteraction(zm, { shiftKey: false, detail: 1 });
  };
  window.triggerZonePropClick = function triggerZonePropClick(id) {
    const zm = zoneMarkers.find(m => m.kind !== 'actor' && m.id === id);
    if (zm) triggerZoneInteraction(zm, { shiftKey: false, detail: 1 });
  };

  function rebuildZoneMarkers(z) {
    clearZoneMarkers();
    scenePieces.length = 0;
    if (!z) return;
    const host = $('#markers');
    if (!host) return;
    const addEntry = (id, item, kind) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mark';
      // Give custom-zone NPCs and props generous, reliable click hitboxes.
      if(item.detail)btn.dataset.districtLook=item.detail;
      else btn.style.pointerEvents = 'auto';
      const ct = kind === 'actor' && typeof getNpcCombatant === 'function' ? getNpcCombatant(id, z.id) : null;
      const ax = ct ? ct.x : item.x, ay = ct ? ct.y : item.y;
      if (kind === 'actor') {
        if(z.mapper?.hidden)btn.style.zIndex='2';
        btn.dataset.zoneActor = '1';
        sizeZoneActor(btn, item);
      } else {
        const [w,h] = item.hit || [92,92];
        Object.assign(btn.style, {width:w+'px',height:h+'px',marginLeft:-w/2+'px',marginTop:-h/2+'px'});
        if (item.frontFace && z.mapper?.hidden) btn.style.zIndex='3';
        if (item.border) btn.style.clipPath='polygon(50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%)';
        item.scenery?.forEach(stageScenery);
      }
      // Look-only coordinates have no entry in zoneProps. Keep them out
      // of the action and loot registry, including in the original yard.
      if(!item.detail)btn.dataset.zoneProp = id;
      if(kind !== 'actor' && z.mapper?.scene?.ids?.get?.(id)?.o?.door) btn.dataset.zoneDoor = '1';
      btn.setAttribute('aria-label', item.label || item.name);
      btn.style.left = ax + 'px';
      btn.style.top = ay + 'px';
      const entry = { ...item, x: ax, y: ay, id, kind, zoneId: z.id, el: btn };
      let holdTimer = null, didHold = false, holdOrigin = null;
      btn.onpointerdown = e => {
        if (e.button !== 0) return;
        const armedSkill = !!(selectedSkill() || window.selectedFieldItem2274?.());
        // Strict Fallout 2: in Move Hex mode (without armed skill/item), clicks pass straight through to walk!
        if (yardMode16 === 'move' && !armedSkill && !item.border) return;
        e.stopPropagation();
        didHold = false;
        holdOrigin = { x: e.clientX, y: e.clientY };
        clearTimeout(holdTimer);
        if (yardMode16 !== 'command' || armedSkill || item.border) return;
        const holdTargetId = kind === 'actor' ? 'zactor:' + id : 'zprop:' + id;
        holdTimer = setTimeout(() => {
          didHold = true;
          if (typeof openYardMenu16 === 'function') {
            openYardMenu16(holdTargetId, e.clientX, e.clientY, kind === 'actor' ? null : entry, true);
            window.armHoldMenuRelease2274?.(e.clientX, e.clientY, holdTargetId);
          } else {
            audio.play('tick');
            update(item.examine || ('You see ' + item.name + '.'));
          }
        }, 240);
      };
      btn.onpointermove = e => {
        if (holdOrigin && !didHold && Math.hypot(e.clientX - holdOrigin.x, e.clientY - holdOrigin.y) > 14) {
          clearTimeout(holdTimer);
          holdOrigin = null;
        }
      };
      btn.onpointerup = btn.onpointerleave = btn.onpointercancel = () => {
        clearTimeout(holdTimer);
        holdOrigin = null;
      };
      btn.onclick = e => {
        const armedSkill = !!(selectedSkill() || window.selectedFieldItem2274?.());
        if (yardMode16 === 'move' && !armedSkill && !item.border) return;
        e.stopPropagation();
        clearTimeout(holdTimer);
        btn.blur();
        if (didHold) { didHold = false; return; }
        triggerZoneInteraction(entry, e);
      };
      btn.onmouseenter = () => {
        const cur = kind === 'actor' && typeof getNpcCombatant === 'function' ? getNpcCombatant(id, z.id) : null;
        if (kind === 'actor') {
          tracked = 'zactor:' + id;
          if (!inBattle() && !cur?.dead && !cur?.hostile) window.holdNpcPatrol2274?.(id, 2.2);
        }
        const atkCursor = yardMode16 === 'attack' || field.classList.contains('attack-mode');
        window._hoverZoneBadge = yardMode16 !== 'command' ? ''
          : item.look ? 'LOOK'
          : kind !== 'actor' ? 'USE'
          : (cur?.isRat || cur?.isWild || cur?.hostile || item.skin === 'Radscorpion' || inBattle()) ? (cur?.dead ? 'LOOT' : 'LOOK')
          : cur?.isDog ? 'LOOK'
          : cur?.dead ? 'LOOT'
          : 'TALK';
        if (!modal.open) {
          const line = $('#hint');
          const txt = (kind === 'actor' && cur && (cur.dead || cur.hostile || atkCursor))
            ? targetStatus(cur)
            : (item.label || item.name);
          if (line) { line.textContent = txt; line.hidden = false; }
          const old = $('#oldline');
          if (old) old.hidden = true;
        }
      };
      btn.onmouseleave = () => {
        if (kind === 'actor' && tracked === 'zactor:' + id) tracked = '';
        window._hoverZoneBadge = '';
        const line = $('#hint');
        if (line) {
          line.textContent = ''; line.hidden = true;
          const old = $('#oldline');
          if (old) old.hidden = false;
        }
      };
      if (item.buildingId) btn.hidden = true;
      if (item.look) host.prepend(btn); else host.appendChild(btn);
      zoneMarkers.push(entry);
      if (kind === 'actor') actorMarkers.set(id, entry);
    };
    // Behind the existing action surfaces and the actors, including in the
    // original yard. The movement cursor passes straight through scenery.
    for(const item of window.DistrictDetails?.places.get(z.id)||[])addEntry(item.id,item,'prop');
    if(!isCustomZone()){
      // The opening cast still uses its own interaction router. Only
      // Mapper doors in the receiving office need district markers.
      if(z.id==='processingGate'&&z.mapper){
        for(const [id,item] of Object.entries(z.zoneProps||{})){
          if(z.mapper.scene.ids.get(item.subject)?.o.door)addEntry(id,item,'prop');
        }
      }
      return;
    }
    if(z.dogStops && state.dog){
      addEntry('yardDog',state.dog,'actor');
      yardDog.marker(zoneMarkers.at(-1).el);
    }
    if (z.zoneActors) {
      for (const a of z.zoneActors) {
        if (a.hiddenWhen && a.hiddenWhen()) continue;
        if (a.showWhen && !a.showWhen()) continue;
        addEntry(a.id, a, 'actor');
      }
    }
    if (z.zoneProps) {
      for (const [pid, p] of Object.entries(z.zoneProps)) {
        if (p.hiddenWhen && p.hiddenWhen()) continue;
        if (p.showWhen && !p.showWhen()) continue;
        addEntry(pid, p, 'prop');
      }
    }
    if (typeof syncCompanionMarker2274 === 'function') syncCompanionMarker2274();
  }

  // Smooth camera follow on large scrolling maps + Ambient Crowd Patrols + Downtown Weapon Rules + Exit Grid trigger
  let dtWeaponTimer = 0;
  function tickAmbientCrowds2274(dt) {
    if (!ready || !dt || inBattle() || modal.open || !player) return;
    const z = currentZone();
    if (!z) return;
    const zId = z.id;
    let nearGuard = null;
    z.turnout?.advance(z.id,dt);
    if (state.story.tomaRecovery?.phase==='waiting') z.mapper?.workday?.beginRescue();
    for (const a of (isCustomZone() && z.zoneActors ? z.zoneActors : [])) {
      if (a.hiddenWhen && a.hiddenWhen()) continue;
      if (a.showWhen && !a.showWhen()) continue;
      const ct = typeof getNpcCombatant === 'function' ? getNpcCombatant(a.id, zId) : null;
      if (ct?.dead || ct?.hostile) { a._movingPose = 0; if (ct && !ct.moved) ct.movingPose = 0; continue; }
      if (a.pen!=null && ct && z.mapper?.graze) {
        const dir=ct.dir, moving=ct.movingPose;
        z.mapper.graze(a,ct,dt,tracked==='zactor:'+a.id||now<(a._holdUntil||0));
        if (moving||ct.movingPose||ct.dir!==dir) {
          const entry=actorMarkers.get(a.id);
          if(entry){entry.x=a.x;entry.y=a.y;entry.dir=a.dir;}
          syncNpcVisual(ct);
        }
        continue;
      }
      if (ct && a.watchDir != null && !ct.moved && !ct.prone && !ct.downed && !ct.ko &&
          ct.dir !== a.watchDir && pendingZoneAction?.item?.id !== a.id) {
        ct.dir = a.dir = a.watchDir;
        syncNpcVisual(ct);
      }
      const shift = ct && z.mapper?.workday?.has(a.id) && z.mapper.workday;
      if ((a.duty || shift) && (ct?.moved || ct?.prone || ct?.downed || ct?.ko)) {
        a._movingPose = 0;
        a._foot = null;
      } else if (a.patrol?.length >= 2 || a.duty || shift) {
        if (a._patrolIdx == null) { a._patrolIdx = 1; a._pauseT = 1.2 + Math.random() * 2.5; }
        const recovering = a.id==='tomaStacks' && state.story.tomaRecovery;
        const hoveredOrTalking = !recovering && (tracked === 'zactor:' + a.id || pendingZoneAction?.item?.id === a.id || now < (a._holdUntil || 0));
        const usesEightPose = (typeof cityCast === 'object' && cityCast.has(a.skin)) || (ct && maleMotion.equipped(ct));
        if (shift) a._pauseT = 0;
        if (hoveredOrTalking) {
          if (shift) shift.tick(a,ct,dt,true);
          a._movingPose = 0;
          if (ct && !ct.moved) ct.movingPose = 0;
          if (pendingZoneAction?.item?.id === a.id || Math.hypot(a.x - player.x, a.y - player.y) < 140) {
            a.dir = toward(player.x - a.x, player.y - a.y);
            if (ct && !ct.moved) ct.dir = a.dir;
          }
        } else if (a._pauseT > 0) {
          a._pauseT -= dt;
          a._movingPose = 0;
          if (ct && !ct.moved) ct.movingPose = 0;
        } else {
          // Resolve a single clear step on the live door graph. A held
          // post still participates in the ordinary guard checks below.
          const to = shift ? shift.tick(a,ct,dt,false,{x:player.x,y:player.y,nextCell:route[0]},window.isPointOnExit2274) :
            a.duty ? (a._foot ??= z.mapper.workStep(a)) : a.patrol[a._patrolIdx];
          const [tx, ty] = to || [a.x,a.y];
          const dx = tx - a.x, dy = ty - a.y, d = Math.hypot(dx, dy);
          if (d < 8) {
            a.x = tx; a.y = ty;
            if (!(a.duty || shift) || !to) {
              a._movingPose = 0;
              if (ct && !ct.moved) ct.movingPose = 0;
            }
            if (shift) {
              if (to) {
                delete ct.workOrder.next;
                if (recovering?.phase==='bed') recovering.phase='walking';
              }
              a._pauseT = ct.workOrder.left;
            } else if (a.duty) {
              a._foot = null;
              if (!to && !(a._pauseT > 0)) a._pauseT = 1;
            } else {
              a._patrolIdx = (a._patrolIdx + 1) % a.patrol.length;
              a._pauseT = 2.6 + Math.random() * 3.4;
            }
          } else {
            const spd = a.ambientRole === 'guard' ? 62 : 50;
            const step = Math.min(d, spd * dt);
            a.x += (dx / d) * step;
            a.y += (dy / d) * step;
            a.dir = toward(dx, dy);
            const frames = usesEightPose || a.skin === 'T51b' || a.skin === 'Enclave' || a.skin === 'Peasant' ? 8 : 16;
            const stridePx = 74 * (a.scale || 0.90);
            a._walkPhase = ((a._walkPhase || 0) + (step / stridePx) * frames) % frames;
            a._movingPose = 1 + Math.floor(a._walkPhase);
          }
          if (ct && !ct.moved) {
            ct.x = a.x; ct.y = a.y; ct.dir = a.dir;
            if (usesEightPose) ct.movingPose = a._movingPose || 0;
          }
          const zm = actorMarkers.get(a.id);
          if (zm) {
            const rx = Math.round(a.x), ry = Math.round(a.y);
            zm.x = a.x; zm.y = a.y;
            zm.anchor = [rx, ry + 38];
            if (zm._lx !== rx) { zm._lx = rx; zm.el.style.left = rx + 'px'; }
            if (zm._ly !== ry) { zm._ly = ry; zm.el.style.top = ry + 'px'; }
          }
        }
      }
      const playerIndoors = !!z.buildings?.some(b => ptInPoly(player.x, player.y, b.interiorPoly));
      const isGuardZone = zId === 'vcDowntown' || zId === 'vcCouncil' || zId === 'vcCouncilChamber' ||
        zId === 'vcVault8Interior' || zId === 'outerCourtyard';
      if (isGuardZone &&
          (a.ambientRole === 'guard' || a.id === 'keeper' || a.id === 'vault8Guard' || a.id === 'councilGuard' ||
           a.id === 'innerGateGuard' || a.id === 'chamberGuard')) {
        if ((!playerIndoors || !!a.buildingId) &&
            Math.hypot(a.x - player.x, a.y - player.y) < 260 &&
            !(typeof window.isLosBlocked === 'function' && window.isLosBlocked(a.x, a.y - 40, player.x, player.y - 40))) {
          nearGuard = a;
        }
      }
    }
    // Also check Gate Guard Vance in Processing Gate (non-zoneActor core NPC)
    if (!nearGuard && !state.story?.workStreet && zId === 'processingGate' && state?.area !== 'room' && typeof npc === 'object' && npc &&
        typeof isNpcDead === 'function' && !isNpcDead('keeper', 'processingGate') &&
        Math.hypot(npc.x - player.x, npc.y - player.y) < 260 &&
        !(typeof window.traceWall === 'function' && window.traceWall(npc, player))) {
      nearGuard = { id: 'keeper', name: 'Gate Guard Vance', x: npc.x, y: npc.y };
    }
    // Authentic Fallout 2 Vault City Ordinance 4: weapons stowed in your satchel stay out of sight,
    // but walking around any guarded Vault City district with a drawn weapon draws patrol enforcement (respecting Sneak)!
    const drawnWep = typeof handAction === 'function' ? handAction(state) : null;
    const guardSpotsPlayer = nearGuard && (!state.sneak || (typeof window.fo2WithinPerception2274 === 'function'
      ? window.fo2WithinPerception2274(nearGuard, player, { frontCap: 6, backCap: 2 })
      : true));
    if (guardSpotsPlayer && drawnWep && goods[drawnWep]?.weapon && !state?.story?.chiefServant) {
      dtWeaponTimer += dt;
      if (!state.story.downtownWeaponWarned && dtWeaponTimer >= 0.8) {
        state.story.downtownWeaponWarned = true;
        dtWeaponTimer = 0;
        const guardLabel = nearGuard.id === 'keeper' ? 'Gate Guard Vance' : 'Vault City Guard';
        const barkLine = zId === 'processingGate' || zId === 'outerCourtyard'
          ? 'Ordinance 4, servant! Put that iron away!'
          : 'Holster that weapon immediately, outsider!';
        spawnFloat16(nearGuard, barkLine, 'bark');
        update(guardLabel + ': “No drawn weapons inside Vault City patrol zones! Stow your ' + goods[drawnWep].name + ' in your pack immediately.”');
      } else if (state.story.downtownWeaponWarned && dtWeaponTimer >= 6.5 && typeof window.confrontDowntownWeapon2274 === 'function') {
        dtWeaponTimer = 0;
        window.confrontDowntownWeapon2274(zId, nearGuard, drawnWep);
      }
    } else {
      dtWeaponTimer = 0;
    }
  }
  let idleWatchTimer = 0;
  const origAdvance = advance;
  advance = function (dt) {
    if (crossings.has(route) && (!player?.moving || modal.open || state.ending || state.hp<=0 ||
        inBattle() && (state.combat.turn!=='player'||state.combat.action))) crossings.delete(route);
    const wasMoving = player?.moving;
    origAdvance(dt);
    if(wasMoving&&dt>0&&!inBattle()&&!modal.open)window.tickDistrictClock?.(dt);
    if (window.frontierExit?.paused()) return;
    yardDog.tick(dt);
    if(yardDog.here())yardDog.marker(zoneMarkers.find(m=>m.id==='yardDog')?.el);
    if (typeof tickCompanionFollow2274 === 'function') tickCompanionFollow2274(dt);
    if(currentZone()?.mapper?.tick)currentZone().mapper.tick(dt);
    else tickAmbientCrowds2274(dt);
    // Authentic Fallout 2 perception check for immediately hostile critters & patrolling hostiles
    if (dt > 0 && ready && player && !inBattle() && !modal.open && !gate18 && state.hp > 0 && !state.ending) {
      idleWatchTimer += dt;
      if (idleWatchTimer >= 0.28) {
        idleWatchTimer = 0;
        if (typeof resumeWatch === 'function' && !resumeWatch()) {
          if (typeof checkHostileRange === 'function') checkHostileRange();
        }
      }
    }
    // Authentic Fallout 2 free camera: viewport stays wherever the player panned it (Home centers on hero).
    // Resolve pending zone prop/NPC action upon arrival
    if (pendingZoneAction && (!player.moving || pendingZoneAction.path !== route)) {
      const { item, dest, path } = pendingZoneAction;
      const arrived = route === path && !route.length && player.cell === dest;
      if (arrived && item.kind === 'actor' && item.id !== 'yardDog') {
        const target = state.npcCombat?.[npcKey(item.zoneId,item.id)];
        if (item.zoneId !== window.ACTIVE_ZONE_ID || !target || target.dead || target.hostile ||
            inBattle() || modal.open || state.ending || state.hp <= 0 || window.unseenActor(item)) {
          pendingZoneAction = null;
          return;
        }
        if (finishingStride()) return;
      }
      pendingZoneAction = null;
      if (arrived) faceAndUse(item);
    }
  };

  // Center camera on player cleanly with Home key for any world size
  window.addEventListener('keydown', e => {
    if (e.key === 'Home' && ready && !modal.open && !gate18 && player) {
      e.preventDefault(); e.stopImmediatePropagation();
      stopPan26();
      cameraY22 = player.y - armorSize * 0.42;
      pan = (window.WORLD_W / 2 - player.x) * sceneScale;
      fit();
      audio.play('tick');
    }
  }, true);

  // 3. Draw Authentic Fallout 2 Hex-Tiled Exit Grids (object.cc:442-447 EXITG green / EXITB brown hex tiles)
  // Authentic Fallout 2 MASTER.DAT exit grids (EXITGRD1-8.FRM green town exits, EXT2GRD1-8.FRM brown World Map exits):
  // Flat, seamless 50% checkerboard-dithered floor carpets using exact VGA palette colors (#283920 / #4d2400) with
  // zero individual hex bevels, zero radial gradients, zero pulsing, and zero floating ground text.
  window.EXIT_GRID_STYLE_2274 = Object.freeze({
    pulsing: false,
    permanentText: false,
    townPalette: 'olive-moss',
    worldPalette: 'umber-brown',
    hexTiled: true,
    dithered: true,
    masterDatPal: Object.freeze({ town: '#283920', world: '#4d2400' }),
    combatEscape: true
  });
  const exitStippleCache = new WeakMap();
  function getExitStipplePattern(g, isWorld) {
    // Authentic Fallout 2 1-pixel 50% checkerboard stipple (#.#.#.#.) matching EXITGRD1-8.FRM & EXT2GRD1-8.FRM
    // rendered 1:1 in canvas backing pixels for zero moiré banding at any viewport zoom or DPR.
    const key = isWorld ? 'world' : 'town';
    let inks = exitStippleCache.get(g);
    if (!inks) exitStippleCache.set(g, inks={});
    if (inks[key]) return inks[key];
    const tile = document.createElement('canvas');
    tile.width = 2; tile.height = 2;
    const tg = tile.getContext('2d');
    // Decoded EXITGRD and EXT2GRD ink, expanded from the original 6-bit palette.
    tg.fillStyle = isWorld ? '#4d2400' : '#283920';
    tg.fillRect(0, 0, 1, 1);
    tg.fillRect(1, 1, 1, 1);
    return inks[key] = g.createPattern(tile, 'repeat');
  }
  // The original painted plates have polygons rather than Mapper
  // sections. Only these established street mouths continue to the edge.
  // Never infer a perimeter from the proximity of a stair or a door.
  const plateSides = {
    processingGate: {toCourtyard:'S'},
    outerCourtyard: {toProcessingGate:'W', toDowntown:'N', toWorldMap:'S'},
    vcDowntown: {toCourtyardFromDowntown:'S', toCouncilPlaza:'N'},
    vcCouncil: {toDowntownFromCouncil:'S'}
  };
  function plateOpening(z, ex) {
    if (!ex.poly || ex.hexes || z.mapper) return;
    const side = plateSides[z.id]?.[ex.id];
    if (!side) return;
    const vertical = side === 'W' || side === 'E';
    const extent=vertical ? z.width : z.height;
    const limit=side==='W' || side==='N' ? -extent : extent*2;
    // Drop the outer chain of the polygon onto the matching plate edge.
    // Each quad has the same winding, even on a diagonal course.
    const shape = new Path2D();
    for (let i=0; i<ex.poly.length; i++) {
      let [x,y]=ex.poly[i], [u,v]=ex.poly[(i+1)%ex.poly.length];
      if ((vertical ? v-y : x-u) * (side==='W'||side==='N' ? 1 : -1) < 0) {
        [x,y,u,v]=[u,v,x,y];
      }
      shape.moveTo(x,y);
      shape.lineTo(u,v);
      shape.lineTo(vertical?limit:u,vertical?v:limit);
      shape.lineTo(vertical?limit:x,vertical?y:limit);
      shape.closePath();
    }
    const rect = new Path2D();
    rect.rect(0,0,z.width,z.height);
    return (g,tm,ink)=>{
      const x=Math.round(tm.e),y=Math.round(tm.f);
      g.save();
      g.setTransform(tm.a,tm.b,tm.c,tm.d,x,y);
      g.clip(rect);
      g.clip(shape);
      g.setTransform(1,0,0,1,x%2,y%2);
      g.fillStyle=ink;
      g.fillRect(-2,-2,g.canvas.width+4,g.canvas.height+4);
      g.restore();
    };
  }
  const plateCache = new WeakMap();
  function renderExitCarpetCache(ex, pxScale) {
    const isWorld = ex.kind === 'world';
    const W = window.WORLD_W || 1672, H = window.WORLD_H || 941;
    let bx0, by0, bx1, by1;
    const usePoly = !ex.hexes?.length && ex.poly?.length >= 3;
    const rx = HEX_W / Math.sqrt(3) + 0.75, ry = HEX_H * 2 / 3 + 0.75;
    if (usePoly) {
      const xs = ex.poly.map(p => p[0]), ys = ex.poly.map(p => p[1]);
      bx0 = Math.max(0, Math.floor(Math.min(...xs)));
      by0 = Math.max(0, Math.floor(Math.min(...ys)));
      bx1 = Math.min(W, Math.ceil(Math.max(...xs)));
      by1 = Math.min(H, Math.ceil(Math.max(...ys)));
    } else {
      const pts = ex.hexes?.length ? ex.hexes : [[ex.x, ex.y]];
      const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
      bx0 = Math.max(0, Math.floor(Math.min(...xs) - rx - 2));
      by0 = Math.max(0, Math.floor(Math.min(...ys) - ry - 2));
      bx1 = Math.min(W, Math.ceil(Math.max(...xs) + rx + 2));
      by1 = Math.min(H, Math.ceil(Math.max(...ys) + ry + 2));
    }
    const cw = Math.max(1, Math.ceil((bx1 - bx0) * pxScale));
    const ch = Math.max(1, Math.ceil((by1 - by0) * pxScale));
    const cv = document.createElement('canvas');
    cv.width = cw; cv.height = ch;
    const g = cv.getContext('2d');
    g.imageSmoothingEnabled = false;
    // Build one seamless silhouette mask (zero internal hex seams/bevels), then composite native 1px checkerboard
    g.save();
    g.scale(pxScale, pxScale);
    g.translate(-bx0, -by0);
    g.fillStyle = '#000';
    if (usePoly) {
      g.beginPath();
      ex.poly.forEach(([px, py], i) => { if (i === 0) g.moveTo(px, py); else g.lineTo(px, py); });
      g.closePath();
      g.fill();
    } else {
      const pts = ex.hexes?.length ? ex.hexes : [[ex.x, ex.y]];
      for (const [hx, hy] of pts) {
        g.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = Math.PI * (0.5 + i / 3);
          const px = hx + rx * Math.cos(a), py = hy + ry * Math.sin(a);
          if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
        }
        g.closePath();
        g.fill();
      }
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = getExitStipplePattern(g, isWorld);
    g.fillRect(0, 0, cw, ch);
    g.restore();
    return { cv, x: bx0, y: by0, w: W, h: H, scaleKey: Math.round(pxScale * 1000), n: ex.hexes?.length || ex.poly?.length || 1 };
  }
  function drawExitGrids(z) {
    if (!z?.exits?.length) return;
    const tm = ctx.getTransform();
    const pxScale = Math.max(0.25, Math.hypot(tm.a, tm.b));
    const scaleKey = Math.round(pxScale * 1000);
    let gridLen;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    for (const ex of z.exits) {
      let paint=ex.apron || ex.margin;
      if (!paint && ex.poly && !z.mapper) {
        let cached=plateCache.get(ex);
        if (!cached || cached.z!==z || cached.poly!==ex.poly || cached.w!==z.width || cached.h!==z.height) {
          cached={z,poly:ex.poly,w:z.width,h:z.height,paint:plateOpening(z,ex)};
          plateCache.set(ex,cached);
        }
        paint=cached.paint;
      }
      if (paint) {
        paint(ctx, tm, getExitStipplePattern(ctx, ex.kind==='world'), ex.kind==='world');
        continue;
      }
      gridLen ??= (typeof activeGrid === 'function' ? activeGrid()?.length : cells?.length) || 0;
      let c = ex._cache0;
      if (!c || c.w !== window.WORLD_W || c.h !== window.WORLD_H || c.gridLen !== gridLen || c.scaleKey !== scaleKey) {
        c = ex._cache0 = renderExitCarpetCache(ex, pxScale);
        c.gridLen = gridLen;
      }
      ctx.drawImage(c.cv, Math.round(tm.e + c.x * tm.a + c.y * tm.c), Math.round(tm.f + c.x * tm.b + c.y * tm.d));
    }
    ctx.restore();
  }

  // Draw photorealistic textured building overlay (`roofImg` + `roofRect`) when supplied, falling back cleanly if omitted
  function drawRoofShape(b) {
    if (b.roofImg && b.roofRect) {
      if (!b._roofImgObj) {
        const im = new Image();
        im.src = b.roofImg;
        b._roofImgObj = im;
      }
      if (b._roofImgObj.complete && b._roofImgObj.naturalWidth > 0) {
        const [x1, y1, x2, y2] = b.roofRect;
        ctx.drawImage(b._roofImgObj, x1, y1, x2 - x1, y2 - y1);
        return;
      }
    }
    if (b._roofCache) {
      ctx.drawImage(b._roofCache.cv, b._roofCache.x, b._roofCache.y);
      return;
    }
    const pts = [...(b.roofPoly || []), ...(b.interiorPoly || [])];
    if (b.roofRect && !pts.length) pts.push([b.roofRect[0], b.roofRect[1]], [b.roofRect[2], b.roofRect[3]]);
    let bx0 = 0, by0 = 0, bx1 = window.WORLD_W, by1 = window.WORLD_H;
    if (pts.length) {
      bx0 = Math.floor(Math.min(...pts.map(p => p[0]))) - 28;
      by0 = Math.floor(Math.min(...pts.map(p => p[1]))) - 36;
      bx1 = Math.ceil(Math.max(...pts.map(p => p[0]))) + 36;
      by1 = Math.ceil(Math.max(...pts.map(p => p[1]))) + 32;
    }
    const cv = document.createElement('canvas');
    cv.width = Math.max(1, bx1 - bx0);
    cv.height = Math.max(1, by1 - by0);
    const g = cv.getContext('2d');
    g.translate(-bx0, -by0);
    paintProceduralRoof(g, b);
    if (!b.roofLabel || !document.fonts || document.fonts.status === 'loaded') {
      b._roofCache = { cv, x: bx0, y: by0 };
    }
    ctx.drawImage(cv, bx0, by0);
  }
  function paintProceduralRoof(ctx, b) {
    if (b.roofPoly && b.roofPoly.length >= 4) {
      const lerp2 = (a, c, t) => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t];
      const tracePoly = (pts, dx = 0, dy = 0) => {
        ctx.beginPath();
        pts.forEach(([x, y], i) => (i ? ctx.lineTo(x + dx, y + dy) : ctx.moveTo(x + dx, y + dy)));
        ctx.closePath();
      };
      const isVault = b.style === 'vault';
      const drawPorthole = (topA, topB, botA, botB, t) => {
        const tp = lerp2(topA, topB, t), bp = lerp2(botA, botB, t);
        const cx = (tp[0] + bp[0]) * 0.5, cy = tp[1] + (bp[1] - tp[1]) * 0.52;
        const ang = Math.atan2(botB[1] - botA[1], botB[0] - botA[0]);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.ellipse(0, 0, 15, 11, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#2b3944';
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#5a504b';
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(-2, -1, 10, 7, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#4f7f9e';
        ctx.fill();
        ctx.restore();
      };

      // Support L-shaped / multi-vertex Vault City buildings (e.g., Corrections Center: 6 vertices [NW, N-mid, Notch, NE, SE, SW])
      if (b.roofPoly.length > 4 && b.interiorPoly && b.interiorPoly.length === b.roofPoly.length) {
        const n = b.roofPoly.length;
        const nw = b.roofPoly[0], se = b.roofPoly[n - 2], sw = b.roofPoly[n - 1];
        const gNW = b.interiorPoly[0], gSE = b.interiorPoly[n - 2], gSW = b.interiorPoly[n - 1];
        tracePoly(b.interiorPoly, 18, 15);
        ctx.fillStyle = 'rgba(10, 8, 5, 0.34)';
        ctx.fill();
        // Steep left front wall (NW -> SW)
        const gSide = ctx.createLinearGradient(nw[0], nw[1], gSW[0], gSW[1]);
        gSide.addColorStop(0, '#bea495'); gSide.addColorStop(1, '#988074');
        tracePoly([nw, sw, gSW, gNW]); ctx.fillStyle = gSide; ctx.fill();
        ctx.strokeStyle = '#594840'; ctx.lineWidth = 2.5; ctx.stroke();
        drawPorthole(nw, sw, gNW, gSW, 0.25); drawPorthole(nw, sw, gNW, gSW, 0.65);
        // Shallow bottom front wall (SW -> SE) with ribbed silver doorway & portholes
        const gFront = ctx.createLinearGradient(sw[0], sw[1], gSE[0], gSE[1]);
        gFront.addColorStop(0, '#cfb6a6'); gFront.addColorStop(0.55, '#b69c8e'); gFront.addColorStop(1, '#947c70');
        tracePoly([sw, se, gSE, gSW]); ctx.fillStyle = gFront; ctx.fill();
        ctx.strokeStyle = '#594840'; ctx.lineWidth = 2.5; ctx.stroke();
        const [d0, d1] = b.doorSpan || [0.22, 0.34];
        const fBotL = lerp2(gSW, gSE, Math.max(0.05, d0 - 0.03)), fBotR = lerp2(gSW, gSE, Math.min(0.95, d1 + 0.03));
        const fTopL = lerp2(lerp2(sw, se, Math.max(0.05, d0 - 0.03)), fBotL, 0.16);
        const fTopR = lerp2(lerp2(sw, se, Math.min(0.95, d1 + 0.03)), fBotR, 0.16);
        tracePoly([fTopL, fTopR, fBotR, fBotL]); ctx.fillStyle = '#aeb3b8'; ctx.fill(); ctx.strokeStyle = '#3f4246'; ctx.lineWidth = 2.5; ctx.stroke();
        const dBotL = lerp2(gSW, gSE, d0), dBotR = lerp2(gSW, gSE, d1);
        const dTopL = lerp2(lerp2(sw, se, d0), dBotL, 0.24), dTopR = lerp2(lerp2(sw, se, d1), dBotR, 0.24);
        tracePoly([dTopL, dTopR, dBotR, dBotL]); ctx.fillStyle = '#5a5f64'; ctx.fill(); ctx.strokeStyle = '#2e3134'; ctx.lineWidth = 3; ctx.stroke();
        drawPorthole(sw, se, gSW, gSE, 0.72);
        // Mottled Vault City pinkish-tan L-roof deck
        const gradL = ctx.createLinearGradient(nw[0], nw[1], se[0], se[1]);
        gradL.addColorStop(0, '#dfc7b8'); gradL.addColorStop(0.55, '#c6ae9f'); gradL.addColorStop(1, '#a99184');
        tracePoly(b.roofPoly); ctx.fillStyle = gradL; ctx.fill();
        ctx.strokeStyle = '#665249'; ctx.lineWidth = 3.5; ctx.stroke();
        if (b.roofLabel) {
          ctx.save();
          ctx.translate(nw[0] + 150, nw[1] + 95);
          ctx.rotate(-0.245);
          ctx.font = 'bold 19px Panel, sans-serif';
          ctx.fillStyle = 'rgba(66, 48, 40, 0.62)';
          ctx.fillText(b.roofLabel, 0, 0);
          ctx.restore();
        }
        return;
      }

      const [nw, ne, se, sw] = b.roofPoly;
      const isFo2Canon = sw[0] > nw[0]; // True for canonical un-mirrored Fallout 2 (+48,-12 / +32,+24)

      if (b.interiorPoly && b.interiorPoly.length === 4) {
        const [gNW, gNE, gSE, gSW] = b.interiorPoly;

        // Soft directional shadow cast down-right
        if (isFo2Canon) {
          tracePoly([gNW, gSW, gSE, gNE, [gNE[0] + 20, gNE[1] + 16], [gSE[0] + 20, gSE[1] + 16], [gSW[0] + 16, gSW[1] + 14]]);
        } else {
          tracePoly([gSW, gSE, gNE, [gNE[0] + 22, gNE[1] + 18], [gSE[0] + 22, gSE[1] + 18], [gSW[0] + 14, gSW[1] + 14]]);
        }
        ctx.fillStyle = 'rgba(10, 8, 5, 0.34)';
        ctx.fill();

        // Front shallow facade (SW->SE) — carries the entrance doorway!
        const wallGradFront = ctx.createLinearGradient(sw[0], sw[1], gSE[0], gSE[1]);
        if (isVault) {
          wallGradFront.addColorStop(0, '#cfb6a6');
          wallGradFront.addColorStop(0.55, '#b69c8e');
          wallGradFront.addColorStop(1, '#947c70');
        } else {
          wallGradFront.addColorStop(0, '#8d7560');
          wallGradFront.addColorStop(1, '#635142');
        }
        tracePoly([sw, se, gSE, gSW]);
        ctx.fillStyle = wallGradFront;
        ctx.fill();
        ctx.strokeStyle = isVault ? '#594840' : '#241f18';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Subtle panel/corrugated seams on front facade
        const panels = isVault ? 5 : 14;
        ctx.strokeStyle = isVault ? 'rgba(72,56,48,0.22)' : 'rgba(26,18,12,0.38)';
        ctx.lineWidth = isVault ? 1.6 : 1.5;
        for (let i = 1; i < panels; i++) {
          const t = i / panels;
          const topP = lerp2(sw, se, t), botP = lerp2(gSW, gSE, t);
          ctx.beginPath(); ctx.moveTo(topP[0], topP[1]); ctx.lineTo(botP[0], botP[1]); ctx.stroke();
        }

        // Entrance doorway centered along SW->SE front wall (ribbed silver Vault City frame for style==='vault')
        const [d0, d1] = b.doorSpan || [0.42, 0.58];
        const dBotL = lerp2(gSW, gSE, d0), dBotR = lerp2(gSW, gSE, d1);
        const dTopL = lerp2(lerp2(sw, se, d0), dBotL, 0.26);
        const dTopR = lerp2(lerp2(sw, se, d1), dBotR, 0.26);
        if (isVault) {
          // Outer brushed silver Vault City rounded airlock surround
          const fBotL = lerp2(gSW, gSE, Math.max(0.05, d0 - 0.03)), fBotR = lerp2(gSW, gSE, Math.min(0.95, d1 + 0.03));
          const fTopL = lerp2(lerp2(sw, se, Math.max(0.05, d0 - 0.03)), fBotL, 0.17);
          const fTopR = lerp2(lerp2(sw, se, Math.min(0.95, d1 + 0.03)), fBotR, 0.17);
          tracePoly([fTopL, fTopR, fBotR, fBotL]);
          ctx.fillStyle = '#aeb3b8';
          ctx.fill();
          ctx.strokeStyle = '#3f4246';
          ctx.lineWidth = 2.5;
          ctx.stroke();
        }
        tracePoly([dTopL, dTopR, dBotR, dBotL]);
        ctx.fillStyle = isVault ? '#5a5f64' : '#1d1915';
        ctx.fill();
        ctx.strokeStyle = isVault ? '#2e3134' : '#3a2d22';
        ctx.lineWidth = 3;
        ctx.stroke();

        // Vault City blue porthole windows flanking front doorway
        if (isVault) {
          if (d0 > 0.22) drawPorthole(sw, se, gSW, gSE, d0 * 0.45);
          if (d1 < 0.78) drawPorthole(sw, se, gSW, gSE, d1 + (1 - d1) * 0.55);
        }

        // Second front-visible steep side wall (NW->SW in canonical Fallout 2, SE->NE in mirrored)
        const [sTopA, sTopB, sBotB, sBotA] = isFo2Canon ? [nw, sw, gSW, gNW] : [se, ne, gNE, gSE];
        const wallGradSide = ctx.createLinearGradient(sTopA[0], sTopA[1], sBotB[0], sBotB[1]);
        if (isVault) {
          wallGradSide.addColorStop(0, isFo2Canon ? '#bea495' : '#9c8376');
          wallGradSide.addColorStop(1, isFo2Canon ? '#988074' : '#7c665c');
        } else {
          wallGradSide.addColorStop(0, isFo2Canon ? '#76614f' : '#5a4a3c');
          wallGradSide.addColorStop(1, isFo2Canon ? '#564638' : '#43372c');
        }
        tracePoly([sTopA, sTopB, sBotB, sBotA]);
        ctx.fillStyle = wallGradSide;
        ctx.fill();
        ctx.strokeStyle = isVault ? '#594840' : '#241f18';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        if (isVault) {
          drawPorthole(sTopA, sTopB, sBotA, sBotB, 0.30);
          drawPorthole(sTopA, sTopB, sBotA, sBotB, 0.70);
        } else {
          ctx.strokeStyle = 'rgba(24,16,10,0.34)';
          ctx.lineWidth = 1.4;
          for (let i = 1; i < 10; i++) {
            const t = i / 10;
            const p1 = lerp2(sTopA, sTopB, t), p2 = lerp2(sBotA, sBotB, t);
            ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.stroke();
          }
        }
      }

      // Main roof deck seated flush on top of exterior walls
      const grad = ctx.createLinearGradient(nw[0], nw[1], se[0], se[1]);
      if (isVault) {
        // Authentic Fallout 2 Vault City mottled pinkish-tan molded composite roof!
        grad.addColorStop(0, '#dfc7b8');
        grad.addColorStop(0.55, '#c6ae9f');
        grad.addColorStop(1, '#a99184');
      } else {
        grad.addColorStop(0, '#96765b');
        grad.addColorStop(0.5, '#725944');
        grad.addColorStop(1, '#523f30');
      }
      tracePoly(b.roofPoly);
      ctx.fillStyle = grad;
      ctx.fill();

      // Panel / corrugated seams aligned strictly to the trimetric axes!
      ctx.strokeStyle = isVault ? 'rgba(84,66,58,0.20)' : 'rgba(28,18,10,0.42)';
      ctx.lineWidth = isVault ? 1.8 : 1.7;
      const strips = isVault ? 5 : 16;
      for (let i = 1; i < strips; i++) {
        const t = i / strips;
        const p1 = lerp2(nw, ne, t), p2 = lerp2(sw, se, t);
        ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.stroke();
      }
      if (isVault) {
        for (let j = 1; j < 4; j++) {
          const t = j / 4;
          const p1 = lerp2(nw, sw, t), p2 = lerp2(ne, se, t);
          ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.stroke();
        }
      }

      // Rounded-feel inner bevel highlight for Vault City molded composite roofs
      tracePoly(b.roofPoly);
      ctx.strokeStyle = isVault ? '#665249' : '#201b14';
      ctx.lineWidth = 3.5;
      ctx.stroke();

      // Trimetric rooftop vent/duct unit positioned cleanly in roof coordinates
      const u0 = 0.62, u1 = 0.80, v0 = 0.22, v1 = 0.44;
      const bi = (u, v) => {
        const top = lerp2(nw, ne, u), bot = lerp2(sw, se, u);
        return lerp2(top, bot, v);
      };
      const vNW = bi(u0, v0), vNE = bi(u1, v0), vSE = bi(u1, v1), vSW = bi(u0, v1);
      const vh = 14;
      const tNW = [vNW[0], vNW[1] - vh], tNE = [vNE[0], vNE[1] - vh], tSE = [vSE[0], vSE[1] - vh], tSW = [vSW[0], vSW[1] - vh];
      tracePoly([vSW, vSE, tSE, tSW]); ctx.fillStyle = isVault ? '#8a7a70' : '#48453e'; ctx.fill(); ctx.strokeStyle = '#2b241f'; ctx.lineWidth = 2; ctx.stroke();
      if (isFo2Canon) {
        tracePoly([vNW, vSW, tSW, tNW]); ctx.fillStyle = isVault ? '#75665d' : '#36342e'; ctx.fill(); ctx.stroke();
      } else {
        tracePoly([vSE, vNE, tNE, tSE]); ctx.fillStyle = isVault ? '#75665d' : '#36342e'; ctx.fill(); ctx.stroke();
      }
      tracePoly([tNW, tNE, tSE, tSW]); ctx.fillStyle = isVault ? '#a59489' : '#625f56'; ctx.fill(); ctx.stroke();

      if (b.roofLabel) {
        const lp = bi(0.10, 0.24);
        ctx.save();
        ctx.translate(lp[0], lp[1]);
        ctx.rotate(Math.atan2(ne[1] - nw[1], ne[0] - nw[0]));
        ctx.font = 'bold 19px Panel, sans-serif';
        ctx.fillStyle = isVault ? 'rgba(66, 48, 40, 0.62)' : 'rgba(235, 212, 175, 0.50)';
        ctx.textAlign = 'left';
        ctx.fillText(b.roofLabel, 0, 0);
        ctx.restore();
      }
      return;
    }

    // Legacy rectangular fallback
    const [x1, y1, x2, y2] = b.roofRect;
    ctx.fillStyle = 'rgba(12, 9, 6, 0.42)';
    ctx.fillRect(x1 + 10, y1 + 10, x2 - x1, y2 - y1);
    const grad = ctx.createLinearGradient(x1, y1, x2, y2);
    if (b.style === 'vault') {
      grad.addColorStop(0, '#c8c3b2'); grad.addColorStop(0.55, '#a8a290'); grad.addColorStop(1, '#7c7768');
    } else {
      grad.addColorStop(0, '#8d6c4e'); grad.addColorStop(0.5, '#6a533e'); grad.addColorStop(1, '#4c3c2e');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(x1, y1, x2 - x1, y2 - y1);
    ctx.strokeStyle = '#201b14';
    ctx.lineWidth = 4;
    ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);
  }

  // A roof may cover an already discovered person. It is a visual layer,
  // not a ballistic barrier. Never enumerate unseen interiors for targeting.
  const roomKey=(z,b)=>z.id+'/'+b.id;
  window.districtRoom2274=(z,p)=>z.buildings?.find(b=>b.interiorPoly&&ptInPoly(p.x,p.y,b.interiorPoly));
  window.knownRoom=(z,b)=>!!state.story?.seenRooms?.[roomKey(z,b)];
  function roomOf(t,z=currentZone()){
    if(!z?.buildings?.length||!t)return;
    const live=state.npcCombat?.[npcKey(z.id,t.id)]||t;
    return z.buildings.find(b=>live.moved?ptInPoly(live.x,live.y,b.interiorPoly):b.id===t.buildingId);
  }
  window.unseenActor=t=>{
    const z=currentZone(),room=roomOf(t,z);
    if(z?.mapper?.hidden)return z.mapper.hidden(state.npcCombat?.[npcKey(z.id,t.id)]||t);
    return !!room&&(roofAlpha.get(room.id)??1)>.85&&!window.knownRoom(z,room);
  };
  window._zoneAnimating2274 = () => {
    const z = currentZone();
    if (!z) return false;
    if (pendingZoneAction) return true;
    if (z.mapper?.animating?.() || z.herd?.some(a=>a._movingPose)) return true;
    // A visiting worker has no local patrol. Keep the field at walking
    // cadence through the strip and the last step to the work face.
    if (z.visitors) for (const id of z.visitors) {
      const t = state.npcCombat?.[npcKey(z.id,id)];
      if (t?.journey && !t.dead && !t.journey.served &&
          (t.zoneId===z.id || t.journey.to===z.id)) return true;
    }
    if (z.buildings?.some(b => b.roofAlpha > 0.01 && b.roofAlpha < 0.99)) return true;
    if (z.zoneActors?.some(a => {
      if (!a.duty && (!a.patrol || a.patrol.length < 2)) return false;
      if (a.hiddenWhen && a.hiddenWhen()) return false;
      if (a.showWhen && !a.showWhen()) return false;
      if (isNpcDead(a.id, z.id)) return false;
      return a._movingPose > 0 || !(a._pauseT > 0);
    })) return true;
    return false;
  };
  function updateAndDrawRoofs(z, dt) {
    if (!z?.buildings?.length || !player) return;
    for (const b of z.buildings) {
      const inside = ptInPoly(player.x, player.y, b.interiorPoly);
      if(inside&&state.story)(state.story.seenRooms??={})[roomKey(z,b)]=true;
      const cur=roofAlpha.get(b.id)??1, target=inside?0:1;
      const next=cur+(target-cur)*Math.min(1,(dt||.016)*10);
      b.isCutaway=inside;
      b.roofAlpha=Math.abs(next-target)<.02?target:next;
      roofAlpha.set(b.id,b.roofAlpha);
      if(b.roofAlpha<=.01)continue;
      ctx.save();
      ctx.globalAlpha=b.roofAlpha;
      drawRoofShape(b);
      ctx.restore();
    }
    for(const m of zoneMarkers){
      const roof=m.buildingId&&z.buildings.find(b=>b.id===m.buildingId);
      if(!roof&&m.kind!=='actor')continue;
      const hidden=m.kind==='actor'?window.unseenActor(m):!roof.isCutaway&&roof.roofAlpha>.85;
      if(m.el.hidden!==hidden)m.el.hidden=hidden;
    }
  }

  // Reuse a silhouette only on exact agreement. Recoil, attacks, the dog’s gait
  // and the rat's action are sampled live, at the same offsets as the body.
  const mask=document.createElement('canvas');
  mask.width=mask.height=512;
  const ink=mask.getContext('2d'), outlines=new WeakMap();
  // The playfield is transparent over the map plate. Insert ground
  // coverage behind everything painted so far, including foreground props.
  // Later actors still use the original Y order. Never shade a stencil.
  window.actorGround2274=function actorGround2274(g,paint){
    if(g===ink)return;
    if(g!==ctx)return paint();
    g.save();
    try{
      g.globalCompositeOperation='destination-over';
      g.shadowColor='transparent';
      return paint();
    }finally{g.restore()}
  };
  window.actorGround2274.world=g=>g===ctx||g===ink;

  // The normal survey underlay is already one opaque blit. For the
  // large/fractional viewport fallback the survey painter issues multiple
  // draws (including a solid base), which must flatten in source-over order.
  let unflattened, floorStamp;
  function drawFloor(z){
    const {width:w,height:h}=ctx.canvas,m=ctx.getTransform();
    // Match the survey cache limit, including CAM01 field overscan.
    if(m.a===1&&m.d===1&&!m.b&&!m.c&&Number.isInteger(m.e)&&Number.isInteger(m.f)&&w*h<=2560*1152){
      window.actorGround2274(ctx,()=>z.mapper.underlay(ctx));
      return;
    }
    const canvas=unflattened??=document.createElement('canvas');
    if(canvas.width!==w)canvas.width=w;
    if(canvas.height!==h)canvas.height=h;
    // Reuse the existing large-view scratch only at the identical
    // transform. The underlay closure owns the immutable survey floor.
    // No scenery, shadows, grids or game state are part of this stamp.
    const draw=z.mapper.underlay, quality=ctx.imageSmoothingQuality;
    const q=floorStamp;
    if(!q||q.w!==w||q.h!==h||q.draw.deref()!==draw||q.quality!==quality||
       q.a!==m.a||q.b!==m.b||q.c!==m.c||q.d!==m.d||q.e!==m.e||q.f!==m.f){
      const local=canvas.getContext('2d');
      local.resetTransform();local.clearRect(0,0,w,h);
      local.setTransform(m);local.imageSmoothingQuality=quality;
      draw(local);
      floorStamp={draw:new WeakRef(draw),w,h,quality,a:m.a,b:m.b,c:m.c,d:m.d,e:m.e,f:m.f};
    }
    window.actorGround2274(ctx,()=>{ctx.resetTransform();ctx.drawImage(canvas,0,0)});
  }

  function relationColor(t){
    if(t.hostile||t.isFoe)return '#ff3029';
    const action=state.combat?.action;
    const helping=action?.attacker===t&&(action.kind==='ratStep'||action.kind==='ratStrike');
    if(t===state.companion||t.isAlly||(t.id==='bexCistern'&&state.story?.bexCisternAlly)||helping)return '#69ff65';
    return '#ffdc39';
  }
  function outline(t,h,hovered,covered,ambient){
    hovered=hovered||shiftPeek16;
    if(!t||t.dead||t.hp<=0||(!hovered&&!inBattle()&&yardMode16!=='attack'))return;
    const color=relationColor(t);
    if(!hovered&&!covered&&color==='#ffdc39'&&!window.traceWall(player,t))return;
    const gate=!isCustomZone()&&gatePoses.get(t.id);
    if(gate)h=gate.h;
    const x=gate?gate.x:Math.round(t.x),y=gate?gate.y:Math.round(t.y),d=limit(1.55/sceneScale,1,3);
    let item=outlines.get(t);
    if(!item){
      const rim=document.createElement('canvas');
      rim.width=rim.height=512;
      item={rim,edge:rim.getContext('2d')};outlines.set(t,item);
    }
    const {rim,edge}=item;
    const live=window.impactMotion?.active(t)||window.sheetCast?.uses(t)||t.isFoe||t.isDog||t.isRat||t.isWild||t.movingPose||t.hitT>0||t.attackPose||workerResponse(t)!==null||
      t.downed||t.prone||t.ko||window.actorTakes?.partnerStrike?.(t)||t===state.combat.action?.attacker||t===state.companion||maleMotion.equipped(t)||
      (t.skin==='Radscorpion'||t.skin==='Vault13Female')&&state.combat.action?.target===t;
    const stamp=live?null:[color,d,h,t.dir,t.skin,t.weapon,t.appearance,ambient?._movingPose,gate?.pose,gate?.row,gate?.identity,
      cityCast.has(t.skin)?cityCast.sample(t).join('/'):'',t.x-x,t.y-y].join(':');
    if(!stamp||item.stamp!==stamp){
      item.stamp=stamp;
      ink.clearRect(0,0,512,512);
      const sx=256+t.x-x,sy=350+t.y-y;
      // An armed guard can hold one cell for many draws. Rebuilding its
      // four-way dilation every frame is expensive on software Canvas.
      // The selector runs on every draw, even when the result is reused.
      const prior=item.sample;
      item.sample=null;
      let match=false;
      function reuse(skin,row,pose,x,y,id){
        item.sample=[color,d,h,skin,row,pose,x,y,id,combatPages.revision()].join('|');
        match=item.sample===prior;
        return match;
      }
      if(gate)castFrame(ink,gate.skin,gate.row,gate.pose,256,350,h,gate.identity);
      else if(t.isFoe){
        const pose=adultPose31(state.combat),[u,v,w,bh,px,py]=pose.frame,z=adultScale31();
        ink.save();ink.translate(256+pose.x-x,350+pose.y-y);ink.scale(pose.mirror?-z:z,z);
        combatPages.blit(ink,pose.page||art.rad,u,v,w,bh,-px,-py,w,bh);ink.restore();
      }else if(t.isDog)yardDog.silhouette(ink,x,y,t);
      else if(ambient)castFrame(ink,t.skin,t.dir??2,ambient._movingPose||0,sx,sy,h,Appearance.clean(ambient.appearance));
      else drawHumanCombatant(t,sx,sy,h,false,false,ink,window.mapperSession?reuse:null);
      if(match){ctx.drawImage(rim,x-256,y-350);return}
      edge.clearRect(0,0,512,512);
      for(const [dx,dy] of [[d,0],[-d,0],[0,d],[0,-d]])edge.drawImage(mask,dx,dy);
      edge.globalCompositeOperation='destination-out';
      edge.drawImage(mask,0,0);
      edge.globalCompositeOperation='source-in';
      edge.fillStyle=color;edge.fillRect(0,0,512,512);
      edge.globalCompositeOperation='source-over';
    }
    ctx.drawImage(rim,x-256,y-350);
  }
  function drawOutlines(z){
    const partyHere=typeof companionsPresentHere2274==='function'?companionsPresentHere2274():(companionPresentHere()?[companionPresentHere()]:[]);
    const onComp=partyHere.find(cp=>cp&&!tracked&&worldMouse16&&field.classList.contains('pointing')&&
      Math.abs(worldMouse16.x-cp.x)<35&&worldMouse16.y<cp.y+5&&worldMouse16.y>cp.y-armorSize*.9);
    const onCompanion=!!onComp;
    if(!inBattle()&&yardMode16!=='attack'&&!tracked&&!shiftPeek16&&!onCompanion)return;
    const custom=isCustomZone();
    const actors=custom?zoneMarkers.filter(m=>m.kind==='actor'&&!m.el.hidden)
      .map(m=>getNpcCombatant(m.id,z.id)):getZoneHumanCombatants();
    if(!state.room&&foeAlive())outline(state.combat.foe,armorSize,tracked==='enemy',false);
    for(const t of actors){
      if(!t)continue;
      const hovered=tracked===(custom?'zactor:':'')+t.id;
      const a=custom&&z.zoneActors?.find(a=>a.id===t.id);
      const covered=z.mapper?.covered?.(t)||!!(a&&roomOf(a,z)?.roofAlpha>.05);
      const ambient=a&&!needsPose(t,a)?a:null;
      outline(t,armorSize*(a?.scale||t.scale||.90),hovered,covered,ambient);
    }
    for(const cp of partyHere){
      if(cp&&!cp.dead)outline(cp,armorSize*(cp.scale||.90),onComp===cp||tracked==='companion'||tracked===('companion:'+cp.id),false);
    }
  }
  function needsPose(ct,a){
    return a.skin==='Radscorpion'||ct&&(window.impactMotion?.active(ct)||window.sheetCast?.uses(ct)||ct.isDog||ct.isRat||ct.isWild||cityCast.has(ct.skin)||ct.dead||
      ct.prone||ct.ko||ct.resting||maleMotion.equipped(ct)||ct.attackPose||ct.hitT>0||ct.movingPose||workerResponse(ct)!==null||window.actorTakes?.partnerStrike?.(ct)||
      (ct.skin==='Peasant'&&ct.isNpc&&!a._movingPose&&window.actorTakes?.civilian?.(ct)));
  }
  function isOverClosedRoof(pt, z = currentZone()) {
    if (!pt || !z?.buildings?.length || state.room) return false;
    return z.buildings.some(b => b.roofAlpha > .01 && b.roofRect &&
      pt.x >= b.roofRect[0] && pt.x <= b.roofRect[2] && pt.y >= b.roofRect[1] && pt.y <= b.roofRect[3]);
  }
  window.isOverClosedRoof2274 = isOverClosedRoof;
  function roofCursor(z){
    if(yardMode16!=='move'||tracked||!worldMouse16||!field.classList.contains('pointing')||
       field.classList.contains('attack-mode')||field.classList.contains('skill-target')||modal.open||gate18||motion20||
       (inBattle()&&state.combat.turn!=='player'))return;
    const pt=worldMouse16;
    if(!isOverClosedRoof(pt,z))return;
    // Invalid roof positions must not imply that a remote floor hex is under the pointer.
    if(!pointer||Math.abs(pt.x-pointer.x)>44||Math.abs(pt.y-pointer.y)>32)drawHex(pt,'active');
    else drawHex(pointer,'active');
  }

  // Both the enlarged receiving yard and ordinary districts pan a
  // world-sized canvas in CSS. Keep the same overscan for the next pan.
  function visibleBounds(){
    return sceneScale>0&&lastWidth>0&&lastHeight>0?{
      x:-offsetX/sceneScale-188,y:-offsetY/sceneScale-144,
      r:(lastWidth-offsetX)/sceneScale+188,b:(lastHeight-offsetY)/sceneScale+144
    }:null;
  }

  // Draw Y-sorted zone NPCs alongside the player on custom zones
  function drawCustomZoneScene(z, dt) {
    window.mapperViewport?.follow();
    ctx.clearRect(0, 0, window.WORLD_W, window.WORLD_H);
    ctx.imageSmoothingQuality = 'medium';
    drawExitGrids(z);
    if (typeof drawTraps2274 === 'function') drawTraps2274();
    // A pedestrian outside the footprint must not disappear when the
    // player changes sides. Interiors still require a real cutaway.
    updateAndDrawRoofs(z, dt);
    paintRoute();

    // Collect player + companion + zoneActors and sort by feet Y for authentic Fallout 2 depth sorting
    const drawables = [{ y: player.y, actor:player, draw: () => unit(player, 0) }];
    drawables.push(...scenePieces);
    if(z.mapper)z.mapper.enqueue(drawables, ctx, player, dt, visibleBounds());
    if(z.mapper?.hidden)for(const m of zoneMarkers){
      const hide=m.kind==='actor'?window.unseenActor(m):z.mapper.hidden(m);
      if(m.el.hidden!==hide)m.el.hidden=hide;
    }
    yardDog.enqueue(drawables);
    const activeParty = typeof companionsPresentHere2274 === 'function' ? companionsPresentHere2274() : (typeof companionPresentHere === 'function' && companionPresentHere() ? [companionPresentHere()] : []);
    for (const activeComp of activeParty) {
      drawables.push({
        y: activeComp.y, actor:activeComp,
        draw: () => {
          const ch = armorSize * (activeComp.scale || 0.90);
          if(!window.impactMotion?.human(activeComp)){
            ctx.save();
            ctx.translate(activeComp.x, activeComp.y);
            ctx.scale(1, 0.34);
            window.actorGround2274(ctx,()=>glow(0, -4, castHeight(activeComp.skin, ch) * 0.28, '#140b03', 0.68));
            ctx.restore();
          }
          drawHumanCombatant(activeComp, activeComp.x, activeComp.y, ch, false, false);
        }
      });
    }
    if (z.zoneActors?.length) {
      for (const a of z.zoneActors) {
        if (a.hiddenWhen && a.hiddenWhen()) continue;
        if (a.showWhen && !a.showWhen()) continue;
        // Hide interior NPCs if their building's roof is currently opaque
        const room=roomOf(a,z);
        if(room&&(roofAlpha.get(room.id)??1)>.85 || z.mapper?.hidden&&window.unseenActor(a))continue;
        const ct = typeof getNpcCombatant === 'function' ? getNpcCombatant(a.id, z.id) : null;
        const ax = ct ? ct.x : a.x, ay = ct ? ct.y : a.y, aDir = ct ? ct.dir : (a.dir ?? 2);
        // The mapper pans a world-scale canvas. Retain a full fall, long
        // weapon and shadow beyond the same overscan as the scenery.
        const view=z.mapper?.frame;
        if(view&&(ax+320<view.x||ay+200<view.y||ax-320>view.r||ay-320>view.b))continue;
        const isDead = !!ct?.dead;
        if(ct?.isWild||(!ct?.isDog&&window.sheetCast?.uses(ct))){
          drawables.push({y:ay,actor:ct,draw:()=>drawHumanCombatant(ct,ax,ay,armorSize)});
          continue;
        }
        if(ct?.isDog){yardDog.enqueue(drawables,ct);continue;}
        if(ct?.isRat){
          drawables.push({y:ay,actor:ct,draw:()=>rats.draw(ct,ax,ay,ctx)});
          continue;
        }
        if (a.id==='tomaStacks' && z.mapper?.buildings && !isDead && !ct?.hostile &&
            !ct?.moved && !ct?.workOrder?.next && state.story.tomaRecovery?.phase==='bed') {
          const age=state.story.tomaRecovery.age;
          const pose=age<.6?'body/Supine:0':age<1.62?
            'body/RiseBack:'+Math.min(16,Math.floor((age-.6)/.06)):0;
          drawables.push({actor:ct,y:ay,draw:()=>drawCast('Jacket',2,pose,ax,ay,armorSize*.92,false,a.id)});
          continue;
        }
        const rad = a.skin === 'Radscorpion';
        const registered = cityCast.has(ct?.skin);
        const needsCombatDraw = needsPose(ct,a);
        drawables.push({
          actor:ct||a,
          y: registered && isDead && cityCast.sample(ct)[1] < 9 ? ay : maleMotion.corpseDepth(ct, ay),
          draw: () => {
            const sc = a.scale || 0.90;
            const h = armorSize * sc;
            if (needsCombatDraw) {
              const targetRec = ct || { id: a.id, skin: a.skin, appearance: a.appearance || '', dir: aDir, dead: false, x: ax, y: ay, scale: sc };
              if (!isDead && !registered && !rad && !window.impactMotion?.human(targetRec)) {
                ctx.save();
                ctx.translate(ax,ay);
                ctx.save(); ctx.scale(1, 0.34); window.actorGround2274(ctx,()=>glow(0, -4, castHeight(a.skin, h) * 0.28, '#140b03', 0.68)); ctx.restore();
                ctx.restore();
              }
              drawHumanCombatant(targetRec, ax, ay, h, false, false);
              return;
            }
            ctx.save();
            ctx.translate(ax, ay);
            ctx.save(); ctx.scale(1, 0.34); window.actorGround2274(ctx,()=>glow(0, -4, castHeight(a.skin, h) * 0.28, '#140b03', 0.68)); ctx.restore();
            ctx.restore();
            const id = Appearance.clean(a.appearance);
            const skin = a.skin || 'Peasant';
            const reach = z.mapper?.workday && !inBattle() && !reduced && !ct?.weapon &&
              !ct?.hostile && !ct?.moved && skin === 'Jacket' && art.interactions?.[skin] && ct?.workOrder?.reach;
            const pose = reach > 0 ? 409 + Math.min(10, Math.floor((1 - reach) * 11)) : a._movingPose || 0;
            castFrame(ctx, skin, aDir, pose, ax, ay, h, id);
          }
        });
      }
    }
    window.rocketFlights?.enqueue(drawables,ctx);
    if(z.mapper?.sort)z.mapper.sort(drawables);
    else drawables.sort((a, b) => a.y - b.y);
    for (const d of drawables) d.draw();

    // Survey maps have an opaque live floor instead of a CSS plate.
    // Composite the flattened floor last, behind the shadow plane.
    if(z.mapper?.underlay)drawFloor(z);
    roofCursor(z);
    z.mapper?.overlay?.(ctx,player);
    drawOutlines(z);
    if (typeof flash18 === 'function') flash18(state.combat?.action);
    if (typeof maleMotion === 'object' && typeof maleMotion.flight === 'function') maleMotion.flight(state.combat?.action);
    if (typeof drawBlasts2274 === 'function') drawBlasts2274();
    paintFloats16();
  }

  window.drawZoneExitGrids = function () {
    drawExitGrids(currentZone());
  };

  const origRenderScene16 = renderScene16;
  renderScene16 = function (dt = 0) {
    if (pack18 && modal.open) return;
    combatPages.plan();
    if (!art.cast || !state.combat || !player) return;
    const z = currentZone();
    if (isCustomZone()) {
      drawCustomZoneScene(z, dt);
      return;
    }
    origRenderScene16(dt,visibleBounds());
    updateAndDrawRoofs(z, dt);
    if(!state.room)roofCursor(z);
    drawOutlines(z);
  };

  // 4. Unlimited Multi-Zone Travel Router (`processingGate`, `processingAnnex`, `outerCourtyard`, `stacksTenements`, `maintenanceTunnels`)
  window.resetZoneMarkers = function () {
    clearZoneMarkers();
    roofAlpha.clear();
  };
  window.refreshZoneMarkers = function (keepAction=false) {
    const prior = pendingZoneAction;
    rebuildZoneMarkers(currentZone());
    if (keepAction===true) pendingZoneAction = prior;
  };

  window.rebuildZoneGrid = function (zoneId) {
    const z = window.SERVANTS_ZONES[zoneId];
    const isAnnex = zoneId === 'processingAnnex';
    // Rebuild authentic Fallout 2 trimetric walkable hex grid (84 x 32) for this zone
    const targetList = isAnnex ? house : cells;
    targetList.length = 0;
    // Authored zones share their exact hex objects and checked edges with
    // the mapper. Keep ordinary district grids and legacy save indices intact.
    if (z.mapper) {
      targetList.push(...z.mapper.cells);
      return;
    }
    const W = z.width, H = z.height;
    const yStart = z.gridYStart ?? 240;
    const maxCols = Math.ceil(W / HEX_W) + 1;
    const maxRows = Math.ceil((H - yStart) / HEX_H) + 1;
    for (let row = 0; row <= maxRows; row++) {
      for (let col = 0; col <= maxCols; col++) {
        const x = 75 + col * HEX_W + (row % 2) * (HEX_W / 2);
        const y = yStart + row * HEX_H;
        if (y > H - 36) continue;
        if (!ptInPoly(x, y, z.walkPoly)) continue;
        if (zoneId === 'processingGate' && !state.story?.workStreet && dist(x - npc.x, y - npc.y) <= 85) continue;
        let blocked = false;
        if (z.wallBoxes) {
          for (const [bx1, by1, bx2, by2] of z.wallBoxes) {
            if (x >= bx1 && x <= bx2 && y >= by1 && y <= by2) { blocked = true; break; }
          }
        }
        if (!blocked && z.blockedPolys) {
          for (const bp of z.blockedPolys) {
            if (ptInPoly(x, y, bp)) { blocked = true; break; }
          }
        }
        if (!blocked && z.zoneActors) {
          for (const a of z.zoneActors) {
            if (a.hiddenWhen && a.hiddenWhen()) continue;
            if (a.showWhen && !a.showWhen()) continue;
            if (a.duty || a.patrol?.length || a.skin === 'Rat') continue; // Moving actors use dynamic occupancy.
            if (typeof isNpcDead === 'function' && isNpcDead(a.id, zoneId)) continue;
            if (dist(x - a.x, y - a.y) < (z.actorClearance ?? 58)) { blocked = true; break; }
          }
        }
        if (!blocked) targetList.push({ x, y, col, row });
      }
    }
    targetList.forEach(c => {
      c.near = targetList.filter(b => {
        if (b === c || Math.abs(b.y - c.y) > HEX_H + 2 || Math.abs(b.x - c.x) > HEX_W + 2) return false;
        // Narrow fixtures can fall entirely between two legal foot positions.
        if (z.checkEdges && z.blockedPolys.some(poly=>poly.some((v,i)=>
          segCross(c.x,c.y,b.x,b.y,...v,...poly[(i+1)%poly.length])))) return false;
        if (z.walls?.length) {
          for (const w of z.walls) {
            if (segCross(c.x, c.y, b.x, b.y, w.x1, w.y1, w.x2, w.y2)) return false;
          }
        }
        return true;
      });
    });
    // Don't snap old saves, approach points or dropped gear into a sliver
    // between the back of a building and the edge of the plate.
    if (z.checkEdges && targetList.length) {
      const [x,y]=z.start;
      const start=targetList.reduce((a,b)=>dist(a.x-x,a.y-y)<dist(b.x-x,b.y-y)?a:b);
      const reachable=new Set([start]);
      for(const c of reachable)for(const n of c.near)reachable.add(n);
      const connected=targetList.filter(c=>reachable.has(c));
      targetList.splice(0,targetList.length,...connected);
    }
  };

  window.showDistrictFloor = function showDistrictFloor(z) {
    const plate = $('#plate');
    if (z.mapper?.ground) {
      const ground = z.mapper.ground;
      ground.id = 'plate';
      ground.style.cssText = plate.style.cssText;
      ground.setAttribute('aria-label', z.title);
      if (plate !== ground) plate.replaceWith(ground);
    } else {
      plate.src = z.plate;
      plate.alt = z.title;
    }
  };

  window.travelToZone = function travelToZone(zoneId, spawnXY, restoring = false, via, crossing) {
    // Restore and scripted moves can skip permission checks, never geography.
    if (window.campaignDistrict && !window.campaignDistrict(zoneId)) {
      // Field sessions install their destination before arrive() updates
      // visit.here. Require the registered field page, never a prefix alone.
      const next = window.SERVANTS_ZONES?.[zoneId];
      if (!restoring || !window.mapperSession?.entering?.(next)) return false;
    }
    window.stopTalkingHead2274?.();
    if (typeof modal !== 'undefined' && modal?.open && modal.classList.contains('talkhead2274')) hide();
    clearFieldSkill();
    const z = window.SERVANTS_ZONES?.[zoneId];
    if (!z || !player) return false;
    window.cancelCrossing2274();
    if (crossing && inBattle()) {
      if (crossing.tiles && !crossing.side) { warn('Finish combat first.'); return false; }
      const reason=window.combatGateBlock2274?.(zoneId);
      if (reason) { warn(reason); return false; }
    }
    if (!restoring && !window.checkZoneExitAccess({to:zoneId, spawn:spawnXY, via})) return false;
    if (crossing) {
      if (z.landingFrom) {
        const landing=z.landingFrom(window.ACTIVE_ZONE_ID);
        if (!landing) { warn('The far side is blocked.'); return false; }
        spawnXY=landing;
      }
      leaveGridCombat();
    }
    if (zoneId === 'maintenanceTunnels' || zoneId === 'vcOverflowCistern') state.story.tunnelsDiscovered = true;
    if (zoneId === 'vcOverflowCistern') state.story.cisternDiscovered = true;
    if (zoneId === 'vcPerimeterRidge') state.story.ridgeDiscovered = true;
    pendingZoneAction = null;
    const from = window.ACTIVE_ZONE_ID;
    // Let the delegation walk back to reception in view. Retire visiting
    // posts only after the resolved party actually leaves the district.
    if (from==='vcCouncil' && zoneId!==from && !restoring && state.story?.act1Outcome)
      delete state.story.plazaCalled;
    window.ACTIVE_ZONE_ID = zoneId;
    const isAnnex = zoneId === 'processingAnnex';
    z.activate?.();
    if (z.five && state.story) (state.story.visitedCity??={})[zoneId]=true;
    window.setWorldSize(z.width || 1672, z.height || 941);
    if (!window._userScaleOverride && typeof setSize === 'function') {
      // A legacy plate still needs its markers placed. Changing the
      // source of the floor must never switch the actor atlas or stride.
      if (!z.mapper?.ground || armorSize !== WORLD_ACTOR_HEIGHT) setSize(WORLD_ACTOR_HEIGHT, false);
    }

    window.rebuildZoneGrid(zoneId);
    if (zoneId === 'processingGate') {
      const foe = state.combat?.foe;
      if (foe) {
        foe.cell = nearest(foe.x, foe.y);
        foe.x = foe.cell.x; foe.y = foe.cell.y;
      }
      window.syncGateZoneTargets();
    }
    if (isAnnex) {
      for (const t of Object.values(fittings)) t.cell = indoors(...t.anchor);
    }
    setArea(isAnnex);
    if (typeof syncSky21 === 'function') syncSky21();
    window.showDistrictFloor(z);
    field.setAttribute('aria-label', z.title);

    // Show/hide yard-only markers & enemy cleanly when switching zones
    const showGateActors = zoneId === 'processingGate';
    const enemyEl = $('#enemy');
    if (enemyEl) enemyEl.hidden = !showGateActors || !state.combat?.foe?.hp;
    const doseEl = $('#dose20');
    if (doseEl) doseEl.hidden = !showGateActors || !!state.tookDose || !!state.story?.workStreet;
    for (const [id, t] of Object.entries(targets)) {
      if (t.marker) {
        const visible = (showGateActors && !(state.story?.workStreet&&['dose','keeper','cache','hatch','pump','console'].includes(id)) && !(id === 'dose' && state.tookDose)) || (isAnnex && !!fittings[id]);
        t.marker.hidden = !visible;
        t.marker.style.display = visible ? '' : 'none';
      }
    }
    const sp = !crossing && !restoring && z.entryFrom ? z.entryFrom(from, spawnXY) : spawnXY || z.start;
    const requested = isAnnex ? indoors(sp[0], sp[1]) : nearest(sp[0], sp[1]);
    // An older save can stand on a newly occupied patch. Give the
    // claimant their exact address and seat only the new stock elsewhere.
    if (restoring) z.mapper?.seatStock?.(requested);
    const newStart=z.workStart&&spawnXY===z.workStart;
    const cell = z.five && (!restoring||newStart) ? z.mapper.arrival(requested) : requested;
    maleMotion.cancelRoute();
    Object.assign(player, { cell, x: cell.x, y: cell.y, phase: 0, step: -1, moving: false, dir: 1, row: 1 });
    // A new crossing faces in from the gate. Leave saved headings and
    // scripted interior orientations to their respective controllers.
    const entry=crossing && z.exits?.find(e=>e.to===from && e.side);
    const inbound=entry?[entry.x,entry.y]:z.mapper?.inbound;
    if (inbound) {
      const view=toward(cell.x-inbound[0],cell.y-inbound[1]);
      player.dir=view<3?1:-1;
      player.row=view<3?view-1:4-view;
      delete z.mapper.inbound;
    }
    // Each follower has an independent order. The lead may be waiting behind.
    if (typeof placeCompanionNearPlayer === 'function') placeCompanionNearPlayer();
    if (typeof syncCompanionMarker2274 === 'function') syncCompanionMarker2274();
    route = []; particles = []; floats16 = []; plan = null; pointer = swipe = null;
    window.clearHexCursor2274?.();
    yardDog.enter();rats.enter();
    window.rememberMap2274?.();
    rebuildZoneMarkers(z);
    hint('');
    cameraY22 = player.y - armorSize * 0.42;
    pan = (window.WORLD_W / 2 - player.x) * sceneScale;
    fit();
    if (typeof window.syncZoneHostility2274 === 'function') window.syncZoneHostility2274(zoneId, from, restoring);
    if (typeof Ambient21 === 'object') Ambient21.sync();
    if (ready && !restoring) {
      audio.play('door');
      syncMusicZone16();
      update('Entered ' + z.title + '.');
      if ((!z.mapper || z.five) && from!==zoneId) window.notifyDistrictLife?.('arrival',from);
      if (showGateActors && from==='outerCourtyard' &&
          !state.story.act1Outcome && !state.story.chiefServant && !isNpcDead('keeper','processingGate') &&
          !getNpcCombatant('keeper','processingGate')?.hostile && !state.story.vcWantedMurder && !state.story.vcLockdown)
        update(state.story.workStreet?'Vance has checked your tag against the laundry roll. Nine accounted for.':
          'Vance checks your tag against the laundry roll. “Nine accounted for. Back to your detail.”');
      renderVitals(); renderSlot(); renderScene16();
    }
    return true;
  };
};
