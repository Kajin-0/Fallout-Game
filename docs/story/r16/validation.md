# Validation and release evidence

[Assignments](PLAN.md) · [State](state.md)

## What a future build must allow

*These are design walkthroughs. They define the expected outcome of each test. No gameplay changes have been tested.*

|Try this|The story must still make sense|
| --- | --- |
|1. Skip Nadia and every origin. Convene early.|Discover the pouch or independently reach the dock. The player never gets credited with speaking to Nadia. No inaccessible painter or sheets scene is necessary.|
|2. Yield, flee the cart, abandon the workers.|The escape remembers who was hurt. The reader catches an active plate. A disguise gets close, a real bypass gets through. Keep the bounty that actually applies.|
|3. Kill Fitch, burn the mail, dismiss the guide.|The highway, visible cargo mark and ordinary dock exploration remain. The driver can identify the company. No new claim from a dead man.|
|4. Open a truck in front of the hunter.|A passenger can ask for the door shut. The hunter can follow. Clear the platform before coming back and nobody conjures a replacement.|
|5. Go to Reno first. Request a private showing.|No surveys. One set of men at the club. The press fight can still happen. A bank visit spends no ramp choice. Check a reload on either side of the move.|
|6. Kill Caleb. Leave the buyers and cart ready. Pay before opening the gate.|Recapture persists in all conversations, rewards and the bank stair. Opening late changes only the bolt. Intercept the transfer for a real second attempt.|
|7. Pay for two trips or take the drain.|Nadia can leave before the strike. Reunite the family if possible. End personally or return for others. A second trip costs actual resources. An empty laundry stays empty.|
|8. Expose Haskell. Kill both principals.|End their offers, cut future advances and retain paid loads. No automatic call or blade. An independent buyer requires actual access.|
|9. Sell a crew. Come back as Chief Servant.|Survivors know what they saw. A distant companion learns later. Keep a route through force, backing or stolen access. No double commission or second Writ.|
|10. Wait, reload, walk home, walk out.|No region dies from the date. A meeting is not an assault. Actual local consequences and depleted stocks persist. No restoration of people, keys or spent favors.|

**Baseline references** · See [the two-lock recovery contract](state.md#four-movers-two-locks-and-one-buyer) for the previously reproduced rescue defect. Source checks for the baseline only • [Departure](https://github.com/Kajin-0/Fallout-Game/blob/e0a71951445555837a4c1374bb73453f6b0af4c4/servants/mapper/test_lot09.mjs) • [Reno](https://github.com/Kajin-0/Fallout-Game/blob/e0a71951445555837a4c1374bb73453f6b0af4c4/servants/mapper/test_shark.mjs) • [Endings](https://github.com/Kajin-0/Fallout-Game/blob/e0a71951445555837a4c1374bb73453f6b0af4c4/servants/mapper/test_hearing.mjs).

## What still needs to be proved

*Revision 15’s tests are useful evidence of how much of the original game works. Some of them deliberately protect rules this story retires.*

### Four changes must travel together

**Identity.** Keep the ruling, real crimes, collar state and paper. Retire automatic official death on every branch. Replace the regional estate transfer with the local challenge. Keep a forged death story strictly separate from a real death, exemption or cleared warrant.

**Progression.** Separate crew location, flatbed involvement and bank delivery. Remove mandatory surveys, counterfoil and private showing restrictions from placement, save validation and prompts. Preserve individual northern results, a later bank case and optional vault work. A failed job should have its own record.

**Time and food.** Retire relative winter, the appeal clock, mandatory yard deadline and four-watch eligibility. Keep visible travel, shifts, scarce cargo, optional commitments and combat turns. Remove dates from dialogue, low-Intelligence lines, log, map, alarms and slides together.

**Endings.** Keep the five political results, personal escape and failure consequences. Resolve the bridge under actual control. The person who accepted the keys can give them back before assuming power. Use the twelve existing plate categories and up to four personal inserts. A dead person never appears in a live scene.

### Before player acceptance

Keep existing saves on their own rules until a versioned conversion can preserve decisions. Use the four-character trial below. Try a brawler, aimed-shot specialist, thief and negotiator without a walkthrough. Measure their first independent decision, time lost looking for a lead, resources spent, whom they saved and who they think paid for dinner.

**Release risks.** Stage and test the reader, covers, routes, hostile access, observer and vehicle interactions. Verify late-gate recovery after reload, sight lines, old saves, economy and the gallery match in a playable build. No production percentage, duration or quality score follows from these pages.

**Baseline references** · [Baseline campaign](https://github.com/Kajin-0/Fallout-Game/blob/e0a71951445555837a4c1374bb73453f6b0af4c4/servants/mapper/test_story_bible.mjs) • [Save validation](https://github.com/Kajin-0/Fallout-Game/blob/e0a71951445555837a4c1374bb73453f6b0af4c4/servants/mapper/frontier/charter/proof.mjs#L14) • [Time](https://github.com/Kajin-0/Fallout-Game/blob/e0a71951445555837a4c1374bb73453f6b0af4c4/servants/mapper/frontier/almanac.mjs#L14) • [Results](https://github.com/Kajin-0/Fallout-Game/blob/e0a71951445555837a4c1374bb73453f6b0af4c4/servants/mapper/frontier/charter/settle.mjs#L8) • [Slides](https://github.com/Kajin-0/Fallout-Game/blob/e0a71951445555837a4c1374bb73453f6b0af4c4/servants/mapper/frontier/charter/plates.mjs#L10). This planning revision leaves gameplay unchanged.

## Repeatable reference run

Run from the project root. [The baseline probes](baseline.mjs) intentionally assert some superseded behavior. They read the old fixtures and print comparison data. Retain those assertions on the old path. Create R16 tests beside the existing tests using explicit new-game setup. Never weaken the old assertions or count their passing as success on the new route.

```sh
python3 -B docs/story/r16/check.py --anchors
node docs/story/r16/baseline.mjs . --baseline
node docs/story/r16/baseline.mjs .
node --test servants/mapper/test_dialogue_persistence.mjs servants/mapper/test_dialogue_surface.mjs
```

At the planning snapshot, Node 24.24.0 ran the 19 baseline modules with 49 passing tests. The two speech modules add six. These are local tests of repository source. Neither a packaged build nor in-game R16 play has been tested. Use the current source and record any changes to these totals.

| Probe | Reproduced in the legacy scripts | R16 acceptance |
| --- | --- | --- |
| Receipt | Seven answer states × two intelligence groups × four evidence masks. All 42 evidence cases could claim, no offer in the 14 empty cases. | Keep the 56 outcomes. Paper or the learned reference can lead to comparison. Preserve the optional origin. |
| Departure | 12 results all recorded death. Eleven received 60 days, scandal received 55. | Zero compulsory death records or campaign deadlines in all 12. Indenture alone enters the cart. Retain independent custody and crime. |
| Direct Reno | One of 32 five-flag combinations allowed the old delivery. | All 32 can reach the ordinary dock while physically able. No free award, fabricated survey or automatic case. Recheck for both orders of bank and street. |
| Two locks | With Caleb dead and an active capture party, bribe before bolt left journal lost. Opening the bolt afterward flipped rescue and enabled the stair. | Journal, evidence, stair and person records stay consistent through late bolt. Only a successful interception can free the recaptured crew. |
| Freight | Equivalent cooperation passed the old day 69 predicate and failed day 70. | Same paid, delivered cargo has equal value across these dates. A lost shipment remains lost. No repeated credit for the trial. |
| Restore | Old validator rejects an early delivery, missing counterfoil and unregistered watch. | An earned equivalent action loads without any retired token. Impossible combinations still fail without replacing the running save. |
| Settlement | Old `standing` used the same late safety gate across the five branches. | Remove each controlling fact individually. Only a physically viable result can be accepted. No obligatory watch number. |
| Ramp | At IN 1 and 6 the ramp wording differs. Both previously consumed four days and left a pen interaction available. | Show and persist exactly who jumped, who was caught, who died and where the load went. Time comes from actual travel and agreed work. |

## Required matrix for the new tests

Each row below is an implementation requirement. The counts describe designed cases, not reported passes. Use table-driven fixtures for combinations. Separate trials with real input must establish that a player can generate the starting state without developer flags.

| Group | Inputs | Evidence |
| --- | --- | --- |
| Identity | 12 rulings × 7 origin responses × IN 1, 3, 4 and 7 = 336 handoff cases | Snapshot pass, badge, living status, papers, crimes, plate, companions, bag, clock, ruling and appearance before and after reload. Assert later dialogue never changes who took the player. |
| Hearing | Early, summons, deferred, withdrawal, recalled sponsor, dead official, weapon alone, hatch, relay, hostile and voluntary cart | Log doors, Heat, accessible alternatives, award count, surviving witnesses, effects in the next district. Test ordinary day two and three on both sides of the appointments. |
| Cards | 2 writer travel states × 2 truck return states × 3 card states (intact, taken, destroyed) × 2 tally matches = 24 cases | Only the matching return can release a held pouch. Record actual delivery separately. Sender knowledge, address consent, current freedom and search result stay separate. |
| Piano | Caleb willing, unwilling, absent or dead × bolt first, after or never × brass, pick, crowd or bribe = 48 cases | Count by person before and after, remaining key, caps, XP, journal, stair eligibility, real second rescue. Add private showing, partial ramp, gunfire and interrupted cart. |
| Money | Intact, one missing, one dead, already sold, wrong key, no buyer, cancelled, forged authority and distinct upstairs lot | Verify no partial 180 payment. The 100 bribe is never sale income. Reject same-lot repeat, key return and duplicate cut. Review player and company balances separately. |
| Home | Warning, private visit, extraction first, public refusal, seizure, second trip, hostile approach and earlier empty shift | Actual weight, crew, guards, restraint, passage and arrival. Revisit the original floor with no duplicated NPC or reset. A surviving witness needs transportation. |
| Wire | Haskell reachable or absent × card possessed or gone × leverage or none × Caleb willing and present or unavailable = 16 cases | Record both audio audiences and knowledge. Include the survivor contradicting the player, a disconnected speaker and a clear crossing. |
| Chief | 2 power states × 2 hostile-operator states × 2 disputed-lane states × 2 prior-disable states = 16 pre-start cases | All prerequisites plus a real activation are necessary. Verify warning, occupied cells, civilian response, AP, cover, disable after activation, salvage and alternate exit on the playable map. |
| Endings | Five positive cases, then each predicate removed one by one. Add personal departure, no winner, borrowed key returned, surrendered and competing claims | One explicit decision and no automatic substitution. Four family survival states, safe versus separated, retained versus sent blank. Render twice without consuming anything. |
| Persistence | Auto, quick, I, II, III and recovery copies in both campaigns. Invalid version, unknown ID, contradictory life status, duplicate person, duplicate receipt, negative load and bad location | Verify unchanged old slot bytes, clean error, live game intact, no repeated cost or reward on reentry. |

Run each hostile route above continuously, then with a full restart at the critical boundary. Compare player, inventory, XP, bodies, cargo, activated objects, visits, knowledge and ending eligibility. Keep a compact expected/actual diff per run. Do not multiply unrelated matrices together. Use targeted mixed cases for a changed subsystem or a reproduced failure.

## Independent play and performance

| Build | Try first | Watch for |
| --- | --- | --- |
| IN 1 melee | Pass the wash, follow a sound, fight at close range, escape and return | A mandatory reading or speech check, invisible leverage, a friendly civilian blocking every route |
| Chem-using aimed-shot specialist | Observe a transaction, take a flank, disable the operator or drive | Changed AP or aim after expiry, shots through walls, a missing warning or no cost to a damaged machine |
| Thief or technician | Lift a key, open the wrong lock first, steal only film, leave and come back | Global knowledge, invented documents, permanent lockout, repeated rewards |
| Doctor or negotiator | Treat the injured, obtain a private answer and prevent a fight | Free resurrection, a hard combat requirement or a witness who never traveled |

In separate runs add a heavy gunner to test collateral fire and a funded broker to test ownership. Give first-time players no quest solution. Record elapsed minutes to first independent decision, first voluntary pursuit, longest aimless interval and first verified rescue or sale. Record combat rounds, ammo, HP, caps, time, abandoned choices, observed blockers, who they believe paid for dinner and whether they can explain the next departure. Report individual results, sample size and median. A single observation is not a population estimate.

Use the same full private build, overlays, zoom, resolution, route, hardware and capture settings on both sides of a performance comparison. Keep frame-time median, p95, p99, average FPS, time to first input, save/load duration and file sizes. Compare to [the project’s targets](../../../MASTER_PLAN.md). Run standing, walking, occluded doorways, crowded gallery, combat and map transition. Check minimum and maximum supported display modes. Do not label a headless measurement as gameplay FPS.

**Release blockers** include failed legacy saves, forced starts, story loss after reload, impossible routes, duplicated people or awards, incorrect irreversible loss, dead speakers, broken line of sight, unreviewed exposed player text, early portraits or public private assets. Record a reproduction and owner for every issue. Test fixes on the merged revision. Preserve a known working rollback before changing the default campaign.
## Revision 16.1 · continuity checks

Run at R04 for the text and again at R28 with a save before each interaction. Capture the rendered wording, map, actor ID, conditions, result, reload and refused path for each F row in [legacy.tsv](legacy.tsv). Save a comparison with the frozen route. Use [continuity.md](continuity.md) for the evidence behind the edits.

| Visit | Challenge | Required observation |
| --- | --- | --- |
| P03, P06 | Start at 16 and 45. Declare expulsion, refuse to answer, claim outside birth. Cover the suit. | No personal adult memory of 2242. The City still has its tag. Off-duty Barkus stays at his post. Ignoring the demonstration leaves the hearing playable. |
| P06–08 | Take the receipt alone, challenge with the original, steal a chip, review a medical blank. | A chip or scan grants no release. Check the two holes visually and in description. A ruling about Nine never voids the next sale. |
| P07 | Approach without a disk, obtain one, lower the aerial, decline the microphone, then repeat after a reload or with McAllister dead. | One local return. No voice from a corpse, no national order and no fabricated eastern signal. P07-L04 requires him present and willing. |
| P08, P33 | Refuse wages after discharge. Challenge the gallery with each pair, a single vote and a vacant chair. | No reinstated bond. Swanson speaks only if present. No new vote on the Council. A later offer on a rig remains possible. |
| P13–21, P47 | Enter the service door early. Try to set a patrol on the direct road, then arrange a Redding delivery. | Evidence can precede a card. No open slave market under Republic guard. Only a reachable handoff allows the arrest. Follow either rookie after delay. |
| P23, P39–46 | Reach the bar without Cass. Try the empty chair, the lamp and the number on the sign. Skip all four. | No forced companion or second Cass. The lamp has no bearing on the reactor. Harold stays absent. The sign gives no official vault assignment. No ending requires a reference. |
| P26–38 | Expose the trade with no replacement food, then with a delivered load. Lose a known later traveler. | Serve different meals. Never count a quote as a delivery. Keep the dead absent and report any divergence without predicting distant events. |

## Revision 16.2 · challenge fixtures

[Player questions](questions.md) covers every playable scene. A repair can be as small as letting someone see a broken clip. These counts classify writing and design, not engine defects. Test the scene first with no hint. If the answer is already visible, keep the optional line out. Never create a bark that explains a secret the speaker could not know.

Run `python3 -B docs/story/r16/challenge.py` to check the consistency of 427 expected outcomes. Add `--jsonl` to stream them, one object per line. Each has a page, assignment, starting facts and expected observations. The script does not import the game. In R01 use failing examples to drive the new tests. The scene owner maps each starting fact to a real setup. R29 independently replays each applicable outcome against the candidate. Keep expected data separate from actual execution. Never copy the reference calculations into the assertion that reads the result.

| Page | Cases | Conditions held fixed for these cases |
| --- | ---: | --- |
| P09 | 64 | One hooked pouch. The player can see the returned card. Actual absence and evidence of absence are distinct. Only a hidden no-show leaves the original intact in the sack. |
| P13 | 64 | One survivor at pen release. A helper is in reach with a bar. A hostile in the fixture is able to recapture that person if blocked. A late opening includes an unopposed exit for anyone who waited. Check the other three IDs separately. |
| P21 | 16 | No forged pass or alternative bypass. A city release permits the ordinary reader route. Physical freedom permits a voluntary stop outside. |
| P28 | 128 | One kitchen, no opening stock, 1,800 kg need, first trial complete. The second run has its own delivered usable weight by service. Prepaid orders stand. |
| P31 | 64 | The bank, buyer, private phone and real leverage exist. Only identifications and disclosures actually heard count. Also test a dead seller and a cut private line separately. |
| P33 | 27 | A valid motion. Each of three seats is absent, opposed or in favor. This is the hearing alone. Test enforcement separately. |
| P35 | 32 | Test activation and an operator death immediately after the turn. No other stop has happened. Test the wet gallery and abort separately. |
| P37 | 32 | A proposed permanent train agreement, including survey terms. One arrest or one funded run never commits it. |

For each case keep the baseline SHA, build, save ID, page, Q ID where applicable, input facts, chosen action, observed change, receipt, actors in view, post-load result and any failure. The R17 route must include stopping every sale, finding the two ticket halves without a speaker and returning on foot. For the first reader test ask “What paid for the flour?” before mentioning the tickets. If they believe Caleb financed a trip that already happened, revisit the dates and the chalk on Six.
