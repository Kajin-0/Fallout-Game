# New Reno • the return trip

**Implementation brief for Revision 16.** Build the road, the four loaders, Sierra Escrow and the alternative freight business in this order of dependency. A player can start at the counter, the club, the mill or the casino. Page numbers locate the approved story. They never unlock a room.

Use the page script and indexed lines verbatim where their conditions hold. **All exchanges in the tables below are additional draft copy.** Each row is one selectable action. Show only the appropriate player line, then the reply from the named, present speaker. Each row ID can be used as a test locator. Preserve inspection, leave and return on every noncommitting node. Keep speech out of interaction labels for silent actions. A player with INT 1 can demonstrate, point, count or use the same object. No literacy check for watching where the cash goes.

Paths here are relative to [frontier](../../../servants/mapper/frontier), with most handlers under [charter](../../../servants/mapper/frontier/charter). Existing names in code font are integration points at `e0a71951`. Proposed actions and records below require implementation. Use the project's shared save definitions. Never keep another roster in a dialogue flag. Keep old saves on their existing rules until conversion is tested.

**Keep the original controls.** In `charter/counter.mjs`, `view` supplies `low` at Intelligence 3 or below. Use `say`, `choose`, `once` and `exit` with the Mapper adapter and `dialogueFrame2274`. The Courtyard can use `speakAs`. Compare INT 3 with INT 4 at each action. Use a live crop for missing media. No new recordings or early introductions are assumed. Before map work check the district audit in `docs/locations/` against the affected streets. Walk working doors, occupied approaches, roof cuts and both sides of the street at ordinary zoom. New ground-floor rooms belong on their street. The map names below locate current behavior, including separate rooms the implementation may have to join.

**Before placing actors.** Split crew location, haul, bank access, bank case and northern results. Change `charter/streetlife.mjs` (`takeCase`, `wheels`, `second`, dinner), `escrow.mjs` (`docketHere`, `finishNight`, drum and escape), `neon.mjs` placement, `shark.mjs` and `proof.mjs` (`verifyCourse`) together. Remove the automatic lost wagon, four days of work and dependencies on `delivery`, three surveys, yard outcome and counterfoil from these encounters, journal and validation. Move unrelated changes such as a boxing grudge and disposal of a buyer list above the old early return. Preserve a later northern case if its own work occurs. Never simulate completed surveys to open Reno.

**Test discipline.** For every test below run once continuously and once with save, quit and reload on either side of the consequential action. Reenter through another map exit. Compare visible actors, their inventory, journal, witnesses, food, caps, HP and XP. Retry the last interaction. It must never pay twice. Recheck range, possession, money, health, hostility and occupancy on commit. An invalid action leaves everything in place and points to a physical alternative.

## P11 • The first bend

On `roads.mjs`'s three-day City–Reno highway, place the stop beyond the post on the actual trip. Keep the cost of the road, bypass routes and independent plate checks in `pipeline.mjs`, `bond.mjs` and `pursuit.mjs`. Post guard terms before acceptance. Show the meal, cost price of ammunition and quoted fine for breaking the seal. Allow riding as a passenger, walking past or tracking from buckled pavement outside Reno.

Stage the hunter with portrait, escort rifles, kitchen seal over empty tins, mirror sight line, overturned brahmin cart, wash and scorpion holes. The pictured woman is distinct from the dental apprentice. If aboard, two knocks stop the truck for inspection. Play her warning only with a real line of sight. Closing the door conceals her from further view. Record any identification already made. Resolve sale, intimidation, shooting, a chase into the wash or riding beside her. Only a surviving hunter with a trail and transport can reach the later platform. A determined patrol with evidence can inspect.

| ID | Player | Low INT | Reply | Condition and result |
|---|---|---|---|---|
| 11a | “Look in the wash. See where that cart went over?” | “Cart fell. Down there.” | Hunter, “Walk ahead of me. Slow.” | Hunter present, target unseen. Lead him past the cart. If he sees her first he stays by the door. |
| 11b | “Put the broken seal on my pay.” | “My pay. Leave his.” | Driver, “Here. Count it out where he can see.” | Seal broken, wage risk outstanding. Confirm quoted payment once. Shortfall leaves the loss outstanding. |

A stolen replacement fitted before inspection avoids the deduction but risks a theft witness. Otherwise dock the driver once and let that matter when asking him to risk another trip. Show the four screw holes inside. Remove the outer chain before a bent spoon can turn the spindle. At arrival, permit hiding beneath tins, pushing a guard into the pit or capture with a reachable tool crib on the inside. A captive player can still meet prisoners and escape.

**Test** with Fitch dead, mail burned, guide gone. Reach P12 by tracks, brand, surviving tool check or ordinary dock exploration. Repeat with no witness, a successful pursuit and a dead hunter. Verify later platform occupancy and that a missing truck cannot deliver advance mail.

## P12 • One piano, four men

Keep a visible check on any mover under guard. A free alley and no one watching is a valid opportunity. Honor an opening before dispatch. In the idle shed the workers still take ordinary orders. The press is chained to the floor pending its actual release, independent of the day of arrival.

Use Virgin Street for the public offer and the Second Street service approach for the transfer. A passerby sees working men and a piano hire. Track access to the holding room separately. A selected showing relocates captives into the private area under guard. A public-facing business can remain busy throughout. No claim about control of the whole city or the parentage of the current Bishop.

Keep the shoe buyer at `heel` and the exchange discount distinct from the cobblers at `soles`. Stage the Second Street shed at `reno-freight-goods` with a locked work gate, debt chalk, copied receipt, the private buyer's destination and a sight line to dispatch. Open the `piano` entry from observation as well as conversation. Show Caleb Greer, the fighter, the man with the bad knee and the youngest doing recurring jobs together. The seven caps reduce the chalk debt. Caleb was checked out as a loader. The receiving warehouse conceals a private resale with a copy. Give Halvorsen a lead if the player carries that evidence home.

Use one current disposition per man, including warehouse, truck, pen, recaptured, escaped, sold or dead. Record actual position, restraint, injury, rescuer, past transactions and witnesses separately. Move each eligible actor once, including his inventory. Replace `neon.mjs`'s Caleb placement by `night-over` and `lot-done`. Update the empty wagon, four-face observations and chalk for partial groups.

| ID | Player | Low INT | Reply | Condition and result |
|---|---|---|---|---|
| 12a | “What did you move before the tub?” | “What else you lift?” | Loader, “A safe. Bank wall rang like a bell when we hit it.” | Speak to a surviving mover familiar with the job. Reveal the hollow wall for inspection. No entry granted. |
| 12b | “I'd like to see the men before they go on the floor.” | “Show me the men first.” | Sale clerk, “Side stairs. I'll fetch them round.” | At public `shark` with cooperative `levy`, before dispatch. Walk remaining held men to `keys`. A dead or hostile clerk leaves the stakeout available. |

Keep the Depot phone's `dispatch` flag separate from this job. Accept the haul, interfere by tipping the Wrights or Van Graffs, or explicitly follow departing loaders to start dispatch. Telegraph that commitment. A stakeout permits an early breakout or taking a man's place. Boarding the player consumes real space. Visiting town, taking dinner, finding the bank or waiting months never starts this transfer.

**Test** by entering Reno first, requesting a private showing, leaving and returning. Count four at the club, zero in the flatbed cage. Run the press fight anyway. Repeat with two rescued before dispatch. Never spawn replacements.

## P13 • Kick out the light

Use `streetlife.mjs`'s `reno-stalled` encounter. Let `heel` direct the player there without starting combat from Virgin Street. Stage the laser rifles at the spur, fire stairs behind them, winch operator, rolling flatbed across both lanes, burning wreck, tail light and accessible ramp lever. Allow aimed arm shots, a crossing during cell changes, the breaker at the Jungle Gym even after boxing, and taking the wheel. Use existing combat turns and cover. Sound the kicking only with prisoners aboard. Caleb counts only when actually inside. A late trail shows what moved, including blood only if someone bled.

Resolve cargo and bodies separately. The empty ramp drops the press. With men aboard, Caleb jumps if able, the injured loader needs extraction and the remaining pair need their chain shot, an escort key or Caleb sent back under covering fire. A missed shot can strike a prisoner. Let a doctor stabilize the wounded before extraction. Do not restore absent men to fill these roles. Preserve the optional 3 HP burn and 52 XP once for the actual drag. Only an available giver can pass the spare brass `lot-key`. Deliver the press to the Wrights for real election rolls at `east-side-bed` and reflect it in `wrights`, or route the transformer through `induction` for clinic power. Preserve Sylvia’s separate sealed medicine job. Preserve earned drain directions. Place remaining captives in the club.

**Two locks.** Reach `keys` from `shark` or `outcry`. The south exit to `second` reads the street bolt. Show gouges and the buyers before releasing anyone. At `keys-street` allow Strength 7, wrench or Lockpick 45 for 28 XP once. At `keys-hinge` allow Lockpick 60, brass, pins under actual boxing crowd cover or the bribe. Steel `lot-ticket` is delivery authority only. Retain a path to the brass key if the guard dies.

| ID | Player | Low INT | Reply | Condition and result |
|---|---|---|---|---|
| 13a | “A hundred. You open the pen and take a walk.” | “Hundred. Open cage. Go.” | Guard, “Street gate's your problem.” | Live cooperative `pen-man`, occupied locked pen. Show bolt state before spending. At 99 caps leave the pen shut. |
| 13b | “Can you hold the gate with this?” | “Hold gate? Take bar.” | Caleb, “Get the others moving. I can't do it all day.” | Able, willing Caleb on the escape path, inside or outside, with pry bar. If absent or down when released, use actual bolt state. |

At release resolve each present survivor against an open bolt or that active helper. With neither, check each route. A free but blocked survivor can wait under cover or take a tool and try the bolt. Only captors in reach can actually regain custody. A cart, driver and usable route are needed to move them. A late bolt cannot reverse a completed capture. Without captors, opening it lets waiting people try the route. Replace `receipts`'s retrospective `people-out` logic, `escape`'s guessed helper, `proof.mjs`'s binary lot checks, journal conclusion and ambient lines. No cuffs left in triumph, stair access or rescue XP for recapture. A genuine cart rescue can earn the rescue once, capped at 96 XP across the group. Tune partial awards separately.

**Test** gate first, release first with helper, release first with Caleb alive but away, and release first after killing Caleb. In the last case with an active buyer, escort and cart spend 100, reload after capture, open the bolt, revisit the bank, then intercept the cart. Repeat after removing the escort and buyer, then with a blocked cart. Maximum three men recovered. Check the difference before and after interception in `test_shark.mjs` and `test_escrow.mjs`.

## P14 • Across the street

Use different marks for paid Four and the balance on Six. A previous, closed job left matching halves of a split payment ticket, one on the spike, the second around the pawned ring at the mill. Both ends identify the same paid transaction by tear, net amount and flour print. Date it a month before Caleb left, a previous run of Four. It cannot pay Six or be the money from Caleb. Turn the club half over for the collar numbers and purchase prices and the mill half for the freight credit. Leave both physically reachable after deaths. Together they demonstrate past funding, never the fate of Caleb, a current sale or payment for Six. If one is destroyed, retain only facts already learned. Let the player keep or steal the gold without reissuing credit.

Keep the sight line from the service door across the street. The player can see money changing hands from cover. The miller sees a driver settling a balance. He cannot identify a captive he has never seen. Inspect the Modoc teamster’s quote at the delivery point or omit it if nobody is unloading. Grain exists and ordinary commerce continues. Named kitchens lose cheap transport. A cash settlement here does not establish a continent-wide monetary system.

Give the club exit, shaded pavement and new mill door one walkable route on `second`. Place the runner in floury trousers, mill hand, sacks and Truck 6. Keep Truck 4's previous return and its mail independent. The kitchens already bought grain and part of the grinding and carriage. At a completed purchase show buyer payment, club cut, company share carried across the street, recount, whistle and the new load moving in that order. A hunter's bounty, player commission or pen bribe never releases this cargo.

| ID | Player | Low INT | Reply | Condition and result |
|---|---|---|---|---|
| 14a | “How much to get Six out of here?” | “Six go for how much?” | Miller, “I'll chalk it on the hood. Cash in my hand first.” | Unpaid shipment, living miller. Show remaining gap. Take exactly that amount on confirmation or leave Six parked. |
| 14b | “What did the last driver leave you?” | “Driver left what?” | Miller, “Turn the paper over. Don't drop it.” | Trade stopped. Inspect the pawned wedding ring. It establishes a prior debt and moves no money. |

Let the player shadow a different real sale, rob the runner, return the proceeds or spend their own caps. Track the purse once, including a drop on death. If the driver is waiting with the cover off, a funded reserve clerk can settle a shortfall. Tie this to the unresolved shipment's dispatch attempt, never sleep or map refresh. Each subsequent distinct unmet sale costs an escort, then a departure, then the contract. End new advances when the bank can no longer pay. Honor paid freight even after exposure or death, subject to an actual driver and passable road. Attribute the low price to escorts, priority lane and resale. The rival teamster can explain what waiting cost him.

**Test** follow a paid run with INT 1 and no dialogue. Stop a sale, pay the guard, see no whistle. Steal another purse, settle once, then reload at the whistle. Confirm a single load. Kill Haskell with a paid order outstanding. Compare it with the next unfunded request.

## P15 • The other side of the card

The family agreed whom to send before Caleb left. He knows the hat, never a payment made in his absence. His advance card was genuine writing before departure. Fitch said the driver would post it on payday. Record whether the warning is on its reverse or on a separate sack. A fresh reply dates contact only.

At the shed's alley door place the tracker with the red hat, boots and shotgun only if retained and able to travel. Offer Caleb the read-card exchange or the question about his promise. Use the approved Sundays exchange and warning. Preserve the original face of the card. If missing, use a square of sack. The spoon drawing identifies him. Nadia chooses a fresh private question and meeting point. A good answer establishes recent contact. Only his chance to leave or meet privately tests the conditions there. Keep the safe address confidential by default.

| ID | Player | Low INT | Reply | Condition and result |
|---|---|---|---|---|
| 15a | “She can ask you something I won't know. Pick a place you can get to alone.” | “Ma asks. You come alone?” | Caleb, “Send the red hat round the back. Tell him to leave the gun outside.” | Caleb agrees, tracker retained. Arrange the meeting. A missed or declined meeting leaves freedom unconfirmed. |
| 15b | “Will you come home if I take the others somewhere safe?” | “Friends safe. You come?” | Caleb, “Find a bed that fellow can climb into without bending his knee.” | Injured companion still needs care. Offer a clinic or willing escort. No automatic departure. |

Ask again when the surviving group is in good hands. Move willing travelers along a paid or otherwise secured route. If Caleb was sold, follow the buyer's address. On death use a surviving porter's spoon memory. When uncertain allow an honest unknown, even if the simulation knows. Never grant the warning or a reunion from a death report.

When the opportunity exists, allow the bank to offer money for a more reassuring story. A paid lie changes what its recipient heard and leaves the physical evidence intact.

**Test** card, sack and no conversation. Compare a free man declining a meeting with an escorted captive who answers correctly. A later rescue can change the report without erasing the sale.

## P16 • The woman who buys the drinks

Keep Lenora Haskell at `escrow` under actor ID `voss`. Make the missing-loader inquiry available on day one. Separate knowledge of Fitch from possession of the optional carbon. Hold the established `case` and `fitch` takes in `test_lenora.mjs` to their precise dialogue contexts and wording. The two-party insurance recording belongs to its existing circumstance. A dead, absent or hostile banker cannot be interviewed. A surviving threat can require guards. Inspect the orange, clean gloves, black star darn on the right thumb and hand washing in the room before offering recognition.

| ID | Player | Low INT | Reply | Condition and result |
|---|---|---|---|---|
| 16a | “Who pays the driver if he walks in without the truck?” | “Truck gone. Driver gets paid?” | Haskell, “Yes. I would rather he came back to tell me where he left it.” | At counter with access. Learn the payroll guarantee. No insurance claim or northern case created. |
| 16b | “There's a man with a bad knee looking for his table.” | “His knee hurts. Got a chair?” | Usher, “Give him that jacket. He can take his break upstairs.” | Actual rescued loader present, willing and allowed in. Admit him only. If missing, seek another entrance. |

Replace the old fee-recall explanation at `bonds-hook` and the living-tenant branch at `upstairs-table` with the approved P16 and P26 facts. Only play the upstairs dinner with its actual guests. Use `bonds` and `porter` for gambling or bluff, a real buyer escort for the carpet, or `upstairs-chime` and `pantry-pin` for the dumbwaiter. Keep the `outfall` route independent. At the benefit play the chair, match and tremor only if Haskell meets the injured man there. Passing the rope does not open the vault or spend the flatbed.

**Test** day-one lie after learning Fitch's name without a carbon. Verify no unearned case token. Repeat after killing him without learning his identity. Enter each way, decline the meal, eat it, then return to an undispatched shed.

## P17 • One good seat

Extend the bank conversation after Haskell learns why the player can reach the laundry. Present the wage offer, choice of one guaranteed seat per load helped, wages, right to leave and requested testimonial. Track the chosen traveler on the actual trip. Show the paid tools of Caleb's friend, his six recruits, ordinary mail over two years and Fitch's recent substitutions separately. The Modoc widow and stove can corroborate one advance card. Keep genuine distress letters meaningful.

| ID | Player | Low INT | Reply | Condition and result |
|---|---|---|---|---|
| 17a | “I want to watch my pick collect a week's pay and walk out.” | “I go too. Watch them pay.” | Haskell, “By all means. You'll need your own fare back.” | Live offer, willing candidate and space. Book accompaniment on acceptance. No place means inspect at destination instead. |
| 17b | “They won't let me near the laundry. You still hiring?” | “Can't go in. Got other work?” | Haskell, “Can you get into a locked room? I have plenty of those.” | Known exclusion. Open the theft job or offer armed work. No restored laundry trust. |

A private refusal diverts recruitment to another courier. Actual loss of a buyer, reported to the company, can turn familiar guards against the player. A witnessed theft can trigger local pursuit separately. No automatic regional bounty, death story or decision for an absent passenger.

**Test** refuse, accept then defect, and block everyone except the protected worker. Once honored, the good seat stays good. Haskell can withdraw future offers. Verify the friend’s real wages persist even when a false message is uncovered.

## P18 • The girl with the toolbox

Use the `bottles` end of Virgin Street for the dentist's shuttered office and recruitment window, retaining the cobblers and lodging access. Connect his debt to the Jungle Gym's promoter. `collection.mjs` already sends `weighing-board` to `streetlife.mjs`'s `second-gym-board`. Share one bout and keep the breaker independent. Preserve twelve hours, the third-round dive (+30 caps, 4 HP damage), double-cross (10 caps on hand, Strength 6 or Unarmed 60, net +60, 8 damage, 94 XP), clean bout (Endurance 6 wins 50, otherwise no purse, 8 damage, 32 XP) and low-INT beer. Preview risk and allow a willing accomplice to enter the locker room during the bout. Winning supplies money. Paying the debt is a separate action. A previous bout cannot pay again.

| ID | Player | Low INT | Reply | Condition and result |
|---|---|---|---|---|
| 18a | “He gets the office back if I stay down in the third.” | “Me fall three. He gets office.” | Bookie, “Stay down till I finish counting and I'll give you the key myself.” | Negotiate before the bout. Give the office key only after honoring the dive. A broken fix leaves the debt. |
| 18b | “Come look at the place. You can walk right back out.” | “Look first. Go if bad.” | Apprentice, “All right. I want to see him boil something.” | Accessible office, apprentice present and willing. Let her inspect. A refusal leaves the address usable later. |

If contracted, a solvent Haskell can settle and buy her out from the current holder. Otherwise bring the address to the rescued apprentice or return to the scales to ask her. Never clone a missing traveler. Restore her actual tools, record delay, then let her write wages on the crowns bill. Haskell needs the letter for the six-name flyer with the retouched tooth. Stage her real nugget beside it. Permit signing, counterprinting the warning if held, hiring the available fighter, stealing type or printing her choice. Only a former passenger can point out the other riders' tool cache.

**Test** complete the fight before discovering the office. Use the debt or bank route. Interrupt publication after paying wages and verify the job, tools and testimonial remain distinct. Try to obtain the cache lead from someone who never rode.

## P19 • What fits in a lunch bag

The fracture dispute explains why the bank keeps uncropped originals. A glove alone is a lead. Require recognition of the subject, independent proof of free status and an actual link to the sale for an identified case. The photograph can predate the visit. No scene of a dead or absent Haskell fitting a collar. A second print of the same strip is no second witness.

Use the existing public clerk to check the steel key. Checking or handing a key across the counter does not deliver anyone. Commit only after the buyer has actual custody behind the door and the player accepts the transaction. Keep the 180 and the upstairs five independent. A public witness to the key can report a meeting. Only someone who saw the transfer or received evidence can report a sale.

**Sierra Escrow.** Put the delivery prints and negatives near the real transport route to `drum`. Allow an employed courier, service entrance or P16 entry. Contrast the neck crop with the whole strip held to light. The picture records a collar being fitted to a free traveler and the darn. Identify the face or hand only from observations the player can make. If the known traveler never went, use a genuine prior delivery or leave the face unknown. Separate the negative, route drum, tracing, case, buyer list, firearm support and stolen authority in inventory and saves. A clean film theft permits leaving with the relief committee. Getting caught has a witness and escape route.

Keep `booth`'s camera cabinet separate from the bank originals. At `drum-spindle` lifting the drum triggers steel shutters and the Assessor's sight line to the door. Stage the hanging chandelier and ceiling relay, `escrow-relay` cable cut (4 HP), `escrow-box` drill, accessible sewer, direct fight, existing repossession papers and finite Broker gunmen. `escrow.mjs`'s `escape` must find a willing worker physically present whom the player really freed. Check the landing remains reachable after combat. A burned bank can leave its exterior plate at `bonds-seal`. It cannot regenerate destroyed film, a route seal, list or tracing. Keep `bonds-list`'s mutually exclusive kitchens and Dace uses where obtained.

**Shark Club.** Keep `keys-launder`'s distinct upper lot of two washers and three ironers under BUILDING FIXTURES. Use `levy` on the public floor for the first approach and resolve the sale behind the service door. `bishop-house` remains behind `back-room`. A stolen steel key can pass for the agent's authority. Let the real agent discover the theft and contest it. Inspect, steal, return or drop the key without selling anyone. Never complete a delivery merely for obtaining a Writ.

| ID | Player | Low INT | Reply | Condition and result |
|---|---|---|---|---|
| 19a | “Will you show me the stair you used to take the safe up?” | “Safe went up where?” | Loader, “Behind the linen cage. Keep your hand on my belt.” | Following the actual liberated mover during lockdown permits the stair exit. If he leaves or falls, show drill and relay alternatives. |
| 19b | “Check the men downstairs. I want my hundred and eighty.” | “Count four. Pay me.” | Clerk, “There. Ask upstairs what the next one's worth.” | Paying buyer, intact living crew transferred, valid delivery key and available clerk. Confirm sale, then pay once and grant Writ if newly earned. |

Validate each identity, change custody, consume authority and append receipt together. Reject if a single man escaped or died. Under a valid Writ, require a **different** complete consignment before `cut-due`. Keep the existing second 180 commission for that delivered lot and separate 120 Made-Man cut once. Only taking the cut earns `fullBroker`, discounted energy weapons and finite gunmen. Preserve any valid earlier Writ. Display only known witnesses. A companion at camp needs a messenger or later encounter. The maid outside can find her iron-burn ballot before voting, leading into the existing election.

**Test** film alone, drum alone, both orders, fire and failed theft. Rerun every escape after a late P13 bolt. Sell, rescue, then return in authority. Keep the history, refuse duplicate commission or Writ, and prevent one lot consuming the other. Kill the clerk or buyer before acceptance and verify nobody is silently sold.

## P20 • Some clean washing

Return through the scales to the actual `outerCourtyard`. Extend `servants/data/dialogs.js` and `laundry.js` at `barracksServant` with the city owner. Respect existing bunk, weights and white cloth work. Use `bond.mjs`'s town actions for return travel. At Nadia's actual position, via Rico's grate or through a trusted traveling driver, deliver the chosen account of Caleb. Track dispatched, received and answered messages. The yellow soap and weight question require a return carrier or direct conversation. A worker can respond to news other than a rescue.

| ID | Player | Low INT | Reply | Condition and result |
|---|---|---|---|---|
| 20a | “Two at a time. Who wants to see the way out first?” | “Two go. Who first?” | Nadia, “Ask the pair at the mangle. Don't ask in front of the master.” | Private warning received and workers present. Approach them individually. No strike, forced boarding or leaked names. |
| 20b | “Tell the master I'm refusing this detail in front of everyone.” | “No work. Tell him here.” | Ironer, “Then get the doctor's sheets to the window before you start.” | Pending public detail with witnesses. Confirm exposure. Move only identified workers onto a threatened cart order. |

Allow a service key, usable drain, purchased passage or intercepted detail immediately. Check reader, external restraints, willing travelers, baggage and capacity. A private tip to the master permits seizure in bed. During a public refusal, give the clinic its boiled linen window, Citizens one garment per visit and the aide a visible crowd blocking removal of the door. While obstructed, allow forged orders, intervention, force or escape. After departure follow that cart to the scales or buyer. Preserve the player's option to say nothing. Without an actual warning the shift can still queue for Truck 4. Organize through remaining workers if Nadia has left. No shift means no strike or new captives.

**Test** tell the truth about a death, admit uncertainty, interrupt a courier and betray the shift separately. Take Nadia out before a refusal, revisit and extract the rest in a second paid trip. Check depleted cash, real empty beds and no forced finale.

## P21 • Bring them home

Draw separate receipts for a warehouse buyout, the city’s discharge and transport. Authority at the reader must be in place before the cab passenger crosses. If interrupted between payments keep the real release from the holder and the live plate. Show them waiting short of the guns or let them choose another destination. Honoring a previously paid discharge does not need Haskell alive. Exposing the pitch cannot undo it.

A guard can seek the player after a real inquiry only while Haskell can honor a deal. Find Caleb by current custody. Buy him from the warehouse or actual subsequent owner, clear the bond and put him beside the driver. If already free, buy safe passage. If dead, unreachable or unwilling, ask which other actual person can travel. Before commitment show the cost to the company and duty to unload publicly. No substitute bearing Caleb's name.

| ID | Player | Low INT | Reply | Condition and result |
|---|---|---|---|---|
| 21a | “He's out already. Can you get him past the men on the road?” | “He's free. Road safe?” | Haskell, “I can put him in the cab. They know the driver.” | Free willing traveler, solvent offer, funded load and cab space. Reserve conduct once. No second purchase. |
| 21b | “I'll pay your fare. You bring the chair.” | “I pay. Bring chair.” | Loader, “I'll take the back. I need to see who shuts it.” | Willing loader, quoted fare and cargo space. Deduct on boarding. If short, keep the Redding lead. |

Let the family meet if present. Put a recruiter with pencil in view. Permit throwing him off, speaking to the crowd or letting him work. Separate the completed rescue, heard testimony and voluntary signups. A death or departure before arrival changes who meets the cab. No principal needs to appear by magic. Paid loads survive the loss of the offer. The loader proposal remains available if the cookhouse, recruiter or banker is hostile and the loader can still meet the player.

Leave by paid passage, a driver willing to use stolen seals, Redding's mail truck or a real escort on foot. The loader can demonstrate the kitchen chair or point to Redding. Allow personal departure or a return to watch the empty truck. Neither requires taking the freight job.

**Test** buy Caleb out after personally selling him. Keep both receipts and the witness. Stop recruitment after unloading. Repeat with a living but absent Nadia, Haskell dead before acceptance and Haskell dead after the order was funded.

## P27 • A very expensive piano

Check the `outcry` approach to the upstairs `ivory` room first for the casino’s removable player piano. Verify room, access and balcony before selecting its final position. Place stairs, balcony, flag ropes and a landing clear of the public door. Indicate a three-second mechanical fault at a win without a new music dependency. Quote the removal price and separate bonus before the stairs joke. The wedding party's actual arrival can cost the bonus only. The contract remains viable. Invite the reunited four if alive, free together, willing and physically able. Their wages go straight to them. Otherwise hire hands or risk the ropes alone.

| ID | Player | Low INT | Reply | Condition and result |
|---|---|---|---|---|
| 27a | “Pay them at the bar. I'll take what's left when it's on the street.” | “Pay men first. Me last.” | Casino owner, “Have them bring the legs down. I'll count one for each.” | Crew hired, terms agreed, dismantling selected. Pay actual workers on delivery and only the balance to the player. |
| 27b | “If that motor comes back working, what will you pay for the next one?” | “Motor runs. You buy more?” | Casino owner, “Run it through a whole hand first. Then we'll talk by the dozen.” | Sample on site. A failed test leaves a repair job. A pass enables a priced repeat order. |

Offer dismantling, balcony lowering and a drunk's separate wager on riding downstairs. A broken rope can damage salvage. Keep the brass ownership plates discoverable. Locate the stock warehouse from Sierra marks, the apprentice's confiscated tools or the bank auction, independently. Acquire stock by theft, gala win or purchase. Handle witnesses to theft separately from lawful bids. Route a sample to Gecko's winding bench on P39. Confirm power, ward risk, workers, short-leg brahmin and a paying northbound space allocation. Ship working motors south in space formerly used for prisoners. Deduct travelers and cargo on their respective legs.

**Test** no crew, no gala and no apprentice. Trace the plates. A stolen sample permits a demonstration only. Obtain recurring supply, restore power and sell at a real price. Cut power or lose the casino customer and require restoration or another actual buyer before a further profitable run. Never pay both dismantling and balcony contracts.

## P28 • The driver gets an offer

The loaders’ lock, not a copy of the company key, gives them the power to reject an unobserved departure. At the siding show both locks on the bar. A spare to Beatrice’s warehouse opens neither the loaders’ lock nor a truck. Keep lock custody and the ability to refuse separate from price. A cut or captured lock removes that protection unless it is restored. Use receipts for this kitchen and this next order. Two loads ten days apart cannot prove daily coverage. Record the delivery window, usable amount and covered service from real routes and opening stock. Present future gaps without a regional countdown. The exact scope of a cancellation is one replaced order. A funded convoy can work.

Carry the P40 knotted-strap driver's actual first run and two-knock promise forward. On a **second** dispatch with him hired and a live, solvent Haskell, disclose the offer if his daughter is already safe. Otherwise a company car for the daughter can draw him to the yard. No daughter to rescue means no fabricated pickup. A coerced driver can leave the siding. Let other drivers work without inheriting his family.

| ID | Player | Low INT | Reply | Condition and result |
|---|---|---|---|---|
| 28a | “I'd have taken it too. Slide over. We're going to get her.” | “Me too. We get her.” | Driver, “Mind the door. If they hear it, they'll start counting heads.” | At handoff, real pickup pending and willing driver. Ride up front. An exposed approach can lead to a fight or retreat. |
| 28b | “Reject the sack. I'll bring the miller down here.” | “Bugs. Send it back.” | Loader, “Leave it on the scale. I want him to see it move.” | Weevils present, receiver able to refuse. Isolate the sack, demand replacement and count only accepted weight. |

Stage the delivery man's pocket, oil pit beneath the cab, surveillance point and passenger seat. Permit breaking up the transfer, force against the driver, a different truck actually surrendered, or following the company to the pickup. Move one vehicle at a time. A rescued daughter, recovered truck and driver willing to continue are separate outcomes.

Use `winter.mjs` freight quantities, `charter/portion.mjs` receiving work, `watch.mjs` carrier checks and `escrow.mjs`'s Dace exchange. Retire the seasonal target. Charge for actual fuel, northbound space, repairs, wages, loss and safe returns. Test Haskell's margin after recruiting, bribes, guard costs and losses. For independent service, compare committed buyer receipts plus actual kitchen or sponsor contributions against total next-trip costs. Display the gap before payment. Redirect recovered mine payments, secure higher Citizen contributions, endow a whole convoy or trade the scales for fuel. Recovered cash funds only what it covers.

**Test** reserve and consume the trial cargo once. Two tonnes less 10% yields 1.8 usable tonnes, 0.9 full day for 3,000. Cass's separate 20-tonne quote at 1,500 yields nine days at that rate. Never count both the rejected sack and its replacement. A full pot today proves one delivery. Require the next actual payment, willing driver and kitchen able to reject spoiled goods. Let the next load arrive from that funding without an unexpected player top-up. With the loaders holding the second key, a present Beatrice can cancel the **next unpaid** cheap order. Keeping every key earns her objection. Redding's agreement cannot sign for Vault City. Repeat with her missing, an already paid order, a broke bank and a fully financed independent convoy. Persist local meals separately from circuit stock.
