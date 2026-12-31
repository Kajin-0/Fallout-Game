# Redding and the northern roads

Implement P23–26 and P39–47 as places the player can revisit independently. P23–25 form one connected site. P26 belongs above Sierra Escrow. P47 follows a clue in P23. No northern route is required for the trip home. A player arriving in Reno first should still find the mine, the two women and the yard in a state that makes sense.

Paths start in `servants/mapper/frontier/` at `e0a71951`. **Reuse** points to baseline code or map objects. **Build** describes the intended change. References to `05` mean the inherited side-quest book in `docs/story/`. A book entry, flag read or slide alone does not establish a playable quest. Check placement, entry and the action writing the result before reusing one. Keep original handlers for old saves. Use [state.md](state.md) for action ownership, integer cargo weights, people and receipts. Treat legacy flags below as hooks or derived views. Never create a second source of truth.

All tables are **additional draft dialogue**. A row gives ordinary and IN 1 wording for one action, then a present speaker’s reply, guard and effect. Keep the approved exchanges under their own conditions. Use the existing dialogue frame, offer inspection and a way out before commitment, and recheck inventory, presence, target, line of sight and price at commit. The bypasses below are playable routes for missing speakers, missed equipment or failed attempts. A failed conversation cannot spend the reward.

## P23 Second helpings

The cook still minds the pot. Offer the handle, allow a refusal and show the result of missing supplies before assigning blame. Paz can respond to an empty stew tin without knowing the thief. Name a thief only from a witnessed act or report.

Keep the Long Odds fish as an optional examination at `tables` by `noon`. The standing floor boss and barmaid supply the context. No new NPC, wager, performance, music or Cass encounter. Russell's existing acceptance of dollars, scrip and IOUs is useful here. Keep the assay test independent of Cass. At `shift-buyer` in `charter/gold.mjs`, expose the illegal chain below the paid shift, out of sight of the visiting patrol. A wage slip alone cannot establish a sale. A witness who gets out can take Niles to the door.

**Reuse** `charter/railhead.mjs:9–50` at `platform` and `siding`, `charter/gold.mjs` at `soup`, `people`, `tables` and `scale`. Leave the practice supper and `r-bess` alone. Halpern works downstairs. Resolve `ladle`, `rail-wash` and `rent-room` as one Beatrice through `charter/yard.mjs`’s `fallen` and her actual whereabouts. Remove the claim, paid hit and regional ration chart from her conversation. She asks about the driver only when the player brings evidence or an accusation.

**Build** the first shift around 200 portions and 300 people. Hand control over when she gets a bandage. Shorten the measure, serve full, combine pots, hand back the ladle or spend a carried meal. Track what remains. A second full bowl comes from that stock. Allow backing out after each decision. Keep `fen-turn`, `ivy-fed`, `paz-fed`, `water-key` and the specific theft of guard stew. A key borrowed to help the line can be given back. Clear retained control on return. Preserve the 3 HP scalded-civilian rescue and possible surrender after an attack.

| Player / IN 1 | Reply and effect |
| --- | --- |
| “Can the fellow with the fever keep anything down?” / “He eats?” | Fen, “Broth. I’ll strain it through my good sleeve.” Spend one available bowl on his partner. A living, recovered partner can lift the latch at P25. |
| “Save me a spoon till closing.” / “Spoon later.” | Ivy, “I’ll be here. Everybody brings them back when the pot’s empty.” Show her place at the back. No meal credited. |
| “This one came out of my pack.” / “Mine. For you.” | Paz, “Well, that’s different. Lift the chain before you turn it.” Before his shift changes, spend an actual dinner for the gate key once. |

**Bypass.** A dead or absent hostess leaves `r-pot` and the order key if still there. Keep `r-tins` usable without Vern. Compare the two lift times against three tickets. Split the company reading from the public Cassidy test at `r-weigh`. With the same weight and the driver off, establish the discrepancy, pry the company shims and retain the 45 XP discovery once. Follow the gold paint to `r-safe` for P47. Follow boxed meals separately to the siding. Let a hungry person take the first recovered dinner. Haskell’s receipt can be genuine while the mine steals food. Return of a box funds one meal service. Redirected recurring deductions require a separate agreement.

**Test.** Hand the pot back early, reenter at another door and account for every serving. Try full bowls, shared bowls and stolen stew with and without a personal dinner. Kill Vern or lose Cass’s business. The unattended evidence must still lead to both the lunch and the bullion.

## P24 The empty truck

Show the picket blocking the working lane, the old spur on the map and a second loader at the latch. The rider is a demand. Show the independent padlock at the bar if the crew is in a position to fit it. A replacement crew must go around or break it. A credible warning before the key turn can halt the order. Keep the wheelbarrow route and real evacuation after a start.

**Reuse** `charter/railhead.mjs:94`, `charter/yard.mjs` at `summons`, `toll`, `meeting` and `closeYard`, plus `charter/register.mjs`’s `line`, `kiln` and `wash` entries. **Build** an optional inspection at a parked vehicle. Show the blindfold, dismissal and return of the hat only if the people involved are still there. Give the player control when the loader shuts himself in the next truck. Wait for two knocks. Let the player open it, call the boss over or stand aside. Show what the company does when someone insists on riding behind the door. Only a working company quotes a new rate.

Replace `surveyed`, `yardDue`, the missed-test casualty generator and the automatic half-day debit. Keep the local job on a visible board. Taking it exposes where the replacement crews must pass. Place the departing key holder, Beatrice’s map and a wheelbarrow on the escape path. Move the jam proof from a post-disaster anecdote to a test the player can perform **before** the order. At the second track actually obstruct the wheel. A present Beatrice can stop the order. A bent pin alone does not put her there.

| Player / IN 1 | Reply and effect |
| --- | --- |
| “Put your map in the barrow. Show me the turn.” / “You push. I watch.” | Beatrice, “There’s a rut there. Lift the left handle.” On a witnessed jam, “That’s a rail. Where the hell did we get a second rail?” She recalls the key holder before activation. |
| “I’ve got a driver who’ll take a rider.” / “He lets you ride.” | Loader, “Ask him where I’ll sit. If he points up front, keep walking.” A willing carrier accepting an observer in back lets the loaders clear the lane. |

**Bypass.** Steal the local clearance key, take it from the actual holder or guard the switch. If nobody can execute an order, leave the board cold. A hostile yardmaster needs actual authority and the key. A late visitor can see Beatrice try the wheelbarrow herself only after real wreckage. Change `charter/story.mjs` at `south` as well. Remove `yard-departed` as a blanket eraser. Do not gate Reno discovery on yard completion.

**Test.** Reach the yard first, leave for another town, return and steal the key. No casualty, free access to P25’s parked truck by asking or theft, no automatic grant of that truck. Play the live warning only after an authorized turn. Preserve the radio, vacancy announcement, amber lamps and P03 chime.

## P25 Take the mail truck

**Reuse** `condemned`, `yard-board`, `yard-lead`, `yard-steps`, `yard-truck` and `r-search`. **Build** four threatened stretches from `charter/yard.mjs`’s west wagon, tower stair, water gate and sleeper. Mark the next blade strip before it sweeps. Keep current threats, active drives, civilian positions, cover and disabled units on reload. Walking to another prop during combat uses AP. It cannot forfeit the whole yard. Make the ladder and chained water gate real entrances. Expose the lead between the first two burning cars. Cutting before ignition stops the last two. A drive shot stops only that machine and destroys its salvage.

Fen’s helper needs an actual served meal and a free hand. Ivy either guides the children or needs finding at the water tower. Paz chains the gate after the theft unless a real handoff changed his mind. Pass tags down from the tower, break the chain, draw a burst into a car end, flank or cover the stretchers. Recompute available AP when a chem expires. Record each person as clear, still present, missing or dead. Put only plausible missing survivors beneath the false floor. Two knocks and a pry bar can recover them individually. Retain the warned 2 HP rescue cost where the burning floor still warrants it.

| Player / IN 1 | Reply and effect |
| --- | --- |
| “Clinic first. Who’s riding with the injured?” / “Hurt ones first. Who comes?” | Driver, “Give me a hand with the tailboard. He has to go in flat.” Charge the trip and stretcher space. Leave displaced tools at the siding. |
| “I need somebody in the back all the way to the scales.” / “Ride back there?” | Loader, “Get somebody on my hook. I’ll get my chair.” Require shift cover, capacity, consent and an actual departure. No remote observer. |

**Bypass.** Ask, buy passage or steal the same parked vehicle. A surviving driver can guide people on foot if it burns. Record who saw the theft. Route by Modoc or Reno using `roads.mjs`. Pay for every leg, including any return for tools. Test a cut lead with two earlier losses, clean evacuation without ignition, a burned truck, a stolen truck and a second search after rescuing a child. Check that no occupant, tool, fuel or chair appears in two places.

## P26 One man’s fare

Beatrice apportioned fuel for one group leaving Navarro. Una counts the eleven people on her vehicle. Neither woman can account for an entire base. Her escape and the capital she later used to buy one man out of the club are different events. The former site can yield another passenger’s fate, never a definitive timeline of Enclave command.

**Reuse** `charter/trust.mjs` at `upstairs`, `pantry` and the dumbwaiter, `charter/streetlife.mjs:70` at `meal`, `una`, `upstairs-table` and `upstairs-chime`. **Build** an invitation or intentional approach through the service route, independent of surveys, `delivery` and `takeCase`. Preserve the chime clue without a dinner. Keep the empty-hand, 50-cap parley only after actual line violence with a surviving hostile hostess. No abandonment of the flatbed by sitting down.

Use the sock when both sisters are together. At the wash rail Beatrice can describe allocating the fuel to mechanics. At dinner Una corrects the headcount. Eleven including her, six of the other ten with known fates. `charter/storm.mjs`’s `roll` at `roster-order` and `transfer-film-roll` can corroborate one further fate. Separate the evacuation from the Oil Rig. Replace Fitch, tenant and winter conversations with the bought release, next morning’s order and failed patrol intervention. Let the player ask for the man’s receipt instead of accepting the boy’s note as an answer.

| Player / IN 1 | Reply and effect |
| --- | --- |
| “How many of the others wrote?” / “Who wrote back?” | Una, “One wrote. Five I had to go and find.” Only with Una present. Mark six accounted for. The reel must identify a different person to add another. |
| “If I let you through, who can use the spare?” / “Other key. Who?” | Beatrice, “I can. I’ll give it to you in writing if you like.” Preview the duplicate and named protection. Commit only on letting her break an active picket. |

**Bypass.** If the picket already won, no bargain to break it. An independent refusal keeps the bread. Absent or dead hostess, use the freed man if available and the dated order. No phantom witness. Test dinner before Redding, a missed dinner with both clues, and a later visit after dismissal. Never grant both keys for agreeing.


## P39 Four little holes

Use `gecko/harp.mjs`'s existing clinic chair, peaches, fork and Lenny. When the seat is examined, describe the reach for the jar as a conditional response. If Lenny is absent only the objects remain. Do not add Harold or reveal his destination. Mark a bundle of dressings with the existing Vault City source. The poles illustrate an old power-for-care bargain. Keep the hidden Redding lead separate. Dottie’s lamp beat is an optional examination after her existing turbine introduction. Keep her painted thumbprint, exact recorded words, signal colors and four paths. No radio explanation or confirmed surveillance.

**Reuse** `gecko/harp.mjs`’s `payWater`, `gecko/crossing.mjs`, `gecko/pressure.mjs` at `g-emergency` and `g-line`, `gecko/spares.mjs` at `g-cart` and `g-flange`. **Build** the bath vendor’s one-cap answer after entry or two-cap warning beforehand. Keep the Harp’s 1,200-cap vacancy job and real eviction. The ghoul filling the glass lives there. A saved crew cannot magically restore the housing. Retain Dottie, Lenny and the surgical school. No Harold at the controls.

Follow the stripe or use the wet drain. Time the long third steam stroke to cross below the guns. Uncover a cold pipe where the paint disappears. At the window count `g-mina`, `g-lip` and `g-vic` individually. Red vent kills people still inside. White wheel drops rods, saves survivors and cuts power. Traced bypass with Science 80 keeps both, destroying the physical evidence in the insulation. Preserve any observations already made. Remove the compulsory cylinder and multi-town progression. Check the alternate paths installed by `workarounds.mjs` too. A failed bypass inspection leaves the wheel available.

| Player / IN 1 | Reply and effect |
| --- | --- |
| “Four holes. Same spacing as your tin?” / “This fit?” | Hedge, “Hold it still. You’ve got the bloody door upside down.” Let him fit one where a real door is present or hand over the tin once. |
| “You decide when the winding bench stops.” / “Your hand on switch.” | Mina, “Fine. Come show me the ward lamp from that stool.” Give the shift cutoff authority only with a sight line or a working signal. |

**Bypass.** Promote `g-hedge` at `gecko/return.mjs:67` from ambient resident to a contact. Track the ten handles by unit and the truck each is fitted to. One installation uses one handle. A closed chain still holds. If Hedge is missing the P30 wrench remains viable. For lost power, add the geckos to the submerged repair approach. Ground the bay with Repair 42 or a spent wrench, risk the 14 HP grab, trade clinic priority via Troy and Marsh or pay Sylvia 72 caps and concede the armed stall. Staff the flange before restart. Motor work needs a supplier, protected current, tools and the Reno buyer. A sample never pays indefinitely.

**Test.** Vent, scram and traced rescue, then revisit the housing and ward. No dead Mina speaking through the box, no repaired evidence after restart, no duplicate handles after theft.

## P40 Bread by the slice

**Reuse** `charter/flour.mjs` and `charter/yardage.mjs` at `bread`, `hoist`, `yard` and `bounty`. At `slice` let the driver count his debt against the value of the truck. The short knots identify a second debt. Put the daughter upstairs with her own bread shift. Check her choice separately. Clear the driver alone and he can still take work. Reconcile her fate with P28’s attempted buyout before the second departure.

**Build** access by bread pass at `slice-lift`, the existing 6-cap hoist ticket, the drain or `pulley-crane`. Show who is under the load before tearing out a cage. Give the lieutenant the actual `ash-order` to turn him. Leave the inhaler route and flour jobs available. Remove any forced multi-day hire from approaches that physically avoid it. Keep Kellerman’s sale distinct from the first Reno commission. Update `charter/story.mjs` at `debt` and `south` alongside `warehouse`. Share the one Writ award, record real deliveries and limit knowledge of betrayal to people who saw or later heard it.

| Player / IN 1 | Reply and effect |
| --- | --- |
| “Which knot gets her out?” / “Point to hers.” | Driver, “There’s no last one. He gives her another piece of bread every morning.” Mark the stair and offer to check the upper shift. |
| “You stop on two. I’ll cover whoever gets down.” / “Two knocks. I guard.” | Driver, “Give me your word in front of them.” With a willing driver and a real seat, set the condition for the first open-country stop. A refusal leaves him unhired. |

Play the first stop only aboard his actual run. Let the passenger ask for cover, return and share the joke. Trix (`bex`) can spoil an ambush for the brand. In a cleared yard use the bunk, signal and surviving families. Carry the truth or blame to `charter/people.mjs`’s `siding-drum` in Redding.

**Bypass and test.** Replace `k.carbon` and the default 55 in `bounty` with a live claim and convincing account. Fitch’s culvert story helps. A free traveler with no price gets nothing. Keep 200 highway and 500 pipe pursuits distinct. A second attempted collection needs another claimant, an actual alley confrontation and a survivor to recognize the player. Preserve the live collar. No third payout. Kill Fitch, free only the daughter, revisit after both gangs fall and verify each consequence separately.

## P41 Everybody’s at the wedding

Compute seized and voted stock from recovered bins, with forty tonnes the intact ceiling. Split the surviving stock, never a full barn that was lost. The coercion route supplies no willing drivers.

Use familiar family ties and the old caverns to show the trading settlement. The creditor's attempted proxy vote shows Hattie’s predicament before her later testimony. Before she introduces herself use Hattie Crane in the nameplate, review, captions and journal. Lupe in P41 is the stable speaker ID. Reuse a living landowner with the claim or leave the debt on the existing grain account. Do not award a second vote. If he cannot have reached the gallery, use the paper claim or an established agent. His absence suppresses the gesture, never the known price Lupe pays. Do not resurrect the landowner.

**Reuse** `modoc/holdings.mjs`’s `m-slate`, `modoc/defense.mjs` at `plan`, `duty` and `lastWatch`, `modoc/freight.mjs`, `modoc/cups.mjs` and `modoc/harvest.mjs`. Stage the wedding food, cake guard and couple laying wire before asking for orders. The first fallen raider carries the fire map of twelve houses and the untouched barn. A player who never kills one can still see the false lights.

**Build** the two crew assignments before the night bell. Show costs before accepting local duty. Move the player to the third job on foot if they take it. Unchecked lights lure families, an open bridge lets the mounted gun flank the party, an abandoned station gains a transmitter. Shooting the lamp affects both sides. Pull the planks while the front wheels are on them to leave the truck in the creek. A breached barn moves the actual bins to `scales-m`. Release the brake from below or use the Den flour debt. A lost load leaves only pocket corn.

| Player / IN 1 | Reply and effect |
| --- | --- |
| “He sleeps here. Give him my cup.” / “He gets cup.” | Landowner, “Keep mine, too.” If the camp qualifies and takes a seat, remove Briar’s household before counting. |
| “How much comes back for sowing?” / “Seeds back?” | Lupe, addressed publicly as Hattie Crane, “I want to see a wagon on the other side of that scale.” A signed promise can influence her terms. Seed stock changes on delivery. |

Recompute `eligible` from living households and `tally` from one kernel each. Retain legitimate persuasion and tie handling. No extra vote for an already counted household. With all bins recovered, forty tonnes kept, forty offered to the kitchens or twenty reserved and twenty offered. Amend `conclude`’s forced result. The stock stays at the barn and willing drivers walk. Finding another carrier is a separate job. Invite Lupe only if willing. A bunk, the trip and public testimony are distinct.

**Bypass and test.** With Della (`jora`) present, show her identify the seller and leave by dawn with the weapon available. Follow to the bend or lose the conversation. Honor her choice, Oren’s safety and a threat to revoke her freedom. Test all three two-crew pairings, the third job, theft and recovery, a dead voter and coerced grain with zero transport.

## P42 What the guns are worth

P42-L01 is optional conversation with Cass at her actual stop after she has agreed to discuss freight. The heading describes the job, not a mandatory Cass appearance in Klamath. Her twenty-tonne quotation is for pooled teams and successive loads. Give a receipt for each real delivery. Keep the price fixed for the original contract. No simultaneous Cass at the Spittoon and the scale. Preserve the refusal after trafficking and the unattended test weight.

**Reuse** `charter/maize.mjs`’s `wart`, `slough`, `auger` and `fume`. Extend `charter/trappers.mjs` at `acid`, `grain`, `bargain` and `rope`. Keep the 10-cap boots, pressure bypass with Repair 41, sanitation controls with Science 47 and tracks with Sneak 33 where passable. **Build** the sleeping golden gecko across the line. A Mister Handy can clear the obstruction at the risk of waking it. Telegraph the pressure line and leave a retreat to dry ground.

| Player / IN 1 | Reply and effect |
| --- | --- |
| “Meter’s quiet. Why leave that bin?” / “No ticks. Bad?” | Trapper, “See the little fish in the seam? You want to tell me how it got there?” Reject split bins. A meter reading never qualifies them. |
| “Take the planting share out first.” / “Seeds first.” | Trapper, “You get the big scoop. I get to watch you fill it.” Reserve the actual share before loading. No future credit for grain already taken. |

Take intact bins up the dry incline and guard them before firing the cache. An early blast ruins exposed stock, leaves angry survivors and changes the return view. Retain the inherited full batch of 27.5 gross to 22 dry if all qualifying bins survive. Apply that loss once. Four plus eighteen are subdivisions of the same batch. Diverting seed changes the later smokehouse. Offer Cass’s 1,500-cap, twenty-tonne job at the scale or `modoc/freight.mjs` independently of a mandatory town order. Recheck her knowledge of trafficking and actual availability. A public scale stays usable.

**Bypass.** Keep the quiet frequency in 05 VII separate from `lookout`, the existing grain contact. Build the three houses and empty lookout. Sleep, swap beds, use the tin receiver, stretch the wire and follow it to the warm tooth. Offer destruction at the price of the warning bell, voluntary watch or departure. Leave the cause unresolved. Show the deaf trapper’s drawing on return.

**Test.** Take guns first, grain first and neither. Fail the cache after securing one batch. Verify no replacement harvest or double loss. Smash the oscillator and hear no valley warning.


## P43 Somebody got the letter

**Build** three independent jobs under `charter/index.mjs`’s `extend` and the interaction dispatch in `charter/story.mjs`. Use the original 05 II and V for the pump and sleeve details below. The `ada` and `emil-named` reads in `charter/oath.mjs` and `charter/plates.mjs` need actual encounters behind them. Give each case a first clue discoverable on foot. A missing letter loses its wording and any proof that depended on it.

**Den.** Add a rooming-house door off the bakery route. Show how she can lock it herself. Her client used to lock her in. Let the resident decline contact, answer privately or hide two travelers. Selling the address earns a single finder’s fee. Remove the numbers and close those beds on return. A safe message at P32 never leaks the address by default.

**Pump Station 07.** Add a road spur from Redding’s mine route. Bring the cobbler’s mismatched heels to the shaft. Draw radscorpions outside or work the jack so four actual workers can crawl out. Retain the 05 proof of Emil Rice with two independent matches among body repair, Ada’s stitching and punch 413. Artie’s strip and the roller duplicate count as one. Remove the old Lot Nine corpse and Fitch connection. Identify the grave independently of publishing payroll. Keep the choice between public arrears and lost water cover, burning the book and protecting families, or getting two willing kitchens to cover premiums at a cook’s wage and shorter hours each. Carry those hours into P38. Ada must see the stone and consent before a trip.

**Modoc spur.** Copy a Gecko mending hem and Redding reverse stitch in either order. Keep both separate from other laundry puzzles. Preserve the disclosed three-day cabin expedition and normal travel, dry shade and cactus thorn. Check age and origin before offering recollections. A borrowed suit supports a question about its maker. Preserve the six conditional lessons from 05 V, awarding at most one per character, or mend the sleeve in silence. Publication can bring a school and trackers. Selling the route changes the building into hired quarters.

| Player / IN 1 | Reply and effect |
| --- | --- |
| “Can I tell her you’re alive?” / “Say alive?” | Resident, “Tell her I’ve got the key. That’s all.” Authorize that message only. |
| “Do you want the number left on the stone?” / “Leave number?” | Ada, “Turn it over. He gets the clean side.” After proof, record a named burial without posting the payroll. |
| “I know the coat better than the man in it.” / “Who sewed this?” | Elder, “I can show you the knot. You tell me if you’ve seen the hands.” Reveal workmanship without changing origin. |

**Test.** Burn the sack, visit on foot, lose Artie and collect both stitch clues in reverse. Recheck every public or private answer at P32 and the redacted ledger at P37.

## P44 People with other plans

**Reuse** `charter/adits.mjs` and `charter/water.mjs`, especially `basement`, `slope`, `introduction`, `shaft` and `tools`. Most of Broken Hills dispersed when the uranium ran out. **Build** the feuding couple at a separate pump near `hills-water`. Let the player try each wheel and see both work. Rig one treadle, find the apprentice and negotiate a purchase, or lock the couple together and find a new owner outside. Keep this transfer independent of the stolen water train.

Vent the methane before firing. Retain the downhill trolley and switch, gas clue and radon reading beside the bed. At the trapped switch use Traps 31, a wrench or the warned 4 HP wire pull. Fight downhill once the gas clears. The meter can send the jumpers packing. Only an actual split at `cisterns-rail` gets water to the holdouts. Record what the eastbound scouts give up. A living relief bearer at `dry-shift` must take the sling before Latch can offer to join. Check available camp room and the harness cost in `charter/march.mjs`. Put the survivor at `cup-man` behind the tool-room outcome. A collapse can cost gear. A dead survivor leaves the scratched notes.

**Build** 05 VIII as an independent weather-station stop near the Den. Roy starts at 8,411 impeachments. Count voters by condenser use or recorded voices. Let the player notice Roy turning off the tap during debate. Win, inherit the night shift and appoint a successor. Alternatively allow removal for parts, bind Roy’s cooling to the public tap, or walk away with the line waiting.

| Player / IN 1 | Reply and effect |
| --- | --- |
| “I’ll take this wheel. Say it to me.” / “Morning.” | Ghoul, “Good morning. You see? Came out without a single tool.” Show water while both wheels turn. No permanent repair. |
| “How many buckets do you drink in a day?” / “Roy drinks too?” | Roy, “The President is cooled at public expense.” Inspect the hose. Connecting it to the common tap puts him in line. |

**Test.** Repeat after selling the pump. Giving the train entirely to the scouts grants no Latch. A vote abandoned halfway through gives no office. Preserve both independent results on return.

## P45 The fine print

Allow a second pair of hands to recover both objects at court. Show the single use left in the court press before the player chooses what to dry. At the chapel distinguish an exempt resident from a visitor and never create a victim to meet a date.

**Build** 05 I as a foothill chapel off Modoc. Reuse the district registration pattern in `charter/plans.mjs` and `charter/index.mjs`. The `bailiff-free` reads in `charter/control.mjs` do not establish recruitment. The preacher’s paired shoes and drum document the fourteen-day custom. Avoid a calendar-driven visitor death outside the encounter. Give each surrendered witness a real identity and remove that person from later testimony.

Enter by forged tag, following the scrap gatherers or riding the defective-appliance cradle. Opening the drum during the hymn leaves two active escorts. Telegraph the exposed firing lanes. Fight for the voice box and lose protection, steal the registry key and leave the next reckoning, reveal the custom, accept the Den contract or keep the final note sounding while disabling the drive. Remove the flamer before adoption. Keep 05’s `bailiff7_outcome` and `bailiff7_pet` consistent with the single physical machine. Only an adopted unit that actually traveled can distract the Chief. Spend its inspection once.

**Reuse** `charter/chores.mjs`’s `court` off `commercial` and `charter/people.mjs:44` at `court-list` and `court-desk`. Mort must be present with a loaded combat shotgun. Preview the day in court. Spend one shell on the case. Spawn the alerted scavengers from the stairs, allow retreat and preserve the broken glass. Dry deed or wax, then draw both views of the orchard or return with the list. Keep the cylinder’s laugh unidentified. Respect `charter/fireside.mjs`’s wax callback.

| Player / IN 1 | Reply and effect |
| --- | --- |
| “How far can you hold that last note?” / “Sing long?” | Singer, “Till he runs out of fingers to count on.” Show the disengage lever during the held note. A missed attempt leaves the escorts armed. |
| “How far apart were the trees?” / “Here? Next one?” | Mort, “That’s one tree. Put the same one here again, without the leaves.” Set the drawing result after the drying choice. |

**Bypass and test.** Leave and load Mort’s gun or skip the courthouse entirely. Try an absent Mort and a dry weapon. No attack on an empty room. Attempt harvest after adoption, then approach the bridge without the pet. Neither second reward nor inspection should occur.

## P46 Vault 26

A refund requires an actual paid, unused ticket. Mark the rating spent on selection. A stolen entry or forced opening cannot print free cash. A bypass may still change local air once. Show the spent ceramic sockets before committing a pull. Cells cannot repair a missing link. Preview loss of Buzzer’s home trail before closing the only open delivery.

Keep the map and Buzzer's encounter. The painted freight number is on the salvaged sign. A local name survives even when the sign is never turned. A cap fitting has been bolted to the coin box since the war. The printer issues a service refund, honored by living carriers today. This does not establish the original vault number, an official location or a prewar cap economy.

**Reuse** `charter/shed.mjs`, `charter/admissions.mjs`, `charter/deeds.mjs` and `charter/people.mjs`’s `letter`. Keep `snow-road` as a legacy map ID. Change descriptions, approach, lighting and nest copy to a concrete shed in afternoon sun. Drivers call this site Vault 26. **Build** the optional approach without a compulsory bank case, four-day winch job or military visit. A freight code opens `transfer-drop`. Otherwise watch the sign cover the eggs and slip past, use Sneak 50 or ring `trestle-wire` to draw the machines. Crossing once does not solve carrying a litter through the nest later.

At the wicket retain the three-cap air fee, Steal 40 route, 4 HP forced bypass and one rating per visit record. The local 180-second reserve becomes 210 or 150. One star prints a one-cap coupon redeemable once. Show local air danger before commitment. Never charge the region for it. Use `debtors-fan` and `baseboard-pipe` to follow the single flat bird to the weighted inhaler. At `letters-box` take the brass box. Offer an actual collection route at `letters-sender`. Buzzer joins here only. At `porch-hook` keep hand delivery, camp forwarding and route lost through completed delivery distinct.

Replace `charter/deeds.mjs`’s `cams`, `choices`, `pair`, `pull` and `receipt`, plus the corresponding `charter/proof.mjs` checks and `charter/shed.mjs` objectives. Two charges, three different useful services. Restore a working camp dispatch link, print the optional service approach or lower Maren’s cradle. Preview each, spend one on completion, forbid a duplicate pull. The printed route is a clue. The restored wire carries actual messages. Neither grants a vote. Delete the estate, counterfoil, mandatory ejection stamp and regional release effects. Stabilize Maren at `mortgage-pump` and carry her through the physical exit if the cradle is unavailable. No automatic pod death when skipped.

| Player / IN 1 | Reply and effect |
| --- | --- |
| “Her bill is paid. What could you possibly need?” / “Paid. Wake her.” | Machine, “A member of staff to confirm the guest has enjoyed her stay.” Show the missing discharge and two rescue routes. No charge. |
| “Will you remember the way if I take it?” / “I carry. You stay?” | Buzzer, “I was never here. Kindly sign to that effect.” At the porch hand over the letter and retain the return route. |

**Test.** Play all six ordered pairs, leave after zero or one pull, save at the second lever and exit with Maren by either route. Give no duplicate air or coupon. Complete P37 with the site entirely undiscovered.

## P47 The last good uniform

The knights are recovering one armored sight. The gold is a separate temptation. Keep the hardware choice and the two soldiers physically in the cab. P47-L01 belongs to the patrol captain only when his detachment has actually put someone on northbound runs. Establish May as the local start of that assignment, never as a date for a national order. His men guard supplies on the Redding road. They do not patrol every Reno run. A search needs a route his detachment can reach. The direct City–Reno leg never goes through the Redding post. Offer a buyer a Redding handoff or identify one on an existing run. A patrol cannot interdict the direct leg from its post. Credible evidence lets him act on his side, even if the bullion job was skipped.

**Reuse** `charter/gold.mjs:111–138` at `findBook` and `rookies`, `charter/railhead.mjs`’s `siding` link to `bullion`, `r-safe`, `r-truck` and both knight placements. Keep Lockpick 48, Vern, the coal hatch, a 24-cap night coach seat for the living clerk and sitting on the pan. Find the ledger once for 60 XP. **Build** two Republic rookies in the cab. Remove the three dead uniforms from late copy. Replace `charter/story.mjs`’s silent six-hour expiration with visible local information about the cutting party and a followable trail if the cab is already open.

Use cover to approach the knights, share the hardware, call in Torrence’s actual favor or lift the cab with Repair 44, Strength 6, a cleared crew or a warned 9 HP brace. Track both rookies individually. A split result must not earn trust for bringing both home. Keep the 93-cap gold opportunity and reputation consequences against the actual remaining spill. A witness can still be threatened after an apparent truce.

| Player / IN 1 | Reply and effect |
| --- | --- |
| “Keep the steel. I want the two in the cab.” / “Steel yours. Men mine.” | Knight, “The one on the left saw my face.” Expose the risk before handing over the hardware. Let the player cover the exit. |
| “Your orders say the food keeps moving. I have another driver.” / “Food goes. We swap drivers.” | Niles, “Show me the turn. I want the wheels off the road before anybody draws.” Require fuel, plates, hour, jurisdiction, a credible lead and a replacement driver to split arrest from delivery. |

Place Niles at the Republic post using `redding/rail.mjs`. Update `charter/watch.mjs`’s `teams` and `charter/settle.mjs`. A supplied escort covers one specified road. Move guards to the empty tins, witness the handoff, make the arrest beside the actual truck and send the truck on to collect the northbound load only if staffed and paid. The prisoner leg carries no phantom flour. Count it when unloaded at the kitchen. Show the fuel brand and Modoc cost if the rancher funds it. A personal rescue alone never grants military command.

**Bypass and test.** Follow late boot marks, recover one rookie, lose the patrol or arrive with a cropped print. A failed arrest leaves the independent driver, full negative, gallery and direct rescue paths intact. No duplicated gold or patrol on reload.

## Verification across the roads

Extend fixtures in `servants/mapper/test_yard.mjs`, `servants/mapper/test_roads.mjs`, `servants/mapper/test_expeditions.mjs`, `servants/mapper/test_march.mjs`, `servants/mapper/test_latch.mjs`, `servants/mapper/test_buzzer.mjs` and `servants/mapper/test_hearing.mjs` as relevant. Keep historical assertions in the legacy suite. For each irreversible action, save before and after, quit, reload, leave by a different exit and compare people, cargo, money, evidence, hostility, time and one-off rewards. Use the nearest legal saves around fights and script snapshots for intermediate combat assertions. Do not unlock saving during combat. Replay one route each as an IN 1 brawler, aimed shooter, thief and negotiator. Record AP and real map movement at the yard, bridge, cab and chapel. Isolated dialogue tests cannot validate cover, reach or a civilian’s escape path.
