'use strict';
// === Servants of the Gate — Large Scrolling Map, Building Roof Cutaway, Exit Grid & Wall LOS Engine ===
// Upgrades Build 37 seamlessly for arbitrary multi-screen Fallout 2 zones (e.g. 2600x1480+) with ZERO HUD additions.

window.installWorldScrollEngine = function installWorldScrollEngine() {
  window.WORLD_W = 1672;
  window.WORLD_H = 941;
  window.ACTIVE_ZONE_ID = 'processingGate';

  const roofAlpha = new Map();
  let exitCooldown = 0;

  // Segment intersection for solid wall Line-of-Sight (LOS) blocking
  function segCross(ax, ay, bx, by, cx, cy, dx, dy) {
    const ccw = (p1x, p1y, p2x, p2y, p3x, p3y) => (p3y - p1y) * (p2x - p1x) > (p2y - p1y) * (p3x - p1x);
    return (ccw(ax, ay, cx, cy, dx, dy) !== ccw(bx, by, cx, cy, dx, dy)) &&
           (ccw(ax, ay, bx, by, cx, cy) !== ccw(ax, ay, bx, by, dx, dy));
  }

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

  // Check if any solid wall in the current zone blocks ranged line of sight
  window.isLosBlocked = function isLosBlocked(ax, ay, bx, by) {
    const z = currentZone();
    if (!z?.walls?.length) return false;
    for (const w of z.walls) {
      if (segCross(ax, ay, bx, by, w.x1, w.y1, w.x2, w.y2)) return w.name || 'Wall';
    }
    return false;
  };

  // Resize world container & canvas dynamically for any map dimensions (1672x941, 2600x1480, 3600x2000...)
  window.setWorldSize = function setWorldSize(w, h) {
    window.WORLD_W = w || 1672;
    window.WORLD_H = h || 941;
    world.style.width = window.WORLD_W + 'px';
    world.style.height = window.WORLD_H + 'px';
    if (canvas.width !== window.WORLD_W || canvas.height !== window.WORLD_H) {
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

  // 1. Dynamic Large-Map fit() & panBy26() (preserves exact Fallout 2 character zoom while scrolling arbitrarily wide/tall worlds!)
  fit = function () {
    const w = field.clientWidth, h = field.clientHeight;
    const W = window.WORLD_W || 1672, H = window.WORLD_H || 941;
    // Keep classic Fallout 2 human-scale zoom based on the 1672x941 viewport reference
    sceneScale = Math.max(h / 941, w / 1672);
    offsetX = (w - sceneScale * W) / 2;
    const visible = h / sceneScale;
    if (cameraY22 == null || lastWidth !== w || lastHeight !== h) {
      cameraY22 = player ? player.y - armorSize * 0.42 : H / 2;
    }
    if (H * sceneScale <= h) {
      cameraY22 = H / 2;
    } else {
      cameraY22 = limit(cameraY22, visible / 2, H - visible / 2);
    }
    offsetY = h / 2 - sceneScale * cameraY22;
    if (player && (lastWidth !== w || lastHeight !== h)) {
      pan = (W / 2 - player.x) * sceneScale;
    }
    lastWidth = w; lastHeight = h;
    pan = limit(pan, Math.min(offsetX, 0), Math.max(-offsetX, 0));
    if (offsetX < 0) offsetX += pan;

    world.style.transform = 'translate(' + offsetX + 'px,' + offsetY + 'px) scale(' + sceneScale + ')';
    for (const t of Object.values(targets)) if (t.marker) {
      const m = t.marker.style;
      m.left = t.x + 'px'; m.top = t.y + 'px';
    }
    positionFoe();
  };

  panBy26 = function (dx, dy) {
    const x = offsetX, y = offsetY;
    const W = window.WORLD_W || 1672, H = window.WORLD_H || 941;
    if (field.clientWidth + 0.1 >= W * sceneScale) dx = 0;
    if (field.clientHeight + 0.1 >= H * sceneScale) dy = 0;
    if (!dx && !dy) return;
    pan -= dx; cameraY22 += dy / sceneScale; fit();
    if (x === offsetX && y === offsetY) return;
    clearSight(); hint(''); previewAP16(0);
  };

  // Smooth camera follow on large scrolling maps + Exit Grid collision trigger during movement
  const origAdvance = advance;
  advance = function (dt) {
    if (exitCooldown > 0) exitCooldown = Math.max(0, exitCooldown - dt);
    const wasMoving = player?.moving;
    origAdvance(dt);
    const W = window.WORLD_W || 1672, H = window.WORLD_H || 941;
    if (player && (wasMoving || player.moving) && (W > 1672 || H > 941)) {
      const fw = field.clientWidth, fh = field.clientHeight;
      const px = player.x * sceneScale + offsetX;
      const py = player.y * sceneScale + offsetY;
      let dirty = false;
      if (fw < W * sceneScale && (px < fw * 0.24 || px > fw * 0.76)) {
        const edge = (W * sceneScale - fw) / 2;
        pan = limit(pan + limit(px, fw * 0.24, fw * 0.76) - px, -edge, edge);
        dirty = true;
      }
      if (fh < H * sceneScale && (py < fh * 0.24 || py > fh * 0.76)) {
        const vis = fh / sceneScale;
        cameraY22 = limit(cameraY22 + (py - limit(py, fh * 0.24, fh * 0.76)) / sceneScale, vis / 2, H - vis / 2);
        dirty = true;
      }
      if (dirty) fit();
    }
    // Check Fallout 2 Exit Grids (when not in combat)
    if (player && !inBattle() && !modal.open && exitCooldown <= 0) {
      const z = currentZone();
      if (z?.exits?.length) {
        for (const ex of z.exits) {
          if (Math.hypot(player.x - ex.x, player.y - ex.y) <= (ex.radius || 58)) {
            exitCooldown = 1.2;
            window.travelToZone(ex.to, ex.spawn);
            break;
          }
        }
      }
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

  // 2. Wire Solid Wall Line-of-Sight Blocking into aimChance() & fire18()
  const origAimChance = aimChance;
  aimChance = function (part) {
    if (armed18() && player && state?.combat?.foe && window.isLosBlocked(player.x, player.y - 40, state.combat.foe.x, state.combat.foe.y - 30)) {
      return 0;
    }
    return origAimChance(part);
  };

  const origFire18 = fire18;
  fire18 = function (forceAim) {
    if (player && state?.combat?.foe && armed18() && (forceAim || weaponState().gunMode !== 2)) {
      const blocker = window.isLosBlocked(player.x, player.y - 40, state.combat.foe.x, state.combat.foe.y - 30);
      if (blocker) {
        audio.play('denied');
        return warn('Line of sight is blocked.');
      }
    }
    return origFire18(forceAim);
  };

  // 3. Draw Classic Fallout 2 Exit Grids + Seamless Building Roof Cutaways right inside renderScene16()
  function drawExitGrids(z) {
    if (!z?.exits?.length || inBattle()) return;
    ctx.save();
    for (const ex of z.exits) {
      const pulse = 0.58 + 0.16 * Math.sin(now * 3.4);
      const pts = ex.hexes || [[ex.x - 42, ex.y], [ex.x, ex.y - 20], [ex.x + 42, ex.y], [ex.x, ex.y + 20]];
      for (const [hx, hy] of pts) {
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = Math.PI * (0.5 + i / 3);
          ctx.lineTo(hx + 44 * Math.cos(a), hy + 23.5 * Math.sin(a));
        }
        ctx.closePath();
        ctx.fillStyle = `rgba(186, 62, 24, ${(pulse * 0.34).toFixed(3)})`;
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = `rgba(232, 108, 46, ${pulse.toFixed(3)})`;
        ctx.stroke();
      }
      ctx.font = 'bold 15px Panel, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#160904';
      ctx.fillStyle = '#ffcf88';
      ctx.strokeText(ex.label || 'EXIT', ex.x, ex.y + 5);
      ctx.fillText(ex.label || 'EXIT', ex.x, ex.y + 5);
    }
    ctx.restore();
  }

  function updateAndDrawRoofs(z, dt, pass = 'all') {
    if (!z?.buildings?.length || !player) return;
    for (const b of z.buildings) {
      const inside = ptInPoly(player.x, player.y, b.interiorPoly);
      if (pass === 'all' || pass === 'behind') {
        const cur = roofAlpha.has(b.id) ? roofAlpha.get(b.id) : 1;
        const target = inside ? 0 : 1;
        const step = Math.min(1, (dt || 0.016) / 0.22);
        const next = cur + (target - cur) * Math.min(1, step * 2.2);
        const clamped = Math.abs(next - target) < 0.02 ? target : next;
        roofAlpha.set(b.id, clamped);
        b.isCutaway = inside;
        b.roofAlpha = clamped;
      }
      const clamped = roofAlpha.get(b.id) ?? 1;
      if (clamped <= 0.01) continue;
      // Isometric depth sort: player south of building bottom edge stands IN FRONT of roof!
      const playerInFront = player.y > b.roofRect[3];
      if (pass === 'behind' && !playerInFront) continue;
      if (pass === 'front' && playerInFront) continue;

      ctx.save();
      ctx.globalAlpha = clamped;
      const [x1, y1, x2, y2] = b.roofRect;
      if (b._roofImgObj && b._roofImgObj.complete && b._roofImgObj.naturalWidth > 0) {
        ctx.drawImage(b._roofImgObj, x1, y1, x2 - x1, y2 - y1);
        ctx.restore();
        continue;
      }
      if (b.roofImg && !b._roofImgObj) {
        const im = new Image(); im.src = b.roofImg; b._roofImgObj = im;
      }
      // Subtle cast roof lip shadow
      ctx.fillStyle = 'rgba(12, 9, 6, 0.42)';
      ctx.fillRect(x1 + 10, y1 + 10, x2 - x1, y2 - y1);
      // Roof plate (Vault City composite or corrugated Stacks tin placeholder)
      const grad = ctx.createLinearGradient(x1, y1, x2, y2);
      if (b.style === 'vault') {
        grad.addColorStop(0, '#c8c3b2');
        grad.addColorStop(0.55, '#a8a290');
        grad.addColorStop(1, '#7c7768');
      } else {
        grad.addColorStop(0, '#8d6c4e');
        grad.addColorStop(0.5, '#6a533e');
        grad.addColorStop(1, '#4c3c2e');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(x1, y1, x2 - x1, y2 - y1);
      ctx.strokeStyle = b.style === 'vault' ? 'rgba(42,40,34,0.38)' : 'rgba(28,18,10,0.42)';
      ctx.lineWidth = b.style === 'vault' ? 2.5 : 2;
      const spacing = b.style === 'vault' ? 88 : 26;
      for (let rx = x1 + spacing; rx < x2; rx += spacing) {
        ctx.beginPath(); ctx.moveTo(rx, y1 + 4); ctx.lineTo(rx, y2 - 4); ctx.stroke();
      }
      ctx.strokeStyle = '#201b14';
      ctx.lineWidth = 4;
      ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);
      ctx.strokeStyle = 'rgba(255, 245, 215, 0.25)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x1 + 3, y1 + 3, x2 - x1 - 6, y2 - y1 - 6);
      const vx = x1 + (x2 - x1) * 0.68, vy = y1 + (y2 - y1) * 0.28;
      ctx.fillStyle = '#4a4740';
      ctx.fillRect(vx, vy, 74, 52);
      ctx.strokeStyle = '#1b1812';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(vx, vy, 74, 52);
      if (b.roofLabel) {
        ctx.font = 'bold 20px Panel, sans-serif';
        ctx.fillStyle = 'rgba(34, 28, 20, 0.55)';
        ctx.textAlign = 'left';
        ctx.fillText(b.roofLabel, x1 + 22, y1 + 34);
      }
      ctx.restore();
    }
  }

  const origRenderScene16 = renderScene16;
  renderScene16 = function (dt = 0) {
    if (pack18 && modal.open) return;
    if (!art.cast || !state.combat || !player) return;
    const z = currentZone();
    if (window.ACTIVE_ZONE_ID === 'outerCourtyard') {
      // Dedicated multi-building large scrolling zone renderer with isometric roof depth sorting!
      ctx.clearRect(0, 0, window.WORLD_W, window.WORLD_H);
      ctx.imageSmoothingQuality = 'high';
      drawExitGrids(z);
      paintRoute();
      updateAndDrawRoofs(z, dt, 'behind');
      unit(player, 0);
      updateAndDrawRoofs(z, dt, 'front');
      paintFloats16();
      return;
    }
    origRenderScene16(dt);
    drawExitGrids(z);
    updateAndDrawRoofs(z, dt, 'all');
  };

  // 4. Unlimited Multi-Zone Travel Router (`processingGate`, `processingAnnex`, `outerCourtyard`, and future zones!)
  window.travelToZone = function travelToZone(zoneId, spawnXY) {
    const z = window.SERVANTS_ZONES?.[zoneId];
    if (!z || !player) return false;
    window.ACTIVE_ZONE_ID = zoneId;
    const isAnnex = zoneId === 'processingAnnex';
    state.room = isAnnex;
    window.setWorldSize(z.width || 1672, z.height || 941);

    const plate = $('#plate');
    if (plate) {
      plate.src = z.plate;
      plate.alt = z.title;
    }
    field.setAttribute('aria-label', z.title);

    // Rebuild walkable hex grid for this zone
    const targetList = isAnnex ? house : cells;
    targetList.length = 0;
    const W = window.WORLD_W, H = window.WORLD_H;
    const maxCols = Math.ceil(W / 84) + 1;
    const maxRows = Math.ceil(H / 40) + 1;
    for (let row = 0; row <= maxRows; row++) {
      for (let col = 0; col <= maxCols; col++) {
        const x = 75 + col * 84 + (row % 2) * 42;
        const y = 240 + row * 40;
        if (y > H - 40) continue;
        if (!ptInPoly(x, y, z.walkPoly)) continue;
        if (zoneId === 'processingGate' && dist(x - npc.x, y - npc.y) <= 85) continue;
        // Exclude solid wall footprints (except open doorway cutouts!)
        let blockedByWall = false;
        if (z.wallBoxes) {
          for (const [bx1, by1, bx2, by2] of z.wallBoxes) {
            if (x >= bx1 && x <= bx2 && y >= by1 && y <= by2) { blockedByWall = true; break; }
          }
        }
        if (!blockedByWall) targetList.push({ x, y, col, row });
      }
    }
    targetList.forEach(c => {
      c.near = targetList.filter(b => {
        if (b === c || Math.abs(b.y - c.y) > 42 || Math.abs(b.x - c.x) > 86) return false;
        // Never allow hex pathing to jump directly across a solid wall!
        if (z.walls?.length) {
          for (const w of z.walls) {
            if (segCross(c.x, c.y, b.x, b.y, w.x1, w.y1, w.x2, w.y2)) return false;
          }
        }
        return true;
      });
    });

    // Show/hide yard-only markers & enemy cleanly when on outerCourtyard or annex
    const showGateActors = zoneId === 'processingGate';
    const enemyEl = $('#enemy');
    if (enemyEl) enemyEl.hidden = !showGateActors || !state.combat?.foe?.hp;
    const doseEl = $('#dose20');
    if (doseEl) doseEl.hidden = !showGateActors || !!state.tookDose;
    for (const [id, t] of Object.entries(targets)) {
      if (t.marker) {
        const visible = showGateActors && !(id === 'dose' && state.tookDose);
        t.marker.hidden = !visible;
        t.marker.style.display = visible ? '' : 'none';
      }
    }
    if (zoneId === 'processingGate' && typeof window.syncGateZoneTargets === 'function') {
      window.syncGateZoneTargets();
    }

    const sp = spawnXY || z.start;
    const cell = isAnnex ? indoors(sp[0], sp[1]) : nearest(sp[0], sp[1]);
    maleMotion.cancelRoute();
    Object.assign(player, { cell, x: cell.x, y: cell.y, phase: 0, step: -1, moving: false, dir: 1, row: 1 });
    route = []; particles = []; plan = null;
    cameraY22 = player.y - armorSize * 0.42;
    pan = (window.WORLD_W / 2 - player.x) * sceneScale;
    fit();
    if (ready) {
      audio.play('door');
      syncMusicZone16();
      update('Entered ' + z.title + '.');
      renderVitals(); renderSlot(); renderScene16();
    }
    return true;
  };
};
