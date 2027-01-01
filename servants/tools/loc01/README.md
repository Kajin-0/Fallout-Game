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
