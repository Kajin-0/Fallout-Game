'use strict';
// Playwright QA verifying bonded-servant role clarity across opening lines,
// Bond Plate, Pip-Boy Legal Status, cast dialogue, South Highway perimeter hold,
// and missed Day 1 roll-call friction.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const out = process.env.GATE_PROOF;
if (!out) throw Error('Set GATE_PROOF outside Git');
fs.mkdirSync(out, { recursive: true });

const target = process.argv[2] || path.resolve(__dirname, '../index.html');

require('../../build22/browser.cjs')(target, out, async ({ p, ev, snap }) => {
  p.setDefaultTimeout(16000);
  await ev(() => { restart({ keepCharacter: false }); hide(); });

  // 1. Opening CRT monitor shows the core premise immediately without scrolling off-screen
  const bootCheck = await ev(() => ({
    histLen: state.history.length,
    line0: state.history[0] || '',
    line1: state.history[1] || '',
    oldline: $('#oldline')?.textContent || '',
    event: $('#event')?.textContent || '',
    bondDesc: goods.bondReceipt.description,
    bondTx: goods.bondReceipt.transcript
  }));
  assert.equal(bootCheck.histLen, 2, 'Opening pushes exactly 2 concise monitor lines so both fit on-screen');
  assert(bootCheck.line0.includes('Lot #09') && bootCheck.line0.includes('bonded servant') && bootCheck.line0.includes('re-auction'),
    'First monitor line establishes bonded servant role & 3-day auction: ' + bootCheck.line0);
  assert(bootCheck.bondTx.includes('Charter Section 9') && bootCheck.bondTx.includes('Citizen Calloway') && bootCheck.bondTx.includes('200-cap runaway bounty'),
    'Bond Plate transcript explains Section 9, Calloway, outer-ring leash & highway bounty');
  await snap('01_opening_monitor');
  console.log('PASS 1: opening 2-line monitor & upgraded Bond Plate');

  // 2. Pip-Boy Status displays dynamic Legal Status & Permitted Zones (Leash)
  await ev(() => openPipBoy21('status'));
  const pipBefore = await ev(() => pane.textContent);
  assert(pipBefore.includes('Legal Status: Bonded Servant — Lot #09') && pipBefore.includes('Permitted Zones: Outer Ring only'),
    'Pip-Boy Status surfaces Legal Status & Permitted Zones cleanly');
  await ev(() => { state.story.downtownCleared = true; state.bag.downtownPass = 1; openPipBoy21('status'); });
  const pipAfterPass = await ev(() => pane.textContent);
  assert(pipAfterPass.includes('Inner Downtown (20:00 curfew; South Highway barred'),
    'Pip-Boy Permitted Zones dynamically updates when Inner Day Pass is earned');
  await ev(() => { restart({ keepCharacter: false }); hide(); });
  console.log('PASS 2: Pip-Boy dynamic Legal Status & Permitted Zones');

  // 3. Processing Gate cast: Lindner ("am I a slave?", "Who was Calloway?"), Vance ("why aren't I in chains?"), Marta, Old Sneed, Roxy
  await ev(() => shiftTalk('clerk'));
  await p.locator('.choices button', { hasText: 'am I a slave' }).click();
  let txt = await ev(() => pane.textContent);
  assert(txt.includes('Charter Section 9') && txt.includes('bonded servant'), 'Lindner gives Vault City euphemistic slavery reply');
  await p.locator('.choices button', { hasText: 'Back' }).click();
  await p.locator('.choices button', { hasText: 'Citizen Calloway' }).click();
  txt = await ev(() => pane.textContent);
  assert(txt.includes('two winters ago') && txt.includes('estate freeze'), 'Lindner explains Citizen Calloway & estate freeze');
  await ev(() => hide());

  await ev(() => talk());
  await p.locator('.choices button', { hasText: 'why aren’t I in chains' }).click();
  txt = await ev(() => pane.textContent);
  assert(txt.includes('automated turrets') && txt.includes('two-hundred-cap bounty'), 'Vance explains unchained outer-ring cage');
  await ev(() => hide());

  await ev(() => shiftTalk('cook'));
  await p.locator('.choices button', { hasText: 'bonded servants' }).click();
  txt = await ev(() => pane.textContent);
  assert(txt.includes('Stationery') && txt.includes('Mira'), 'Marta contrasts free caravaneers vs bonded servants');
  await ev(() => hide());

  await ev(() => shiftTalk('fitter'));
  await p.locator('.choices button', { hasText: 'hiking out the south gate' }).click();
  txt = await ev(() => pane.textContent);
  assert(txt.includes('south road wire') && txt.includes('two hundred caps'), 'Old Sneed explains why tunnels are needed');
  await ev(() => hide());

  await ev(() => talkWalker21());
  await p.locator('.choices button', { hasText: 'Vault 13 jumpsuit' }).click();
  txt = await ev(() => pane.textContent);
  assert(txt.includes('blue-and-yellow') && txt.includes('Citizen'), 'Roxy explains resentment of Vault blue');
  await ev(() => hide());
  console.log('PASS 3: Processing Gate cast (Lindner, Vance, Marta, Old Sneed, Roxy) answer core role questions');

  // 4. Outer Courtyard cast: Bram, Dr. Lin, Clerk Taggart, Sergeant Stark + Officer Barkus (verify no ReferenceError!)
  await ev(() => { travelToZone('outerCourtyard', [1190, 685]); hide(); });

  await ev(() => runZoneAction('outerCourtyard', 'courtyardTrader'));
  await p.locator('.choices button', { hasText: 'Courtyard traders stay free' }).click();
  txt = await ev(() => pane.textContent);
  assert(txt.includes('tariff') && txt.includes('errand caps'), 'Bram explains free Courtyard outsider caste vs servants');
  await ev(() => hide());

  await ev(() => runZoneAction('outerCourtyard', 'followersMedic'));
  await p.locator('.choices button', { hasText: 'divide people out here' }).click();
  txt = await ev(() => pane.textContent);
  assert(txt.includes('Three rungs') && txt.includes('First-Tier Citizens'), 'Dr. Lin outlines 3-tier Vault City caste ladder');
  await ev(() => hide());

  await ev(() => runZoneAction('outerCourtyard', 'fieldClerk'));
  await p.locator('.choices button', { hasText: 'yellow stripe' }).click();
  txt = await ev(() => pane.textContent);
  assert(txt.includes('Mira carries free freight papers') && txt.includes('Lot #09'), 'Clerk Taggart contrasts free traveler vs bonded servant at counter');
  await ev(() => hide());

  await ev(() => runZoneAction('outerCourtyard', 'innerGateGuard'));
  await p.locator('.choices button', { hasText: 'why can’t I step through this gate' }).click();
  txt = await ev(() => pane.textContent);
  assert(txt.includes('outsider corral') && txt.includes('Vault City Proper'), 'Sergeant Stark defines Inner Gate boundary');
  await ev(() => hide());

  // Verify Officer Barkus in Corrections still opens cleanly without errors
  await ev(() => {
    state.story.downtownCleared = true; state.bag.downtownPass = 1;
    travelToZone('vcDowntown', [760, 480]); hide();
    runZoneAction('vcDowntown', 'correctionsGuard');
  });
  assert(await ev(() => modal.open && pane.textContent.includes('Officer Barkus')), 'Officer Barkus opens cleanly');
  await ev(() => hide());
  console.log('PASS 4: Courtyard cast (Bram, Dr. Lin, Taggart, Stark) + Corrections guard verified');

  // 5. South Highway World Map exit while collared shows in-world Perimeter Hold (and still allows Act II notes + preserves Act I complete path)
  await ev(() => {
    restart({ keepCharacter: false }); hide();
    checkZoneExitAccess({ kind: 'world' });
  });
  const holdText = await ev(() => pane.textContent);
  assert(holdText.includes('Leaving Vault City') && holdText.includes('LOT #09 — ACTIVE BOND') && holdText.includes('200-cap runaway bounty'),
    'Collared South Highway exit triggers in-world Perimeter Hold');
  await snap('02_south_perimeter_hold');
  await p.locator('.choices button', { hasText: 'ever get past this road' }).click();
  const waysText = await ev(() => pane.textContent);
  assert(waysText.includes('Second Auction') && waysText.includes('Old Sneed') && waysText.includes('Roxy'),
    'Perimeter sentry explains legal & off-book ways past the south wire');
  await p.locator('.choices button', { hasText: 'Act II Notes' }).click();
  assert(await ev(() => pane.textContent.includes('Act II Preview') && pane.textContent.includes('Barnaby Fitch')),
    'Act II notes remain reachable from Perimeter Hold');
  await ev(() => hide());

  // Once Act I is resolved, South Highway goes straight to Act II Preview
  await ev(() => {
    state.story.act1Outcome = 'reformist';
    checkZoneExitAccess({ kind: 'world' });
  });
  assert(await ev(() => pane.textContent.includes('Act I complete (REFORMIST)') && !pane.textContent.includes('ACTIVE BOND')),
    'Resolved Act I skips Perimeter Hold directly to Act II Preview');
  await ev(() => hide());
  console.log('PASS 5: South Highway in-world collar perimeter hold & resolved Act I handoff');

  // 6. Live missed Day 1 roll-call friction: skipping Lindner until Day 2 adds +1 Heat and prompts Vance warning
  const rollCheck = await ev(() => {
    restart({ keepCharacter: false }); hide();
    const audited0 = state.story.audited;
    const heat0 = state.story.heat;
    // Rest past midnight to Day 2 without checking in with Clerk Lindner
    openPipBoy21('rest');
    pane.querySelector('[data-rest="night"]').click();
    pane.querySelector('[data-rest="morning"]').click();
    hide();
    const outObj = {
      audited0,
      day: state.story.day,
      flagged: !!state.story.missedRollCallFlagged,
      heatDelta: state.story.heat - heat0,
      logged: state.history.some(h => /Missed Day 1 roll call/i.test(h))
    };
    talk();
    return outObj;
  });
  assert.equal(rollCheck.audited0, false);
  assert.equal(rollCheck.day, 2);
  assert.equal(rollCheck.flagged, true, 'Missed Day 1 roll call flags collar on Day 2');
  assert.equal(rollCheck.heatDelta, 1, 'Missed roll call adds +1 Heat');
  assert.equal(rollCheck.logged, true, 'Monitor logs missed roll call');
  const vanceRollWarn = await ev(() => pane.textContent);
  assert(vanceRollWarn.includes('hasn’t checked your collar off roll call'), 'Vance calls out missed roll call in greeting');
  await ev(() => hide());
  console.log('PASS 6: missed Day 1 roll-call Heat + Vance greeting warning');
}).catch(e => {
  console.error(e);
  process.exitCode = 1;
});
