# GEN02 P11–P15 · Native modular studies

Preserve the continuous street, full-size hardware, supported floor axes and occupied roof cut of Fallout 2. P10 could only translate a whole site group. Assemble new ground plans from measured wall, door, corner and roof courses. Compare the Den, Modoc and Redding supplies. Keep ordinary editable survey objects and floors, with independent approach, interior work and return checks. No campaign connection or runtime edits.

## Frozen study design

Use the supplied original MASTER.DAT (SHA256 prefix 1c7507ef59d90f74), the registered private survey kit and P10 proof manifest from 4a2e6bb. Every reviewed plan is a novelty exclusion. Reserve all SFCHINA, SFDOCK, KLATRAP, GECKSETL and VCTYCOCL records from the donor pool. Evaluate their interface coverage and access separately after fixing the grammar. This split is for new construction. These sites were seen during the earlier P10 census.

Use draws 271501 and 271502 per brief. Show the first draw in the player. Withhold 271509 per brief until the implementation and test gates are frozen. Log failed draws and rejected placements. No replacement draws.

* Home with annex. A resident needs sleeping and storage space behind a common room.
* Shop and stockroom. Keep an accessible public face and room for stored supplies.
* Workshop. Separate repair and stores with a clear service aisle.
* Irregular compound. Use a recessed open area or a returning wing to connect more than two activities.

Do not count a matched wall plan, cosmetic change or furnishing substitution as a new building. Check all leaves, joined partitions, roof reveal, work and companion faces, overlaps, translations, deterministic replay and edit recovery. Walk every room and return in reopened F5 studies. No P16.

## Run

Use Node 22 or newer in this directory. The private kit needs the same survey registry and P10 approved library used for the census. MANIFEST is the frozen manifest.json (SHA256 prefix 49b525e4c62a5dec) beside its projects directory. Keep outputs outside the checkout. Each export requires a fresh directory.

```sh
node test.mjs
node test.mjs "$KIT" "$MANIFEST"
node test-lockers.mjs "$KIT" "$MANIFEST"
node cli.mjs "$KIT" "$MANIFEST" workshop 271501 "$OUT/bench"
node qualify.mjs "$KIT" "$MANIFEST" "$OUT/studies"
```

The CLI writes a normal editable project.json and private evidence.json including component provenance, signed contacts, failed placements and ordered door and work visits. Import the project in a references session. Save locally, reload, open and press F5. Approach the first entrance from outside, open it and inspect the first station. Follow the visits through the inner leaves. Retrace the route outside and reclose the entrance. Test both the registered originals and approved overlay art. Use the existing object inspector and ordinary undo. Never overlay a new study on a saved draft.

```js
import {measure} from './native.mjs'
import {draw,build} from './build.mjs'
import {street} from './lots.mjs'
import {pad} from '../library.mjs'

const lib=measure(process.env.KIT,process.env.MANIFEST)
const d=draw('home',271501)
const {root,metrics}=build(lib,d)
const block=street(lib,pad(lib.ctx,{width:42,height:24,ref:'frontage'}),[
  {d,origin:[38,38]},
  {d:draw('shop',271502),origin:[41+d.width,38]}
])
```

Use the default pad or a larger empty detached pad. The integer origin locates the back corner on square floor axes. The one-lot builder sets a test spawn in the forecourt. The street study preserves the pad spawn. Its reservations include a clear buffer and approach. One overlap rejects the whole request. Build works on copies and refuses occupied maps, protected seats, changed plans and missing supports. Export uses exclusive creation. Keep author edits in their saved branch. Replays build a fresh study. Changed positions or materials require a new qualification.

## What is measured

* P11. Verify all 99 file digests, normalize the two native contact phases at the registered pad and count directed neighboring labels including stacked returns and invisible supports. Use the 79 eligible records. The remaining 20 are independent of part selection. Keep roof, floor, door and fitting channels separate. The half-square indices map through Mapper projection. A contact adds (0, −5) at even i or (21, 11) at odd i. Roof seats stay on integer squares. Never scale or mirror.
* P12. Choose spans, openings and lights by named hash draws. Compose a chain of bays sharing one partition at each join. The compound alternates a flush or recessed second bay by seed parity. Each front recess uses the Modoc inn double seat. Measure the transverse leaf with its two jambs at half offsets (+1, −1) then (+1, +1) and the inner leaf at (0, +1) twice. Preserve the outer frame under cutaway. Complete native bindings and closed partitions are separate tests. Some neighbors are new combinations. This is one timber grammar with a common reveal group and a single exterior door.
* P13. Each activity reserves a through route and door neighbors before fitting. Prefer supported edges and cluster seating near a work surface. Retain the complete source-relative signed stops and bearing. Check an adjacent work face on every fitting. The principal station also needs a companion seat clear of both approach and departure. Its interaction is ordinary Inspect. There is no inventory, economy or population simulation.
* P14. Check both directions of every door, closed partitions, locked refusal, occupied reclosure, leaf flags, reveal, no islands, support census, distinct fittings, work and return paths, round trips and invalid edits. Exercise adjacent lots in one field. Widths, depth breaks and actual door coordinates drive variation. The wall key ignores absolute translation, finishes, stacked copies and furniture. The independent roof key ignores openings as well.
* P15. The eight presets give eight new wall keys and eight new outlines against all 99 P10 rows. The four reserved draws passed the same build gates and replay. All twelve have distinct wall keys and eleven distinct outlines. The withheld home shares its roof shape with the alternate. The withheld sites reprove 20 original plans, with 448 of 709 directed neighbor types seen in the donor data. Only 234 of their 2,902 label occurrences appear in the eight studies. This limits transfer to other construction families. Compare physical coverage and novelty separately. A headless pass alone is insufficient for visual approval.

These are detached construction studies. The compound is a stepped service wing with an open recess. A freestanding courtyard, arbitrary bends, multi-storey stairs, rotated hardware and editing an occupied site are outside the verified domain. Review foreground crossings and signed faces at player zoom before reuse. Do not promote generated studies to P10 approved records.

## LOC01 · Left-facing rusted lockers

New trade and repair rooms use the single solid seat from REDMENT, elevation 0, survey 121040. Its LOCKER6 has no extra movement pins. Other copies can carry adjacent stops, so the selector takes a complete compatible donor. It never trims an existing assembly or rotates the art. The steel LOCKER2 has different art and keeps its existing rule.

The two backing contacts are (+42, −32) and (+84, 0) in native map units. Require consecutive straight JBS1000/1002 or JDS1000/1001 seats, either phase, as observed in DENBUS1 and REDMENT. Prefer those seats before scoring alternatives. Reserve the handle at (−42, +32) and space to its left at (−84, 0). Respect door neighbors, reserved hardware, the through route and the station face. With no legal wall seat, require both rear cells free as well. Read the fitting log for the mount and face. Reject the room if neither option works.

The detached Inspect action checks the object's directional face on approach and on use. It has no inventory effects. A blocked face prevents use from the other side. The location and bounds remain editable. Legacy all-side fittings, manual placements and saved drafts are never refitted on open. Regenerating these presets from an earlier seed can change the locker and subsequent fittings.
