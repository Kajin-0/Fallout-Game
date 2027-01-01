# M01 crossings

The old Courtyard trigger cut across a walk between Stacks houses. With the old road maps, reaching the end of a trail in battle still left the player fighting. Walk past a gate to stay in the same district. Select the green floor to cross or the brown floor to take the road. During combat select movement. You must pay for each step through the first entered grid cell on a player turn. F2 keeps its existing restrictions.

## Editing and installation

Keep the source and target IDs, requirements, travel times and original marker cells in Mapper. Save and reload the project normally. The original cells remain hints for approaches, scripts and older records. In the campaign, `regionMap` and the municipal adapter derive an ephemeral plan from the editable project. `borders.mjs` pairs directions, fits gates to surveyed port runs or scroll markers, then intersects walkable rows with the street opening. Adjust `roads` there for a surveyed exception. Check both ends in the game. Never add a second trigger at the old hint.

- Use original exit runs for the gates of the civic spine, Modoc, Gecko, the Den and Redding where bound. Intake bends back to the south ramp of the outer wall. The tenements are a walk inside the Courtyard. The cellar remains an explicit ladder command. The Navarro runway uses its service-track anchor where the survey has no scroll marks.
- The lab passage stays localized. Stairs, lifts, tunnels, desks and internal interactions keep their original commands. Unbound historical ports do not create destinations. A green street section requires the reciprocal map link. Brown sections require a departure post, a regional trailhead or a marked trail. On open encounters both road ends can withdraw. A road command still checks the live stop and all existing consequences.
- Each section shares cell objects with the collision graph. Its painted hexes, hover, hit test, routing and contact checks describe that one set. A closed door, busy landing or failed permission must never award a free move. The arrival fallback searches from the receiving approach. Saved positions and scripted addresses retain their authority.
- The order belongs to the current path in memory. Cut an ordered crossing route at the first cell in its selected grid. Entering that cell completes the walk, even when the mouse pointed several cells farther on. An AP-limited walk can cross if it reaches that first cell. A shorter walk, a forced move, a restored position, passing traffic or an interaction never arms a transition. Transitions release combat after validation. They do not resolve a battle as a kill.

For the civic spine and Courtyard road use the connected, unobstructed run at the original destination on elevation zero. Look up the actual exit objects, including ports without a precomputed walk cell. The brick street extends beyond these objects. Keep its floor art intact. See the [Council review](../../docs/locations/vault-city/p11a-r1.md) for measured coverage and exclusions.

For private staging start with an independent copy of the installed M01 game with its cumulative approved overlays. Compare source changes against the exact public commit underlying the installation. Apply the runtime edits to the corresponding installed files, including the new module. Use a three-way merge for private differences in the engine and frontier controller. Preserve the compiled banks, licensed sound, inventory, kit and launchers. Recalculate the sorted SHA-256 inventory of installed files and run `./WorldMapper --verify`. Exercise the installed server in a fresh browser profile. Do not distribute this staging tree.

## Checking a revision

Run in `servants/mapper`. KIT points to that installation's kit, URL to its loopback mapper directory with trailing slash. Keep the optional JSONL output private. The development switch is needed only for controlled campaign fixtures.

```sh
node test-exit-grids.mjs "$KIT" "$PRIVATE/inventory.jsonl"
node test-tenants.mjs "$KIT"
node test-arrivals.mjs
node test_landings.mjs "$KIT"
node survey/test-projection.mjs "$KIT"
node qa_exit_grids.cjs "$URL"
node qa_civic_walk.cjs "$URL"
GATE_M01_TEST=1 node qa_exit_combat.cjs "$URL" 227454
GATE_M01_TEST=1 node qa_exit_combat.cjs "$URL" 227440
```

The graph test covers the current 419 authored fields, 81 range layouts and 520 outdoor sectors. It tests original links, approaches with standing actors, walkable footprint, visibility under the normal camera constraint, occupied alternatives and Mapper round trip. Width counts distinct rows along an edge. Depth is the maximum number of occupied tiles on a row. The margin per tile measures distance from the connected floor end or hex distance to the reference run on a survey. Report the three narrow exterior openings separately. Intake to Courtyard is seven rows wide. The Courtyard regional approach fits nineteen and Heels to Stones fits six. Each is two cells deep.

The district browser test begins with a fresh intake and movement in both directions on the surviving Courtyard service lane. Its later obstruction, follower, access and restoration cases stage specific conditions. Road seeds start from a post-Auction fixture. The eastern trial also limits the first move to one AP. Check both routes through the actual encounter, paying for each step, with a single retirement and continued travel to Gecko. A generated-layout check does not imply that every route was played by hand.

## Covered streets

In M01, `indoor` sets the roof and ambient conditions. The reciprocal street
pairs in `covered` also carry traffic through halls, including Return yard →
Turbine hall → White crossing. Their strips follow each row of the walkable
floor, including diagonal ends. Keep the editor hint intact. Verify both
approaches with occupied cells and the original permissions. Internal doors
in the clipped Shark Club and Jungle Gym surveys must stay on their side
of the interior partitions. The north end of the waiting-line approach
at Heels fits six rows.

## Regional approaches and housing

In the sample of original town plans, 188 regional markers sat six to
fifteen hexes from a scroll fence, with a median of nine. The 582 local
markers included door and wall exceptions. A scroll fence is a camera
constraint. Keep the destination run where one exists. For a surveyed
street without that run, step out along its fitted frontage. Reno keeps
its service strip because the deeper position meets a wall. On compact
streets score the connected segment for width and clearance from posts,
triggers and the paths between the arrival and residents. Keep these
searches in section construction. A scene rebuild must invalidate the
drawing plan, even if the camera holds still. Rebind an outstanding
district walk only if the same crossing still contains its contact tile.

The floor pattern uses the original ground lattice, including margins
behind thin and transparent scenery. Its backing budget is 3,145,728
pixels per active context. Reuse a panned stamp only when it contains
the entire clipped rectangle. Continuous changes in scale require a
fresh stamp. Keep the underlying floor separate from the pattern, actors,
foreground and door animation.

Use the installed campaign for housing and performance checks. Test
the public street at the bunkhouse and the shift workers in the live
Courtyard. Never turn off the street and door flags to benchmark a
separate district. The former address is read only during save import.
Run qa_city_watches.cjs and qa_work_street.cjs alongside the crossing
tests. The dormant door names in old journals still identify events.

## Generated street-level surveys

Use an area for every outdoor departure. The chevron on an isolated interaction hex is never a substitute. An older internal north/south roadway without `streetBounds` uses `roadGrids:1` on both maps and one reciprocal project link. Save the 20 address pairs from `opening(map, link.cell, link.side)` as `link.cells` on each end. Set both off-grid arrivals. The hint is a member of the area, never a second trigger. The same cells drive ENV01 reservations, the local green stipple, hover, ordered movement and travel. Do not also draw a marker, grant campaign status or stretch this internal road strip to the survey edge. Refuse an obstructed or incomplete strip and an occupied arrival before committing travel.

Green links connect real adjacent areas. Reserve brown grids for an actual world route with a real departure. An unused end, scenery trail or backdrop gets neither. These detached cities have no world connection. Indoor steps, stairs, legacy drafts and campaign permission rules keep their existing contracts. CE e97087b uses the destination-bearing misc range 0x5000010–17 on contact. Original GECKSETL and DENBUS1 have multiple such objects for a single destination. The contiguous dimensions and explicit order rule here are Mapper choices.

### Generated detached streets

Reserve shared road openings at the actual walk perimeter before laying out lots. Leave painted camera backing beyond it. Fit a connected run across the approach or around the supported corner. Use one green area for each reciprocal link. Reserve brown for a real regional departure. Keep an inset reverse landing free of all triggers and preserve companion access. A midpoint must hover and travel like the other cells, with no pointer-sized button covering it. See the [generation contract and original precedents](../tools/gen01/city/R02.md).

A generated outdoor edge with `streetBounds` paints the **whole outward area**. Start with the registered mouth, continue its width to the last continuous dry backing, and fill both directions and their shared outside corner on a turn. Clip on the floor lattice. Never expand the movement mesh or add duplicate travel records. A click out on the paint targets a legal registered cell. Only the first paid contact on the ordered route may cross. Recheck the gate and receiving space there. Hovering, walking beside a mouth and standing still cannot arm it. See [R03](../tools/gen01/city/R03.md).

### Detached Location Builder streets

Carry both opposing designs through `road-grids.mjs`. North and south follow contiguous rows including the folded corner. East and west follow staggered columns, including the half-step phase on odd rows. A reciprocal pair must preserve span, turn, offset, inset and an off-trigger arrival. Retain the whole backed extension and the camera margin. Select the first reachable cell of the chosen crossing. Never add the paint itself to the walk mesh. `tools/loc02/road-data.mjs` exports a camera check using the compiled edges, independently of outward pixel picking.
