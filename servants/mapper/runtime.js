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
  let exit;
  window.addEventListener('keydown', e => {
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
    zone.mapper.use=id=>{
      const item=zone.zoneProps[id];
      if (!item?.accessible || player.x!==item.anchor[0] || player.y!==item.anchor[1]) {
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
