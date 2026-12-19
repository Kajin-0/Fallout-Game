'use strict';
const fs = require('node:fs'), assert = require('node:assert/strict'), crypto = require('node:crypto');
process.chdir(__dirname);

const read = f => fs.readFileSync(f, 'utf8');
const sha = s => crypto.createHash('sha256').update(s).digest('hex');

let html = read('../Last_Draw_36.html');
assert.equal(sha(html), '6353919f3fec175b2d964d5a1ec07eebf533690eba9e7dcb7386d380d49a6099', 'Expected exact Build 36 base HTML');

function change(old, next) {
  const i = html.indexOf(old);
  assert(i >= 0 && html.indexOf(old, i + 1) === -1, 'Ambiguous or missing anchor: ' + old.slice(0, 100));
  html = html.slice(0, i) + next + html.slice(i + old.length);
}

// 0. Update page title to Build 37
html = html.replace(/<title>.*?<\/title>/, s => s.replace('Build 36', 'Build 37'));

// 1. Classic Fallout 2 Enemy-Turn "Wait" Watch Cursor CSS (custom SVG url, zero OS default cursor)
{
  const headEnd = html.indexOf('</head>');
  const styleClose = html.lastIndexOf('</style>', headEnd);
  assert(styleClose > 0 && styleClose < headEnd, 'Missing </style> in <head>');
  const waitCss = `
/* === Build 37: Classic Fallout 2 Enemy-Turn Brass Watch / Wait Cursor === */
#field.enemy-turn37:not(.dragging27):not([data-pan-edge]),
#field.enemy-turn37:not(.dragging27):not([data-pan-edge]) #enemy{
  cursor:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 32 32'%3E%3Crect x='11' y='2' width='10' height='4' rx='1.5' fill='%238c6e34' stroke='%23161006' stroke-width='1.5'/%3E%3Crect x='11' y='26' width='10' height='4' rx='1.5' fill='%238c6e34' stroke='%23161006' stroke-width='1.5'/%3E%3Ccircle cx='16' cy='16' r='10.5' fill='%231e1910' stroke='%23161006' stroke-width='2.4'/%3E%3Ccircle cx='16' cy='16' r='9' fill='%2315120c' stroke='%23d4ae58' stroke-width='1.8'/%3E%3Ccircle cx='16' cy='16' r='6.8' fill='%2310200f' stroke='%23594722' stroke-width='1'/%3E%3Cpath d='M16 16V11.2M16 16L19.6 18.2' stroke='%23a6ff5c' stroke-width='1.9' stroke-linecap='round'/%3E%3Ccircle cx='16' cy='16' r='1.3' fill='%23ffe99c'/%3E%3C/svg%3E") 16 16, wait !important;
}
#field.enemy-turn37 #cursor16,
#field.enemy-turn37 #reticle{display:none!important}
`;
  html = html.slice(0, styleClose) + waitCss + html.slice(styleClose);
}
change(
  `  $('#field').classList.toggle('fighting', active);`,
  `  $('#field').classList.toggle('fighting', active);
  $('#field').classList.toggle('enemy-turn37', active && c.turn !== 'player');`
);

// 2. Never draw a red hexagon underneath the player (skip player.cell in all 3 drawHex branches)
change(
  `  if(!path.length){
    const live=pointer||worldMouse16;
    if(showLiveHex&&live&&field.classList.contains('pointing')){
      ctx.save();drawHex(live,'active');`,
  `  if(!path.length){
    const live=pointer||worldMouse16;
    if(showLiveHex&&live&&live!==player.cell&&field.classList.contains('pointing')){
      ctx.save();drawHex(live,'active');`
);
change(
  `  const end=path.at(-1),stepCost=state.crippled==='leg'?2:1,cost=path.length*stepCost,over=active&&cost>c.ap;
  drawHex(end,route.length?'destination':'active');`,
  `  const end=path.at(-1),stepCost=state.crippled==='leg'?2:1,cost=path.length*stepCost,over=active&&cost>c.ap;
  if(end!==player.cell)drawHex(end,route.length?'destination':'active');`
);
change(
  `  const liveHex=pointer||worldMouse16;
  if(route.length&&showLiveHex&&liveHex&&liveHex!==end){
    drawHex(liveHex,'active');
  }`,
  `  const liveHex=pointer||worldMouse16;
  if(route.length&&showLiveHex&&liveHex&&liveHex!==end&&liveHex!==player.cell){
    drawHex(liveHex,'active');
  }`
);

// 3. Allow motion20 in battle/room when requested (for Stimpak/item use & corpse/drop crouch pickup) + add playMotion37 helper
change(
  ` closeYardMenu16();clearTimeout(yardHold16);pointer=swipe=null;`,
  ` closeYardMenu16();clearTimeout(yardHold16);swipe=null;`
);
change(
  `function step20(dt){
 const m=motion20;
 if(m.owner!==state||inBattle()||state.room){motion20=null;return}`,
  `function playMotion37(kind,commit,present=null,opts={}){
 if(motion20||gate18||!ready)return false;
 const pickup=kind==='pickup';
 closeYardMenu16();clearTimeout(yardHold16);swipe=null;
 field.classList.remove('shift-peek');shiftPeek16=false;clearSight();hint('');
 const armed=!opts.allowBattle&&armed18();
 motion20={id:kind,owner:state,commit,present,contact:false,clock:0,dx:0,dy:0,step:0,
  allowBattle:!!opts.allowBattle,allowRoom:!!opts.allowRoom,
  frames:pickup?9:11,first:pickup?400:409,at:pickup?4:5,
  lead:armed?.48:0,pose:armed?305:pickup?400:409};
 previous=performance.now();
 step20(0);
 syncAttackMode();renderScene16();
 return true;
}
function step20(dt){
 const m=motion20;
 if(m.owner!==state||(!m.allowBattle&&inBattle())||(!m.allowRoom&&state.room)){motion20=null;return}`
);

// 3b. Wire 9-frame 3D crouch pickup animation when looting the dead Radscorpion
change(
  `  if(plan?.corpse){
    const f=plan.corpse;plan=null;
    if($('#modal').open||f!==searchableCorpse(state))return;
    if(player.cell!==f.cell){
      if(!player.cell.near.includes(f.cell))return;
      player.dir=Math.sign(f.x-player.x)||player.dir;
      player.row=Math.sign(f.y-player.y);
    }
    openLoot();return;
  }`,
  `  if(plan?.corpse){
    const f=plan.corpse;plan=null;
    if($('#modal').open||f!==searchableCorpse(state))return;
    if(player.cell!==f.cell){
      if(!player.cell.near.includes(f.cell))return;
      player.dir=Math.sign(f.x-player.x)||player.dir;
      player.row=Math.sign(f.y-player.y);
    }
    if(!reduced&&playMotion37('pickup',()=>{},()=>{if(!$('#modal').open&&f===searchableCorpse(state))openLoot()}))return;
    openLoot();return;
  }`
);

// 4. Wire 11-frame 3D Use animation when using a Stimpak (or Nuka-Cola / Antidote) outside Inventory!
change(
  ` if(goods[id].heal){
   if(state.hp<state.maxHP&&!fromPack&&!spend(Rules.price(id)))return;
   const before=state.bag[id],message=consume(state,id,state.active);
   if(fromPack)inventory(id);else hide();
   update(message);audio.play(before>state.bag[id]?'pickup':'denied');return;
 }`,
  ` if(goods[id].heal){
   const canHeal=state.hp<state.maxHP||(id==='antidote'&&state.poison>0);
   if(!fromPack&&canHeal){
     if(!spend(Rules.price(id)))return;
     const applyHeal=()=>{
       const before=state.bag[id],hp0=state.hp,message=consume(state,id,state.active);
       const gained=state.hp-hp0;
       update(message);
       audio.play(before>state.bag[id]?'pickup':'denied');
       if(gained>0&&typeof spawnFloat16==='function')spawnFloat16(player,'+'+gained+' HP','heal');
     };
     hide();
     if(!reduced&&playMotion37('use',applyHeal,null,{allowBattle:true,allowRoom:true}))return;
     applyHeal();return;
   }
   if(state.hp<state.maxHP&&!fromPack&&!spend(Rules.price(id)))return;
   const before=state.bag[id],message=consume(state,id,state.active);
   if(fromPack)inventory(id);else hide();
   update(message);audio.play(before>state.bag[id]?'pickup':'denied');return;
 }`
);

// 5. Classic Fallout 2 Toggle Hotkeys (I closes Inventory, C closes Character, P/L closes Pip-Boy, S closes Skilldex)
change(
  ` if(modal.open){if(modal.classList.contains('loot22'))return;if(modal.classList.contains('inventory')){const bag=$('.bag16');if(bag&&!bag.contains(e.target))bag.onkeydown(e);return;}if(/^[1-9]$/.test(k))$('.choices').children[Number(k)-1]?.click();return}`,
  ` if(modal.open){
   if(k==='i'&&modal.classList.contains('inventory')){e.preventDefault();modal.querySelector('.done,.close')?.click()||leave();return;}
   if(k==='c'&&modal.classList.contains('record')){e.preventDefault();leave();return;}
   if((k==='p'||k==='l')&&/Pip-Boy/i.test(pane.textContent)){e.preventDefault();leave();return;}
   if(k==='s'&&/Skilldex/i.test(pane.textContent)){e.preventDefault();leave();return;}
   if(modal.classList.contains('loot22'))return;
   if(modal.classList.contains('inventory')){const bag=$('.bag16');if(bag&&!bag.contains(e.target))bag.onkeydown(e);return;}
   if(/^[1-9]$/.test(k))$('.choices').children[Number(k)-1]?.click();
   return;
 }`
);

// 6. Keep red hex cursor alive across opening/closing modals & transitions (don't wipe pointer inside hide/inventory/loot/show/transition18)
change(
  `function hide(){
  onExit=null;closeYardMenu16();if(modal.contains(document.activeElement))document.activeElement.blur();if(modal.open)modal.close();hint('');pointer=null;if(ready)renderScene16();
}`,
  `function hide(){
  onExit=null;closeYardMenu16();if(modal.contains(document.activeElement))document.activeElement.blur();if(modal.open)modal.close();hint('');if(ready)renderScene16();
}`
);
change(
  `function inventory(selection){\n hint('');pointer=null;`,
  `function inventory(selection){\n hint('');`
);
change(
  ` hint('');pointer=null;startAudio();audio.play('lootOpen');`,
  ` hint('');startAudio();audio.play('lootOpen');`
);
change(
  `function show(eyebrow,title,copy,choices=[],extra='',type='',back=null){\n  hint('');pointer=null;`,
  `function show(eyebrow,title,copy,choices=[],extra='',type='',back=null){\n  hint('');`
);
change(
  ` pointer=swipe=null;\n if(from!==to||gear){`,
  ` swipe=null;\n if(from!==to||gear){`
);

// Validate every <script> block & verify ZERO private audio embedded in public HTML
let scripts = 0;
for (const m of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)) {
  new Function(m[1]);
  scripts++;
}
assert(!html.includes('LAST_DRAW_BAKED_SFX ='), 'Public HTML must never embed private audio');
assert(!html.includes('LAST_DRAW_BAKED_EXTRAS32 ='), 'Public HTML must never embed private extra audio');

const outFile = 'Last_Draw_37.html';
fs.writeFileSync('../' + outFile, html);
fs.writeFileSync('../' + outFile + '.sha256', sha(html) + '  ' + outFile + '\n');
console.log(outFile, 'scripts=' + scripts, 'bytes=' + Buffer.byteLength(html), 'sha256=' + sha(html));
