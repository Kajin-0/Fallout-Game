# Building a street in Mapper

Read the [print, tank and storage checks](SCALE04.md) before generating with a new private kit. Review every frame and working side of an installed variant. A loose-object fit does not approve a joined run.

For a new detached draft try [seeded buildings](ARCH01.md) in **Build**. Check a whole historical example on the correct floor before extending the available families. A repeated neighbor gives a candidate. Confirm the material, signed contact, support, span, clear passage and actual use before admitting it. Reopen the export and walk both ways in F5.

1. Trace the supplied district and its approaches first. Separate the archived objects from later actors, quest fittings and changes to access. A roof group can span several rooms. Check the actual doors and cutaway before treating it as a household.
2. Choose the room's job, public approach, working side, service access and clear return. Block both elevations of a threshold, walls, returns, floor and roof before furniture. Compare two arrangements in the ordinary player camera. Use the existing 96/−24 and 64/48 axes on native pages. Preserve survey pins on historical floors.
3. Use the [district palettes](district-palettes.mjs) as a starting shelf. Verify the original silhouette, pivot and physical sides. Check the matching old sheet cell against its remastered neighbourhood and assemble the whole return. Keep the original if the remaster damages a seam. Avoid kit names as evidence of function.
4. Test both faces of each door, night light, cutaways, companions, occupied approaches, fire lanes, broad deliberate exits and an old save. Compare day and night to the pre-change campaign at normal zoom. Test the editor copy separately.

## Working with a return or a recess

In the room tool choose **Footprint**. A rectangle still works well for a shed. Use an L for a recessed approach beside a work face, a T for a projecting central bay, or a U around an open court. Allow four courses in each direction for the L and six across for the T and U. Place furniture individually after shaping. For a scripted opening, `offset` selects the parallel wall and `at` measures along that exposed section. Reject overhangs, unmatched spans, doorways on absent walls and furniture in the recess. Walk into the recess from the street and check where the roof lifts.

Inspect the actual selector in **Recover original assemblies**. Compare the leaf at rest and in motion, the two adjoining panels, feet and head. On a long fence use straight pieces between confirmed junctions. Check each approach to a gate separately. On a pipe run follow the two end conditions through to the tank, valve, working aisle and receiver. Compare original and restored paint. A part tagged as a course, corner or terminal serves a different purpose in each position.

Run `node test-places.mjs /path/to/kit` and `node test-library.mjs /path/to/kit`. Move a coupling, check the joint warning and restore it. Edit a shaped room, save, reopen and use F5. Compare the actual floor, roof cut, contact, clearance and the path past a waiting character from both sides in normal gameplay. [SCALE03](SCALE03.md) distinguishes the shipped applications from candidates still under review.

## Examples from the supplied maps

* **Vault City** uses the adobe and window courses heavily downtown. Fences dominate the perimeter count in the Courtyard. At the Field Post a chair sits beside the desk with an approach on the other side. In the clinic the repeated bed stations leave a shared aisle. Downtown stores lockers in a short bank facing work surfaces. The Council uses a continuous border around the paved public landing. Vault rooms put the controls along the service wall and leave the walk to the elevator bare.
* **Gecko** uses metal siding and returns for shelter, with wire enclosing work yards. Group a table and chairs within one or two squares and turn shelves along the wall. The yard can afford a wider gate than a domestic interior. No civic window course is needed.
* **Contrasts** worth checking on the original maps include Modoc's quiet dirt margins, the interrupting scar across Redding pavement, NCR's broad entry curb and Reno's distinct lanes and sidewalk furniture. No changes to those districts here.

Processing and the Stacks are new designs for the campaign. Draw on those relationships, without transplanting a source building. The records desk can have a dry paved approach and its own light. The residents share the bench, heat and water. Keep the Annex permission separate and the drain a hazard, never a shortcut.

## Using the shelf

In **Assets → Collection**, choose a district and room. Hover over the selector for its reference and working-side tip. The cards start with the shell and surfaces, followed by fittings. Search and layer tabs narrow the set. Choose **All collections** to leave it. A missing print uses its listed native alternative or drops out. Nothing is placed automatically.

Try **Processing · Records and examination**. Join `stonework` and `cast-end` at one pin. Keep a long side of the monitored medical bed (`partition-bed`) accessible. Leave out `ceramic-sinks`. Its old cell and TOILET4 identify a damaged toilet even though the remastered top resembles a washbasin. Test the roof both present and withdrawn.

## Recovering a complete set

Use a local editor with the installed survey kit. Open the Build panel, choose **Recover original assemblies** (follow the survey-enabled link in a plain workspace for a separate draft slot), then search by site, use or name. Check the pin list and required supports in [recovered.mjs](recovered.mjs). Compare the isolated set to its unbound original map and elevation. A set uses only the painted facing. Move it as a group, Ctrl-drag a component or separate it using Ctrl Shift G. Save, reopen and test with F5. Do not copy rewards, scripts or characters. The card reports unavailable or refuses placement when the installed source differs.

Use [the selectors](source-index.mjs) with the local, unbound site files. Normalize translations while retaining each member's prototype, offset, elevation and facing. Reject displaced valves, isolated surfaces, shared dirt pins and duplicates even when they recur. A qualified registration identifies an image. A working side, physical backing and context still need checking. Inspect the roof boundary separately from the walls. Attached bays use only their own floor and roof pins. Leave shared walls single when joining bays. Never install a story trigger with a model.

Compare `house-20` (the complete Gecko settlement bar), `house-87` (an attached Courtyard treatment bay) and `study-line` (a backed return main). Check the open aisle from both ends. A new source requires a member selector, ordered pin check, local before and reopened render, and a playtest. Use actual camera scale. Keep material substitutions local to proven cases. Buildings spanning levels and automatic facing changes are unsupported.

With the same local kit as above run `node test-library.mjs /path/to/kit`, `node test-recovered.mjs /path/to/kit` and `node survey/test-stock-fittings.mjs /path/to/kit`. With Playwright and the same external proof setup, run `node qa_library.cjs http://127.0.0.1:8175/mapper/` and `node qa_recovered.cjs http://127.0.0.1:8175/mapper/`. No source media should be committed.

Every object must have a verified identity, purpose, support and reason to occupy that space. Verify the working face, partners and end caps in context. Preserve negative space. Leave uncertain corners empty. Review the selected piece and the optional findings in Validation. After reopening, load the examples again for exact join checks. Context hints use nearby pins, so inspect the actual height, backing and working side before deciding. No finding prevents an intentional composition. Walk it in the campaign at ordinary zoom.

Use the supplied Courtyard clinic as a spacing check. Its repeating bed stations are two floor squares apart. The Downtown file store uses single-square spacing for banks of lockers. Compare the adjacent chair and desk at the Courtyard field post with Gecko's adjacent seats and worktable. Count occupied floor squares per covered area, keeping windows, decorative overlays and survey helpers separate from physical furniture. Compare the street beside each example before copying its density.

Run `node test-district-palettes.mjs /path/to/kit` here for both registries and missing slots. With the normal local editor served, set an external `GATE_PROOF` directory and run `node qa_district_palettes.cjs http://127.0.0.1:8175/mapper/` using the actual loopback port. The test uses a disposable browser profile.

## Street before dressing

1. Compare an original survey and its recovery at the same orientation. Name the occupants, the goods crossing the site, the public destination and the return route.
2. Block the street, verge and working yard first. Keep the standing side and cart turn clear. Lay terrain, common walls and roof groups before fitting rooms. Follow the street through the next screen.
3. In Build → Recover original assemblies check the neighbours, opening and supports in context. Preserve the source facing. Reuse a verified relationship on the native grid by laying out its own parts at native pitch. Never move survey pins across lattices by eye.
4. Check the actual shifts, old saves, doors, arrivals, quest targets and combat lanes. Remove orphan equipment, fixtures without mounts, isolated fragments and aimless piles. Check both approaches in the running game with roofs up and down, daylight and night, against the same camera before construction.

|Use|Source examples in the shelf|Space to protect|
|---|---|---|
|Home and shared sleeping|GECKSETL house-21, SFCHINA bunk-21|Bed against the return, central aisle between lockers|
|Gathering and food|GECKSETL house-20, MODINN meal-11|Inside corner for staff, outer edge for customers, through aisle|
|Treatment|VCTYCTYD house-87|Return wall screens the equipment, clear side on the bed|
|Workshop and retail|GECKJUNK press-7, BROKEN1 press-0, MODMAIN bin-6|Backing for tools with a standing strip between stock and bench|
|Industrial|GECKJUNK tank-2, NCR1 dev-18|Keep the feed and terminal together, access along the face|
|Administration|VCTYDWTN spare-34, VCTYVLT ops-34|Parallel tables or a corner desk, never a console in the approach|
|Farm and freight|GECKSETL farm-37, DENBUS1 crate-26|Turning head away from the working edge|
|Street and perimeter|KLAMALL out-2, NEWRCS parts-16, ARVILLAG house-0|A break in the boundary, visible frontage and an unobstructed gate|

These references guide new layouts. A model of the town in the editor is a study until the installed campaign uses it.

## Fittings and reference scale

Search the piece shelf by the old label or frame stem. Look at the inspector before accepting a part.
For example, VCWIND01 belongs on a civic wall. ROBCOMP1 needs a docking recess.
Keep a separate supported work surface under a wall terminal. Check visible bounds and the floor pin
at ordinary zoom. Divide historical frame dimensions by the survey grid factors before comparing
them to native ones. COMP3 then measures 96 × 150 against a 148-unit actor. A difference beyond
15% invites inspection. Use the scale field only on a verified instance and recheck its footprint.

Review WALL_PRINT against the solid ground polygons, including openings. NO_BACKING and MISSING_MATE
are suggestions. Retain intentional mounts and documented alternate uses when the room supports them.
Check both approaches and the active cursor in play. The inspector never moves or deletes parts.
Run `node test-integrity.mjs /path/to/kit` and `GATE_PROOF=/external/proof node qa_integrity.cjs <local-editor-url>`.

### Size and contact in Mapper

Search by the registered frame name or alias. Inspect the brush and the
placed component. Frame is the reference canvas in this document, draw
ratio includes any paint overhang, and pin is relative to the drawing.
Check the contact against an actor, a door and the working face. Keep
existing manual scale or mounting only with an explained use. Editing
scale on a fitted default uses the registered frame and still changes
the footprint. A displaced contact, missing frame or possible second
conversion merits review before reuse. Check both modes and both
approaches in play, including roof changes and adjacent fixtures.

### Fitted objects and moving lids

- Keep static depth independent of the walker. Test the side of a sloping wall at each actor's feet. If two surfaces overlap in projection, use a directed `behind` relationship only after checking which side is physically in front. Walk both ways and watch the sill through the cutaway.
- Use an explicit `staff-door-u` leaf on the native two-bay `frame` to opt into the wooden hinge. The locker strip is for an interactive `green-locker` container only. Decorative cabinets should stay still. Install private strips with `python servants/mapper/survey/door_frames.py MASTER.DAT KIT` on a disposable survey kit before final inventory. The logical door state and the container contents remain authoritative.
- Route in-world choices through `show` or the field adapter. An untyped call is a silent examination, `dialogue` is for conversations and `system` is reserved for menus or custom controls. Keep inventory, barter, end slides and save screens separate. Exercise `qa_baths.cjs` against the installed campaign, including interrupted transfers and reload.

### Inspect the installed art before accepting a location

Use the editor or CLI to create the document. New documents and new project maps carry `fittingReview: 1`. For a scripted location start with `W.newLocation`. CLI validation and the workbench audit fail on placement errors. Older documents retain their fitting inspector. Compare a generated layer with its unchanged source using `reviewPlacements(compiled, source)` before activation, as in the Courtyard. Include art attached after map compilation in visual review.

1. Inspect a private contact sheet with each original frame beside its **installed** counterpart. Verify the subject, registration, scale, neighbors and approach at player zoom. A sheet can change the subject. STAKE02 depicts an impaled person, URINAL1 needs a sanitary wall, ENCL48 is a whole desk and YIELD2 is a road sign. A different object ID cannot fix a mistaken use.
2. State the actual purpose of ambiguous art in `purpose`. Restricted subjects also require `review` evidence. Give a wall fitting its real `backing` wall ID, matching room and cutaway. Check the mounted face from the street. For a tabletop item, use a solid full desk or table and a nonblocking child in the same bundle. Align the foot and drawn contact on the surface and share visibility and depth. Avoid manual depth overrides. Verify the entire assembled seam, including both halves of a computer desk.
3. Inspect the room closed, opening, occupied and closing in daylight and darkness. Walk behind the frontage both ways and pan past workers. Compare the working side and click area to the visible object. Leave doubtful decorations out. Run `node test-integrity.mjs KIT` and `node test-court-buildings.mjs KIT` with the installed survey kit.

## Check the occupation before accepting a post

Identify the whole fixture and its working side in a supplied room. In the connected Courtyard, Curtis needs the strip between shelves and bar. Bram needs the exposed side of the canvas. A valid walking cell under the wrong roof can still make a trader impossible to click.

* Record a physical anchor, facing, public places, hours and specific absences. Use [the service checks](frontier/districts/occupations.mjs) on the compiled floor. Test a wrong side, a blocked queue and a missing worker. Never turn off interaction blocking for a whole class of counters.
* Trace a change of duty through a real doorway. Sample identity, body, route edges, draw and cover before and after the handoff. Include a closed door, a conversation, a saved step and the following morning. The [workday regression](test-workday.mjs) takes the installed kit directory as its argument.
* At ordinary camera scale, click from the customer side with another customer present. Inspect open and closed roofs, painter order and the return route at night. Record the actual result separately from the graph check.
