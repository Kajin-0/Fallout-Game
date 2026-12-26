'use strict';
// Only loaded inside the local mapper playtest, before any game scripts.
// A discarded preview must never read, replace or remove a campaign save.
(() => {
  const memory = new Map();
  Object.defineProperty(window, 'localStorage', {value:{
    getItem: k => memory.get(k) ?? null,
    setItem: (k,v) => memory.set(k,String(v)),
    removeItem: k => memory.delete(k),
    clear: () => memory.clear()
  }});
  // Register before the campaign's capture-phase Load shortcut.
  let exit,current;
  window.addEventListener('keydown', e => {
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
  window.startMapperPlay = async (zone,blob,back) => {
    exit=back;
    const start=performance.now();
    while (!ready) {
      if (performance.now()-start>60000) throw Error('Servants could not finish loading its banks.');
      await new Promise(requestAnimationFrame);
    }
    zone.plate=URL.createObjectURL(blob);
    const opened=new Set();
    const m=current=zone.mapper;
    if(m.scene.map.spatial)m.actors=()=>[
      ...Object.values(state.npcCombat||{}).filter(a=>a.zoneId===zone.id),
      companionPresentHere() && {...state.companion,nextCell:followSteps.get(state.companion)?.to}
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
      const label=item.name.replace(/[&<>]/g,'');
      if (opened.has(id)) {
        opened.delete(id);
        return update('The lid clicks shut.');
      }
      opened.add(id);
      show('Workshop  /  salvage',label,'A row of worn fan belts. Somebody has sorted the good spark plugs into a tobacco tin.',[
        ['Close the lid.',()=>{opened.delete(id);hide();update('You snap the clasp shut.');}],
        ['Leave it open.',()=>{hide();update('The lid stays open.');}]
      ]);
    };
    window.SERVANTS_ZONES[zone.id]=zone;
    hide();
    if (!window.travelToZone(zone.id,zone.start,true)) throw Error('Servants rejected the playtest zone.');
    state.history=[];
    update('Workshop playtest. Click the ground to walk.');
    update('F5 returns to the mapper.');
    await document.getElementById('plate').decode();
    renderScene16();
  };
})();
