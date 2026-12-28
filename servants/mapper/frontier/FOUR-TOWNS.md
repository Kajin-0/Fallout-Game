# F05 · Four towns on the same journey

These are playable street plans for review. For the historical evidence, layout decisions and unresolved questions see [Four town walks](../../../docs/frontier/f05.md). Keep the [earlier regional layout](README.md) available until the User has walked the four towns.

## Enter and return

Use **F05** in the private installation or open `/mapper/frontier.html?f05=1` on its loopback server. Start at Processing. The regional survey opens with **F2** after the wire. Walk unrestricted terrain or take a quoted seat at a freight stop. Turn back through the scales to reach the Courtyard. Returning by a different road cannot change the standing of your papers.

**F7** opens records. Export before importing an earlier travel record. Keep the original. A district record carries its own zone and position when you leave on business. The field visit carries the road destination, local changes, people and shops. One v21 character, party, equipment set and clock move between them. A hire ordered to wait belongs to that location. **F6** saves at rest. An earlier road ticket keeps its price and elapsed minutes through the end of its leg.

The release, local campaign, development fixture, and original layout have distinct save shelves. A permanent local game uses **World → Play saved project**. F5 from Mapper starts a disposable rehearsal. It cannot overwrite a journey. Older programs cannot interpret new districts. Keep the original game and save together.

## The four approaches

| Area | Start the walk | Test the other side |
| --- | --- | --- |
| Vault City | Intake, Annex and Stacks lead to the canvas trade and the Spittoon. The irrigation road leaves the outer walk. | Cross Customs into the pale public street. Look for the machine shop, counters, citizen terrace and Allocation. A summons admits the hearing. Vault 8 checks separate authority. The research door is on Level 1. The service lift stays restricted. |
| Gecko | Follow Meter Row to the old fork. Turn north past beds to the sorting yard, or take the eastern approach to containment. | The union card table looks through a glazed side panel at the pressure drums. The service stair reaches a balcony. The public gallery returns to the shift yard without opening the hot side. |
| Modoc | Leave the trading road for Orchard Street, the meeting ground, Ghost Farm and the lower houses. | Drive stock toward the pens. Follow the dirty water to the tannery or go through the farm gates to the fields. The seed decision still belongs at the barn. |
| Redding | From the new freight station follow the old road to the sheriff, merchants and gambling rooms. | Go uphill to the offices. Follow the haul road to the stamp mill, cage and crosscuts. Compare the dividend steps with the bunks by the siding. |

The Den, Klamath, Broken Hills and New Reno studies in **Open → Street studies** are isolated approaches. Use F5 to walk a study and F5 again to return to it. No new road destination or story permission comes with a study.

## Change a street

1. Open **Edit-F05** or **Open → F05 · Four towns** in Mapper. Use the project list to select the old fork. Press **F** to fit the area. **R** cuts away the roofs.
2. Drag the kitchen as a group. Check the floor under it and the door, counter and roof. Undo and redo should restore them together. Use the Build filters to place another assembly. Bind the new posts separately. A building does not issue new shop stock.
3. Move the exit toward administration, then move the tailor in the field panel. Check the return destination and leave a legal arrival beside the door. Test the route with collision and firing layers. Preview the occupied floor at different hours. A local reference image is temporary and excluded from the document.
4. Save the project. Export with **Ctrl Shift S**. Reopen the exported project, select the same street, then use **F5**. Enter the shop, trade, cross the changed exit and walk back. Press **F5** to return. Large regional projects use separate IndexedDB records with recovery.

## Authoring contracts

- [settlements.mjs](districts/settlements.mjs) composes edition 5 from the prior map set once. The saved project contains editable records. Reopening one does not reapply the generator. [blocks.mjs](districts/blocks.mjs) defines twelve construction families and accepts finish overrides on a single instance.
- [passages.mjs](districts/passages.mjs) maps 18 city script IDs to project IDs. [register.mjs](districts/register.mjs) binds physical objects to scripts, occupants or examinations. [doors.mjs](districts/doors.mjs) resolves the paired crossings and checks access to their hosts. Preserve IDs when moving them. Changing geometry cannot issue entry papers. District law, custody, state and dialogue stay in the existing game.
- Use [world.mjs](../world.mjs) and [spatial.mjs](../spatial.mjs). The floor axes are (96, −24) and (64, 48). The walk grid uses pitch 84 by 32 with alternating rows. Align the sill to the floor line. A window and a solid return can have the same base. Inspect sight, cover and movement independently, including while the near walls are cut away.
- Keep the numbered tank registration for old saves. Placement filters exclude it. [screen_kit.py](../screen_kit.py) checks fitted aspect, joins, alpha, guide correspondence and similarity. Review the assembled wall before changing any registration. [priority.mjs](../priority.mjs) accepts `--f05` for placement-based modelling priorities.

## Focused checks

Run from the mapper directory. KIT points to the approved private catalog directory. PROOF is a fresh private folder and URL is the launcher's loopback address ending in `/mapper/`. The browser scripts require Playwright and Chromium. Use separate proof folders for captures.

```sh
node test_districts.mjs "$KIT"
node test_blocks.mjs "$KIT"
node test_households.mjs "$KIT" "$PROOF/occupancy.json"
node test_walks.mjs "$KIT"
node test_barriers.mjs "$KIT"
node portable/regions.mjs "$KIT/catalog.json" --f05 > "$PROOF/regions.json"
GATE_PROOF="$PROOF/edit" node qa_draft.cjs "$URL"
GATE_PROOF="$PROOF/city" node qa_posts.cjs "$URL"
GATE_F05_TEST=1 GATE_PROOF="$PROOF/opening" node qa_frontier.cjs "$URL"
GATE_F05_TEST=1 GATE_PROOF="$PROOF/fork" node qa_four_towns.cjs "$URL" gecko "$PROOF/opening"
```

The last command takes the actual exported road record. Use `modoc` and `redding` with the same opening folder for those walks. The city ward test stages credentials so it can check refusals and grants separately. Do not use it as proof that a character earned the papers.
