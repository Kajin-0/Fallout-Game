# The Courtyard first
[VC03](README.md) • [Current walks and manual checks](p05r.md) • [P05 baseline](p05.md) • Proposed spatial brief • [P02 evidence](p02-survey.md) • [Selected A with 04F](p03.md)

## Play the first ten minutes on paper

Times below describe a possible human playthrough. No countdown, scripted camera move, forced walk or automatic quest acceptance.

| Elapsed | What the player sees and can do | If they turn away |
| --- | --- | --- |
| 0–30 seconds | Start beside the end of the laundry run, facing into the yard. One clear path leads to a public counter. A second follows the barracks wall to a shaded figure. Show the awning, a working resident and the open lane in the starting frame. | The normal inventory contains the bond receipt. Walking away never triggers exposition. |
| 30–90 seconds | A worker makes room beside Toma. Get near enough to recognize an injury. Follow the wire toward the single locked box at 04F. Ordinary shelf access awaits a separate check. | Follow a passing carrier toward Bram, or the street to the bar. Hearing a remark spends no shift time. |
| 1½–3 minutes | Take the key and dose, decide about treatment or look for Lin. Returning from the clinic uses the same lane. The guard is visible at a different threshold. | A poor healer can still use the dose. A player who keeps it can spend the rest of day one reconsidering as allowed by current rules. |
| 3–5 minutes | Find the locker by its distinctive chalk marks. The brass key and a good description reinforce each other. Open inventory, take or leave the ledger. See where the rinse line goes. | Check a neighbor's footlocker, ask about work, read the board or barter. No generic container advances the ledger. |
| 5–8 minutes | Follow the pipe toward the drain and gauge. Identify the grille, then the guarded door beyond. Ask Vance about leave or investigate the actual cellar entrance. | Follow the ration queue to the Field Post. See who walks through the inner gate freely. |
| 8–10 minutes | Return past the crew frontage to the same awning. See the result of treatment when its story condition has fired. Find a second route worth trying. | The player can stop at the Spittoon or press the gate. No mandatory trip below ground to understand the neighborhood. |
| 10–15 minutes | Discover a useful find, a social lead and an optional alternative method. Two decisions should already matter, such as spending the dose and taking or leaving evidence. | Save, load and walk back. Compare with a character who left the locker untouched. |

### Spatial logic

The following diagram shows relationships to test. It is not a survey or a plan to cut new doorways.

```mermaid
flowchart TD
  A[Wash crew and awning] --- B[C06 crew frontage and west sleeping street]
  A --- C[Public lane]
  B --- D[Marked cellar hatch]
  C --- E[Lin and Auto-Doc]
  C --- F[Bram and caravan rail]
  C --- G[Processing counter]
  G --- H[Vance and secure Annex]
  D --- I[Maintenance]
  I ---|Conduit condition| H
  F --- J[Spittoon]
  C --- K[Field Post and inner gate]
  K ---|Pass check| L[Downtown]
```

Keep the laundry route continuous. A clue can point toward a pipe without making that pipe a travel trigger. The public lane must work if Vance refuses access. From the refusal position, a player can see a way back and another thing to try. No sentry stands on the only free approach hex. The guarded Annex, the wall crossing and the Vault guard enforce three independent permissions.

## Opening block room cards

| Work area | Occupant and working side | Player side, interaction and payoff | Failure to prevent |
| --- | --- | --- | --- |
| Wash apron | Carrier travels between dry shelf and barracks. Toma lies clear of that path under the awning. | Public side gives two adjacent approaches to Toma and a visible clinic cue. A spare rag makes sense here. | Starting behind a roof, injury hidden by a rail, rat or scorpion on the commute |
| Crew frontage and sleeping street | Tessa at her ledger, Rico watching the hatch and Vex clear of the lane, rescued Toma only when eligible. | Shared shelf near entrance, private chests at beds. Connar’s locker stays outside on the wire lane. | Beds serving as paths, duplicate Toma, an entire row sharing one inventory |
| Public Processing | Proposed work clerk behind a counter facing the street, records on dry side. | Read notices, ask for work, inspect tallies, return to lane. A queue of two leaves a bypass. | Clerk doubling as Field Post without authority, desk facing a wall, search opening dialogue |
| Annex | Vance beside jamb, secure files beyond, pump and terminal on comprehensible service sides. | Show clearance at the door. Reach approved intake, release, parcel and records interactions from inside. | Reaching a guarded file through glass, a terminal overlapping a door, blocked egress |
| Clinic | Lin between aisle and supply side. Patient has a bed clear of the entrance. | Treatment, Auto-Doc and medicine questions have distinct targets. One visible supply cabinet with credible ownership. | Cabinet click selects doctor, overlap hides the cot, access implies Vault privileges |
| Rinse line | Gauge faces the working lane, two ticks relate the line to the locker. | Examine drain and repair point independently. Actual traversal uses a visible hatch with a landing. | Machinery, bench, floor clutter or wall becomes a proxy stair |
| Trade rail | Bram behind stock with a view of the till. Mira at hitch according to story state. | Public barter position, rail, board and a waiting space. Freight path joins road without crossing a grid. | Trading through a fence, pack animal blocking the route, inventory duplicated on a shelf |
| Gate | Stark's checkpoint watches approaches. Field clerk serves a separate line. | Ask about papers, watch a local pass, fail and turn back, try again with grounds. | Full-screen prompt while passing, no readable distinction from Vance |
| Spittoon | Curtis works inside bar, players sit across table, Cass conditional. | Room for wager, rumor, private approach and exit. | All customers lined up looking at the player, mandatory introductions |

### Selected fit and destinations

The User chose A with the one locker at 04F. The [P02 alternatives](p02-survey.md) record the original comparison. Use the [P03 destination ledger](p03.md) for all 18 current map IDs and the [migration schedule](p03-migration.md) for access, script and return requirements. The work street reaches the proposed west sleeping frontage on foot. Keep the working legacy routes until tested replacements exist.

### Transition contract

- Public room doors open into readable space. Reserve grids for changes of area. Use broad continuous green local or brown outward grids where supported by the reference. Align at the far usable margin across the departing lane after the last local destination. Keep normal traffic parallel or clear. No arrow pads or invisible extensions.
- Hover, visible footprint, reachability and trigger cells must agree. Casual paths between two local targets must avoid crossing cells. On an intentional crossing, the first valid player step transfers immediately, exactly once. No second click or modal confirmation. A companion cannot trigger it.
- Land clear of the reverse strip, facing usable space with room for the party. Reverse deliberately without bouncing. Check blocked destinations, combat restrictions, pursuit, lock changes, diagonal approaches and held movement. Never let a denied crossing consume the only retreat.
- Interior elevation changes require the actual stair, ladder, hatch or bulkhead. Select its physical face from the correct side. Demonstrate in slow motion that clicking surrounding scenery, walking past and examining its label cannot cause travel.
- Reconcile every outgoing and incoming link in [routes](routes.csv), then separately inspect script moves, prison, summons, death, road, saves and companion recovery. A merged street may replace a crossing with a walk. Preserve time, access, music, hostility, ownership and callbacks previously attached to entry.

### Visual sign-off

Keep the same framing, time, visibility and character in the comparison. Capture the first frame, each threshold from both directions and a short walk behind the closest wall. Compare original working side, foot contact, scale, seams, roof group and animation states. Test a closed locker, open locker and restored roof. Confirm fence ends terminate, wall fittings have support and objects stay in depth order as the player moves. Remove any assembly whose job cannot be explained. A bare approach is acceptable.
