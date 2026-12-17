'use strict';
const fs = require('node:fs'), assert = require('node:assert/strict'), crypto = require('node:crypto');
process.chdir(__dirname);

const read = f => fs.readFileSync(f, 'utf8');
const sha = s => crypto.createHash('sha256').update(s).digest('hex');

let html = read('../Last_Draw_33.html');
assert.equal(sha(html), '5ef932a10ef5176e0e67796a5ed3d5a77aa979c4ee074cfbf72f4094f19dca86', 'Expected exact Build 33 base HTML');

function change(old, next) {
  const i = html.indexOf(old);
  assert(i >= 0 && html.indexOf(old, i + 1) === -1, 'Ambiguous or missing anchor: ' + old.slice(0, 100));
  html = html.slice(0, i) + next + html.slice(i + old.length);
}

// 1. Update page title to Build 34
html = html.replace(/<title>.*?<\/title>/, s => s.replace('Build 33', 'Build 34'));

// 2. Remove the Build 32 unarmed fist/boot SVG icons & CSS overrides so #slot.unarmed shows clean centered Fallout 2 text
change(
  `/* Classic Fallout 2 brass-etched Punch / Kick icons inside unarmed #slot */
#deck.hud16 #slot.unarmed #slotart{
  display:grid!important;inset:12% 69% 12% 4%;place-items:center;opacity:.92;pointer-events:none
}
#deck.hud16 #slot.unarmed #slotart svg{
  width:100%;height:100%;max-width:5.4cqw;max-height:5.4cqw;
  filter:drop-shadow(.14cqw .2cqw .12cqw #0a0703cc)
}
#deck.hud16 #slot.unarmed #verb{
  left:31%;right:5%;text-align:center;font-size:2.08cqw
}
#deck.hud16.fighting #slot.unarmed #verb,#deck.hud16 #slot.unarmed.aimed #verb{
  left:31%;right:6%;top:40%
}

`,
  ''
);

change(
  `  // Classic Fallout 2 unarmed brass-etched HUD silhouettes (Punch fist & Kick boot) + 12-segment Ammo Bar renderer
  const UNARMED_SVG32 = {
    punch: \`<svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M13 24 c0-4 3-7 7-7 h24 c4.5 0 8 3 8 7.5 v13.5 c0 7.5-5.5 13-13.5 13 H26 c-7.2 0-13-4.8-13-12 Z" fill="#cfa247" stroke="#1b1205" stroke-width="3.2" stroke-linejoin="round"/>
      <path d="M22 17 v14 M31 17 v14 M40 17 v14" stroke="#2a1a05" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M14 33 c4-2.5 10-3 17-2.2 l8 1.2 c3 .5 4.8 2.8 4.2 5.4 c-.5 2.4-2.8 3.8-5.4 3.4 l-12.8-1.6" fill="#e2b95c" stroke="#1b1205" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M18 20.5 h26" stroke="#fff0b8" stroke-opacity=".45" stroke-width="1.8" stroke-linecap="round"/>
    </svg>\`,
    kick: \`<svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M14 14 l15-4 l6 22 l16 6 c4 1.5 6 5.2 4.8 9.2 c-1 3.4-4.2 5.4-8.2 5.2 L23 48 c-4.5-.6-7.6-3.6-8.6-8.2 L10 19 c-.6-2.6 1.2-4.4 4-5 Z" fill="#cfa247" stroke="#1b1205" stroke-width="3.2" stroke-linejoin="round"/>
      <path d="M17 44 l33 4.5" stroke="#3b2507" stroke-width="4" stroke-linecap="round"/>
      <path d="M22 18 l3 13 M28 29 l10 4" stroke="#fff0b8" stroke-opacity=".42" stroke-width="2" stroke-linecap="round"/>
    </svg>\`
  };

  window.syncSlotVisuals32 = function syncSlotVisuals32(id, isUnarmed) {
    const slot = $('#slot'), artEl = $('#slotart');
    if (!slot) return;
    if (isUnarmed && artEl) {
      artEl.hidden = false;
      artEl.innerHTML = UNARMED_SVG32[id === 'kick' ? 'kick' : 'punch'];
    }`,
  `  // Classic Fallout 2 12-segment vertical Ammo Bar renderer (unarmed #slot stays clean text-only)
  window.syncSlotVisuals32 = function syncSlotVisuals32(id, isUnarmed) {
    const slot = $('#slot'), artEl = $('#slotart');
    if (!slot) return;
    if (isUnarmed && artEl) {
      artEl.hidden = true;
      artEl.innerHTML = '';
    }`
);

// 3. Turn floating hit damage indicators outside the narration box back ON by default
change(
  '  window.classicHUD32 = true;',
  '  window.classicHUD32 = false;'
);

// Validate every <script> block & verify ZERO private audio embedded in public HTML
let scripts = 0;
for (const m of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)) {
  new Function(m[1]);
  scripts++;
}
assert(!html.includes('LAST_DRAW_BAKED_SFX ='), 'Public HTML must never embed private audio');
assert(!html.includes('LAST_DRAW_BAKED_EXTRAS32 ='), 'Public HTML must never embed private extra audio');
assert(!html.includes('UNARMED_SVG32'), 'Unarmed fist/boot SVG must be completely removed');

const outFile = 'Last_Draw_34.html';
fs.writeFileSync('../' + outFile, html);
fs.writeFileSync('../' + outFile + '.sha256', sha(html) + '  ' + outFile + '\n');
console.log(outFile, 'scripts=' + scripts, 'bytes=' + Buffer.byteLength(html), 'sha256=' + sha(html));
