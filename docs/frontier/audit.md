# Ranked field audit · the 061a393 control

Read alongside the [evidence shelf](README.md) and [place cards](places.md). This audit distinguishes the story’s intended history, the legacy districts, the F01–04 field builds and the changes safe to make on a road chart. Severity estimates harm to a returning player or save. It confers no approval to rebuild a town.

## 1 · Critical · two different gates

**P01, C08.** A visitor first sees tents, bar and a way up to inspection. The permit office occupies the leading edge of the Downtown view. The street beyond gives access to an administrative center **and** a separate Vault entrance. Seeing the hatch does not grant entry. Treating the auction or customs as the Vault door would flatten the city’s whole social order.

Inspection of the original Gate and Yard and the corresponding [apron trial](../../servants/mapper/frontier/APRON.md) shows a massive 08-stamped intake facing an exposed queue in the original, then a conspicuously less fortified modular counter. The trial’s two furnished rooms and fence make the class division readable indoors but lose some of the white civic wall. The east tavern remains an important visual check. The actual [district definitions](../../servants/data/zones.js) put the intake in Processing Annex. [Permissions](../../servants/data/dialogs.js) distinguish Downtown permits, a Council summons, Vault 8 medical access and the restricted elevator. The [pipeline road](../../servants/mapper/frontier/pipeline.mjs) lands at the scales. Never spawn a free traveler inside a district to shorten that walk.

**Action.** Keep both play paths and separate slots. Preserve the original as default. Retain an uninterrupted wall beyond the rusty inspection works in any revision. Check a refusal, a valid pass and a Level 1 refusal independently. A hired worker should be able to carry waste out without walking into a Council session.

## 2 · Critical · elapsed time cannot be reconstructed from a marker

**W01, W14.** [Rev15’s road book](../story/00_STORY_BIBLE.md) budgets legs. The [old survey](../../servants/mapper/frontier/survey.mjs) interpolates distance on a polyline. The [ticket](../../servants/mapper/frontier/roads.mjs) owns minutes, paid fare, leg pass and advance calls. Two crossing lines do not give the player a free transfer. Requoting from the old stop after a redirect would either erase an encounter or spend the same hours twice. [Calendar](../../servants/mapper/frontier/almanac.mjs) counts road minutes only after the wire. Preserve a paid or partly walked old ticket, its call cursor and works already started. Only a real return may create a new visit.

| Reference case before passes | Charge | Margin on 60 / 55 days |
|---|---:|---:|
| City–Gecko–City–Modoc–Redding | 5.5 travel days | 54.5 / 49.5 before local work |
| Same via Dry Wells on the westbound leg | 5.75 travel days | 54.25 / 49.25 before local work |
| Story’s direct circuit including bank and vault, work and final day | 35 days | 25 / 20 |
| Winter circuit with four outages, jobs and final day | 49.5 days | 10.5 / 5.5 before any delays |
| That circuit with earned passes and final day | 41.625 days | 18.375 / 13.375 before delays |

The last three rows are **paper budgets**. The 900 + 1,620 minute Wells dogleg replaces 2,160 minutes. Two such detours cost half a day. Five one-day excursions nearly consume the scandal winter margin without outages. Only outages secured before release extend the release date, by at most twelve days. At equality the event fires first. Election time does not move. The three auction days are separate. The 70.625 day sampling example in [§07](../story/07_CANON_AUDIT_2274.md) needs extensions even for an ordinary origin. Do not silently accelerate time or turn a local visit into a hub commitment.

**Action.** Price terrain in exposed minutes. Keep named roads competitive, preserve paid freight and show the time left before committing. Compare real off-road and road costs separately. Trigger arrival, discovery and journal updates on the movement step, never just on a final button.

## 3 · High · a service yard is only one side of Gecko

**P02, W08, W10.** The older fork gives the community an identity independent of the plant. In the [cold-side build](../../servants/mapper/frontier/gecko/DESIGN.md), Meter Row shows a blue cylinder above three sheds. Its asphalt frontage reads much like South Yard. The Harp’s cutaway gives the residents real rooms. The turbine floor and crossing explain how to work and escape but are not a skyline. No safe claim that a repaired plant produced an equal partnership in the original game.

**Action.** Keep the working additions. Reserve a skyline behind the old fork, a path into salvage beyond housing and a clear sightline back from the card room. Use a dormant second industrial mass to explain the constant recycling. Preserve the two-sided steam rule and the distinct outcomes for workers and power. Verify both approaches before changing the pilot.

## 4 · High · name collisions and political borders

**C14–18, W09.** The [southern Dry Wells testimony](https://fallout-wiki.com/NVDLC04Ulysses.txt) and the [northern water story](../../servants/mapper/DRY_WELLS.md) have different people, water and wars. F03 South Yard is a working asphalt strip with a tanker and a well-linked triangle. Well Square has a clinic and worn paths to a residential pocket. Keep `wells`, its four local maps and its outcomes. Refer to the Nevada station in surrounding copy. A permanent rename requires review. Do not attach a Legion strike flag or advertise it as the Arizona settlement.

The [ledger vault](../story/03_ACT3_RENO_AND_VAULT26.md) uses 26 provisionally. No inspected source guarantees an unused number. Retain `vault` as an undisclosed design target and allow 26 to be a route designation if needed. No new canonical vault assignment. No assumed national price collapse, annexed Vault City or exact Kimball inauguration. A witness can report a local patrol without inventing a treaty. Record recognition and legal standing separately.

## 5 · High · mines and farms need a past

**P03.** [Modoc](../../servants/mapper/frontier/modoc/DESIGN.md) correctly gives the seed barn a broad apron and defensible loading line. The creek has an actual crossing. The irrigated edge has crops and a ruin. Those establish production, not the whole old town. Preserve the truce and outlying farm distinction. A future market road should tie a working well and hide trade to the guesthouse turn, leaving the families at the creek in control of the crossing.

**P04.** [Redding](../../servants/mapper/frontier/redding/DESIGN.md) shows rails, a stamped loading platform, a parallel siding and pasture with an intact corral. The early crew are living off the old industry. The original east arrival, split offices and western mine route cannot be inferred from a railroad alone. Keep this as a southern approach. Reserve a separate civic turn, headframe and galleries. The No. 3 siding is not an open shaft. Neither arrival nor a freight receipt grants the third survey return or plays the Rehearsal.

## 6 · Medium · terrain and the horizon

**V01, G01–04.** The old plot places eastbound farm traffic north of the mines. F04 preserves that useful relationship but draws Broken Hills below Reno, assumes a simplified coastal road and draws relief without navigational power. [Route definitions](../../servants/mapper/frontier/roads.mjs) include proposed destinations with no landings. The visible plan labels in the development chart do not demonstrate ordinary disclosure. None of the historical maps establishes exact miles here.

**Action.** Keep oriented road junctions and calibrated journey times. Fit the uplands between an inland basin and the lower mining country. Use real crossings and visible dead ground. Maintain the map’s existing coordinate frame for older projects. Do not enable a speculative route or move a save across a range to match a different projection.

## 7 · Medium · repeated workshops

**W04.** The three Mile Nine controls show the original closed shell and a tight foreground of discarded parts, then an open apron, then a separate red-roofed working room. Compare [original](../../servants/mapper/mile-nine.json), [A](../../servants/mapper/mile-nine-a.json) and [B](../../servants/mapper/mile-nine-b.json). The open turn-in makes the work readable. It is an original travel archetype, not a historical Den landmark.

**Action.** Keep all three files. Reuse working clearances rather than planting a complete garage at every road interruption. A roadside remnant needs an approach, an explanation for what was taken, and a reason to leave the remaining object alone.

## How to check the comparisons

Inspect roof and cutaway from the same camera via the Mapper projects. The control plates were the three-workshop comparison, gate and court on both paths, Yard and Square, Meter Row, Harp and Hall, Barn, Creek and Acres, Platform, Siding and Hoof. The historical links on P01–04 describe relationships. They are not pixel reference plates. Check [the environment standard](../../servants/mapper/ENVIRONMENTS.md) at walking scale before accepting a new street.
