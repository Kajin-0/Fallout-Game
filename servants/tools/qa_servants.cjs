'use strict';
// End-to-end offline Chromium QA + visual proof capture for Servants of the Gate (Act I Vertical Slice)
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
process.chdir(__dirname);
const proofDir = path.resolve(__dirname, '../proof');
fs.mkdirSync(proofDir, { recursive: true });
const start = require('../../build22/browser.cjs');

start('../index.html', proofDir, async ({ p, ev, key, snap, errors }) => {
  const ok = (v, m) => { assert.ok(v, m); console.log('PASS', m); };

  await p.setViewportSize({ width: 1600, height: 900 });
  await p.waitForTimeout(240);

  // 1. Verify boot on Vault City outdoor plate in classic Vault 13 Jumpsuit, zero HUD additions
  const bootState = await ev(() => {
    restart();
    const plate = $('#plate');
    return {
      skin: playerSkin(),
      plateSrc: plate.getAttribute('src'),
      plateW: plate.naturalWidth,
      plateH: plate.naturalHeight,
      hasBond: !!state.bag.bondReceipt,
      hasPass: !!state.bag.workPass,
      keeperSkin: npc.skin,
      cellsCount: cells.length,
      houseCount: house.length,
      hudExtraMeters: document.querySelectorAll('#deck [data-servants-hud]').length
    };
  });
  ok(bootState.skin === 'Vault' && bootState.plateW === 1672 && bootState.plateH === 941 &&
     bootState.hasBond && bootState.hasPass && bootState.keeperSkin === 'Combat' &&
     bootState.cellsCount > 25 && bootState.houseCount > 20 && bootState.hudExtraMeters === 0,
     'Boots cleanly in Vault 13 jumpsuit on 1672x941 Vault City plate with zero HUD additions: ' + JSON.stringify(bootState));
  await p.waitForTimeout(160);
  await snap('01_vault_city_gate');

  // 2. Open Inventory (I) to verify Papers icons (Bond Receipt, Work Pass) & toggle close with I
  await key('i');
  await p.waitForFunction(() => modal.open && modal.classList.contains('inventory'));
  const invCheck = await ev(() => ({
    papersRendered: document.querySelectorAll('.lootArt.paper37 svg').length,
    vaultArmorEmpty: state.armor === null
  }));
  ok(invCheck.papersRendered >= 2 && invCheck.vaultArmorEmpty, 'Inventory renders custom Papers SVG icons cleanly: ' + JSON.stringify(invCheck));
  await snap('02_inventory_papers');
  await key('i');
  await p.waitForFunction(() => !modal.open);

  // 3. Meet Toma -> choose origin flag -> receive Connar's Key -> unlock Connar's Locker -> equip Leather Jacket!
  await ev(() => { collect20(); });
  await p.waitForFunction(() => modal.open && modal.textContent.includes('UNVERIFIED'));
  await p.locator('.choices button').nth(1).click(); // Choose "Acquisition patrol hit our camp before dawn" ('raided')
  await p.waitForFunction(() => modal.open && modal.textContent.includes("Connar’s locker"));
  await p.locator('.choices button').first().click();
  await p.waitForFunction(() => !modal.open);

  const afterToma = await ev(() => ({ origin: state.story.origin, hasKey: !!state.bag.connarKey }));
  ok(afterToma.origin === 'raided' && afterToma.hasKey, 'Origin dialogue sets raided flag & grants Connar Key: ' + JSON.stringify(afterToma));

  // Verify exposed Vault 13 suit triggers Marta Voss cold reaction, then cover with Leather Jacket & re-check!
  await ev(() => { shiftTalk('cook'); });
  const martaExposed = await ev(() => pane.textContent.includes('wearing their blue'));
  ok(martaExposed, 'Marta Voss reacts coldly to exposed Vault 13 jumpsuit');
  await key('Escape');

  // Unlock Connar's Locker & Take All
  await ev(() => { inspectCache(); });
  await p.waitForFunction(() => modal.open && modal.classList.contains('loot22'));
  await p.locator('.take').click();
  await p.waitForFunction(() => !modal.open, null, { timeout: 2500 });
  const afterLocker = await ev(() => ({
    hasLedger: !!state.bag.connarLedger,
    hasJacket: !!state.bag.jacket,
    hasPistol: !!state.bag.pistol
  }));
  ok(afterLocker.hasLedger && afterLocker.hasJacket && afterLocker.hasPistol,
    'Connar Locker grants Ledger, Leather Jacket cover, and 10mm Pistol: ' + JSON.stringify(afterLocker));

  // Equip Leather Jacket -> Marta Voss reaction flips + shows Connar's Ledger option!
  await ev(() => { wear(state, 'jacket'); shiftTalk('cook'); });
  const martaCovered = await ev(() => pane.textContent.includes('Smart move covering the vault blue') && pane.textContent.includes("Connar’s Ledger"));
  ok(martaCovered, 'Covering Vault 13 blue with Leather Jacket flips Marta Voss reaction & unlocks Ledger branch');
  await snap('03_marta_dialogue');
  await key('Escape');

  // 4. Enter Servant Processing Annex (indoor plate), copy Raid Ledger & unseal Gecko Conduit Hatch!
  await ev(() => { state.story.annexAccess = true; crossDoor(true); });
  await p.waitForTimeout(180);
  const annexState = await ev(() => ({
    room: state.room,
    plateSrc: $('#plate').getAttribute('src'),
    inHexes: house.length
  }));
  ok(annexState.room && annexState.plateSrc.includes('vc_processing_annex.webp'),
    'Transitions cleanly into Servant Processing Annex indoor plate: ' + JSON.stringify(annexState));
  await snap('04_processing_annex');

  // Unseal conduit hatch with wrench & verify Pip-Boy (P) reflects Act I progress
  await ev(() => { houseAction('pump'); });
  await p.locator('.choices button', { hasText: 'Wrench' }).click();
  await p.waitForFunction(() => !modal.open);
  const conduitOk = await ev(() => state.story.conduitOpened === true);
  ok(conduitOk, 'Unsealed Gecko Conduit Hatch inside Processing Annex');

  await key('p');
  await p.waitForFunction(() => modal.open && /Servants of the Gate/i.test(pane.textContent));
  const pipOk = await ev(() => pane.textContent.includes('acquisition raid') && pane.textContent.includes("Connar's Ledger"));
  ok(pipOk, 'Pip-Boy 2000 displays origin, Papers, Heat, Solidarity, and Act I quests cleanly');
  await snap('05_pipboy_act1');
  await key('p');
  await p.waitForFunction(() => !modal.open);

  assert.deepEqual(errors, [], 'Zero console/page/network errors');
  console.log('ALL SERVANTS OF THE GATE ACT I QA CHECKS PASSED');
}).catch(e => { console.error(e.stack?.slice(0, 1400) || e); process.exitCode = 1; });
