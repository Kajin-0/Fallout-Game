# Vault City and the common scales

Implementation plan for P03–P10. Preserve the installed city, including its quiet hours, people with jobs, alternate entrances, old saves and optional detours. A player can go straight to the hearing, miss every lead and still discover the racket at the scales.

Paths below start in `servants/`. Numbers locate the baseline. **Keep** identifies existing behaviors. **Build** identifies changes. Use the corresponding approved page for exact lines and actions in order. Dialogue tables add proposed playable branches around them. Each pair gives ordinary speech followed by the IN 1–3 choice. Both reach the same reply unless specified. Shortened file names refer to the directory of the preceding full path. City scripts live under `data/` and field scripts under `mapper/frontier/`. Keep one response on screen per interaction, offer “Leave.” where safe and recheck the speaker, cost and guard at commit. Inspect or back out without accepting a job. Use the existing dialogue frame and speaker selection, with the scene crop when art is unavailable. No new greeter, mandatory movie or permanent meter.

## P03 Lot Nine

**At Allocation.** Use the already staffed counter and existing work tags. One day worker turns a tag in. The clerk puts Nine’s envelope aside with the estate goods. Use a shift change if the day worker is present or the returned tags alone after the shift. Keep this optional. Keep the ordinary daily labor that Barkus remembers. The newer auction sells control of service, room and release under city custody. Citizens say allocation. Workers can call it a sale. A household can return a tag or pay for discharge. Death returns a claim to the city. Show the ring in the envelope without giving the player a new key or speaking for Calloway.

Keep all origin choices open. At 16–45 years old in July 2274, even the oldest player was a child in 2242. Use a childhood memory only if the player's age at that event permits it. A later departure or expulsion can be from a refugee household or a community of former residents. A refusal does not resolve ancestry. Do not replace a declared raiding party on the road.

**Keep** `data/items.js:6–15,87–99`, `data/dialogs.js:873–958,3849`. July 25, 2274, 08:30, clock minute 510. Retain the street start, `processingGate` interactions and street alias `outerCourtyard.zoneProps.dose`. Lindner handles morning count. Vance guards the Annex. Unchained errands reach the Stacks and Courtyard, with spending at stalls. Exposed blue cloth, a cover, drawn weapons, patrols, Heat, retrieval from Corrections Cell B and the Downtown day pass with 20:00 curfew keep their rules. Leave the path between the awning, fence, yard grate and public exit open.

**Build** the trousers announcement over live control. At the freight crossing on first sight, use the lamps, warning, car and blade in that order. Keep the iguana seller trading. Block only the swept lane, show the safe edge and restore passage. Save the cleared wreck state. A late visitor sees scraped paint. Repeat the warning cadence in the final crossing. Skip the display in combat, allow inspection afterward.

Replace the receipt's certain three-day resale and biographical explanation with “Lot 09. Thirteen, off the suit. Estate released for hearing. Report when called.” Keep the rules below it and add two actual holes to inspection. Preserve the distinction between the brass plate and punched paper.

**Toma.** Use P03 at `dose`. Commit the gift and 35 XP once even on silence. A live first visit can proceed to treatment immediately. Remove “before sundown” where the test is day one. Preserve the sale opportunity through the ordinary vendor. Treat ten as Toma's estimate unless the vendor actually offers it.

| Guard | Player / low IN | Toma and result |
| --- | --- | --- |
| Day one, Doctor 30 or First Aid 35 | “Hold this against your ribs.” / “Press here. Hard.” | “That's my good shirt.” Stabilize, keep the shot. |
| Day one, one `shot` | “Ten caps won't carry you home.” / “Hold still. Little sting.” | “Damn. I was going to buy boots.” Spend one, stabilize. |
| Untreated | “I'll find somebody.” / “I'll get help.” | “Bring the short one. Knows his trade.” Leave treatment open today. |

Move a survivor to `stacksTenements:tomaStacks` once. Keep `tomaSpokeStacks` and Sneed's coat favor. A first visit on day two recovers `connarKey`, one shot and 20 XP in silence. Returning after taking the gift finds no second set.

**Origin.** Patch both `askOriginDialog` and `mapper/frontier/bond.mjs:22–97`. Accept one answer. Skip the road question if already given or explicitly declined. Always finish the pending gift or journey on refusal. Do not infer parentage, citizenship or original vault memories from the suit. Only offer a dated personal memory if age at the event permits it.

| Stored answer | Player / low IN | Toma's reply and existing callbacks |
| --- | --- | --- |
| `voluntary` | “I walked out. Left the key.” / “I left home.” | “Keep this one.” `martaVoluntary` |
| `raided` | “Acquisition caught us striking camp.” / “City men took us.” | “I know those boots.” `pellRaided`, `rookRaided`. Preserve the named captors on departure. |
| `slaver` | “They bought my rope in the Den.” / “Sold me. Sold me again.” | “New tag, same rope.” `redSlaver`, Butch |
| `outsideBorn` | “I grew into the suit outside.” / “Ma took it in.” | “Good stitch.” `bramOutside`, `cassOutside` |
| `expelled` | “I held the door while they put me out.” / “They shut me out.” | “Polite of you.” `kessExpelled`, `troyExpelled` |
| `dontRemember` | “Just blue cloth in the tub.” / “Blue. Water. That's all.” | “That'll do.” `linAmnesia`, `originPayoffUsed.autoDocMemory` |
| `unverified` | “Keep guessing.” / Shake your head. | “Fair.” Persist `declinedLaundryQuestion`. Silence grants no amnesia benefit. |

**Test** Doctor 29/30, First Aid 34/35, shot sold, midnight before and after first aid, return after Toma dies in the Stacks. Run all seven replies at IN 3 and 4 both here and first encountered at departure. Test closing the prompt and changing slots mid-reply.

## P04 The spare spoon

**Keep** the locker in the Stacks, the paired grate marks and maintenance way to North Overflow. Use the bad lamp, a radscorpion brood, bodies and a retraceable retreat. Carry the tape out even if its listeners are gone. Respect installed placements. The three cell contacts operate in `processingGate`. Stage the upstairs and downstairs leads with existing neighbors rather than duplicating the contacts.

**Build** distinct examines. “Two chalk ticks. The last page sticks to the cover.” identifies `connarLedger`. “Someone tried to wind this back with a nail.” identifies `connarHolotape` from `connarLastStandLooted`. The separate Annex raid entries past Vance establish schedules. The tape clears the three suspects in 2268. It doesn't identify who sold the schedule.

| Guard | Player / low IN | Reply and effect |
| --- | --- | --- |
| Marta `cook`, even after the entries | “Hear what he says about Sneed.” / “Listen. That's Connar.” | “I made that man eat alone for six years.” Set `martaHeardTape`. |
| Old Sneed `fitter`, even after reporting the conduit | “I owe you the end of the recording.” / “Last bit. Here.” | “Play it back. I want the bit where she came looking.” Set `pellHeardTape`. |
| Roxy `walker21` | “That's Marta calling you back.” / “She came for you.” | “Give me a minute before you tell her I heard.” Set `kessHeardTape`. |
| Lindner, existing chief offer | “Pay first. Then the names.” / “Money first.” | “Count it. I certainly did.” Confirm betrayal separately. Apply the existing reward once, 150 caps, clear Heat, −3 solidarity per cell. |

Use `playback` in `data/dialogs.js:1890` with tape in hand, +2 cell solidarity and 40 XP once per listener. Leave missed playbacks available through the hearing. At departure require three listeners alive, willing and heard, without betrayal including `chiefServant`, `dornResolved` equal to `soldJora` or `soldHands` set, for a united delegation. Keep the individual ledger awards. At Marta's table use `data/tally.js:36–51` and P04. Polish for initials. Offer the low-IN stirring job for 30 minutes. Take two caps or donate for +1 Stacks, +3 karma once. Preserve who remembered the spoon for P38.

**Companions.** Keep Trix's single Cistern job (`bexCisternAlly`) distinct from a permanent offer. Check survival across placements and `bexServed`, `cisternCleared`, `connarLastStandLooted` or both `conduitReported` and mapped manifold. For Della check survival, actual freedom, a non-sale resolution and willingness. Roxy needs `bellRelayReported` or sabotage. Check waiting, injury, departure and party membership before giving hands-on aid. Keep `raidLedgerDelivered` and `sealDelivered` for Marta's petition even if the player leaves separately.

**Edie.** Start at `stacksTenements:stServant2`. Show wet boots under the supposedly vacant peg. Preserve `data/leads.js:26` and minute 2640, day two 20:00. Warn before crossing count, including other long actions. Keep `q.bed` and existing `d.pillow`, `d.linSeat` consumers. Integrate these choices wherever a branch is missing.

| Approach | Player / low IN | Answer and lasting result |
| --- | --- | --- |
| Tessa `tessaStacks` before count | “I'll take the wringer tonight.” / “I'll work wet.” | “Two hours. Mind the buckle.” Preview time, commit only on assent. Edie sleeps on the alternate shift. |
| Courtyard barracks, peg taken | “Those boots belong to somebody. I'll own up.” / “I took it. Sorry.” | Dresser, “Can she sew? Then we can share.” Return before count or displace the dresser and lose Mira's cover if identified. |
| Ione, after the hot brick exchange | “Put the room in her name.” / “Her own key?” | Ione, “I kept the old one.” Let Edie choose. Walking away allows renewal. No automatic rescue. |
| Lin lead or offer of surety | “Put my first wages down.” / “Take my pay.” | Edie, “I've seen what your pay looks like. I'll take the clinic.” Record cold-room knowledge only on taking work. Threatening Ione separately blocks Edie's later cooperation. |

**Test** late arrival and an interrupted shift, a returned peg and an identified theft, coercion with a clinic job, dead Edie, missing Toma, and all playback orders. Leave room to sit at the ditch even after a missed count. Keep the two-year-old peg impression available independently of today's bed.

## P05 Good news

Lay P05-L04 out in three lines, one complete sentence per line. Same text in Review. Keep reading the letter, standing down the tracker, renewing his search and buying relief for the shift separate. Nadia has the price of relief on her shift. Her packs stay hers. Standing the tracker down frees them for the relief worker. A player warning is free and can come first. Read, listen, question, decline and leave never cancel the search. Offer the P05 decision after reading either way. A three-pack renewal is a separate player expense. If she stays and her packs are unspent, offer “Send him instead.” / “Red hat goes.” She can choose to spend her three herself. Those same packs cannot also hire relief. Only actual payment keeps him on for Reno. Never require a second fee after either renewal.

**Keep** `outerCourtyard:courtyardTrader` (Bram), `caravanMira` at the hitch and `barracksServant` (Nadia) at the wash. `data/counterweight.js:32`, `kinship.js:23`, `handovers.js`, `laundry.js:52–76`, `signals.js:35`, `dialogs.js:3009,3288`. Weigh the three sacks. Keep the paving stones inside. Wet sheets teach the weight trick, blue cord identifies city property. Allow direct inspection during the laundry shift. Preserve `washDetail` in `data/handovers.js:20` with receipt, no chief or custody, 60 minutes, +1 Stacks and strict finish before minute 2640. Keep the card independently accessible to a trusted visitor after the shift closes. These leads work in either order.

**Build** P05's wager into the existing low-IN scene, with living Bram, `metBram`, guest access and `drinkPrice` or `cork`. Keep `underWheel`, cushion answer `loaf`, and `corners` at 15 minutes and +1 caravan. Pay half an orange once on the successful fold. Keep `shirtPocket` leading to Lin with `pillow` and living Edie. Keep the low-IN painter's sheet signal, other builds' rigger and the fired painter's absence.

**Nadia.** Two years of ordinary clandestine deliveries, only recently compromised. Keep her own paid yet unclosed bond separate from her son's contract. Let players describe taking tips, reading mail or keeping their hands out. She recognizes Caleb's writing. Use his actual card from P05, already released on Truck 4's previous return. She can read it herself. Ask about the double meal charge and let the player decide before committing the reading.

| Guard | Player / low IN | Nadia and result |
| --- | --- | --- |
| Before decision | “Why hire a tracker?” / “Who feeds him?” | “I paid for his breakfast here. Then I got a bill for his breakfast there. Boy's good, but he's never been that good.” No payment. |
| Explicit stand-down, renewal unpaid | “Sundays. Tell the tracker he's found work.” / “Sundays. Call him back.” | “I'll catch him before he saddles up.” Stand the tracker down. |
| Three cigarette packs in hand, renewal unpaid | “Let him look anyway. My treat.” / “Three packs. Keep looking.” | “Now I can afford to be wrong.” Deduct once, retain tracker for the later service door. Stolen packs spend normally, witnessed theft still counts. |
| No renewal paid, short or undecided | “Give me time to find the rest.” / “I'll get more.” | “I'll keep the iron off it.” Leave unresolved. No tracker advantage yet. |
| Willing Nadia, after a decision | “May I borrow it?” / “Can I take it?” | “Keep it flat.” Transfer the physical card once. Refusal or a later loss preserves what was heard. |

**Test** ask, steal, refuse, read aloud, let Nadia read, leave short at two packs and come back with three. Verify the tracker only at the service door when paid. Respect chief hostility and dead or absent contacts. Skipping every scene still leaves the table, hook and road available.

## P06 Fourteen days

Numbers repeat. Every successful drawer route shows the fish filed on the case and the box with that mark behind the lectern. Use `patronCharterFound` for the remembered reference, never a text-entry puzzle. Felt, high IN and reading the archive are unnecessary. The second punch cuts the witness thumb space on the sealed original and the copy. The release challenge attaches only at resale. A late signature cannot restore missing paper.

Keep the bonus local to Halvorsen’s acquisition practice. A trader can collect it without being the player's captor. His interest in Vault families explains the incentive, never the character’s actual biology. The blue overalls are local gossip about why the city started checking for false bonuses. No additional family quest or witness required. It only compares the intake copy when challenged. The seller cannot fill in the line after the original was punched. Preserve the result of comparing genuine originals. Nobody needs to explain a statute.

**Build** one local rule in every explanation, including `data/items.js`, `data/handovers.js:18` (`redRisk`), `data/tally.js:31`, `data/probate.js:8` and `data/dialogs.js:4739,4869,6222`. Replace “Vault-born” and “guarantee delivery” as eligibility tests. A city intake as a Vault acquisition binds the city. A second sale requires a Vault 8 witness present at intake. Neither a new designation nor a late signature repairs it. Punch one records intake. Punch two records Calloway refusing to vouch on every copy.

Use P06's sunlight exchange as an optional remembered event. For amnesia or a player who declines recollection, the basin under the drip, Lindner and the registry tell the full story. Calloway bought you in 2272, knew you fourteen days, sought a public ruling without asking, died of a rupture in the washhouse. The estate froze and the census released it after two years of laundry work. Never turn the basin into murder evidence.

**Keep** Downtown `patronRegistry`, `dialogs.js:4724–4779` and `probate.js:10–42`. Article IV is explained in plain speech. The receipt alone opens a question. Drawer 09 gives the archived reference and a copy. A stolen page never takes the state original. Interpret the key option on P06 as the existing Annex clearance card.

| Action | Guard and result |
| --- | --- |
| Scan / swipe | Expose the suit weave or present `annexCard`, including after lockout. |
| Bypass / reach up the tray | Science 35 or Lockpick 40 rolls normally. The separate tray requires Lockpick 43 and retains `roll:['lockpick',30]`. Failure jams `drawer09`, +1 Heat. Show working alternatives. |
| Bend a cap / call your lot | LK 8, burglary and +1 Heat, or low IN and 35 minutes. Warn before consuming time. |
| Pull green thread | After discovery, `drawerFelt` exposes `felt`, the cracked sponsorship die, Edie's double nick and Mercer's ring. Phyllis at IN 6 explains the broken die. Keep it separate from freight seals. |

| Guard | Player / low IN | Reply and effect |
| --- | --- | --- |
| Receipt only | “Can I stop the sale with this?” / “Two holes. I'm free?” | Lindner, “Nine was a wheelbarrow on Tuesday. Find me the mark on his objection.” Keep registry lead. |
| Case known, Mercer after P06 | “He could have turned me loose.” / “He could've let me go.” | Mercer, “Yes. He thought you'd say yes too.” Allow resentment without forfeiting release. |
| Lost copy at hearing | “Calloway’s objection. Try the box with the fish.” / “Fish box. Look.” | Swanson, “Same holes. No witness. Take the clamp off.” Commit only when selecting release. |

**Test** all routes, including receipt alone and lost copy. Award 80 XP once. Accept `patronCharterFound` or bag `patronCharter`. Try all origins and the silent player without requiring Vault 8 entry, Mercer, a die or a solved killing.

## P07 Somebody did kill the clerk

Guthrie caught Pass 04 by its cord. His assailant left with the loose papers. Players can infer a struggle from the frayed loop. Carry office identification on every knife path, independent of the gate cache. Autopsy plus knife can support an inquiry. No pair proves who stabbed him or triggers an immediate arrest off the floor.

**Optional ridge.** Preserve `handovers.js` at `matchCall`. Use the disk, live set, lowered aerial and return jack. When the corporal is alive, nearby, willing to approach and able to hear the local monitor, his throat clearing comes back after two seconds. P07-L04 needs him to hear the echo. Restore the aerial, silence the set, leave or give the disk to Torrence through current options. Interruption never invents a voice, award or command. This test proves a local replay. It neither accounts for every old broadcast nor names a distant sender. No remote order, compulsory confession, skill tax or new recording requirement. Test disk absent, already given away, hostile, silent, dead and restored. Apply [the old-script corrections](continuity.md#legacy-copy) at R04 and R28.

**Keep** Citizen's Walk hedge `probateCrimeScene` (`data/zones.js:817`, `dialogs.js:4600–4627`). Build the aide's intervention around the missing list of matching refusals and burned hearing copy. Halvorsen will lose one claim to contain the rest. The registry original holds only Nine. Neither Guthrie nor his papers are prerequisites to reaching Swanson.

**Evidence.** Count distinct keys in `murderClues` once each. Use `data/probate.js:49–99`, `dialogs.js:5382,5824,6053`. Update journal, examine, witness lines and console.

| Key | Alternatives | Limit |
| --- | --- | --- |
| `autopsy` | Doctor 31 and 20 minutes or Troy in Vault 8 Medical | Sedative before the planted wound. No killer identified. |
| `knife` | PE 7 notch, Curtis `curtisBar` at Spittoon or `oldSkeev` for seven caps | Notch exposes the blue office braid under the grip. All three methods trace the purchase to Halvorsen’s office. Nobody identifies a killer from cloth. |
| `doorLog` | Repair 35 with Valerie and an unused `probateBadge` cache, independent maintenance audit or existing Halvorsen slip | Pass 04 was used. The office assignment and 02:38 override implicate Halvorsen. A pass cannot name its bearer. |

Use P07 at `clockSlip` (`data/handovers.js:111`). Show the 40 minutes and warn about erasing the badge cache before reuse. Two identical 02:15 prints prove a stuck reader. Never award a lead for that alone. Disable `doorTeeth` after reuse but retain evidence already learned and the independent gate record.

| Guard | Player / low IN | Reply and result |
| --- | --- | --- |
| Bench only | “So who went through?” / “Who's on there?” | Valerie, “Feed it my lunch and it'll tell you my sandwich went through at two fifteen.” Point to maintenance. |
| Two keys, open case | “Put this before the Council.” / “Marsh. Show them both.” | Marsh, “I'll call for the guard when you take the floor.” `exposed` enables a scandal bid. Only that ruling arrests him. |
| Two keys, eligible ward | “Leave the dispensary alone.” / “Hands off the medicine.” | Halvorsen, “Consider the inspection postponed.” `wardPardon`, close as `blackmailed`, no cash. |
| Sealed deposition eligible | “Keep the names off the floor.” / “Seal it up.” | Castellano, “Then you won't see him in irons today.” Confirm spending the case before filing. |

Keep the 200-cap alternative. Framing Hollis needs a live `permitClerk`, `chemDilemma` other than `exposed` and an open case, even below two leads. Preserve `framedHollis`, 100 caps, Heat −3, Ledger −2. Deposition requires open case, all three keys, `felt`, `patronCharterFound`, live advocate, no chief, previous briefing or verdict. Spend 45 minutes for 95 XP, NCR +2, Stacks −1, `pouch` and `rookBriefed`. No double disposition.

**Vault 8.** At `dialogs.js:6214,6273` retain `ardenVaultLogRead` and 50 XP once. Replace the regional lease and guaranteed extinction with Calloway worrying over 103 Citizens and two failed cycles in 2272. Keep his purchase and challenge. Remove the Hub date slip from the early entry. Corroborate an old scan with intake records. Remove the fresh needle mark absent recent treatment. Phyllis's index grants no elevator access. Keep Crate 409 resealed, skill routes, one chip and 75 XP. Change `wrongFreight` to a disputed claim of 420. The archive neither edits live status nor proves memory tampering. Leave Relay 04 on Perimeter Ridge optional, including `matchCall` with a living McAllister.

**Test** with `node --test servants/mapper/test_vault8.mjs` from repo root. Include a repeated source for one clue, each pair, badge used first, all three filed quietly, scandal declined, damaged clinic, lost chip, unread archive and ridge skipped. Check arrest, absence and XP through return.

## P08 Everybody else is sitting

Before confirming Marsh’s 600, show her requirement that the player accept the road detail. Refusal withdraws that bid. Split the `ncr` result into the discharge at the lectern followed by a job offer. After the snap let the player take work with “I’ll take wages.” / “Pay me.” or decline with “We’re square.” / “No.” Grant 18 caps, badge, escort and access to the job search once on acceptance alone. On refusal the discharge stands. After refusal or interruption read actual employment, never just `act1Outcome`. For sold players, replace the steam result at `pipeline.mjs:41` with the ankle text in P08-Q03. Check against line 84. The neck plate survives.

Show the two Citizen seats and the NCR observer in their current positions. If asked about the bare chair, P08-L04 is Swanson's joke. It can be skipped. The observer can challenge a shipment and attend a local sale challenge under a bargain the city made for road access. He has no seat on the Council. If the NCR offer wins, payment buys discharge. The clerk voids the work tag before the existing paid escort terms take effect. Keep the city’s collar hardware and court record distinct. No NCR ownership, extra free exit, second fee or new hearing.

**Keep** the authorized Downtown approach past Mercer, west opposite Marsh, public door into `vcCouncil` and reversible aisle back out. Follow `docs/locations/vault-city/p11a-r1.md` and `p11d.md` from repo root. Preserve morning water and afternoon laundry business until the bell. Index, petitions desk, examination, inspecting the lectern and entering on summons never call a sale. Swanson or the called podium lets you take the floor, step back and return. Keep all 14 possible posts, four conditional visitors, door clearance, escorted movement, and the same actors across `vcCouncilChamber` aliases.

Day three at 18:00, queue notice until free, including after combat, custody and midnight. Report to the gallery entrance or defer at one Heat once. Escape leaves the decision pending. No offscreen verdict.

**Build** P08 at the brass strip. The installed actors stand beside real chairs. For the seated joke, show a brief player-height view under the rail with occupied seats visible only when supported by matching poses. Until then use the hurt-legs branch and record the missing view for art review. Never paste standing sprites onto chairs.

| Guard | Player / low IN | Reply and result |
| --- | --- | --- |
| Before bids | “I can't feel my left foot.” / “Leg hurts.” | Swanson, “Bring a chair. Now walk around it.” Lower each opening offer by 50 for the display only. Remember the request. |
| Chair available | “You walk. I'll watch.” / “Your turn.” | Willing Marsh, “Gladly.” Otherwise the maintenance buyer recognizes the laundry count. Restore normal bids. |
| Chair available, service door | Wedge the door. / Push the chair under the handle. | “The latch rides over the backrest.” Hold the door for movement only. Keep the actual hatch conditions and aisle open. |
| Still on floor | “I want to hear the offers again.” / “How much?” | Swanson, “Four hundred. None of it yours.” Include Marsh's 600 only if eligible. No money transfer. |

**Keep the exact guards** in `data/dialogs.js:4781–4920`. Re-evaluate on return. The quoted choices below are proposed shorter floor labels, each followed by the low-IN version where reachable.

| `act1Outcome` | Availability | Choice and result |
| --- | --- | --- |
| `reformist` | Marsh alive across aliases, no `marshAlienated`, no chief, Heat <7, live `fieldClerk`, `permitClerk`, `courtyardTrader`, no unrecalled `withdraw` (`callIt` restores) | “I'll work for Marsh.” / “Go with her.” Limited travel bond, live collar, two fixers. Unauthorized detour risks driver. |
| `charter` | Paper or learned reference, P06 | “Check the witness line.” / “Look. Blank.” Free passage. Pursuit requires a separate cause. |
| `citizenExam` | `citizenshipPassed` | “Read my score.” / “My badge.” Salute, guard work, captives may fear uniform. |
| `mainframe` | `vault8ComputerHacked` | “Check my status.” / “Read it again.” Local exemption, traceable alteration, no bank access. |
| `scandal` | `murderOutcome` equals `exposed` | “Call the guard for Halvorsen.” / “Take him.” Arrest, escort, creditor, no shortened calendar. |
| `ncr` | Living Castellano across both placements, no chief, `raidLedgerCopied`, `rookBriefed` or `willingWitness(s)`. Della must still be available, alive, freed and unsold to testify. | “Break the tag.” / “Snap it.” Discharge first. Accept work to request a search. |
| `forged` | Bag `notarySeal` or `stampLifted` | “It's stamped. Read it.” / “See stamp?” Effective until checked. Require a trace to implicate maker. |
| `gate` | Live `fitter`, no chief or sabotage, plus `conduitOpened`, bag `tunnelMap` or mapped manifold | “Take Sneed's hatch.” / “Down the pipe.” +4 Heat, map, Vault City’s Acquisition Rangers, 500-cap pursuit. |
| `bell` | Live `walker21`, no chief, neither mapped nor tapped, plus sabotage, `bellRelayReported` or Bell solidarity ≥2 | “Cut the lights.” / “Now, Roxy!” +6 Heat, cover, Stark pursuit, plate survives. |
| `chiefServant` | `chiefServant` | “Give me my pass.” / “Pass, please.” Inner access, Kellerman contact, no automatic Writ or second reward. Betrayal follows other outcomes too. |
| `outlaw` | At lectern after death of `auctionClerk` or `chamberCorvus`, overrides bids | “Run for the road.” / “Run!” Carry actual deaths and pursuit. |
| `indentured` | Any ordinary sale, including with other offers | “Let them finish.” / Stay still. Corrections cart first. |

Mercer's single sitting requires IN 9, then PE 9 or PE 8 with Science 50, then IN 9 and PE 9 with LK 8 or Science 65, or the LK 9 answer. On failure allow pointing at the leak over the books. Keep the failure. Drawing alone starts combat at +4 Heat. Independent `chamberHatch` and `chamberRelay` can still succeed after bloodshed with their own costs. Preserve murders. Keep 250 XP for a non-indenture judgment.

**Cart.** Preserve `mapper/frontier/pipeline.mjs:47–91`, `chain`. Lash `pen-officer`, Grit `pen-grit`, Barrel `pen-buck` and Sedge `pen-sedge` remain distinct. At the loose fitting add “Your wheel's walking off.” / “Wheel's loose!” Lash answers “Chock it. Nobody gets down.” Give access to tools. Keep dead escort keys, consumed shovel, active Trix `hand-pin`, Sneed `hand-hiss`, shove and betrayal of Grit. Before blind steam ask “Warn the two at the rear?” / “Yell first?” Move only able warned workers clear. Otherwise retain 5 HP cost and actual burns, care, witnesses and deaths. Unchain only those reached. The east arrow needs `chain-free`. Preserve the live collar.

**Test** run `node --test servants/mapper/test_lot09.mjs` from repo root and installed `qa_lot09.cjs`, `qa_gallery_routes.cjs`, `qa_docket.cjs`. Include heat 6/7, withdrawal recalled, revoked testimony with separate filing, deaths under both aliases, save mid-arrival, jammed door with escorts and every cart method. Keep downtown accessible after backing out.

## P09 A free ride

Fitch promises to send it on payday and return it if no job comes through. A clean blank identifies the pitch alone. Lock the pouch with the laundry claims and one half of a freshly split tally. The driver takes the mate. A private no-show leaves the untouched card in the batch. An open cancellation can retrieve or flag it. Prove false delivery only if the real trip returned, the writer never rode and the unaltered card actually came through. The reader compares the break as well as the truck number. A different run of Four cannot release this one. An intercepted letter proves only what was actually observed.

**Change the crossing transaction first.** In `mapper/frontier/bond.mjs` separate “entered scales” from “passed highway post”. Replace the `filed` sentinel in both `createAppeal` and `leavesCity` with committed arrival (`events.crossed` already guards the return). Keep the pending owner check, slot and custody deferral, cold restart and retry dialogue. Eleven judgments enter `scales`. Only indenture calls `work-cart` and needs `chain-free`. Award `pipe-receipt` once with the real pass (`pass-` plus lowercase outcome), preserved wages, allies, signed obligations and crimes. Remove `docket`, cylinder, signature, automatic death, compulsory hunter and `early-grave` from this transaction. Replace their downstream assumptions in `appealEffect`, `pipeline.mjs:96–143`, `pursuit.mjs` and journal together for revised saves.

**Keep** `pipeline.mjs:149–185`. Spawn at (597,707). Reuse `brass` as the tally stamp, `desk` at (1077,572), Barnaby Fitch, Del, Moss, cover, `gallery` for bypass, `bag` at (1599,739) for the wash cart and `east-road`. Check reach on both sides of the cart. Keep the west Corrections link conditional. Replace all certificate examines, landmarks and Fitch's title. The table is before the guns.

**Build** P09's apprentice scene, including her signed message in the action text. This is Truck 4's next trip. Caleb is already in Reno. Show a real transfer from folded card to darned pouch to locked hook while she collects tools. Ordinary runners receive loose letters. The player can follow or intervene at each step.

| Guard | Player / low IN | Reply and effect |
| --- | --- | --- |
| Fitch present | “May I see the stock?” / “Can I have one?” | Fitch, “Only the first one's free.” One stamped blank. Send, sell or keep it. This proves only the pitch. |
| Apprentice present before departure | “Your letter's staying here. Come look.” / “Look under the cart.” | Apprentice, “Keep my place. I'll be right back.” Show the hook, let her stay behind. Record actual boarding. |
| Unwatched, access to sack | Swap in a marked test note. / Draw a tooth. Swap the cards. | “The doubled stitch catches on your nail.” Transfer custody of both notes. A witnessed attempt can bring guards. |
| Original released, writer present | “Want me to take it?” / “I take it?” | Apprentice, “I'd like to see his face.” Follow her home for P09's father exchange only if he can receive it. |

**Test** dispatch, return, match truck and run, unlock once, then deliver. Only the intact original released by its matching return without the writer supports the full demonstration. A broken latch, swapped note, stolen original, wrong tally, stopped truck or dead writer has its own physical result. No return means no release. The tool check points to Second Street even after a disrupted sale. Never require waiting, a card or a living Fitch to travel.

## P10 Somebody else's collar

The warehouse pays continuing hire, sometimes out of a buyer’s payment withheld from the worker. Compare an older worker’s successive prints with Caleb’s first, including the same copied fly’s leg, then check the empty hook at the shed. Preserve prior payment records after a sale. No new receipts after discharge or a stopped payment. Show the fee for getting an active plate through separately from the advertised fare and later fabricated board. A private warning reaches listeners only.

**Build** a reversible approach from the scales to the post. Show a paid guard, checked loader and stopped follower in sequence, with a safe observation point before the guns swivel. Separate authorization for the person, state of the plate, knowledge of the route and outstanding crimes. Check every physical and map exit, including fast travel, against the same crossing rules. A coat helps approach. It cannot silence a reader.

The caravan master took a fee, signed Caleb out and received a warehouse acknowledgment. Hiring him out was permitted. Private resale was theft covered by a copied receipt. This explains both the balanced count and Halvorsen's interest. Seals cover returning containers only. Keep an inspection possible on evidence.

| Guard | Player / low IN | Reply and effect |
| --- | --- | --- |
| Citizen with clean passage | “Need another rifle?” / “I guard?” | Watch, “Ask the driver what it costs to open the back.” Offer P11 terms before hiring. Free walkers can decline. |
| Live plate, freight crew willing | “Will your tool chest take one more?” / “I fit in there.” | Worker, “Boots off. The lid has to close.” Check space, hide through this reader only. A failed inspection exposes the rider. |
| Pursued, Fitch present | “How much for losing the hunter?” / “Make him go away?” | Fitch, “Half his money. You get the other half.” Only an agreeing hunter and actual false identification settle that trail. Guns still work. |
| Skim proven, Fitch cornered | “Names first. Then you walk.” / “Who buys?” | Fitch, “Let me get my book.” Gain buyer leads. A spared Fitch who knows the route can sell it. |
| Living, receptive Nadia and warning | “Keep my place open.” / “Save me a seat.” | Nadia, “You'll have to bring your own cushion.” Keep her search active. Use P10's exact pouch exchange only when identified. |

Honor P08 clearance before testing a live plate. Provide detail theft, reader alteration, the physical pipe and shielded cart with visible consequences. Retain the ordinary 200-cap runaway bounty separately from Sneed's 500. Walking back uses `returnCity` to `outerCourtyard`. Add a fresh warning branch before exhausted city dialogue, or leave word at Rico's `cellarHatch` in the Stacks. Distinguish deposited from heard. Never resurrect `ricoStacks`, override chief hostility or replay payments.

**Test** all twelve rulings with and without independent crimes. Include a coat alone, failed detail, a bypass followed by a second reader, dead Fitch, absent Nadia, return before warning and returning twice. Travel directly by the three-day highway (`roads.mjs:48`) or take the truck to P11. The journey advances ordinary travel time. It never starts a campaign deadline.
