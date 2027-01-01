# LOC01 · Detached site recipes

Use the [location guide](../../../docs/locations/AUTHORING.md) for the verified kit, reviewed 99-plan library, loopback editor and export commands. All generation runs at authoring time. Start in an empty detached draft. Apply and Save create ordinary projects. Keep the actual export for edited work. A recipe rebuilds from the approved inputs and the checked-out revision.

## Shared interface

Run from the repository root with Node 22 or newer and the private KIT and P10_MANIFEST environment variables.

```sh
node --input-type=module <<'JS'
import {generateLocation} from './servants/tools/locations.mjs'
const result=generateLocation({version:1,recipe:'site/yard',seed:271501,
  site:{brief:'workshop',upkeep:'patched',time:'day'}})
console.log(result.sha256,result.report.warnings)
JS
node servants/tools/loc01/test.mjs "$KIT" "$P10_MANIFEST"
```

The shared entry validates three optional settings as a complete group. Omit the entire site object for the defaults D, kept and day. Reject unrecognized fields, paths and unsigned seeds outside 0 through 4294967295. Only site recipes accept these fields.

| Key | Choices | Effect |
| --- | --- | --- |
| recipe | site/paved, site/crossroads, site/yard, site/dirt, site/rock, site/wood | Street and exposure |
| site.brief | D, shop, workshop, home | PLAN01 enclosure, gates, stations and service bias |
| site.upkeep | kept, patched, vacant | Compatible boarded runs, powered fittings and entrance eave. Vacant leaves the furnishings and existing interactions in place. |
| site.time | day, night | Initial game hour 10 or 22. No geometry change. |

For bulk studies load the library once with gen02/modular/native.mjs measure(kit, manifest), then use site.mjs neighbourhood(lib)(setting, seed, site). This returns the reopened root, encoded text and measurements. The CLI preview validates and audits that same draw in a private temporary directory. Output carries no campaign binding. A refusal can mean the lot lacks a door, a working side, a carrier landing or a sound mounting point. Keep the refusal and its seed. The preview never advances the seed automatically.

## Physical checks

* Both workshop families generate paired reservations before furniture. The lower room straddles the shop front, allowing a separate yard hatch above stock. New stack version 1 checks equal ladder anchors in map space. For stairs the lower anchor is displaced by (−336, +128) Mapper units, measured from NEWR4 STWAY 11680 and STAIR00 11886. This is one supported run. Keep hardware supports, the operating side, arrival, porter pad and reverse link distinct. A shifted fixture or one-sided version marker is invalid. Old unversioned records remain readable.
* The PLAN01 fabric proof reconstructs the contacts and pins. The second pass verifies projected closed-panel spans, a common height band and left/right jamb pairs independently. An outward JBS return needs a visible starter where a JDS course can cover a hidden stop. This supplements the intake-side court check. Rectangle overlap alone cannot establish pixel continuity. Check F5 at the doorway with the roof open, then walk away. The editor's Cutaway command intentionally hides some near walls.
* The private survey of MASTER.DAT placements found powered FLAMP7 in NEWRBA and FLAMP5 in REDDOWN. These are solid standing fittings with source radius 8 and intensity 65536. The kit maps them to 560 world units and strength .85. Use the existing 64-ray occlusion, room reveal and day/night grade. CE e97087b object.cc light propagation uses discrete rings, LIGHT_THRU and maximum distance 8. Mapper approximates these pools. A wall lamp or torch sprite without measured power does not establish a powered mounting. Ordinary generated furniture loses inherited donor lighting.
* Keep complete JAW and JCW runs. Use REDMENT JAS2 or MODMAIN JCS3 repairs only on their surveyed register. Preserve collision and sight. Gridded, broken-looking and boarded finishes are visual categories. There is no new breakable glass mechanic. A return or jamb can prevent a repair. MODMAIN RUF4000 and RUF3001 form a shallow wall-supported canopy above the JCD pair. No free-standing pavilion, unsupported support posts or scaled art.
* The NEWR2 road uses native lane, curb and corner transitions on both axes. Dirt uses shared EDG vertices, a worn core and quieter margins. Existing ENV01 groups avoid protected approaches and sight corridors. The site uses the original pad for walking with eight additional floor courses for the camera. The arms end without destinations on these one-map drafts. Never fake a crossing. Linked districts need the reciprocal [street grid contract](../../mapper/EXIT-GRIDS.md).
* Wealth has no independent measured model. Exposure selects a terrain profile. Upkeep and purpose bias available stock. Review limited examples at normal zoom before reusing them. Check movement, working faces, front/back layering and the actual light fan after manual edits. Generation uses the wall and door registry at the destination. No draft is promoted to a live location.

## Night rendering and street fittings

The six site recipes keep their original fittings. Night is still 22:00. A P20 project already contains the light data needed by the new renderer. There is no regeneration or save migration step.

### F5 drawing contract

In Mapper, lighting.mjs computes the same lamp polygons, projected roof clips, bulbs, falloff and ambient mask as P20. On a translated one-to-one game surface the final pass now stores a viewport-sized copy of that mask sampled on the destination pixel grid. Every draw still blends the light over current animation and scenery. An ordinary actor step needs no new scale operation. The live frame clip is applied on every presentation.

* The camera key includes the integer translation and backing dimensions. A camera move outside overscan changes that translation. CSS pan within overscan moves the complete canvas. Other transforms, including fractional translations, and surfaces above 8,388,608 pixels use the original direct pass. The editing and export views without an F5 frame also keep the direct pass.
* The paint token changes on every mask repaint, including visible lamp, circuit, cutaway and twilight changes. Daylight skips the pass. The compiled scene owns the geometry and cached ray results. Doors, barriers, fixture movement, loads and authored changes must go through the existing scene rebuilds. Never mutate compiled light geometry in place. When adding a moving source, update its compiled position and obstruction geometry before drawing. A change of scene cannot reuse a prior scene's paint token.
* One viewport surface per active destination adds about 10.1 MiB of RGBA storage at 2304 × 1152. The cache does not hold the previous scene, camera positions, old masks or alternate floors. Repaints and pans can still cost a resample.

Run `node --test servants/mapper/test_lighting_window.mjs` for the cache contract. With private inputs also run the site suite above. For a renderer comparison freeze the projects, build and art. Alternate build order on a clean local F5 session, walk from spawn to the ninth street sample past the access and return. Measure the first 1.5 seconds separately. For visual checks compare the same moving frame against the original overlay before encoding. Inspect both art modes through a real door cycle. Include a displaced lamp, an obstruction, a power cut, a time change, a reload and a camera resize.

### Which pole belongs on the street?

In the supplied MASTER.DAT, scenery 248 (FLAMP5) is a working lamp post. All 23 stored placements have distance 8 and intensity 65536. Ten are under a roof by the CE paired-square rule. Some are on upper levels without a stored roof. Only one is on a CURB tile and the ENCPRES example is enclosed by nearby walls. FLAMP5 in the current studies is a compact powered proxy. SFCHINA has four working FLAMP1 placements near roads.

Scenery 291–297 (STRLIT1–7) is the Street Light family. The first four describe usable poles. The last three describe broken ones. STPLIT1–3 are Stop Lights. Neither intact-looking STRLIT nor broken STRLIT has inherent power in its prototype or any of the 241 counted top-level records across 26 MAP files. The survey correctly has no imported lamp field on those poles. All seven use distinct art with stored turn zero. Keep the original arm and pivot. Do not mirror the sprite to reach a street.

The sources separate the visible post from the pool of light. An enabled BLOCK marker (scenery 141, one-pixel frame) occurs within four native hexes of 142/189 usable-looking poles and 4/52 broken ones. On BROKEN1, pole 17095 has a marker at 16696 and pole 18489 has one at 18688. The first projects left and up, the second right and down. CITY2 supplies counterexamples with no nearby marker. Count same-elevation objects with positive power, OBJECT_LIGHTING set and OBJECT_HIDDEN clear, as in CE e97087b object.cc. These are proximity observations, not links. They include repeated map families. No matching pole had an attached script. Ambient time, script actions elsewhere or other emitters may affect what a player sees.

For future wide roads, prefer the matching intact street silhouette on the curb with a separately verified light beneath its arm. Reserve the post, leave the remote source physically clear, check LOS, circuits and roof cuts. Use broken or unpowered variants for abandoned stretches. Never infer an active circuit from a sprite name, or add a second lamp to a powered piece. R01 makes no fixture substitution.
