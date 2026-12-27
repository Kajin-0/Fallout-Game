# P01 / Two kinds of clean

![Plan with six keyed design notes](../../../docs/frontier/vault-city.svg)

**Construction study, 2274.** Read [P01 and its views](../../../docs/frontier/places.md#p01--vault-city) alongside the [Act I bridge](../../../docs/story/01_ACT1_VAULT_CITY_BRIDGE.md). Only the [intake pair](APRON.md) has a playable alternate treatment. Keep the legacy mode first. The diagram follows the *order of thresholds*. It folds the return turn on the two existing grids into a south-to-north street.

## Three walks to build in Mapper

1. **A parcel.** Enter from the freight verge, weave round the locker, cross from Processing to the court. Give the customer a view through a narrow gap to a bright counter a district away. The public road doglegs past bunks. Leave six connected hexes in the clear across the change of direction for a wagon, the dog and walkers. Put the drinking door on this road. A detour behind the building should find a wall. Keep the Annex and the inner checkpoint distinguishable with both roofs visible.
2. **A petition.** From the public side, see a recessed booth with a narrow wicket, a civilian tree in a square planter and a high blue light to the right. Draw the visitor line as three walkable hexes with a separate return lane. An opaque wing wall blocks fire from the court to Corrections. The counter belongs *inside* the lower end of Downtown. The refusal happens outdoors. Keep a center line clear for eight hexes beyond the barrier. At the fork, benches and a hearing rail straight ahead, paired hazard stripes on a round portal to the east. Give the repair shop its own west apron. The old Wallace and Skeev relationship informs where a visitor would ask, without promising either character a desk in 2274.
3. **A wet sheet.** A single padded chair and stationery occupy the space of several beds outside. Follow clean linen downhill from Medical to the screened chute. A bucket at the mouth of the gutter sits in reach of the bunks. Leave a visible interruption in the pipe across the wall. No exit hotspot, projectile lane or climb prompt here. Keep one small roof group for the duty room, another for the bunks. Test each cutaway from all four corners.

## Page and migration contract

| Plan band | Stable addresses | Boundary to preserve |
|---|---|---|
| 01 Receiving | `processingGate`, `processingAnnex` | Keep Annex action and intake shifts, suit read, chain, grate, scorpion, locker and infirmary approaches. Keep the existing exit bands to the court and Stacks. |
| 02 Outside | `outerCourtyard`, `stacksTenements`, `vcSpittoon` | Barracks and Field Post shifts, seal at night, patient and clinic, close-range talk and unmarked worker clothes. Preserve separate world return, tavern portal and dog path. |
| 03–04 Inside | `vcDowntown`, `vcMaintenance` | Run the actual Stark challenge, pass, citizenship, staff and custody logic. Keep the armory in Corrections. Neither service window nor workshop is a second public gate. |
| 05 North and east | `vcCouncil`, `vcCouncilChamber`, `vcVault8` | Keep the Auction area separate from its floor. Medical escort, other authorized entry or the existing guard consequences govern Vault access. Its elevator stays restricted. No direct link to Council. |
| 06 Other routes | `maintenanceTunnels`, `vcOverflowCistern`, `vcPerimeterRidge` | Retain the conduit and bulkhead checks, cellar and ladder, outside trail and the existing discovery, tracking and combat paths. Never award a discovery from a diagram label. |

**Build order.** Open the intake pilot as a copy. Lock the story fittings from `pilotDraft` in [apron.mjs](apron.mjs). Preserve width, height, hex origin, spawn, links and elevations. Block the two yards before moving lamps. Rehearse a new save and the night seal before adjoining the separate street study. Author future center pages in isolation until they have stable-zone adapters. A one-off approach fixture cannot issue travel authority.

**Old records.** Preserve the released 13 district IDs and local actor, corpse, patrol, companion order, time and merchant keys. Keep `city.player` even while the party is at the scales. The ordinary and pilot slots are distinct. Restore an archive only into the matching mode. Reject a blocked or remapped active address for review in its prior layout. Never silently move the party to an entrance, relabel a death or refile the claim.

**Checks from the project root.** Use `node servants/mapper/test_apron.mjs KIT` for the graph and contacts. With a local server and an external proof directory use `node servants/mapper/qa_anchors.cjs URL ORIGINAL_EXPORTS PILOT_EXPORTS`. Each directory takes the real matching `annex`, `council` and `scales` exports with the `.frontier.json` suffix. Compare the full dossier, kit, time, XP, position, ruling, return and prior release slot. [qa_booths](../qa_booths.cjs) covers live refusal and sight lines in the existing pilot. [qa_apron_edit](../qa_apron_edit.cjs) covers the two-page edit boundary. Repeat both on any playable migration.
