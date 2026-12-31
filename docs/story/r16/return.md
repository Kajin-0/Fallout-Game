# Homecoming, control of the crossing and the last letter

Implement these as encounters a player can interrupt. The numbered pages give the **reading** order. A player can reach Sundays before the gallery, take the works before the phone rings, or leave town without touching either. The examples below are **new draft copy** for uncovered branches. Keep the approved lines on their own conditions. Each pair of player options gives the ordinary wording followed by its low-Intelligence equivalent. Both issue the same action. A gesture can point out something a player can see. It cannot supply missing evidence.

Paths below are relative to `servants/mapper/frontier/charter/` unless qualified. The IDs identify existing hooks at `e0a71951`. Preserve the old handlers on the legacy save path. For R16 replace the conditions at **entry, interaction, placement, persistence and results** together. Never satisfy an old gate by silently granting a survey, oath or fourth watch. Use [state.md](state.md) for ownership of people, vehicles, evidence, the floor, works and final result. For combat tests use the last legal save, scripted turn assertions and the next legal save. Do not enable mid-combat saving.

Before splitting work, agree on one owner for each person, shipment and piece of evidence. Read their current records at action time. Apply a change once with the actor, object and departure it concerns. A callback offered before a death, departure or sale must recheck the facts before spending anything. Rebuild available responses after loading. Map arrival can refresh visible props and people. It cannot sign a deal, trigger a fight, spend a favor or recall anyone to the scene.

## P29 The return load

**Start with the short trip.** Extend `../bond.mjs` at `townActions`, `bindTown` and `leavesCity`. After the actual scales encounter or its bypass, retain the way back to `outerCourtyard`. Use the existing local pass, collar, crime and pursuit results. Keep a free traveler free. Visit Nadia wherever she is or use Rico’s grate to send word. Give the laundry a private reply only after delivery. Public refusal, a credible report or a betrayal can move the targeted people onto the master’s cart. A shift already gone leaves tracks and a destination. No new lot materializes by waiting. Keep Edie’s coat nail conditional on her earlier outcome.

At `homecoming.mjs` lines 50–75, retain `scales`, `stones`, the table, rail, grille, alarm and both directions of travel. Remove the five-cut test and return lock. Replace the watch slate with the actual departing loads, guards and destinations the player has learned. In `watch.mjs` change `assemble` and `updateWatch` to populate from presence, without `return-die`. Retire `end`’s six-hour increment, automatic launches and district loss from this path. Remove matching objectives in `homecoming.mjs` and stale terms and alarms in `gate.mjs`. Preserve ordinary travel and scheduled local commitments.

Let the player **select a specific departure** at the work cart, the unloading hook or their own rig. A kitchen expecting that shipment can insist on entry. A driver willing to use the stolen drum can mark another load. A matching seal gets the vehicle into the covered lane. Food enters only the receiving kitchen on actual acceptance. Hold the lift with the white sheet signal learned in `servants/data/signals.js`, a demonstration from a present rigger, or a pry bar at the brake. Break the platform sight line with the linen. Keep a flank open to a hostile patrol. When the lift moves again restore sight, never the spent cargo.

**Draft P29.1 · Guard at the scales**

| Player / low IN | Response and result |
| --- | --- |
| “Ask the kitchen what’s missing.” / “Cook wants this.” | “Keep it on the scale till I see the cook wave.” A confirmed order opens the lane for this rig. |
| “Put me on the hooks.” / “I lift.” | “You drop it, you sweep it. That includes the sack.” A free hook starts the job on acceptance. If the crew left, inspect the work cart. |
| “We can wait outside.” / “Back up.” | “Then clear my scale.” A rejected seal leaves the truck outside. Walk to the grate, take the job or change rigs. |

**Prove it.** Return on each of the twelve verdicts without Vault 26. Walk out twice. No new hearing, bounty, XP, key or crew. With the painter fired and shift gone, physically jam the brake and test the flank. No forced entry into the confrontation.

## P30 Which one goes south?

Use `gate.mjs` at `waiting`, `pens`, `faces` and `clara`. Replace the blanket `guards-taken` release with individual custody transitions for bodies actually in those pens. A Broker’s gunmen spend the shared favor once. Keep Clara’s string at `stones-grille`. Cutting sends the filters to the ward, pulling her up gains a guide at their expense, trading the line for a pass costs the couriers’ trust. Preserve the cold room, lift, platform and drain as separate approaches. Let a free traveler through. Check an assigned worker’s actual checkout or fraudulent transfer. An active plate on a runaway needs a disabled reader or physical bypass. A uniform buys proximity. A temporary bypass can fail at the next reader.

Stage the couple by the cart. If the master lost control before separating them, their numbers match and they can go. Otherwise the second driver actually has the husband and goes to the Den. Offer inspection, public reading of both destinations, a swap with a disclosed displaced passenger, an individual purchase or an exit on foot. An absent driver leaves a trail. Never count the man as aboard both vehicles.

Give each truck its own chain, spindle, brake, occupants, load and line of sight. Hedge’s handle installs from inside. A wrench can turn the spindle. Neither releases the chain. Show a cut link on revisit. On two knocks let the cab passenger hold the brake. A visible hunter can make the traveler close the door. Allow backing behind cover, clearing the platform, asking where to stop or leaving again via the drain. A loader who actually rode from Reno or whose shift was covered in Redding can plant his chair. The company driver can refuse to move and passengers can refuse to board. Track the seat and lost payload. A dead or dismissed observer has no effect.

**Draft P30.1 · Woman with the bags**

| Player / low IN | Response and result |
| --- | --- |
| “I checked the second truck. It’s going to the Den.” / “Other truck. Den.” | “Here. Hold these. I want to hear him say it.” On a corroborated destination she leaves the step for the guardhouse. Mark her seat vacant. |
| “Both of you can walk out with me.” / “Both come.” | Together and clear, “He gets the big bag this time.” Escort both. If he’s still held, “I packed his boots. Go get him.” Leave her waiting by choice. |

**Prove it.** Cut the chain, save, clear the hunter, return without a handle and use the wrench. Repeat with a visible hunter and refusal. Empty both trucks without firing. Charge for the second trip. An earlier rescue bypasses that person’s entire encounter.

## P31 Read them the first line

A recognized arrival reported by a guard, or an initiated call, is needed for Haskell to know who is there. Require real prior knowledge of the specific card or a voluntary disclosure to ask about it. Do not read inventory to an NPC. A hidden traveler can pass unnoticed. Honor a hang-up, the entire front, an actual reverse warning, the separate sack and a refusal. The public hears only what reaches the live microphone. No lot number unless witnessed or learned. A shed rescue has no cage testimony.

Bind a lane receiver to the existing telephone circuit at `salver-phone` in `homecoming.mjs`. Make the lane end reachable before any gallery key. Keep distinct states for listening in private, speaking to the lane and opening the gallery relay. A cut connection silences the caller. Local speech remains possible.

On use require a reachable, willing Haskell, an interested buyer, a working connection and someone whose safety she can still trade. Show her escort physically holding the barrier. If friends are already safe she cannot threaten them. If the passengers walked, the guard lost control or Haskell died, skip the offer. A paid return with Caleb eligible goes to P32. Otherwise the first-line prompt needs **Caleb’s actual card**. A missing card takes the word-only branch. Never substitute the player’s blank. Give the player a chance to finish the sentence after the job question.

A willing, present Caleb can name the lot only if he reached it. Use the cage account for a ramp rescue only if he saw the cage. A living witness can expose a sale or the fee they witnessed. Vouching moves only those still willing to leave with a willing driver. Preserve the southbound trail. Allow taking the escort then turning on her. Hold the next **unpaid** mill load. Honor the receipt for a paid one once. Never rewind an earlier delivery.

**Draft P31.1 · At the receiver**

| Player / low IN | Response and result |
| --- | --- |
| “She wants me to stop reading right there.” / “More on the card.” | Passenger, “Turn it round. Big writing, please.” Show the rest if held. Let the passenger step off. A card alone proves what was sent. |
| “I’ll ride where they ride.” / “Me in back.” | Haskell, “Then you can pay the man for his empty cab.” Refuse the unobserved run. Leave the barrier and physical alternatives in play. |
| “You’ve got my word. Let ours through after.” / “Them first. Us next.” | Guard, “Soon as I see those tail lights turn.” Release the escort only after actual departure. A stalled truck earns nothing. |

**Prove it.** Cut the wire between prompt and reply. No dispatched vehicle. Compare a burned card, a forged account, a genuine ramp witness and a witness still in Reno. Follow a departure and intercept it without awarding a second sale.


## P32 The names you know

Seven fingers means a chalk debt reduction the worker actually earned. The warehouse never gave him those caps. If he never earned the reduction, omit the gesture. Use only the applicable paid ride or buyout line in P32-Q01. Never convert canceled debt into wages. Offer the question from the step without inventing work, a mother in the room or a new witness.

Show the insignia of whoever actually takes custody. The local watch can return held workers to Allocation, never free bystanders or previously extracted people. A Republic patrol that reaches a transfer can break restraints and take a statement. Do not let a friendly arrest teleport captives between the two forces. A patrol cannot remember an event that was never reported.

Use the P21 paid-ride result, the person who actually rode and their employment history. A bought release, safe conduct for someone already free and a paid job are three different facts. Only the last supports a testimonial about work. Offer Caleb the microphone. If he refuses, let him leave. Skip the gesture to Nadia when absent. Make the woman on the step visible before she interrupts. She can ask about her brother without either of them.

At the box offer one known case at a time, the workers’ turn, confirmed deaths only, silence or cutting the wire. Keep a record of what was said, by whom and to whom. Return a private answer without posting the address. Warn before exposing the rooming house or the name keeping water flowing at the pump. Check for the apprentice and her list, a witness from the Shark Club or an identifiable contradiction. An empty box cannot summon any of them. Replace a generic reputation hit with a consequence at the affected address and a reply from someone who learned the news.

**Draft P32.1 · A question from the step**

| Player / low IN | Response and result |
| --- | --- |
| “I can take a question back to him.” / “You ask. I carry.” | “Ask what we called the mule. Don’t tell him I asked.” Accept a private message only if a route exists. No location goes on air. |
| “Give her the box.” / “Her turn.” | “You at the back. Let the short ones through.” Move control to the waiting families. Allow one present witness to contradict the player’s account. |
| “Take your hand off the switch. I’m cutting the wire.” / “Wire goes.” | “Fine. Come down here where we can hear you.” Close the remote path and keep in-person accounts. |

If the watch arrests the master, move only the workers it actually takes into custody toward the next sale. People already free stay free. Let the sound of the auction come through the wall if the floor is still operating. **Prove it** with a paid job, an independently freed Caleb and an empty laundry. Read no address after a private answer. Ask for a second opinion from a real witness. Reload after the arrest and find the same people in the queue.

## P33 The next lot

The city accepted a narrow role for the NCR observer to keep freight moving. The three existing actors hear a challenge to the entire sale. Two can stop that sale. Only the subsequent local victory with enforcement ends resale. Any loan claim against Lupe is private and local to Modoc. A Republic badge confers no general vote on city law. This applies on every pair of the three.

The lender keeps the Crane deed. The public admission puts the farm beyond Lupe’s reach under that name. Establish the outstanding debt and warn her before she consents, including if Modoc was skipped. Show the lender opening the deed only when the holder is present. Otherwise show the standing claim, then carry the name to its holder by real testimony. Record the risk becoming a loss at the existing public statement. Keep the lender's knowledge separate. No confiscation by a distant council clerk. A private interview or a protected name never spends her claim.

**Protect the opening.** `homecoming.mjs:10` currently clones `page(root,'chamber')` into `heels`. Base the return dressing on the current west gallery in Council Plaza. Check the entry walk, door swing, reachable rail switch, heel marks, lectern, camera, both sight lines and seated actors against Act I. Preserve the return ID and its counter bindings. Map old chamber coordinates explicitly on any conversion. See `servants/data/zones.js`, `servants/data/dialogs.js` around 4811 and `watch.mjs` at `officers` and `attending`. Resolve aliases including both Marsh and Rook IDs before spawning or counting. Never rerun Lot Nine.

Bind the switch under the worn rail to `heels-at-chamber-relay`. First click reaches the clerk, second opens the gallery to the lane. Verify physically that the switch is reachable. Keep the front entrance by badge or borrowed coat, service stairs from `salver`, a friend at the switch while the player takes the bridge and an unassisted maintenance ladder. Retain the visitor rail in `gate.mjs:91`. Two actual pledged groups can still get the pails through. Replace the old survey gate on `oath.mjs`’s `bridge`. Fail a disguise into challenge, retreat or the lower route.

Rewrite `witnesses`, `office`, `exhibits`, `debate` and `floor` around **ending resale**. A free Halvorsen can win an arrest without changing the sale rule. A witness may speak over an open lane connection. Remove compulsory personal identification, birth key, Registrar quorum and oath price. Retain voluntary, disclosed costs that still make sense. For her testimony Lupe must travel, consent and identify herself publicly. Commit `crane_claim_lost` on that statement, before the vote, even if it fails. Preserve her choice to decline.

**Draft P33.1 · Persuade individual members**

| Player / low IN | Response and result |
| --- | --- |
| “Ask the Stacks who sent me.” / “Ask my row.” | Marsh, “Have them stand where the watch can see who I answer to.” Verified support wins `civil`. A deserted bench stays empty. |
| “Hold the two receipts against the lamp.” / “Holes. Light.” | Mercer, “Keep your finger there. Clerk, bring me the other book.” The matching originals or verified archive comparison secure `chair`. A loose punch proves too little. |
| “Your patrol caught the buyer holding the chain.” / “Your side. His chain.” | Castellano, “Give me the patrol’s copy. Mine has a coffee ring where the name ought to be.” A verified handoff on Republic soil wins `brass`. |

Also allow projection of the intact delivery film showing what the sale permitted. Offer the same motion to surviving members who can see it, recording each assent individually. A crop cannot prove the missing action. Count two distinct, living, attending votes at decision time. Persist the ruling with its evidence. Require the majority to survive through enforcement and political commitment. Losing a voter before then leaves the historical hearing in the record but can block ratification. A completed result is immutable. **Prove it** with every pair, one voter reached twice, one killed before decision, failed testimony with farm loss and a film-only win with Lupe home.

## P34 Anybody going to Modoc?

For the full three offers show the second cab occupied and the first driver inviting the dog. If circumstances differ let her prefer a seat she can actually use. Never erase a passenger to land a joke.

Reuse `heels-at-auction-lectern`, `seat-tally`, the relay and service door. Stage the worker only if present, free to refuse and able to speak safely. Collect offers from actual drivers in earshot with capacity and a reachable destination. With three qualified offers play the descending fares and dog reversal. With fewer, shorten the exchange. When she chooses, release her old reservation and debit her new ride once. Getting down at the gate ends that ride. Keep promised seats distinct from deliveries.

**Draft P34.1 · Only the player’s ride is safe**

| Player / low IN | Response and result |
| --- | --- |
| “We’ll wait. How will I know which dog?” / “Wait. Which dog?” | Worker, “Whichever one’s already in your seat.” Hold her place until she returns. Let the player leave without her after warning. |
| “I can get you as far as the gate.” / “Gate only.” | “Then I’ll get down and wait there. He likes watching the wheels.” Record the actual stop. |

If the register stayed closed, keep the next public lot available. If sales continue under the player, offer the hammer. If the disputed floor draws guards, let an earned `chairAsked` and the actual heavy chair jam the service door. The loader’s chair is a different prop. Give an unarmed character time to move people while guards reroute. **Prove it.** Lowest fare refuses the dog. The worker chooses a dearer ride, frees the player’s seat and survives reload on exactly one manifest. No worker or no audience means no staged auction reversal.

## P35 Please remain where you are

The lock header stays pressurized independently of the engine. Rehearse with the jack before commitment. It holds one setting but the inlet and outlet alternate as the sluices open. Show the needle crossing both marks. A fixed brace can buy evacuation time. It cannot follow the swing. The manual drop destroys the wet station at the last adjustment. Require the willing person there and a separate confirmed pull. The non-demolition cutoff and walking away remain available. No automatic sacrifice for saving the ward, stopping the blade or dismantling a cold drive.

At `paygate` and `spans` reuse `control.mjs`’s `gatekeeper`, `span` and `slot`. Telegraph the fixed clearance blade from the yard. A contested lane, live power and a hostile operator with access to the key are all necessary to start it. Show the captain marking the obstruction, then allow intervention before the operator turns the key. Save the actual turn. Killing the operator afterward leaves a running machine. No replacement from an off-map district. A secured lane bypasses activation. A cold machine can still be dismantled. Remove the post’s survey, tenant and watch gates. Preserve the 48-cap bribe, Science 50 or Repair 53 seal, Lockpick 36 or Sneak 40 chain swap, one shared Broker favor and forced entry where the guards allow each.

| Approach | Map work and cost |
| --- | --- |
| Fight or disarm | Keep `governor` bolted under the bridge. Place the operator, paid guns, cover, drive and blade strip on reachable tiles. Amber lamps mark the next crossing at risk. Resolve movement, attacks, bursts through bystanders, aimed arm shots and drive damage using combat AP. A shattered drive loses salvage. A recruited, present `BAILIFF-7` can occupy inspection for one crossing. |
| Ground and divert | In `current.mjs` replace `socket`’s counterfoil with physical access. Use `downpipe`, `ceramics`, `accumulator`, `knife`. Ground actual turret feeds using whistles, order, shunts, Repair 48 or a warned 3 HP shock where applicable. Prime both dead pumps. Wrench and stolen service jack, a capable crew or explicitly sacrificed powered gear can take the surge. The emergency dump at `knife-kill` or `governor-reel` warns of 12 HP, arm loss and grow circuit damage before confirmation. Remove watch-number tests. |
| Secure the bridge | Win stand-down or defeat the detail, hold the brake and pull starter coils before activation. Taking command requires keys, a real crew and funded pay. After activation require an actual stop at the controls or below. Releasing payroll later does not replace coils. |
| Break the locks | In `under.mjs` keep `washback-alarm` → `stretcher-steel` and `stretcher-cord` → `sluice-stock` and `sluice-relief` → `millroom-hook`. The second bell warns patients **and** guards. Keep Roxy’s rehearsal as preparation for evacuation. Remove automatic silent success. Surprise exposes the ward. Track actual casualties and who got out. |

**Draft P35.1 · Wet side, before the irreversible pull**

| Player / low IN | Response and result |
| --- | --- |
| “If I pull that hook, can you get clear?” / “You get out?” | Sneed, “Take my boot off this thing and see what happens to the pipe. On second thought, don’t.” Show who stays and why. No commitment yet. |
| “Get off it. We’ll use the cutoff.” / “Come back.” | Volunteer, “Then get the stretchers moving.” Withdraw before the pull. Preserve the risk to anyone still in the ward. Leave the knife route. |

Require a real willing volunteer. Use Sneed or an established, present Gilbert from `under.mjs`. No invented replacement. Name the person in the final confirmation. At the committed drop record their loss, scrap, released collars and pump holders atomically. **Prove it.** Exercise all eight combinations of disputed lane, hostile operator and power. Only one permits a start, still requiring an accessible key and installed coils. Restore before and after the key turn, after the warning, and on either side of the drop. Test the crossing on foot and in combat, including a chem wearing off and a lethal dump. A dead player never signs.


## P36 Who signs for the loss?

Track separately whether this route can still recruit, hold and sell, who controls the bank, and what dinner actually arrived. Empty the pens and disable both recruitment and buyer handoff to end these sales even without a replacement load. Show the food loss. A later restart would need an actual new deal and captives. Never restore people through a slide.

Keep the recorded `wire` and `chair` takes in `servants/mapper/test_lenora.mjs:85–86`. Route the account call from `deeds.mjs`’s `overseer-wire` to a working return phone independently of the vault. Share the call result. Preserve `spans-slot` at `control.mjs:47` for the second key. Bind both to Haskell’s actual availability, including the legacy `voss` identity. An absent Beatrice cannot sign from the works. Remove the automatic substitute partner and dispatch deadline. A new line needs its own recording decision.

A live account gives Haskell leverage only over copies she holds. Taking the freight desk is a real change of control. A driver who was present can place her at delivery. An uncut negative establishes the bank’s involvement. Give Niles fuel and actionable evidence to stage a real interception on Republic soil. Trade for actual passengers in reach, assist an arrest, or pursue her at the mill. Killing Haskell ends offers and advances. Preserve paid loads, independent buyers and captives. Check separately for empty pens, recruitment dismantled and alternative kitchen terms before showing the business closed.

In Redding offer surrender of the duplicate, confrontation with survivors, escape or a warehouse fight based on who holds the keys. If Beatrice died, somebody must pick hers up. If dismissed and alive, use the existing meal queue for her next appearance.

**Draft P36.1 · The copied letter**

| Player / low IN | Response and result |
| --- | --- |
| “I’ll read my signature first.” / “My name first.” | Haskell, “Spell it for them. My clerk got it wrong twice.” Deliver the admission only to those in earshot. Resolve refusals before the next vote or offer. |
| “You can have freight. Hand over the copies.” / “Desk for letters.” | Haskell, “Put the key where I can hear it turn.” Require actual custody. Exchange on confirmation. Suppress only the material she controls. Keep earlier witnesses. |

**Prove it.** Expose Haskell, kill both principals and present a paid receipt. No call, co-signature or revived killer. The paid truck can run. Conversely dismantle the business with both women alive. A bank arrest by itself wins no town.

## P37 Five ways to keep the keys

Show the pre-negotiated local right of way and the Council’s demand to seal the alternative survey before consenting. Annex commits a permanent rail route. The grant takes effect on acceptance of that deal only. It needs a valid local grant, regardless of fuel source. An escort, emergency fuel or paid shipment is independently possible and transfers no land. If Vern went public, the official copy can be sealed but proof already out stays out. For the clinic let the player mask the names first and inspect whether the remaining evidence still connects that buyer to a person. A separate witness who actually saw the handoff can also support the case.

Rewrite `settle.mjs` at `standing`, `seal` and `consent` together with `proof.mjs:118` at `checkBench`. Remove all four-watch, vault, fictitious death, automatic full publication and future sweep checks from the R16 path. Compute **all eligible actions** from present control, then confirm at the relevant object. Do not pick the first true result. Check again before signing and freeze the terms once. Return borrowed powers before signing via `gate.mjs`’s `reliefWatch`. Retain the personal choice to leave. Walking out of a room simply changes rooms.

| Existing code and place | Required action and persistent cost |
| --- | --- |
| `open` · `books` at the gallery press | Public case, two valid votes, resale struck, watch stood down or defeated and crossing held. Open the books. Remove the clinic page or print it. Redaction preserves Open Ledger. Without independent proof, lose that buyer’s case. With the photograph protect the names and keep the case. |
| `shadow` · `drivers` at the keys | Demonstrated secret passage, willing carriers and control keeping the works off the route. Hand the route over. Show the toll and the free detour. Keep the actual daytime sale rule. Abandoned keys alone gain nothing. |
| `bell` · `hands` at `millroom-speaker` | Workers hold pumps, locks and collars broken, named volunteer lost and Chief scrapped. Honor the committed seizure. Count the clinic vote including an eligible, present Della even against the player. Record ward losses separately. Keep three years of peacekeepers. |
| `annex` · `train` at the outer rail | Living authorized Republic command, agreement, fuel and ability to hold the road. Escort the train. Open pens, take Modoc’s commons, bury Vern’s vindication and show hiring at the far end. A wire alone lacks authority. |
| `chief` · `sign` at the console | Actually command watch, payroll and labor market. Check retained kitchen key, trucks and paid shifts or equivalent control obtained by force or purchase. Holding the console alone fails. Assign work, preserve the water monopoly and resolve Marta’s exile and companion reactions if applicable. |

Retain `auction` for a full Broker controlling the market. Freight to Sylvia, census to Ibarra, water to Bishop. A dead principal’s house may bid at half, a withdrawn house leaves a vacancy. Two bids fund opposition, three cost the veto. Fewer than two possible bids allow direct seizure only with force to hold it. Keep the second hammer, spectator decision and price word on the next lot.

**Draft P37.1 · The clinic page**

| Player / low IN | Response and result |
| --- | --- |
| “Take it out. We have his picture.” / “Got his face. Tear.” | Woman, “Let me do it. The corner’s stuck.” Require a legible independent image of that buyer. Protect the page’s names. |
| “Even if he walks. Take it.” / “Let him go. Tear.” | Woman, “Give me the little pieces too.” With no substitute, confirm the loss and strike only that case. |

**Prove it.** For each result remove each necessary condition in turn. Confirm one of two eligible results, reload and try the other. Reject a second commitment. At a deliberate personal finish, report actual holders of the floor, road and pumps independently, including divided or vacant control. Never grant the player an office for walking away.

## P38 Sundays

Trigger the private exchange once at the first safe stop both choose, including an early return from Reno. Show the bread and both approved lines only with both present and free. If temporarily apart, defer. At final departure with only one rescued, use the pocketed half. With neither, let a family ask for news. Distinguish death, custody and unknown whereabouts. Preserve the option to sit quietly.

On a personal finish elsewhere use the existing deliveries plate to show a known kitchen’s last real service. Never deduct a meal to show a slide. Let a returning player serve the actual remaining food in Redding. Debit portions once. Show seconds, an empty scrape or the repurposed pot if closed. In the Stacks require Marta present and the seventh-spoon story known. Gate the seed bin, two-knock stop and dental job on actual local results.

**Draft P38.1 · After the driver offers**

| Player / low IN | Response and result |
| --- | --- |
| “Let me put the turns on the back.” / “Draw road.” | Driver, “Mark the fork. Both signs point left.” Use a known destination. Preview who learns the route before handing it over. |
| “Send it just like that.” / “Blank.” | Driver, “All right. I won’t turn it over.” Consume the retained blank on handoff. |
| “I’m keeping it.” / “Mine.” | Driver, “I’ll be here till they finish loading.” Close without sending or consuming anything. |

Also allow truth or a beautiful lie. A previously sent card permits a reply check. A missing, sold or destroyed blank cannot be written. Never consume Caleb’s card. Let the driver wait until explicit release.

In `plates.mjs` keep `parting`, `roll` and `after`. Render the same frozen outcomes on replay. Retain the twelve slots in order.

1. Crossing, actual control and Clara.
2. Stacks, custody by person, cells and ward.
3. Deliveries accepted, missed meals and who paid. Replace the `winter` calculation.
4. Public proof, protected names, Lupe’s farm and Fitch.
5. Gecko housing, reactor and patients.
6. Modoc seed, commons and family.
7. Redding yard survivors, kitchen, Emil, water and baron.
8. Visited side roads, Den, chapel and Broken Hills.
9. Reno election, gym, bank and seat buyers.
10. Optional Maren, Buzzer, Depot and Navarro. Unvisited never implies death.
11. Recruited travelers’ last decisions. Then up to four living, unresolved promises by consequence and recruitment order for ties.
12. Highway 95 and the local future. Preserve the last mail choice and the pot or Director’s bell where earned.

**Prove it.** Exercise both, each alone and neither, with and without an early reunion. Replay credits twice. Expect 12–16 plates, one private exchange at most, no duplicated meal, message or reward and no dead speaker. Extend `servants/mapper/test_hearing.mjs` with R16 fixtures built without its seeded counterfoil. Repeat with real map input using the charter QA harness referenced in that test or a manual walkthrough. A passing eligibility test cannot establish reach, sight lines or playable civilian movement.
