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

Try **Processing · Records and examination**. Join `stonework` and `cast-end` at one pin. On the inside wall, place `ceramic-sinks` and turn it with **T** if the other face is needed. Set the `partition-bed` across the bay with a clear aisle along its side. Save, reopen and test with **F5**. Test the front with the roof both present and withdrawn. A survey print may need its original registration on an existing survey. Never assume a roof texture repeats cleanly on a different lattice.

Use the supplied Courtyard clinic as a spacing check. Its repeating bed stations are two floor squares apart. The Downtown file store uses single-square spacing for banks of lockers. Compare the adjacent chair and desk at the Courtyard field post with Gecko's adjacent seats and worktable. Count occupied floor squares per covered area, keeping windows, decorative overlays and survey helpers separate from physical furniture. Compare the street beside each example before copying its density.

Run `node test-district-palettes.mjs /path/to/kit` here for both registries and missing slots. With the normal local editor served, set an external `GATE_PROOF` directory and run `node qa_district_palettes.cjs http://127.0.0.1:8175/mapper/` using the actual loopback port. The test uses a disposable browser profile.
