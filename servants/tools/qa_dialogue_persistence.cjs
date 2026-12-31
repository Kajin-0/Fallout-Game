'use strict';
// Browser regression suite for authentic Fallout 2 persistent dialogue:
// staying in conversation across multiple questions/branches until the player
// chooses to leave or the dialogue forces them out.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const start = require('../../build22/browser.cjs');

const proofDir = process.env.GATE_PROOF || fs.mkdtempSync(path.join(os.tmpdir(), 'qa-dlg-persist-'));
const tempProof = !process.env.GATE_PROOF;
const target = process.argv[2] || path.resolve(__dirname, '../index.html');

(async () => {
  try {
    await start(target, proofDir, async ({ p, ev, key }) => {
      const ok = (v, m) => { assert.ok(v, m); console.log('PASS', m); };
      const labels = () => ev(() => modal.open ? [...pane.querySelectorAll('.choices button span:last-child')].map(s => s.textContent.trim()) : []);
      const npcText = () => ev(() => pane.querySelector('.th-npc')?.textContent.trim() || '');

      await ev(() => { restart(); hide(); });

      // 1. Gate Guard Vance: ask multiple questions in one conversation, keep transcript, don't inflate met count
      await ev(() => { talk(); });
      const metBefore = await ev(() => state.story.districtLife?.meetings?.keeper?.count || 0);
      await p.locator('.choices button', { hasText: 'Where am I allowed' }).click();
      let opts = await labels();
      ok(opts.length === 2 && opts[0] === '“Can I ask you something else?”' && opts[1] === '“Got it.”',
        'Vance info answer offers continue before exit: ' + JSON.stringify(opts));

      await p.locator('.choices button', { hasText: 'Can I ask you something else' }).click();
      const hubReply = await npcText();
      const metAfterReturn = await ev(() => state.story.districtLife?.meetings?.keeper?.count || 0);
      ok(hubReply === '“What else?”' && metAfterReturn === metBefore,
        'Returning to unchanged Vance hub shows “What else?” without inflating meeting count: ' + JSON.stringify({ hubReply, metBefore, metAfterReturn }));

      await p.locator('.choices button', { hasText: 'scorpion doing by the east fence' }).click();
      opts = await labels();
      ok(opts[0] === '“Can I ask you something else?”' && opts[1] === '“Understood.”',
        'Second Vance question also stays in conversation: ' + JSON.stringify(opts));

      // Verify Review (R) preserves full multi-question transcript
      await key('r');
      const reviewText = await npcText();
      ok(reviewText.includes('Where am I allowed') && reviewText.includes('Can I ask you something else') && reviewText.includes('scorpion'),
        'Review transcript keeps full multi-question history');
      await p.locator('.choices button', { hasText: 'Understood.' }).click();
      await p.waitForFunction(() => !modal.open);
      ok(true, 'Exit button closes dialogue cleanly');

      // 2. Vance forced exit (failed bluff) must NOT offer continue!
      await ev(() => { state.profile.charisma = 7; talk(); });
      await p.locator('.choices button', { hasText: 'Utility maintenance detail' }).click();
      await p.locator('.choices button', { hasText: 'Sergeant Stark' }).click();
      opts = await labels();
      ok(opts.length === 1 && opts[0] === 'Back off.',
        'Vance failed bluff forces exit with no continue button: ' + JSON.stringify(opts));
      await p.locator('.choices button').first().click();
      await p.waitForFunction(() => !modal.open);

      // 3. Dr. Lin: hand over Medpack AND Radscorpion Tail in ONE continuous conversation!
      await ev(() => {
        restart(); hide();
        travelToZone('outerCourtyard', [815, 540], true);
        state.story.chemDilemma = 'smuggled';
        state.bag.autoDocMeds = 1;
        state.bag.tail = 1;
        runZoneAction('outerCourtyard', 'followersMedic');
      });
      await p.locator('.choices button', { hasText: 'Auto-Doc Medpack' }).click();
      opts = await labels();
      ok(opts[0] === '“Can I ask you something else?”' && opts[1] === '“Put them to use, Doctor.”',
        'Dr. Lin Medpack delivery stays in dialogue: ' + JSON.stringify(opts));
      const logHasDelivery = await ev(() => state.history.some(h => h.includes('Auto-Doc Medpack')));
      ok(logHasDelivery, 'Monitor logs Medpack delivery immediately even before closing dialogue');
      await p.locator('.choices button', { hasText: 'Can I ask you something else' }).click();
      await p.locator('.choices button', { hasText: 'Radscorpion Tail' }).click();
      opts = await labels();
      ok(opts[0] === '“Can I ask you something else?”' && opts[1] === 'Take the Stimpak.',
        'Can turn in Radscorpion Tail in the same conversation: ' + JSON.stringify(opts));
      await p.locator('.choices button', { hasText: 'Take the Stimpak.' }).click();
      await p.waitForFunction(() => !modal.open);
      ok(await ev(() => state.story.chemDilemma === 'delivered' && state.story.tailOutcome === 'followers'),
        'Both Dr. Lin turn-ins completed in a single continuous conversation');

      // 4. Marta Kowalski: when state changes greeting, returning shows the NEW greeting instead of “What else?”
      await ev(() => {
        restart(); hide();
        wear(state, 'jacket');
        state.bag.connarLedger = 1;
        shiftTalk('cook');
      });
      await p.locator('.choices button', { hasText: 'Show Connar’s Ledger' }).click();
      await p.locator('.choices button', { hasText: 'Can I ask you something else' }).click();
      const martaUpdated = await npcText();
      ok(martaUpdated.includes('Acquisition Raid Ledger') && martaUpdated !== '“What else?”',
        'Returning to hub after state change shows updated NPC greeting');
      await key('Escape');

      // 5. DistrictLife modular topics: return to NPC hub & forced-exit heat check
      await ev(() => {
        restart(); hide();
        travelToZone('vcCouncilChamber', [940, 530], true);
        state.story.chiefServant = false;
        state.story.patronCharterFound = true;
        state.story.citizenshipPassed = true;
        state.story.districtLife = { version: 1, acts: {}, outcomes: {}, meetings: {}, sights: { sitting: true } };
        runZoneAction('vcCouncilChamber', 'chamberCorvus');
      });
      await p.locator('.choices button', { hasText: 'palm had a seat' }).click();
      opts = await labels();
      ok(opts[0] === '“Can I ask you something else?”' && opts[1] === 'Leave.',
        'DistrictLife topic (asides.js palm) offers return to Halvorsen hub: ' + JSON.stringify(opts));
      await p.locator('.choices button', { hasText: 'Can I ask you something else' }).click();
      const halvBack = await npcText();
      ok(halvBack === '“What else?”', 'Returning from DistrictLife topic lands back on Halvorsen hub with “What else?”');

      // Halvorsen forced exit: revoking pass must NOT offer continue!
      await p.locator('.choices button', { hasText: 'legalized slavery' }).click();
      opts = await labels();
      ok(opts.length === 1 && opts[0] === '“Try me.”',
        'Halvorsen pass revocation forces exit with no continue button: ' + JSON.stringify(opts));
      await p.locator('.choices button').first().click();
      await p.waitForFunction(() => !modal.open);

      // Halvorsen DistrictLife forced exit (probate.js swallow, heat: 1) must NOT offer continue!
      await ev(() => {
        state.story.murderStage = 1;
        state.story.murderClues = { knife: true };
        state.story.murderOutcome = null;
        state.profile.charisma = 3;
        runZoneAction('vcCouncilChamber', 'chamberCorvus');
      });
      await p.locator('.choices button', { hasText: 'Stumble through the accusation' }).click();
      opts = await labels();
      ok(opts.length === 1 && opts[0] === 'Leave.',
        'Halvorsen probate.js swallow (heat > 0 dismissal) forces exit: ' + JSON.stringify(opts));
      await key('Escape');

      // 6. Low-INT returns with “More?”
      await ev(() => {
        restart(); hide();
        state.profile.intelligence = 2;
        talk();
      });
      await p.locator('.choices button', { hasText: 'Me shiny blue' }).click();
      opts = await labels();
      ok(opts[0] === '“More?”' && opts[1] === '“Uh… okay.”',
        'Low-INT reply offers “More?” before exit: ' + JSON.stringify(opts));
      await key('Escape');

      // 7. Exhausted NPC (Griggs pacified) & non-NPC object (Notice Board) do NOT offer continue!
      await ev(() => {
        restart(); hide();
        travelToZone('maintenanceTunnels', [895, 395], true);
        state.bag.connarLedger = 1;
        runZoneAction('maintenanceTunnels', 'tunnelLurker');
      });
      await p.locator('.choices button', { hasText: 'Two chalk ticks' }).click();
      opts = await labels();
      ok(opts.length === 1 && opts[0] === '“Smart move.”',
        'Exhausted Griggs (griggsPacified) does not offer continue: ' + JSON.stringify(opts));
      await key('Escape');

      await ev(() => {
        travelToZone('stacksTenements', [600, 500], true);
        runZoneAction('stacksTenements', 'noticeBoard');
      });
      opts = await labels();
      ok(!opts.some(l => /something else|More\?/i.test(l)),
        'Non-NPC object interaction (Notice Board) does not inject NPC continue option: ' + JSON.stringify(opts));
      await key('Escape');

      // 8. DistrictLife sub-menu ("Can we talk about something else?") returns cleanly to main hub without exiting
      await ev(() => {
        restart(); hide();
        Object.assign(state.profile, { strength: 8, perception: 8, endurance: 8, charisma: 8, intelligence: 8, agility: 8, luck: 8 });
        state.profile.skills = { ...state.profile.skills, speech: 80, barter: 80, science: 80, repair: 80, sneak: 80, steal: 80, doctor: 80, firstAid: 80, lockpick: 80, traps: 80, outdoorsman: 80, gambling: 80, smallGuns: 80, meleeWeapons: 80, unarmed: 80 };
        talk();
      });
      const vanceSubBtn = p.locator('.choices button', { hasText: 'Can we talk about something else?' });
      ok((await vanceSubBtn.count()) === 1, 'Vance exposes DistrictLife sub-menu when 3+ offers are eligible');
      await vanceSubBtn.click();
      opts = await labels();
      ok(opts.includes('“Back to what we were discussing.”'),
        'DistrictLife sub-menu offers Back to what we were discussing: ' + JSON.stringify(opts));
      await p.locator('.choices button', { hasText: 'Back to what we were discussing.' }).click();
      ok(await ev(() => modal.open) && (await npcText()) === '“What else?”',
        'Returning from DistrictLife sub-menu lands back on Vance main hub');
      await key('Escape');

      // 9. Ambient NPC via life.contact (tessaStacks) stays open across multiple offers until exhausted
      await ev(() => {
        restart(); hide();
        Object.assign(state.profile, { strength: 8, perception: 8, endurance: 8, charisma: 8, intelligence: 8, agility: 8, luck: 8 });
        state.profile.skills = { ...state.profile.skills, speech: 80, barter: 80, science: 80, repair: 80, sneak: 80, steal: 80, doctor: 80, firstAid: 80, lockpick: 80, traps: 80, outdoorsman: 80, gambling: 80, smallGuns: 80, meleeWeapons: 80, unarmed: 80 };
        travelToZone('stacksTenements', [600, 500], true);
        runZoneAction('stacksTenements', 'tessaStacks');
      });
      ok(await ev(() => modal.open), 'Ambient NPC tessaStacks opens via life.contact');
      const tessaOpener = await npcText();
      ok(!tessaOpener.includes('What is it?') && tessaOpener.length > 20,
        'tessaStacks life.contact uses character-specific opener instead of generic What is it?: ' + tessaOpener);
      const initialTessa = (await labels()).filter(l => l !== '“Never mind.”');
      ok(initialTessa.length >= 2, 'tessaStacks has multiple eligible DistrictLife offers: ' + JSON.stringify(initialTessa));
      await p.locator('.choices button').first().click();
      opts = await labels();
      ok(opts[0] === '“Can I ask you something else?”' && opts[1] === 'Leave.',
        'Ambient NPC via life.contact offers continue while more topics remain: ' + JSON.stringify(opts));
      await p.locator('.choices button', { hasText: 'Can I ask you something else' }).click();
      ok((await npcText()) === '“What else?”', 'Ambient NPC returns to topic list with “What else?”');
      // Exhaust remaining offers on tessaStacks -> final leaf must ONLY show Leave.
      for (let guard = 0; guard < 10; guard++) {
        const cur = (await labels()).filter(l => l !== '“Never mind.”');
        if (!cur.length) break;
        await p.locator('.choices button').first().click();
        opts = await labels();
        if (opts.length === 1 && opts[0] === 'Leave.') break;
        await p.locator('.choices button', { hasText: 'Can I ask you something else' }).click();
      }
      ok(opts.length === 1 && opts[0] === 'Leave.',
        'Ambient NPC cleanly shows only Leave. once all offers are exhausted: ' + JSON.stringify(opts));
      await p.locator('.choices button', { hasText: 'Leave.' }).click();
      await p.waitForFunction(() => !modal.open);

      // 10. Non-shop zActor.work staff fire overhead barks instead of 1-line "Walk away." modals; shop actors still open barter dialogue
      const workTest = await ev(() => {
        restart(); hide();
        travelToZone('vcDowntown', [760, 480], true);
        const z = window.SERVANTS_ZONES.vcDowntown;
        const staffActor = { id: '_qaStaffTest', name: 'Laundry orderly', role: 'Laundry orderly', skin: 'Peasant', x: 780, y: 480, work: { reply: 'White thread for the watch.' } };
        const shopActor = { id: '_qaShopTest', name: 'Counter clerk', role: 'Counter clerk', skin: 'Vest', x: 800, y: 480, work: { reply: 'Fresh stock today.', shop: { caps: 50, barter: 30, bag: { shot: 1 } } } };
        z.zoneActors.push(staffActor, shopActor);
        const h0 = state.history.length;
        runZoneAction('vcDowntown', '_qaStaffTest');
        const staffModal = modal.open;
        const staffBarkLogged = state.history.slice(h0).some(l => l.includes('White thread for the watch.'));
        runZoneAction('vcDowntown', '_qaShopTest');
        const shopModal = modal.open;
        const shopOpts = [...pane.querySelectorAll('.choices button')].map(b => b.textContent.trim());
        hide();
        z.zoneActors = z.zoneActors.filter(a => a.id !== '_qaStaffTest' && a.id !== '_qaShopTest');
        return { staffModal, staffBarkLogged, shopModal, shopOpts };
      });
      ok(!workTest.staffModal && workTest.staffBarkLogged,
        'Non-shop zActor.work staff fires overhead bark without freezing in a 1-line modal: ' + JSON.stringify(workTest));
      ok(workTest.shopModal && workTest.shopOpts.some(o => o.includes('Let’s trade.')) && workTest.shopOpts.some(o => o.includes('Walk away.')),
        'Shop zActor.work merchant still opens barter dialogue menu: ' + JSON.stringify(workTest.shopOpts));

      // 11. Extended named NPCs (tomaStacks, prisonerJora, correctionsGuard, chamberRook, citizenPhyllis, bexCistern) all offer multi-topic dialogue + return loop
      const multiChecks = [
        { zone: 'stacksTenements', id: 'tomaStacks', prep: () => { state.story.tomaSaved = true; }, pick: 'east fence', minOpts: 4 },
        { zone: 'vcDowntown', id: 'prisonerJora', prep: () => { state.story.downtownCleared = true; state.bag.downtownPass = 1; }, pick: 'Modoc road', minOpts: 4 },
        { zone: 'vcDowntown', id: 'correctionsGuard', prep: () => { state.story.downtownCleared = true; state.bag.downtownPass = 1; }, pick: 'Servant Allocation', minOpts: 3 },
        { zone: 'vcCouncilChamber', id: 'chamberRook', prep: () => {}, pick: 'beat Halvorsen', minOpts: 3 },
        { zone: 'vcVault8', id: 'citizenPhyllis', prep: () => { state.story.vault8Access = true; }, pick: 'no children', minOpts: 4 },
        { zone: 'vcOverflowCistern', id: 'bexCistern', prep: () => { state.story.bexCisternAlly = true; }, pick: 'flooded bridge', minOpts: 3 }
      ];
      for (const mc of multiChecks) {
        await ev((cfg) => {
          restart(); hide();
          if (cfg.id === 'tomaStacks') state.story.tomaSaved = true;
          if (cfg.zone === 'vcDowntown') { state.story.downtownCleared = true; state.bag.downtownPass = 1; }
          if (cfg.zone === 'vcVault8') state.story.vault8Access = true;
          if (cfg.id === 'bexCistern') state.story.bexCisternAlly = true;
          travelToZone(cfg.zone, null, true);
          runZoneAction(cfg.zone, cfg.id);
        }, { zone: mc.zone, id: mc.id });
        const rootOpts = await labels();
        ok(rootOpts.length >= mc.minOpts, `${mc.id} has >=${mc.minOpts} dialogue choices: ` + JSON.stringify(rootOpts));
        await p.locator('.choices button', { hasText: mc.pick }).click();
        const subOpts = await labels();
        ok(subOpts.some(o => o.includes('Can I ask you something else')),
          `${mc.id} sub-reply offers "Can I ask you something else?" loop: ` + JSON.stringify(subOpts));
        await p.locator('.choices button', { hasText: 'Can I ask you something else' }).click();
        ok((await npcText()) === '“What else?”', `${mc.id} returns cleanly to topic hub with “What else?”`);
        await key('Escape');
      }
    });
  } finally {
    if (tempProof) fs.rmSync(proofDir, { recursive: true, force: true });
  }
})();
