'use strict';
const fs = require('node:fs'), assert = require('node:assert/strict'), crypto = require('node:crypto');
process.chdir(__dirname);

const read = f => fs.readFileSync(f, 'utf8');
const sha = s => crypto.createHash('sha256').update(s).digest('hex');

let html = read('../Last_Draw_35.html');
assert.equal(sha(html), '513a016c7abb88e01aa4495971e636d7d3e53492eda27d045f529667137f49c0', 'Expected exact Build 35 base HTML');

function change(old, next) {
  const i = html.indexOf(old);
  assert(i >= 0 && html.indexOf(old, i + 1) === -1, 'Ambiguous or missing anchor: ' + old.slice(0, 100));
  html = html.slice(0, i) + next + html.slice(i + old.length);
}

// 0. Update title to Build 36
html = html.replace(/<title>.*?<\/title>/, s => s.replace('Build 35', 'Build 36'));

// 1. Out-of-bounds clicks still walk cleanly up to the playable boundary (free-roam AND combat)
change(
  `  const cell=state.room?indoors(x,y):nearest(x,y);
  return {cell:dist(cell.x-x,cell.y-y)<130?cell:null};`,
  `  const cell=state.room?indoors(x,y):nearest(x,y);
  return {cell:dist(cell.x-x,cell.y-y)<130?cell:null,closestCell:cell};`
);
change(
  `    if (hit.cell) {
      player.running = wantRun;
      navigate(hit.cell);
    }`,
  `    const targetCell = hit.cell || hit.closestCell;
    if (targetCell) {
      player.running = wantRun;
      navigate(targetCell);
    }`
);

// 2. Keep the red hex cursor alive on movement clicks (never clear pointer) + allow partial combat moves up to boundary/AP
change(
  `function navigate(cell,id=''){
  if(motion20||gate18||(id==='dose'&&(state.tookDose||state.room)))return;
  if(!ready||state.hp<=0||state.ending||$('#modal').open)return;
  startAudio();hint('');pointer=null;
  if(inBattle()){
    if(!canManage())return;
    if(id)return warn('Finish combat to interact.');
    return moveCombat(accessiblePath(player.cell,cell));
  }`,
  `function navigate(cell,id=''){
  if(motion20||gate18||(id==='dose'&&(state.tookDose||state.room)))return;
  if(!ready||state.hp<=0||state.ending||$('#modal').open)return;
  startAudio();hint('');
  if(inBattle()){
    if(!canManage())return;
    if(id)return warn('Finish combat to interact.');
    let p=accessiblePath(player.cell,cell);
    if(!p.length&&cell!==player.cell)p=closePath(player.cell,cell)||[];
    return moveCombat(p,true);
  }`
);
change(
  `    rest=accessiblePath(origin,cell);
    if(origin!==cell&&!rest.length)return;`,
  `    rest=accessiblePath(origin,cell);
    if(origin!==cell&&!rest.length)rest=closePath(origin,cell)||[];
    if(origin!==cell&&!rest.length)return;`
);

// 3. Per-hex AP deduction (ticks green bulbs down right-to-left step-by-step while walking in combat) + never hide cursor on moveCombat
change(
  `function requestStrike(mode,part){
  const c=state.combat,steps=closePath(player.cell,c.foe.cell);
  if(!canManage()||!c.active||steps===null||handAction(state)!==mode.id||!Rules.chance(mode,part,state.profile))return;
  if(steps.length+mode.ap>c.ap)return warn(steps.length?'Need '+steps.length+' AP to close, '+mode.ap+' to strike.':'Need '+mode.ap+' AP for '+mode.name+'.');
  c.queue={mode,part};
  if(steps.length)moveCombat(steps);
  else beginStrike();
}
function moveCombat(path){
  const cost=state.crippled==='leg'?path.length*2:path.length;
  if(!inBattle()||!canManage()||!path.length||!spend(cost))return;
  pointer=null;plan=null;hint('');route=path;player.moving=true;player.phase=0;
  positionFoe();
  previous=performance.now();renderSlot();
}`,
  `function requestStrike(mode,part){
  const c=state.combat,steps=closePath(player.cell,c.foe.cell);
  if(!canManage()||!c.active||steps===null||handAction(state)!==mode.id||!Rules.chance(mode,part,state.profile))return;
  const moveCost=state.crippled==='leg'?steps.length*2:steps.length;
  if(moveCost+mode.ap>c.ap)return warn(steps.length?'Need '+moveCost+' AP to close, '+mode.ap+' to strike.':'Need '+mode.ap+' AP for '+mode.name+'.');
  c.queue={mode,part};
  if(steps.length)moveCombat(steps,false);
  else beginStrike();
}
function moveCombat(path,allowPartial=false){
  if(!inBattle()||!canManage()||!path.length)return;
  const stepCost=state.crippled==='leg'?2:1;
  const maxSteps=Math.floor(state.combat.ap/stepCost);
  if(!maxSteps)return spend(stepCost);
  if(!allowPartial&&path.length*stepCost>state.combat.ap)return spend(path.length*stepCost);
  const walk=allowPartial&&path.length>maxSteps?path.slice(0,maxSteps):path.slice();
  if(!walk.length)return;
  plan=null;hint('');route=walk;player.moving=true;player.phase=0;
  positionFoe();
  previous=performance.now();renderSlot();
}`
);
change(
  `   player.cell=route.shift();player.x=dest.x;player.y=dest.y;
   if(checkHostileRange())break;
   if(!route.length){arrive();break}`,
  `   player.cell=route.shift();player.x=dest.x;player.y=dest.y;
   if(inBattle()){state.combat.ap=Math.max(0,state.combat.ap-(state.crippled==='leg'?2:1));renderVitals();}
   if(checkHostileRange())break;
   if(!route.length){arrive();break}`
);

// 4. Keep 10 fixed Fallout 2 AP bulb sockets aligned with HUD holes & strictly draining right-to-left
change(
  `  if (!active) { hoverAP16 = 0; $('#points').innerHTML = Array.from({ length: Rules.maxAP }, () => '<i></i>').join(''); $('#ap').textContent = ''; return; }`,
  `  if (!active) { hoverAP16 = 0; $('#points').innerHTML = Array.from({ length: 10 }, () => '<i></i>').join(''); $('#ap').textContent = ''; return; }`
);
change(
  `  $('#points').innerHTML = Array.from({ length: Rules.maxAP }, (_, i) => '<i class="' + (i < c.ap ? 'lit' : '') + '"></i>').join('');`,
  `  $('#points').innerHTML = Array.from({ length: 10 }, (_, i) => '<i class="' + (i < Math.min(10, c.ap) ? 'lit' : '') + '"></i>').join('');`
);

// 5. Never disappear the red hex cursor on click or while walking (keep live cursor visible under pointer at all times in move mode)
change(
  `  if(!path.length){
    if(yardMode16==='move'&&!tracked&&!pointer&&worldMouse16&&field.classList.contains('pointing')&&(!c.active||active)){
      ctx.save();ctx.globalAlpha=.85;drawHex(worldMouse16,'active');
      ctx.font='bold 24px CRT';ctx.textAlign='center';ctx.fillStyle='#ff6a4d';ctx.lineWidth=4;ctx.strokeStyle=hexEdge;
      ctx.strokeText('×',worldMouse16.x,worldMouse16.y+8);ctx.fillText('×',worldMouse16.x,worldMouse16.y+8);ctx.restore();
    }
    return;
  }
  ctx.save();ctx.fillStyle=hexRed;ctx.strokeStyle=hexEdge;ctx.lineWidth=1.6;
  if(gridOn||active)for(const cell of path.slice(0,-1)){ctx.beginPath();ctx.arc(cell.x,cell.y,3.3,0,6.29);ctx.fill();ctx.stroke()}
  const end=path.at(-1),over=active&&path.length>c.ap;
  drawHex(end,route.length?'destination':'active');
  if(active){
    ctx.font='bold 24px CRT';ctx.textAlign='center';ctx.fillStyle=over?'#ff895c':'#dbffa9';ctx.lineWidth=4;
    ctx.strokeText(over?'×':path.length,end.x,end.y+8);ctx.fillText(over?'×':path.length,end.x,end.y+8);
  }else if(!route.length&&(shiftPeek16||alwaysRun16)){
    ctx.font='bold 16px Panel';ctx.textAlign='center';ctx.fillStyle='#ffe28a';ctx.lineWidth=3.5;ctx.strokeStyle='#181005';
    ctx.strokeText('RUN',end.x,end.y+6);ctx.fillText('RUN',end.x,end.y+6);
  }
  ctx.restore();`,
  `  const showLiveHex=yardMode16==='move'&&!tracked&&!modal.open&&!motion20&&!gate18&&!(c.active&&c.attackMode&&hasWeaponOrFist20())&&(!c.active||c.turn==='player');
  if(!path.length){
    const live=pointer||worldMouse16;
    if(showLiveHex&&live&&field.classList.contains('pointing')){
      ctx.save();drawHex(live,'active');
      if(active){
        const stepCost=state.crippled==='leg'?2:1;
        const near=pointer||(state.room?indoors(worldMouse16.x,worldMouse16.y):nearest(worldMouse16.x,worldMouse16.y));
        const bp=near&&near!==player.cell?accessiblePath(player.cell,near):[];
        const apNeed=Math.min(bp.length*stepCost,Math.floor(c.ap/stepCost)*stepCost);
        const label=near===player.cell?'':(bp.length?(apNeed>0?String(apNeed):'×'):'×');
        if(label){
          ctx.font='bold 24px CRT';ctx.textAlign='center';ctx.fillStyle=label==='×'?'#ff895c':'#dbffa9';ctx.lineWidth=4;ctx.strokeStyle=hexEdge;
          ctx.strokeText(label,live.x,live.y+8);ctx.fillText(label,live.x,live.y+8);
        }
      }
      ctx.restore();
    }
    return;
  }
  ctx.save();ctx.fillStyle=hexRed;ctx.strokeStyle=hexEdge;ctx.lineWidth=1.6;
  if(gridOn||active)for(const cell of path.slice(0,-1)){ctx.beginPath();ctx.arc(cell.x,cell.y,3.3,0,6.29);ctx.fill();ctx.stroke()}
  const end=path.at(-1),stepCost=state.crippled==='leg'?2:1,cost=path.length*stepCost,over=active&&cost>c.ap;
  drawHex(end,route.length?'destination':'active');
  if(active){
    const shown=over?(c.ap>=stepCost?Math.floor(c.ap/stepCost)*stepCost:'×'):cost;
    ctx.font='bold 24px CRT';ctx.textAlign='center';ctx.fillStyle=shown==='×'?'#ff895c':'#dbffa9';ctx.lineWidth=4;
    ctx.strokeText(shown,end.x,end.y+8);ctx.fillText(shown,end.x,end.y+8);
  }else if(!route.length&&(shiftPeek16||alwaysRun16)){
    ctx.font='bold 16px Panel';ctx.textAlign='center';ctx.fillStyle='#ffe28a';ctx.lineWidth=3.5;ctx.strokeStyle='#181005';
    ctx.strokeText('RUN',end.x,end.y+6);ctx.fillText('RUN',end.x,end.y+6);
  }
  // Keep the red hexagon cursor visible under the pointer even on click & while walking!
  const liveHex=pointer||worldMouse16;
  if(route.length&&showLiveHex&&liveHex&&liveHex!==end){
    drawHex(liveHex,'active');
  }
  ctx.restore();`
);

// 5b. Don't wipe live cursor on combat start, attack, fire, or end turn (only pointerleave/reset clears it)
change(
  "  if(c.active)return true;\n  startAudio();hint('');pointer=null;closeYardMenu16();",
  "  if(c.active)return true;\n  startAudio();hint('');closeYardMenu16();"
);
change(
  "  if(!startCombat())return;\n  hint('');pointer=null;",
  "  if(!startCombat())return;\n  hint('');"
);
change(
  "  c.guard=c.ap;c.ap=0;c.turn='enemy';hint('');pointer=null;",
  "  c.guard=c.ap;c.ap=0;c.turn='enemy';hint('');"
);
change(
  "||!armed18()||!state.rounds||!f.hp||!spend(mode.ap))return;\n  pointer=null;hint('');",
  "||!armed18()||!state.rounds||!f.hp||!spend(mode.ap))return;\n  hint('');"
);

// Validate every <script> block & verify ZERO private audio embedded in public HTML
let scripts = 0;
for (const m of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)) {
  new Function(m[1]);
  scripts++;
}
assert(!html.includes('LAST_DRAW_BAKED_SFX ='), 'Public HTML must never embed private audio');
assert(!html.includes('LAST_DRAW_BAKED_EXTRAS32 ='), 'Public HTML must never embed private extra audio');

const outFile = 'Last_Draw_36.html';
fs.writeFileSync('../' + outFile, html);
fs.writeFileSync('../' + outFile + '.sha256', sha(html) + '  ' + outFile + '\n');
console.log(outFile, 'scripts=' + scripts, 'bytes=' + Buffer.byteLength(html), 'sha256=' + sha(html));
