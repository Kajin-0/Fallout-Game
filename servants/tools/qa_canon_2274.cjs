'use strict';
// Playwright QA verifying 2274 Fallout 1/2/3/NV canon fixes, Bottle Caps currency unification,
// Vault City constitutional lore (First Citizen deadlock, Barkus/Stark transfers, Pregnancy Cycles,
// Physical Purity exam check, Archive 2092 Richard Moreau), and Connar 2268 / Crate #409 fixes.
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

  // 1. P0 Currency unification: Fallout 2 Money ($) in Inventory, Barter UI, talking-head .th-caps, and Bram's lore
  await ev(() => { state.caps = 245; inventory(); });
  await p.locator('.bag16').click({ button: 'right', position: { x: 20, y: 20 } });
  await p.locator('.inv-pack [data-loot="caps"]').click();
  const invCaps = await ev(() => pane.querySelector('.inv-display')?.textContent || '');
  assert(invCaps.includes('Money') && invCaps.includes('$245') && invCaps.includes('NCR–Brotherhood War') && !invCaps.includes('Gold coins'),
    'Inventory displays Fallout 2 Money ($) with 2274 NCR–BoS War devaluation lore: ' + invCaps);
  await snap('01_inventory_bottle_caps');
  await ev(() => { hide(); travelToZone('outerCourtyard', [1190, 685]); hide(); });

  await ev(() => runZoneAction('outerCourtyard', 'courtyardTrader'));
  await p.locator('.choices button').first().click();
  const barterTxt = await ev(() => pane.textContent);
  assert(barterTxt.includes('$245') && !barterTxt.includes('245c') && !barterTxt.includes('NCR $') && !barterTxt.includes('NCR Dollars'),
    'Barter UI uses Fallout 2 $ money cleanly with zero NCR dollar or "c" mismatch: ' + barterTxt.slice(0, 260));
  await snap('02_barter_bottle_caps');
  await ev(() => hide());

  await ev(() => runZoneAction('outerCourtyard', 'courtyardTrader'));
  await p.locator('.choices button', { hasText: 'Courtyard traders stay free' }).click();
  let txt = await ev(() => pane.textContent);
  assert(txt.includes('gold reserves') && txt.includes('water-backed caps'), 'Bram explains why Bottle Caps replaced NCR paper');
  await ev(() => hide());
  console.log('PASS 1: Bottle Caps unified across Inventory, Barter, and Bram lore');

  // 2. P0 Hidden Valley (2276) -> Lost Hills / Mojave solar plant + softened Legion + Navarro ~2253 sacking
  const holoTx = await ev(() => goods.enclaveHolodisk.transcript);
  assert(holoTx.includes('2253.06') && holoTx.includes('Camp Navarro sacked by NCR'),
    'Navarro Patrol Log dates NCR sacking to 2253 (matching Arcade Gannon 2246 birth)');

  await ev(() => {
    state.story.downtownCleared = true; state.bag.downtownPass = 1;
    travelToZone('vcDowntown', [770, 790]); hide();
    runZoneAction('vcDowntown', 'deputyRook');
  });
  await p.locator('.choices button', { hasText: 'Mojave and Redding' }).click();
  txt = await ev(() => pane.textContent);
  assert(txt.includes('Lost Hills') && txt.includes('solar plant') && !txt.includes('Hidden Valley') && !txt.includes('Caesar'),
    'Castellano references Lost Hills, Elder Elijah solar plant, and subtle east-of-Colorado warlord');
  await ev(() => hide());

  await ev(() => {
    travelToZone('vcPerimeterRidge', [425, 795]); hide();
    state.bag.enclaveFragment = 1;
    runZoneAction('vcPerimeterRidge', 'haldenBos');
  });
  await p.locator('.choices button', { hasText: 'hiding up on a Vault City bluff' }).click();
  txt = await ev(() => pane.textContent);
  assert(txt.includes('Lost Hills') && txt.includes('Elder Elijah') && !txt.includes('Hidden Valley'),
    'Knight Torrence references Lost Hills lockdown & Elder Elijah solar plant (no Hidden Valley anachronism)');
  await p.locator('.choices button', { hasText: 'Fair enough' }).click();
  await p.locator('.choices button', { hasText: 'Cracked Enclave Relay Fragment' }).click();
  txt = await ev(() => pane.textContent);
  assert(txt.includes('twenty years back') && txt.includes('already slipped east'),
    'Knight Torrence frames Enclave Raven Rock exodus as ~20 years prior after Navarro fell');
  await ev(() => hide());
  console.log('PASS 2: Hidden Valley, Legion, and Navarro/Raven Rock timelines canon-verified');

  // 3. P0 Vault 13-born paradox resolved (clerical tag + New Arroyo / diaspora origins + Dr. Troy)
  await ev(() => { restart({ keepCharacter: false }); hide(); });
  const bondTx = await ev(() => goods.bondReceipt.transcript);
  assert(bondTx.includes('emptied in 2242'), 'Bond Plate notes Vault 13 emptied in 2242');
  await ev(() => terminal());
  txt = await ev(() => pane.textContent);
  assert(txt.includes('CLERICAL TAG') && !txt.includes('VAULT 13-BORN'), 'Terminal uses CLERICAL TAG instead of VAULT 13-BORN');
  await ev(() => hide());

  await ev(() => {
    state.story.origin = 'expelled';
    state.story.vault8Access = true;
    travelToZone('vcVault8', [615, 445]); hide();
    runZoneAction('vcVault8', 'drTroy');
  });
  await p.locator('.choices button', { hasText: 'Overseer locked' }).click();
  txt = await ev(() => pane.textContent);
  assert(txt.includes('Vault 13 emptied in ’42') && txt.includes('pushing eighty'),
    'Dr. Troy references 2242 Vault 13 evacuation, 2161 Vault Dweller, and his own ~80-year age');
  await ev(() => hide());
  console.log('PASS 3: Vault 13-born paradox & Dr. Troy age/continuity verified');

  // 4. P1/P2 Vault City Lore: First Citizen deadlock, Stark & Barkus veteran transfers, Halvorsen Section 9 distortion
  await ev(() => { restart({ keepCharacter: false }); hide(); shiftTalk('clerk'); });
  await p.locator('.choices button', { hasText: 'Who is First Citizen' }).click();
  txt = await ev(() => pane.textContent);
  assert(txt.includes('Lynette') && txt.includes('McClure') && txt.includes('deadlocked'),
    'Clerk Lindner explains First Citizen chair deadlock since McClure passed');
  await ev(() => hide());

  await ev(() => shiftTalk('cook'));
  await p.locator('.choices button', { hasText: 'bonded servants' }).click();
  txt = await ev(() => pane.textContent);
  assert(txt.includes('Lynette’s day') && txt.includes('Halvorsen'),
    'Marta distinguishes old clean-hands Allocation from Halvorsen’s raids & Council-floor auctions');
  await ev(() => hide());

  await ev(() => { travelToZone('outerCourtyard', [1190, 685]); hide(); runZoneAction('outerCourtyard', 'innerGateGuard'); });
  await p.locator('.choices button', { hasText: 'command Corrections' }).click();
  txt = await ev(() => pane.textContent);
  assert(txt.includes('Thirty-three years ago') && txt.includes('Pushing seventy'),
    'Sergeant Stark explains veteran rotation from Corrections to Inner Gate');
  await ev(() => hide());

  await ev(() => {
    state.story.downtownCleared = true; state.bag.downtownPass = 1;
    travelToZone('vcDowntown', [760, 480]); hide();
    runZoneAction('vcDowntown', 'correctionsGuard');
  });
  txt = await ev(() => pane.textContent);
  assert(txt.includes('ran Servant Allocation for thirty years'),
    'Officer Barkus acknowledges 30-year Allocation history before Corrections transfer');
  await ev(() => hide());
  console.log('PASS 4: First Citizen deadlock, Halvorsen distortion, Stark & Barkus veteran transfers verified');

  // 5. P1/P2 Vault 8 Archives (Pregnancy Cycles + Richard Moreau / The Master) & Crate #409 origin reactivity
  await ev(() => {
    state.story.vault8Access = true;
    state.story.phyllisCode = true;
    state.story.origin = 'outsideBorn';
    travelToZone('vcVault8', [615, 445]); hide();
    runZoneAction('vcVault8', 'vault8Computer');
  });
  await p.locator('.choices button', { hasText: 'Archive 2272' }).click();
  txt = await ev(() => pane.textContent);
  assert(txt.includes('Auto-Doc pregnancy cycles') && txt.includes('zero live Citizen births') && txt.includes('103-Citizen'),
    'Calloway Archive 2272 cites canon Auto-Doc pregnancy cycles & 103-Citizen bottleneck');
  await p.locator('.choices button', { hasText: 'Back to Mainframe' }).click();
  await p.locator('.choices button', { hasText: 'Archive 2092' }).click();
  txt = await ev(() => pane.textContent);
  assert(txt.includes('MOREAU, RICHARD') && txt.includes('RICHARD GREY') && await ev(() => !!state.story.moreauArchiveRead),
    'Vault 8 Archive 2092 includes Fallout 1 Richard Moreau / The Master easter egg');
  await ev(() => hide());

  await ev(() => runZoneAction('vcVault8', 'vault8WaterChips'));
  await p.locator('.choices button', { hasText: 'ARCHIVE-08-CALLOWAY' }).click();
  txt = await ev(() => pane.textContent);
  assert(txt.includes('your parents never got to see'),
    'Crate #409 varies closing line for outsideBorn origin');
  await ev(() => hide());
  console.log('PASS 5: Vault 8 Pregnancy Cycles, Archive 2092 (Richard Moreau), and Crate #409 reactivity verified');

  // 6. P2 Citizenship Test Physical Purity Screen (blocks rads/addiction without burning attempt, passes clean!)
  await ev(() => {
    restart({ keepCharacter: false }); hide();
    state.profile.intelligence = 9;
    state.profile.perception = 9;
    state.profile.luck = 9;
    state.rads = 120; // Mild radiation sickness!
    travelToZone('vcCouncil', [985, 625]); hide();
    runZoneAction('vcCouncil', 'proconsulExam');
  });
  await p.locator('.choices button', { hasText: 'take the Vault City Citizenship Test' }).click();
  txt = await ev(() => pane.textContent);
  assert(txt.includes('PHYSICAL PURITY HOLD') && txt.includes('120 rem') && await ev(() => !state.story.citizenshipAttempted),
    'Mercer bioscan halts irradiated applicant without burning one-shot Citizenship Test attempt');
  await ev(() => { hide(); state.rads = 0; state.chems.addicted.jet = true; runZoneAction('vcCouncil', 'proconsulExam'); });
  await p.locator('.choices button', { hasText: 'take the Vault City Citizenship Test' }).click();
  txt = await ev(() => pane.textContent);
  assert(txt.includes('PHYSICAL PURITY HOLD') && txt.includes('chemical dependency') && await ev(() => !state.story.citizenshipAttempted),
    'Mercer bioscan halts chem-addicted applicant without burning attempt');
  await ev(() => { hide(); delete state.chems.addicted.jet; runZoneAction('vcCouncil', 'proconsulExam'); });
  await p.locator('.choices button', { hasText: 'take the Vault City Citizenship Test' }).click();
  txt = await ev(() => pane.textContent);
  assert(txt.includes('Bioscan nominal'), 'Clean applicant clears physical bioscan and enters Part I');
  await ev(() => hide());
  console.log('PASS 6: Proconsul Mercer physical purity bioscan verified (rads, addiction, clean pass)');

  // 7. Internal loop fix: Toma's 2268 line sets up Roxy's laundry-punch reveal cleanly
  await ev(() => {
    restart({ keepCharacter: false }); hide();
    state.story.tomaSaved = true;
    travelToZone('stacksTenements', [600, 600]); hide();
    runZoneAction('stacksTenements', 'tomaStacks');
  });
  txt = await ev(() => pane.textContent);
  assert(txt.includes('flashing a freshly punched Courtyard pass') && !txt.includes('I saw him sell Connar’s timetable'),
    'Toma reports eyewitness pass-punch sighting instead of contradicting Roxy’s Ghost of 2268 reveal');
  await ev(() => hide());
  console.log('PASS 7: Connar 2268 Toma-vs-Roxy plot loop resolved cleanly');

  // 8. Talking head .th-caps displays classic Fallout 2 $ money readout (e.g. "$345")
  await ev(() => {
    restart({ keepCharacter: false }); hide();
    state.caps = 345;
    travelToZone('vcCouncilChamber', [940, 530]); hide();
    runZoneAction('vcCouncilChamber', 'chamberCorvus');
  });
  const thCaps = await ev(() => modal.querySelector('.th-caps')?.textContent || '');
  assert.equal(thCaps, '$345', 'Talking head money LED displays classic Fallout 2 "$345" readout');
  await snap('03_halvorsen_caps_led');
  await ev(() => hide());
  console.log('PASS 8: Talking head .th-caps displays "$345" cleanly');
});
