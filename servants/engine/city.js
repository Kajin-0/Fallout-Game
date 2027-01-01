'use strict';
// Registered NPCs. Loot and aimed shots use the world plates. Dialogue uses a closer camera.
const cityCast = (() => {
  const sheets = {};
  let portraits;
  const has = skin => Object.hasOwn(cityFrames, skin);
  async function load() {
    await Promise.all([
      window.poseResponses?.load('Vault13Female',153),
      loadImage('City portraits', 'art/city/portraits.webp', 60000).then(img => { portraits = img; }),
      ...Object.entries(cityPages).map(async ([skin, url]) => {
        sheets[skin] = await loadImage(skin, url, 60000);
      })
    ]);
  }
  function paint(g, skin, rect, x, y, scale, page=sheets[skin]) {
    const [u,v,w,h,ox,oy] = rect;
    combatPages.blit(g,page,u,v,w,h,x-ox*scale,y-oy*scale,w*scale,h*scale);
  }
  // An eight-key stride is longer than a single AI step. Carry phase across
  // hexes without putting renderer data in saves or changing movement cost.
  const strides = new WeakMap();
  function walkPose(t,action,u) {
    const dx=action.to.x-action.from.x, dy=action.to.y-action.from.y;
    const length=Math.hypot(dx,dy*HEX_DX*Math.sqrt(.75)/HEX_DY);
    const cycle=1.76*153*castHeight(t.skin,armorSize*t.scale)/284;
    const previous=strides.get(t);
    const delta=u-(previous?.action===action ? previous.u : 0);
    const phase=((previous?.phase || 0)+delta*length/cycle)%1;
    window.castMotion?.travel(t,action,u,length);
    const key=Math.round(phase*8);
    const hold=limit((key/8-phase)*cycle/(length||1),-u,1-u);
    strides.set(t,{action,u,phase,x:hold*dx,y:hold*dy});
    return 1+key%8;
  }
  function sample(t) {
    if (t.dead) return ['fall', reduced ? 9 : Math.min(9, Math.floor((t.fallT ?? 1)/.068))];
    const a = state.combat.action;
    if(t.prone||t.downed||t.ko){
      const rising=a?.kind==='npcStand'&&a.attacker===t;
      return ['fall',rising?Math.max(0,9-Math.floor(10*a.t/a.span)):9];
    }
    // A detached roster can rest at an assigned berth. Use its existing
    // uninjured floor key. Leave AI, combat flags, effects and scale alone.
    if(t.resting&&!t.movingPose&&window.mapperSession?.map?.dutyDoors&&!inBattle())
      return ['fall',9];
    const reply=window.actorTakes?.cityAttack?.(t);
    const attack=reply||a;
    if ((reply||t.attackPose) && attack?.attacker === t) {
      if (t.skin==='Vault13Female' && attack.kind==='npcPunch') {
        // Three preparation keys. Contact begins on key 3. Hold through the
        // impact tick, then follow through and recover before the AI handoff.
        if (attack.t<attack.wind) return ['punch',Math.floor(attack.t*3/attack.wind)];
        const recovery=attack.wind+.076;
        const k=attack.t<recovery ? 3 : 4+Math.floor(5*(attack.t-recovery)/(attack.span-recovery));
        return ['punch',Math.min(8,k)];
      }
      const shoot = reply ? reply.kind === 'npcShoot' : t.attackPose === 'shoot';
      // Some recruits have a single attack bank. After a drop use
      // their own balance step so an empty hand stays empty.
      if (!cityFrames[t.skin][shoot?'shoot':'punch'])
        return ['walk', attack.t<attack.wind*.6 ? 0 : attack.t<attack.wind+.11 ? 1 : 0];
      const hold = shoot ? Math.max(.13, attack.energyHold || 0) : .13;
      const k = attack.t < attack.wind*.46 ? 0 : attack.t < attack.wind-(shoot ? 0 : .04) ? 1 :
        attack.t < attack.wind+hold ? 2 : 3;
      return [shoot ? 'shoot' : 'punch', k];
    }
    if (t.hitT > 0) return ['hit', t.hitT > .208 ? 0 : t.hitT > .095 ? 1 : 2];
    if (t.movingPose) return ['walk',t.movingPose-1];
    return ['idle',reduced ? 0 : Math.floor((window.fieldFidgets?.phase(t,4/1.55)||0)*4)];
  }
  function world(t,x,y,h,hovered,g=ctx,mask=false) {
    const [clip,key] = sample(t);
    const resting=clip==='fall'&&t.resting&&!t.dead&&!t.ko&&!t.prone&&!t.downed&&window.mapperSession?.map?.dutyDoors&&!inBattle();
    const pose=resting?null:window.fieldMotion?.city(t,clip)??window.poseResponses?.frame(t.skin,t);
    const [image,shadow] = pose?.layers||cityFrames[t.skin][clip][key][t.dir ?? 2];
    const scale = castHeight(t.skin,h)/284;
    const stride=clip==='walk' && strides.get(t);
    if (pose?.travel) {
      x+=pose.travel.x;y+=pose.travel.y;
    } else if (stride && stride.action===state.combat.action) {
      x+=stride.x;
      y+=stride.y;
    }
    if(!mask&&pose?.floor){
      const stain=t.faceDown?'body/Pool:0':'wound';
      maleMotion.ground(g,t.skin,t.downDir??t.dir??2,stain,x,y,scale*153*232.5/127.5,pose.age);
    }
    if(!mask)window.actorGround2274(g,()=>paint(g,t.skin,shadow,x,y,scale*2,pose?.page));
    g.save();
    if (hovered) {
      const attack = !t.dead && (yardMode16 === 'attack' || field.classList.contains('attack-mode'));
      g.shadowColor = attack ? '#ff1c0a' : shiftPeek16 ? '#ffd557' : '#86f552';
      g.shadowBlur = 3;
      for (const [dx,dy] of [[-1.6,0],[1.6,0],[0,-1.6],[0,1.6]]) {
        g.shadowOffsetX=dx;g.shadowOffsetY=dy;
        paint(g,t.skin,image,x,y,scale,pose?.page);
      }
    } else paint(g,t.skin,image,x,y,scale,pose?.page);
    g.restore();
  }
  function frame(g,skin,row,pose,x,y,h) {
    const bank = cityFrames[skin];
    const poses = pose >= 1 && pose <= 8 ? bank.walk[pose-1] : bank.idle[0];
    paint(g,skin,poses[row][0],x,y,h/284);
  }
  function portrait(g,skin) {
    const col = Object.keys(cityPages).indexOf(skin);
    g.drawImage(portraits,col*400,0,400,440,0,0,400,440);
  }
  function corpseBox(btn,t) {
    const [, ,w,h,ox,oy] = cityFrames[t.skin].fall[9][t.dir ?? 2][0];
    const scale = castHeight(t.skin,armorSize*t.scale)/284;
    Object.assign(btn.style,{width:(w*scale+14)+'px',height:(h*scale+14)+'px',
      marginLeft:(-ox*scale-7)+'px',marginTop:(-oy*scale-7)+'px'});
  }
  return {page:skin=>sheets[skin], has, load, frame, world, portrait, sample, walkPose, corpseBox};
})();
