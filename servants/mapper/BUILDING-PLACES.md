# Building a street in Mapper

1. Trace the supplied district and its approaches first. Separate the archived objects from later actors, quest fittings and changes to access. A roof group can span several rooms. Check the actual doors and cutaway before treating it as a household.
2. Choose the room's job, public approach, working side, service access and clear return. Block both elevations of a threshold, walls, returns, floor and roof before furniture. Compare two arrangements in the ordinary player camera. Use the existing 96/−24 and 64/48 axes on native pages. Preserve survey pins on historical floors.
3. Use the [district palettes](district-palettes.mjs) as a starting shelf. Verify the original silhouette, pivot and physical sides. Check the matching old sheet cell against its remastered neighbourhood and assemble the whole return. Keep the original if the remaster damages a seam. Avoid kit names as evidence of function.
4. Test both faces of each door, night light, cutaways, companions, occupied approaches, fire lanes, broad deliberate exits and an old save. Compare day and night to the pre-change campaign at normal zoom. Test the editor copy separately.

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
