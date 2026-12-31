# M01 crossings

The old Courtyard trigger cut across a walk between Stacks houses. With the old road maps, reaching the end of a trail in battle still left the player fighting. Walk past a gate to stay in the same district. Select the green floor to cross or the brown floor to take the road. During combat select movement. You must pay for each step through the first entered grid cell on a player turn. F2 keeps its existing restrictions.

## Editing and installation

Keep the source and target IDs, requirements, travel times and original marker cells in Mapper. Save and reload the project normally. The original cells remain hints for approaches, scripts and older records. In the campaign, `regionMap` and the municipal adapter derive an ephemeral plan from the editable project. `borders.mjs` pairs directions, fits gates to surveyed port runs or scroll markers, then intersects walkable rows with the street opening. Adjust `roads` there for a surveyed exception. Check both ends in the game. Never add a second trigger at the old hint.

- Use original exit runs for the gates of the civic spine, Modoc, Gecko, the Den and Redding where bound. Intake bends back to the south ramp of the outer wall. The southern Stacks spur meets the west side of the yard. These two offset pairs follow the supplied street approaches. The Navarro runway uses its service-track anchor where the survey has no scroll marks.
- The lab passage stays localized. Stairs, lifts, tunnels, desks and internal interactions keep their original commands. Unbound historical ports do not create destinations. A green street section requires the reciprocal map link. Brown sections require a departure post, a regional trailhead or a marked trail. On open encounters both road ends can withdraw. A road command still checks the live stop and all existing consequences.
- Each section shares cell objects with the collision graph. Its painted hexes, hover, hit test, routing and contact checks describe that one set. A closed door, busy landing or failed permission must never award a free move. The arrival fallback searches from the receiving approach. Saved positions and scripted addresses retain their authority.
- The order belongs to the current path in memory. Cut an ordered crossing route at the first cell in its selected grid. Entering that cell completes the walk, even when the mouse pointed several cells farther on. An AP-limited walk can cross if it reaches that first cell. A shorter walk, a forced move, a restored position, passing traffic or an interaction never arms a transition. Transitions release combat after validation. They do not resolve a battle as a kill.

For the civic spine and Courtyard road use the connected, unobstructed run at the original destination on elevation zero. Look up the actual exit objects, including ports without a precomputed walk cell. The brick street extends beyond these objects. Keep its floor art intact. See the [Council review](../../docs/locations/vault-city/p11a-r1.md) for measured coverage and exclusions.

For private staging start with an independent copy of the installed M01 game with its cumulative approved overlays. Compare source changes against the exact public commit underlying the installation. Apply the runtime edits to the corresponding installed files, including the new module. Use a three-way merge for private differences in the engine and frontier controller. Preserve the compiled banks, licensed sound, inventory, kit and launchers. Recalculate the sorted SHA-256 inventory of installed files and run `./WorldMapper --verify`. Exercise the installed server in a fresh browser profile. Do not distribute this staging tree.

## Checking a revision

Run in `servants/mapper`. KIT points to that installation's kit, URL to its loopback mapper directory with trailing slash. Keep the optional JSONL output private. The development switch is needed only for controlled campaign fixtures.

```sh
node test-exit-grids.mjs "$KIT" "$PRIVATE/inventory.jsonl"
node test-arrivals.mjs
node test_landings.mjs "$KIT"
node survey/test-projection.mjs "$KIT"
node qa_exit_grids.cjs "$URL"
node qa_civic_walk.cjs "$URL"
GATE_M01_TEST=1 node qa_exit_combat.cjs "$URL" 227454
GATE_M01_TEST=1 node qa_exit_combat.cjs "$URL" 227440
```

The graph test covers the current 420 authored fields, 81 range layouts and 520 outdoor sectors. It tests original links, approaches with standing actors, walkable footprint, visibility under the normal camera constraint, occupied alternatives and Mapper round trip. Width counts distinct rows along an edge. Depth is the maximum number of occupied tiles on a row. The margin per tile measures distance from the connected floor end or hex distance to the reference run on a survey. Report the three narrow exterior openings separately. Intake to Stacks is six rows wide, Old Main to the depot four and Reno to Commercial six.

The district browser test begins with a fresh intake and movement in both directions across the former housing trigger. Its later obstruction, follower, access and restoration cases stage specific conditions. Road seeds start from a post-Auction fixture. The eastern trial also limits the first move to one AP. Check both routes through the actual encounter, paying for each step, with a single retirement and continued travel to Gecko. A generated-layout check does not imply that every route was played by hand.

## Covered streets

In M01, `indoor` sets the roof and ambient conditions. The reciprocal street
pairs in `covered` also carry traffic through halls, including Return yard →
Turbine hall → White crossing. Their strips follow each row of the walkable
floor, including diagonal ends. Keep the editor hint intact. Verify both
approaches with occupied cells and the original permissions. Internal doors
in the clipped Shark Club and Jungle Gym surveys must stay on their side
of the interior partitions. The north end of the waiting-line approach
at Heels fits six rows.
