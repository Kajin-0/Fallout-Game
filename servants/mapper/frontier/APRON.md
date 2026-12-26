# The intake apron

Review option for the Processing Gate and Outer Courtyard. The district script still owns every person, meal, pass, debt, lock, good, route and decision. The original districts remain the default.

## Plan before placement

An amnesty line used to run past a guard hut between two municipal roads. Now the guard stands in the shade of the concrete intake. A chain fence separates the private delivery aisle from a short iron locker on the public side. One side of the lane has a broken shelter, water and a place to lie down. On the other the clock, terminal and desk are dry. Someone has been sleeping under the eaves instead of crossing to the line. Visitors can see the first turn toward the Stacks without approaching the scorpion.

Turn south to a wider court. The left room houses people in shifts, close to a water point and the outdoor clinic. The right room has the same footprint for a single clerk. Give that clerk a padded seat, working lamps, a stamp station and a row of cabinets. Leave enough continuous paving for the dog, day two check and loaded caravans. The public counter looks along the road. The guarded fence opens only onto the public pass lane. Beyond it the packed road runs on into dust. A side door to the tavern and the Ridge approach must remain legible from outside.

Use the two existing district grids and exit bands. Keep each room genuinely traversable. The new wall masks govern fire and sight in the pilot. Keep the existing signs, story art and animal, draw the rest from modular pieces. Test a round trip with the same player controls, starting equipment and guard grants and check access after the district reloads.

## Use and parity

Start the ordinary Northern Frontier for the original art and saves. Open `frontier.html?pilot=1` from the same local server for the alternate intake with its own save namespace. The first two districts pass directly to the unchanged Stacks, Spittoon, Annex and inner districts. The pilot retains the district scripts, plate dimensions, hex origin, entrance bands and all IDs. It changes cover, patrol points and walking distances. Timings of encounters can differ.

In Mapper choose Open → Intake apron. Edit walls, floor and furnishings. Save and reopen, then press F5 on either map. This starts a disposable district with the default character. F5 also returns. The district engine supplies the actors, quest and portal logic in play. Its cast is absent from the edit view. Keep marked story furnishings and exit links in place. The preview rejects displaced contacts, blocked work stations or patrols and additional scripted actors. An edited draft does not override a campaign.

| Check | Original | Pilot |
| --- | --- | --- |
| Gate / courtyard / Annex connected hexes | 241 / 416 / 59 | 270 / 707 / 59 |
| External exit bands | 2 + 4 | Same six destinations and gates |
| Courtyard | 18 resident records, ten prop targets | Same identities and conditions, shifted work positions |
| Rescue and repair via the public clinic | 275 XP, pistol with two rounds and a jacket | Same inventory and flags |
| Clerk and seal | Field Post timetable | Separate room cutaway, seal at night for 75 XP, same Heat |
| Access | Inner Gate challenge | Guard intercepts an unclassified worker |

Run `node test_apron.mjs PATH_TO_KIT`. Use separate GATE_PROOF directories for `node qa_apron.cjs URL --legacy` and `node qa_apron.cjs URL --compare=PATH_TO_FIRST/districts.json`. Then run `qa_booths.cjs`, `qa_apron_edit.cjs` and `qa_north.cjs URL --pilot` as described in the mapper tests. The latter takes a new character through Second Auction and the claim to Dry Wells. These paths cover both crossings and a denied entry. They do not establish parity for every district firefight or every origin. Original remains the default pending review by the User.
