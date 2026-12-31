# The Northern Frontier

For the four-act campaign, see [From Servitude to Sovereignty](../../../docs/frontier/f06.md). The private installation opens it with `--f06`. Use `--edit-f06` for the corresponding editor. Each campaign, an editor preview and a local project have separate records.

### Preparing the starting map

On a private release host, assemble the factory project once from the same application revision as the installed scripts. Set `KIT` to the unchanged approved kit, `STOCK` to a new directory outside the checkout and `INDEX` to a private output path.

```sh
node servants/mapper/portable/regions.mjs "$KIT/catalog.json" --f06 --prepare "$STOCK" > "$INDEX"
```

Install both files from that directory in the **private copy** of the kit before sealing. Replace the copy of the catalog atomically if the installation uses hard links. Keep the original kit unchanged. Regenerate on any map, kit or source change. Only the factory F06 document uses the digest in the prepared catalog. Source kits without this field still assemble the project at launch. The game checks the digest and decodes the full editable document through the usual validator. A selected local project always wins.

For comparison run `qa_assembly.cjs URL 5` with the original kit and append `--prepared` on the bundled installation. Use `qa_stock.cjs URL` to check equality with a fresh browser assembly, the local override and damaged data. Use the normal external proof directory and private sound installation for both tests.

See **[F05 · Four towns](FOUR-TOWNS.md)** for the revised streets, launch options, saved projects, passage checks and review routes. The original regional layout still uses the address below.

Use the same local kit as World Mapper. From the checkout with KIT pointing at that directory, run `python3 servants/mapper/serve.py --kit "$KIT" --port 8174` and open `http://127.0.0.1:8174/mapper/frontier.html`. The unmodified Dry Wells route remains at `/mapper/game.html`, the original districts at `/index.html` and the editor at `/mapper/`.

## Who owns what

- Intake, movement, skill checks, inventory, hand slots, weapons, injuries, shopping, combat, XP, leveling, dialogue, pets and followers run in the Servants frame. The active person is its existing `state`. The iframe uses an in-memory store. It cannot overwrite a district, campaign or F5 save.
- `main.mjs` holds the live frame. `bridge.mjs` binds the engine's actual v21 serializer and restore path. The district return address survives separately. One state crosses into a map project without receiving its demonstration loadout. A settled return from the road restores the district plate, actions and controls on that frame. Bounded, immutable surfaces can stay warm while all living state comes from the validated record. File loads, slot changes and failed detachments prepare a replacement frame before retiring the old one. Append `?return=fresh` to use replacement even for a normal homecoming.
- The parent writes a versioned `servants.frontier` envelope. Its sole player and clock come from the v21 state. `field` is a sparse project visit with region-local actors, doors, changed fixtures and shops. It cannot contain a second hero. The visit minute is a journal stamp and must equal the game clock. The road ledger contains the seed, discovery and regional events. Actor IDs are globally unique across the map project.
- F6 saves at rest. F7 lists five records with prior versions, new character, import and portable export. Crossings and quiet play request automatic saves. Resume uses the latest valid record in the current browser and origin, including the port number. Finish a fight before exporting. A damaged file cannot replace a live game. If a write would overwrite damaged data it first archives those bytes. For a different browser, first export to a file.
- A malformed list of perks, skills or traits can still be legal JSON. Such entries are rejected before the engine takes them. Startup checks the previous version. If the data is readable but the district cannot be attached, Records opens over a fresh Intake. Automatic writes pause for that tab. Try **Previous**, load another slot or reimport a portable file. Use a separate journal after recovery. Keep the original files until the recovered game has reopened.
- Import v21 at rest from a file or a district slot on the same origin. Pre-dossier saves use the original male intake default. Existing characters retain their dossier. The supplied player animations support the male intake. Importing a Dry Wells v1/v2 file adopts that character and visit once. It grants no Auction victory. Old slots and original maps remain independent. F5, local projects and development crossings cannot write release slots.

A travelling companion keeps their last real position until the receiving grid selects a free place nearby. A wait order names a specific map and keeps the companion there through district crossings and saves. Open the field log to find the post. Return in person to recover equipment or resume following. The transfer test in `qa_orders.cjs` stages the border, issues both orders through the game, restarts in the Courtyard and checks both the position and inventory on return. It also imports a record with an obsolete district label on a waiting hire.

## Physical change

A prop can have `action.change` with `by` in native map pixels, optional `broken` naming another registered prop, and `after` for the later Look. The new position and damage are authored. A visit stores a single bit per changed instance. Reject blocked pushes, occupied target cells or severed exits before changing the grid. Set a separate skill, test and cost on the same action if appropriate. A used prop loses the action. Its new location affects live pathing, targeting and depth.

## Independent proofs

Set NODE_PATH for Playwright, CHROME_BIN for local Chromium and GATE_PROOF to an external directory. Run each script as `node servants/mapper/qa_transfer.cjs http://127.0.0.1:8174/mapper/` with the desired proof name.

- `qa_return.cjs` exercises three re-entries and a failure after releasing the field. Repeat with `--pilot` for the modular intake. `qa_boundary.cjs` checks a diagnostic export from both sides. These are tagged protocol tests. The normal campaign and corrections runs use the road.
- `qa_return_cast.cjs URL carbon.frontier.json` imports a post-interview save from `qa_frontier`, opens the chart and walks back into the Courtyard. Compare with `--local` to turn off neighboring preparation or use `--compact` for the smaller cache. The test reports the timed return, the synchronous restore call and time through two more callbacks and plate decode separately. After timing, it compares drawn source rectangles pixel by pixel. Its sample needs a living street crew. The earlier `scales.frontier.json` is still waiting for a decision on the claim.
- `qa_transfer` creates a character, earns and equips a jacket and loaded sidearm, buys ammo, takes a part, restarts the browser from its disk profile and returns to the district. The two crossings here are tagged development calls. This test exclusively verifies the save boundary.
- `qa_import` exercises actual prior envelopes, malformed imports, previous records and recovery.
- `qa_carriage` uses a separate staged health and ammunition fixture. It moves a hub, recruits and dismisses a local, crosses regions, checks drops and tests the injury and equipment records after restart.

## Freight roads

F2 or the field menu opens the survey after the wire. Click any traversable ground to walk. Arrow keys move the sight by eight units, Shift moves it four times as far and Enter commits. Space pauses. Click elsewhere to turn without going back to the previous stop. End the walk to camp or explore the ground while paused. F2 returns to the same position. Unseen ground is dim. Reports are hollow, sighted landings are marked and visiting records the stop. The map never lists an unbuilt destination.

Select a reported stop to see an approach. A place off the freight line can be reached overland. At a served post, the direct road still offers its own prices and interruptions. Select the label or the destination button, then choose foot or a wagon seat. The quote shows time, arrival hour, road risk and cost. The freight seat reduces exposure. Travel follows the route timetable either way. Scout for an hour in the road book to improve the next leg. Pause or press Space en route, use F6 or F7 to keep the pending journey. On restart choose Resume or advance to the next interruption. A trip has a single fare and a saved deck. Closing the window in transit does not advance the game.

`routes.sites` places post names in a 920 by 600 paper chart. `map` identifies the landing. A null landing is inaccessible. `routes.links` are bidirectional with integer minutes, surface class, optional shortcut family and bends. Vault City includes the pipe scales as a local junction. The Dry Wells spur adds six hours on foot before discounts. Prices and opportunities are calculated at departure. The engine clock carries elapsed minutes across both modes. Its value at the bank wire starts the separate road calendar. Border assignment and release have different deadlines. Long jumps resolve events in order, including a six-hour window between a dispatch and its local sweep. The road record retains direct orders and block outcomes.

Open **Road book** after the survey or a local warning. In the affected room or district, lead an escape drill (90 minutes) or organize a watch where local support allows (three hours). A pledged crew can take one order at a distance. Choose carefully in Vault City. The two blocks share a crew. A dispatch leaves six hours to act. Complete the work before time runs out. Ties favor the unit. Any unused lead time is still part of the campaign clock.

The Inner Gate closes to incoming traffic after 55 elapsed days. People already inside can leave. The border ruling falls at 60 days, or 55 after scandal. Each successful extension delays the first dispatch, leaving those earlier dates in place. The Stacks go first, followed by the Courtyard, Gecko housing, the creek in Modoc and the mine row at Redding. The five households have separate marks, residents and consequences. Evacuees are absent. A defended block keeps its residents. Unanswered units leave bodies without new bounty or gear. Local work covers warnings and defense, leaving the later Charter and its political settlement outside this release.

Test `node --test servants/mapper/test_roads.mjs`. Run `node servants/mapper/test_clearance.mjs "$KIT"` for boundaries, real resident IDs, the livestock week and remote orders. `qa_late.cjs` covers access in both directions, two evacuations, local loss and a browser restart at controlled dates. `qa_road.cjs` supplies a tagged ruling and quiet road, then uses the ordinary controls to prove confirmation, the moving marker, pause, browser restart, arrival and return. Development parameters use their own isolated slots.

Goodwill at either end and on the road can reduce the posted risk. Local scores come from the places on that edge. A seat uses freight standing. Walking uses the labor crews. Four points of standing in either direction move risk by four percentage points. Ten move it by seven, with the total adjustment limited to twelve. The displayed ticket locks these values at purchase. A warrant already on the road is separate.

## A stop on the road

Track individual survivors at the wheel. Releasing a fitter can pay off in the pump house at Second Well, even after taking a different road back. Signal from the treatment drum below. The assistant can hold the pipe but cannot waive the price or keep the ward lit. A clean jacket traded to the relief driver reserves one case at the Redding siding. The supply choice and the warning from the survey crew are both usable after the trip. See `test_layover.mjs` and `qa_layover.cjs` alongside the deck tests.

The regional project composes the original Dry Wells maps with independently editable trail maps. A seed, the trip counter and the two endpoints select a consequence and at most one additional opportunity before setting out. Time, current badge, terrain and the freight seat matter. The deal and both entry sides travel with the save. The marker pauses on the road for an approach choice. A stop has a near and far marker. Continue from either using the sign or F2 once clear of pursuit. Calls use part of their quoted leg. A retired stop cannot pay again.

`node servants/mapper/test_trail.mjs "$KIT"` checks the occupied grid and both approaches, real shot blockers, recoverable roads and repeat claims. `qa_stops.cjs` accepts a list of scenario IDs after the server URL. It pins cards only for inspection, clicks the actual stops, negotiates on the map and exits through the marker. The courier test restarts from disk storage. The isolated overland proof uses a closed browser process.

## Leaving the hearing

The final bid, hatch, relay or outlaw choice commits one ruling. A character with an unanswered origin can tell the laundry worker where they came from or keep quiet. The game takes the same character straight to the work cart for indenture or to the pipeline scales for the other eleven results. The city-only slice keeps its local controls. No road order is needed to finish the hearing.

A pre-departure checkpoint preserves the decision. Interrupted crossings offer a retry. On load, an unfiled decision at Council, the old chamber, Processing Gate or the Courtyard follows the same route once the player is free. A filed return to the city stays in the city. The original campaign clock continues through early and delayed rulings.

The indenture track goes through a separate field map. Try the tools north of the cart or talk to the escort. The white line leads east. Only the first arrival at the common scales issues the cylinder, records departure and starts the regional clock. The ledger keeps the ruling, pursuit, standing and surviving help separate. The plate preserves the stamp if the examiner dies. Talk to him or use the gallery call box. Look at the board south of the table for Dry Wells. F2 opens the regional chart. To visit Vault City again, return to the scales and select the Courtyard walk.

The work cart has a moving scavenger. The blowoff injures the two people behind the wheel. A dressing can help them. Count survivors at the turnout, after leaving the cart. At the scales, toggle Sneak with 1 before walking to the table for a quiet alternative. The first rider can have a second party in attendance. Each ruling has a different negotiation with this party. Its seal lasts one inspection and its safe crossing lasts one booked trip. A warrant still stands.

Return to the same examiner at the common scales after the Gecko survey, the corn vote or the No. 3 signal job. He has a signed correction for each. Two incompatible documents and an argument or a Republic badge can secure testimony. The testimony requires the living examiner. The bearer keeps the papers. This uses one persistent roadside address. There is no second examiner in a random desert cell.

- `test_bond.mjs "$KIT"` checks origin, official death, worker, companion and repeat-grant cases, including both approaches to every negotiation.
- `qa_cart.cjs` covers burns, treatment and a quiet theft across reloads. `qa_corrections.cjs URL home.frontier.json` takes a completed No. 3 return from `qa_redding` with the original carbon, a Modoc vote and a decision at the wheel in Sector B. Visiting the public baths alone earns no reactor amendment. It checks evidence and testimony across another restart.
- `test_continuation.mjs` covers deferred actions, stale replies and silence. `qa_continuation.cjs` interrupts a real field load on a disposable test profile and checks retry, reloading and import of a v21 district record.
- `qa_auction.cjs` stages district prerequisites and uses the chamber, including an attacked floor, chain and a post-verdict revisit. It also checks both riflemen join a fight.
- `qa_north.cjs` plays a fresh saved profile through the work detail, the summons, the curfew decision, the auction, the common scales and the first road stop. It reopens the browser from disk. This run has no debug hooks.

### The Boundary Line

Apply `python3 extend_kit.py KIT Map.zip` to a working copy of a complete F03 kit before serving the region. The original 809 registrations and the stand-alone sample projects retain their IDs. The supplied Brahmin field painting uses the stock game's full-canvas WebP. Its placement and hooves have a new catalog record.

[Modoc](modoc/DESIGN.md) is on the northwest road from the scales or the direct stock road from Dry Wells. Follow the wedding table to the dry barn. Read the slate outside. The first three days buy preparation. The night bell reserves the rest of a fourth day between 22:00 and the following settlement. Local trips still use minutes. Stay in the area until the watch ends. Reach the Highway Patrol press by the creek or from the broken farm. The scale brake can recover towed bins. The dispatch desk and Artie know the two replacement prices. Freight from Klamath is only a reservation until the trappers can consent. The first two tonnes in bond are a subset of a voluntary outgoing cargo.

Open **F2 → Road book** and expand the winter total. It separates pledged freight, actual receipts, usable weight, seed, forecast and missed full-ration days. The first trial costs one of ten slots. After 90 elapsed days the other nine trucks in the first rotation can carry 18 t. Nobody drives two trucks in the same rotation. A truck returns after ten days. Only supplies in store during winter count against its 90 days. The highway ledger assumes the 60-day domestic reserve and no payment from the closed north. Forced grain has left the houses but has no willing carrier.

The grow rooms need a working shift for the last 30 days before each cut. A cold switch loses immature lots. A new crew can save later beds. An older journey without a recorded staffing or purchase date starts those clocks on its first field visit after loading. Try the receiving scales, serving hatch and cook at Redding before the trial, during a shortfall and when a crate arrives. Missing rations never turn directly into a body count. `node servants/mapper/test_winter.mjs` exercises the timing independently of art.

A map may name a night-watch flag. A lamp's optional beam pair is a heading and aperture in degrees on the unforeshortened floor. A live watch adds 12 to ranged defense outside the lit fans after dark. Occluders clip the same radial samples for illumination and exposure. Raised bulbs project from the glass while visibility is evaluated at the feet. Conditional visual props leave solid navigation to permanent scenery. The truck appears behind the cut, where the ramp keeps people clear. Boots, a bed and the second meal carry evidence of consent independently of the corn result.

From this directory run `node test_modoc.mjs KIT`. For an isolated raid or vote run `node qa_raid.cjs URL` or `node qa_modoc.cjs URL` with the same browser environment as the other tests. The raid fixture stages a trained sidearm user, then equips and reloads in play. Only the player rolls are seeded. The road from a fresh unmodified character uses `qa_frontier.cjs`.

## The west road and the intake pilot

[South depot](redding/DESIGN.md) appears on reaching Modoc with the expanded kit. A pre-extension journey with a Modoc visit gains that connection when loaded. Walk west two days or use a previously earned stock road pass. Visit the assay siding, the camp and Split Hoof. Ask at the receiving table and inspect the lift bell. This is the scouting visit before the soup line. The later meeting and freight yard remain off stage. Try `node test_redding.mjs KIT` and `node qa_redding.cjs URL after-vote.frontier.json` with the actual export from the regional driver.

For an optional different intake on the original district scripts open the [apron pilot](APRON.md). Its local saves have a separate prefix and it can also be edited in Mapper.

### SM01 • Broken Hills and road battles

The original ore trade carried mixed companies, including heavily armed guards. On the depleted branch in 2274, the surviving [surface crews](../../../docs/locations/broken-hills/README.md) salvage equipment. Roadside occupations belong to passing companies. Race does not establish hostility or membership in a town faction.

* A booked leg can have more than one ordinary call. The initial exposure and later travel watches are separate from [spotting and refusal](../C02.md). The ticket keeps each call and its due time. A quiet road can stay quiet.
* On foot a share of ordinary encounters can become an existing local skirmish. Exposure, detection and voluntary intervention are separate decisions. Seeing rivals trade blows starts initiative. It does not make the observer an enemy. The two markers still allow withdrawal.
* Broken Hills to Vault City or New Reno in either direction can draw an ore party. The Den–Redding and Redding–New Reno links get one third the weight. The roll requires an ordinary stop on a booked walk. It excludes the last pincer family and uses a saved company key. Unlocked weight replaces part of the quiet company pool as the character advances.

| Earliest level | Situation | Equipment of the ordinary mutant |
| --- | --- | --- |
| 1 | A farrier, driver and hauler at a lame pack animal | Unarmed |
| 6 | Robbers guarding a toll rope | Unarmed with a pistol-armed accomplice |
| 8 | A caravan under attack | M60 with three rounds left |
| 10 | A patrol covering the road | Vindicator with four rounds left |
| 12 | A raider firing on a freight guard and driver | One explosive rocket |

The three big guns cost six AP to fire. These crews carry no reloads and no high-value weapons in their loot bags. The launcher checks backwash, bystanders, allies and the firing lane again at attack time. A miss or fumble remains dangerous. Players can help a side, attack or keep moving. Nearby witnesses use the existing field rules. No armed role gets a permanent home or a quest flag.

Run `node test_sm01.mjs /path/to/kit` from the mapper directory with the installed M01 catalog. Use `test_companies.mjs` for both approaches, `test_detection_legs.mjs` for the fixed 120,000-leg detection census and `test_mileage.mjs` for paid travel, reload and free movement.


### RE02 · P04 regional companies

The classic world map uses local encounter tables to give roads their own mix of travelers and wildlife. Here, twelve groups can take the place of ordinary travelers on eligible new calls. Each uses the three existing variants of its encounter family. These are passing groups in 2274. They give no campaign clues or permanent recruits.

| Road in either direction | What can turn up |
| --- | --- |
| Vault City – Gecko | Water workers waiting for geckos |
| Dry Wells toward Vault City or Modoc | A grower with a pack brahmin and dogs |
| Approaches to Modoc | A cook defending camp against mantises |
| Klamath – Den | Golden geckos |
| Den toward Klamath or Redding | Diggers fighting mole rats |
| Redding toward Modoc or the Den | A mixed pack in the store pit |
| Broken Hills toward Vault City or New Reno | A driver stranded by mutant plants |
| New Reno toward Vault City or Redding | Freight crew fighting wreckers or a quiet payroll stop |
| New Reno toward Sierra or Vault 26 | Fire geckos attacking a camp |
| Redding – Navarro | A traveling doctor or a freight crew under attack |

Earlier company selections, including ore parties, take precedence. A free walk can draw a local company only on a cell crossed by the corresponding road. The cell still seeds the draw. Loading a ticket uses its saved company key. A missing key retains the base party. No additional exposure, travel time or detection roll is incurred.

Run `node test_regional_companies.mjs /path/to/kit` from the mapper directory to check eligibility, original and saved selections, statements, field access and opening hostilities.
