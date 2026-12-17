'use strict';
// Build 23: Authentic Fallout 2 Combat Audio Overhaul (Colt 10mm bark, crisp punch/kick
// swings & impacts, Radscorpion injured cry MASCRPAO, exact fallout2-ce weapon stems,
// and in-browser .zip pack import for official Fallout 2 SFX/Music archives) on top of Build 22.
const fs = require('node:fs'), crypto = require('node:crypto'), assert = require('node:assert/strict');
process.chdir(__dirname);
const read = f => fs.readFileSync(f, 'utf8');
const sha = v => crypto.createHash('sha256').update(v).digest('hex');

const base = read('../Fallout-Game/Last_Draw_22.html');
assert.equal(sha(base), '398f9f69a565085cef81f0843f545999e89d85ab2eb8a00ffb0a968777f46fbe', 'Unexpected Last_Draw_22.html hash');

const lines = base.split('\n');
let s = lines.map((l, i) => l.length > 100000 ? '@@ASSET' + i + '@@' : l).join('\n');

function patch(a, b) {
  const i = s.indexOf(a);
  assert(i !== -1 && s.indexOf(a, i + 1) === -1, 'Missing or ambiguous anchor: ' + a.slice(0, 96));
  s = s.slice(0, i) + b + s.slice(i + a.length);
}

// 1. Version tag & cleaner SFX bus headroom (0.75 -> 0.88 so gunshots/hits punch clearly without clipping).
patch('content="21-real"', 'content="23-real"');
patch('this.mix.gain.value = .75;', 'this.mix.gain.value = .88;');

// 2. Fix makeImpact(a):
//    - Separate 10mm pistol gunshot (pistol18) from bullet impact (bulletHit at +42 ms) — never layer melee punch/miss on top of a gunshot!
//    - Play authentic Radscorpion injured cry (foeHit -> MASCRPAO/MASCRPAP) whenever the radscorpion takes non-lethal damage from pistol, punch, or kick!
patch(`function makeImpact(a){
  const c=state.combat,f=c.foe,mine=unarmed(a.kind)||a.kind==='pistol';
  if(a.kind==='pistol'){state.rounds--;audio.play('pistol18')}
  const hit=a.pending||(mine?Rules.strike(a.mode,a.part,state.profile):rollCounter(a.kind));
  a.contact=true;a.result=hit;
  const target=mine?f:player;
  const hp=mine?f:state;
  hp.hp=Math.max(0,hp.hp-hit.damage);
  const effect=mine&&hit.effect&&!f[hit.effect]?hit.effect:'';
  if(effect)f[effect]=true;
  const cue=mine?(!hit.hit?'miss':hit.critical?'critical':'impact'):
    !hit.hit?'dodge':a.reaction==='hit1'?'recoil':'brace';
  audio.play(cue,a.kind);`,`function makeImpact(a){
  const owner=state,c=state.combat,f=c.foe,mine=unarmed(a.kind)||a.kind==='pistol';
  const hit=a.pending||(mine?Rules.strike(a.mode,a.part,state.profile):rollCounter(a.kind));
  a.contact=true;a.result=hit;
  const target=mine?f:player;
  const hp=mine?f:state;
  hp.hp=Math.max(0,hp.hp-hit.damage);
  const effect=mine&&hit.effect&&!f[hit.effect]?hit.effect:'';
  if(effect)f[effect]=true;
  if(a.kind==='pistol'){
    state.rounds--;
    audio.play('pistol18');
    if(hit.hit){
      setTimeout(()=>{if(state===owner&&audio.enabled)audio.play(hit.critical?'critical':'bulletHit','pistol')},42);
    }
  }else{
    const cue=mine?(!hit.hit?'miss':hit.critical?'critical':'impact'):
      !hit.hit?'dodge':a.reaction==='hit1'?'recoil':'brace';
    audio.play(cue,a.kind);
  }`);

patch(`  if(mine&&hit.hit&&f.hp===0){`,
`  if(mine&&hit.hit&&hit.damage>0&&f.hp>0){
    const hurtDelay=a.kind==='pistol'?74:54;
    setTimeout(()=>{if(state===owner&&audio.enabled)audio.play('foeHit',hit.critical?'heavy':'normal')},hurtDelay);
  }
  if(mine&&hit.hit&&f.hp===0){`);

// 3. Fix EffectBank.resolve fallback for pistol criticals (use bulletHit instead of punch impact).
patch("critical: [action === 'kick' ? 'kickImpact' : 'impact'],",
  "critical: [action === 'pistol' ? 'bulletHit' : action === 'kick' ? 'kickImpact' : 'impact'],");

// 4. Enable direct .zip import right inside Sound effects & Music tracks dialogs!
patch("'Select unzipped Fallout 2 WAV folders (Interface, Humans, Weapons, Radscorpion) with Match by filename to auto-assign cues at once. Files stay local in this browser.'",
  "'Select Fallout 2 WAV folders OR Spriters Resource .zip packs (Weapons.zip, Humans.zip, Radscorpion.zip, Interface.zip) with Match by filename to auto-assign official cues at once. Files stay local in this browser.'");
patch("['Choose folder…', pickDir, 'gold'], ['Choose files.', pick], ['Preview.', preview]",
  "['Choose folder…', pickDir, 'gold'], ['Choose files / .zip…', pick], ['Preview.', preview]");
patch("['Choose folder…', pickDir, 'gold'], ['Choose files.', pick], ['Restore Gold Slouch.', confirmReset]",
  "['Choose folder…', pickDir, 'gold'], ['Choose files / .zip…', pick], ['Restore Gold Slouch.', confirmReset]");
patch(`'<input id="fx-files" hidden type="file" accept=".wav,.ogg,.mp3,.flac,.m4a" multiple>' +
      '<input id="fx-dir"`,
  `'<input id="fx-files" hidden type="file" accept=".wav,.ogg,.mp3,.flac,.m4a,.zip" multiple>' +
      '<input id="fx-dir"`);
patch(`buttons[1].lastElementChild.textContent = select.value ? 'Choose file.' : 'Choose files.';
      status.textContent = bank.busy ? 'Reading sounds…'`,
  `buttons[1].lastElementChild.textContent = select.value ? 'Choose file.' : 'Choose files / .zip…';
      status.textContent = bank.busy ? 'Reading sounds…'`);
patch(`buttons[1].lastElementChild.textContent = select.value ? 'Choose file.' : 'Choose files.';
      status.textContent = bank.busy ? 'Reading tracks…'`,
  `buttons[1].lastElementChild.textContent = select.value ? 'Choose file.' : 'Choose files / .zip…';
      status.textContent = bank.busy ? 'Reading tracks…'`);
patch("input.onchange = () => { if (input.files.length) bank.load(Array.from(input.files), select.value, sound.ctx); };",
  "input.onchange = async () => { if (input.files.length) bank.load(await expandAudioInputs22(input.files), select.value, sound.ctx); };");
patch("dirInput.onchange = () => { if (dirInput.files.length) bank.load(Array.from(dirInput.files), '', sound.ctx); };",
  "dirInput.onchange = async () => { if (dirInput.files.length) bank.load(await expandAudioInputs22(dirInput.files), '', sound.ctx); };");

patch('<input id="mu-files" hidden type="file" accept=".wav,.ogg,.mp3,.flac,.m4a" multiple>',
  '<input id="mu-files" hidden type="file" accept=".wav,.ogg,.mp3,.flac,.m4a,.zip" multiple>');
patch("input.onchange = () => { if (input.files.length) bank.load(Array.from(input.files), select.value, sound); };",
  "input.onchange = async () => { if (input.files.length) bank.load(await expandAudioInputs22(input.files), select.value, sound); };");
patch("dirInput.onchange = () => { if (dirInput.files.length) bank.load(Array.from(dirInput.files), '', sound); };",
  "dirInput.onchange = async () => { if (dirInput.files.length) bank.load(await expandAudioInputs22(dirInput.files), '', sound); };");

// 5. Inject src/audio23.js right before wireYardControls16() so it patches EffectBank.events & Soundscape cleanly.
patch("wireYardControls16();\nboot().catch(e=>startupProblem(e));",
  read('src/audio23.js') + "\nwireYardControls16();\nboot().catch(e=>startupProblem(e));");

// Rehydrate asset lines & write Last_Draw_23.html.
const out = s.replace(/@@ASSET(\d+)@@/g, (_, idx) => lines[Number(idx)]);
fs.writeFileSync('Last_Draw_23.html', out);
const digest = sha(out);
fs.writeFileSync('Last_Draw_23.html.sha256', digest + '  Last_Draw_23.html\n');
console.log('Last_Draw_23.html', Buffer.byteLength(out), digest);
