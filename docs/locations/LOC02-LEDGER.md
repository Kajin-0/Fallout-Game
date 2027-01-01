# LOC02 · Phase ledger

[Register and exit tests](LOC02.md) · [Authoring](AUTHORING.md) · [Qualification cases](../../servants/tools/loc02/cases.mjs)

The User authorized P01–P72 in fallout-location on 2027-01-01 at 19:09:44 UTC. The supplied ceiling is 2027-01-02 at 19:09:44 UTC. Base `16b1eec` includes the `a564558` detached renderer. Branch `feature/loc02`. Evidence keys refer to the private LOC02 archive. Delivery is detached Mapper and CLI work only.

Manual review by the User is pending. A passed row records a demonstrated automated or source check within the limits given. Visual inspection during development does not constitute manual approval. SHA identifies the tested code checkpoint before the ledger update. See the private checkpoint record for integration SHA, commands and download receipts.

| Phase | State | Needs | Change | Test | Evidence and result | Code | Next |
|---|---|---|---|---|---|---|---|
| P01 | passed | R01 | Froze R01, six D routes, mine 271101 and adverse cases | `locations.mjs build + check, inventory.mjs` | P06/baseline · 35 builds, 38 exports, 48 maps, 12 separate controls, 4 isolated hamlet cells. Four directed F5 crossings both art paths | 1ff2d47 | Index original evidence |
| P02 | passed | 01 | Reconciled DAT, CE and script registrations across 12 focus areas | `atlas.py index` | P06/field · 155 files, 221 layers, 219 surveyed, 1,042 script indices. Five unmatched listing names | 1ff2d47 | Measure the street |
| P03 | passed | 02 | Separated road chord, depth, setbacks, sight, exits and return geometry | `atlas.py csv … distribution` | P06/distributions · 51-step median fit span on 20 bases. 468 geometric reverse distances. Dirt ambiguous | 1ff2d47 | Test reachable pins |
| P04 | passed | 03 | Projected doors, cover, fitting and vertical contacts. Inspected paired crops | `atlas.py plates` | P06/inspect · 982 of 1,171 two-sided leaves. 11 of 12 sampled doors reached. Four nearest fittings fully overdrawn statically | 1ff2d47 | Verify use separately |
| P05 | passed | 04 | Measured static role paths, lights and service call hints | `atlas.py find … services gecksetl` | P06/field · 884 role searches, 359 paths. 2,560 enabled lights. 2,324 bound actors. No original schedule execution | 1ff2d47 | Preserve uncertainties |
| P06 | passed | 05 | Searchable source atlas, strata, fit split and inspection guide | `python -m unittest test_survey + node --test cases.test.mjs` | P06/Field-Guide, Tables, Flint-Drift · 99 fit and 33 reserve foundations. 1,216 stratified summaries. Frozen 1,000 cases | 1ff2d47 | Integrate only fit evidence |
| P07 | passed | 06 | Closed v2 contract, per-draw inputs and named streams in both author paths | `landscape.test.mjs + qa_loc02.cjs` | P13/ui · 4 previews, unchanged road hash through dressing, exact primary and alternate exports | 51c7504 | Build continuous terrain |
| P08 | passed | 07 | Coordinate fields, native contacts and protected ground | `landscape.test.mjs + profiles.mjs matrix` | P13/terrain · 499,412 of 710,640 pairs signed. Zero opposed, zero pure islands. Mixed centers max 1.51% vs fit max 1.69% | 51c7504 | Compare held-out families |
| P09 | passed | 08 | Reuse ENV01 groups on exposure, water and substrate masks | `priors.py + profiles.mjs matrix` | P13/reserves · 2,704 groups. Industrial open 74.1% vs Redding 24.3% before construction. Five underground floor rules only | 51c7504 | Explain receiving sites |
| P10 | passed | 09 | Rank land and reason about rejected ground before placement | `locations.mjs preview + profiles.mjs` | P13/table · 120 selected lots and 120 explanations of excluded ground | 51c7504 | Prove public and freight legs |
| P11 | passed | 10 | Bend and grade costs, keep-outs, service spur and play mesh proof | `node --test landscape.test.mjs` | P13/scaffold · reroute around partial barrier, no public approach across a full barrier. Reserved paths checked after dressing | 51c7504 | Measure repetitions |
| P12 | passed | 11 | 40 terrain profiles in nine families with three fixed draws | `profiles.mjs matrix` | P13/matrix · 120 of 120 reopened, 100 normalized approaches and 116 distinct floor layouts. Bunker and tunnel surfaces repeat | 51c7504 | Check actual F5 |
| P13 | passed | 12 | Preview suitability, apply, reopen and walk terrain samples | `qa_loc02.cjs + F5` | P13/Landforms, Walks, Evidence · 11 samples both art paths. Measured terrain shortfalls remain. No excavations | 51c7504 | Connect four districts |
| P14 | passed | 13 | Plan four work and public itineraries including a western alternative | `node --test basin.test.mjs` | P20/basins · connected 4 by 4 district matrix per seed, ore and salvage avoid homes | ef059eb | Compare native streets |
| P15 | passed | 14 | Lay out street classes with shared geography and fixed-cost ablation | `road-data.mjs into street_compare.py` | P20/streets · 215 routed segments, 4 altered by terrain cost. Paved span 83–86 vs NCR1 151 steps, untagged dirt undercounted | ef059eb | Check exposed contacts |
| P16 | passed | 15 | Rejoin exposed native earth after shell recovery, preserve fixed prints | `node --test streets.test.mjs + walks` | P20/joints · 192 editable conflicts cleared, 12 locked pairs remain. Outer dirt difficult at overview scale | ef059eb | Verify frontages |
| P17 | passed | 16 | Match doors to approach and work clearances using unrotated frontage | `streets.test.mjs + verifyDistrict` | P20/parcels · 36 lots, 366 directed within-district paths, wrong-facing and oversized refusals | ef059eb | Prove outer grids |
| P18 | passed | 17 | Fit whole lateral and folded street areas with off-grid arrivals | `basin.test.mjs + camera and canvas probes` | P20/view · 458 triggers, 72 views, 0 of 773829 interior sample mismatches, permission, occupancy and AP controls | ef059eb | Qualify lamps |
| P19 | passed | 18 | Support four working street arms and unpowered broken posts | `streets.test.mjs + 3 interleaved pairs` | P20/pole-test · two art modes, 64 rays per working pole. P19 fixture before final soil pass. No full performance qualification yet | ef059eb | Walk settlement |
| P20 | passed | 19 | Expose four linked districts in Mapper and CLI with role shells | `qa_loc02.cjs + F5` | P20/Blackpit, Trip, Evidence · 3 draws and 12 districts. Primary 8 directions, 1428 day steps per art path. No active services | ef059eb | Integrate purpose-led construction |
| P21 | passed | 20 | Reserve native wall courses, portals, windows and vertical bearings before furnishing | `architecture.test.mjs + wholeFloor` | P28/contacts · 1,105 leaves, 3,690 windows, 8,600 furniture contacts in 320 final parcels. Bad jamb, shaft, locks and roof rejected | 43581e0 | Check homes |
| P22 | passed | 21 | Give each domestic program a working side and a circulation graph | `proposals + F5` | P28/room · 80 homes, four uses. Primary walk per type plus 3 compound shapes. Privacy by circulation, no key required at home | 43581e0 | Test independent delivery |
| P23 | passed | 22 | Split the front desk and keyed delivery access on four commercial uses | `qualify + hotel linen` | P28/hotel · 80 shops and lodging studies. First hotels had 5 delivery doors in 20. All 20 now have a keyed linen door, court uses second frontage | 43581e0 | Seat heavy equipment |
| P24 | passed | 23 | Reserve routes before a heavy bench and test road to stock access independent of the intake | `wholeFloor + checkBuildings` | P28/bench · 3 initial refusals. Retested 60 affected proposals. 80 industrial accepted. 24 road to work face proofs in towns | 43581e0 | Exercise civic locks |
| P25 | passed | 24 | Separate permission for each business, check denial before authorized entry | `F5 + wholeFloor` | P28/civic · 80 public-service projects. Saw denial then entry in clinic, sheriff, jail and guard post. Local test keys only | 43581e0 | Audit joins on asymmetric parcels |
| P26 | passed | 25 | Compile 13 form families and verify components again at destination | `census + F5` | P28/joins · 910 closed regions in 320 parcels including open courts. 16 primary walks and three compound alternatives. Development inspection, no human approval | 43581e0 | Normalize and compare |
| P27 | passed | 26 | Reopen all 99 earlier plans and compare computed roof or wall masks with rooted adjacency and purpose | `architecture/census.mjs` | P28/registry · 297 of 320 immediate, 60 failed internal partitions, 320 valid. 171 masks, 11 networks, 218 combined, 271 by use. Limited palette | 43581e0 | Connect below the street |
| P28 | passed | 27 | Install four districts and a below-grade card room with an unobscured shared ladder | `qa_loc02.cjs + F5` | P28/Trip · three draws, 36 buildings. Mapper matches CLI. Reopened 271101 counter, stock denial and admission, cellar, table and return. 206 steps each art mode | 43581e0 | Test editing and retest paths |
| P29 | passed | 28 | Expose local stops, effective use face and depth in the signed fitting inspector and refit API | `working.test + fittingTest + F5` | P35/desk · 342 P28 signed items. Invalid move refused. Desk 112,144 to 112,148 with new face. Reset and three undos. Walks 41 and 48 hexes | 0ef72bc | Reserve peers |
| P30 | passed | 29 | Choose a usable second face or a distinct waiting position before lighting and dressing | `workProof + F5` | P35/staff · P28 three towns, 96 surface stations, 720 role paths. One initial interference corrected. All 12 lockers flush. Handle tested at receiving | 0ef72bc | Inspect room uses |
| P31 | passed | 30 | Set room floor and active stations by six uses. Remove only eligible optional parts | `dressRooms + wholeFloor` | P35/visits · 16 programs by three conditions. 135 rooms. 92 surface fittings in occupied 271101. Reopened clinic walk | 0ef72bc | Check supported frontage |
| P32 | passed | 31 | Seat paired window spans, door eaves, lamps and wall-supported signs. Cut a sign with its support | `combined.test + F5` | P35/mounts · primary 42 windows, 12 shallow eaves and 4 signs. 1309 of 1664 light rays clipped. Two other towns lack a warehouse sign. Full-draw threshold check in both art paths | 0ef72bc | Check gated loading |
| P33 | passed | 32 | Register paired fencing, trough, working gate, loads and refuse with separate reservations | `pen.test + provePen + F5` | P35/gates · nine pens with 54 directed dog, companion and freight legs on single-hex mesh. Gate refusal and admission in play. Actual schedules later | 0ef72bc | Separate condition axes |
| P34 | passed | 33 | Expose six independent three-value fields in the stage and record physical changes | `conditionSet + townTest` | P35/totals · 12 contrasts plus control kept roads and partitions. Every contrast changed objects or floor. Fortified carrier omitted one unsupported crate. Two layout attempts refused in second seed | 0ef72bc | Walk condition control |
| P35 | passed | 34 | Qualify three surface occupancy levels retaining keys and stations in all. Separate grid power | `loc02/interiors + F5` | P35/Trip · 92, 64 and 36 fittings. 240 peer paths per project. CLI and Mapper agree through reopen. No people simulated by occupancy | 0ef72bc | Trace retained history |
| P36 | active | 28 | Use the P35 business frontage and service paths as the control | `developed` | P35/271101 · four surface wards and cellar | 0ef72bc | Declare construction epochs |
| P37 | pending | 36 | — | — | — | — | Lay prewar utilities, foundations and road remnants |
| P38 | pending | 37 | — | — | — | — | Model collapse, inaccessible rooms and salvage |
| P39 | pending | 38 | — | — | — | — | Reoccupy viable shelters with improvised repairs, water and sleeping arrangements |
| P40 | pending | 39 | — | — | — | — | Expand along trade and labor routes |
| P41 | pending | 40 | — | — | — | — | Apply selective abandonment, fortification and repairs |
| P42 | pending | 41 | — | — | — | — | Compare five historical stages from one camera and walk the final version |
| P43 | pending | 28 | — | — | — | — | Reserve a shared coordinate frame for shafts, stairs, structures and arrival clearances |
| P44 | pending | 43 | — | — | — | — | Add upper floors with supported footprints, roof logic and stair runs |
| P45 | pending | 44 | — | — | — | — | Connect basements and concealed doors beneath real buildings |
| P46 | pending | 45 | — | — | — | — | Carve caves and branching mines with work faces, dead ends and escape routes |
| P47 | pending | 46 | — | — | — | — | Build sewers, tunnels, bunkers and vault modules |
| P48 | pending | 47 | — | — | — | — | Audit runtime lift support |
| P49 | pending | 48 | — | — | — | — | Walk Blackpit surface, cellar and two mine levels with a companion |
| P50 | pending | 20, 49 | — | — | — | — | Derive roles from jobs, beds and services |
| P51 | pending | 50 | — | — | — | — | Assign homes, posts, animals and patrols |
| P52 | pending | 51 | — | — | — | — | Schedule work, rest, deliveries and closing times |
| P53 | pending | 52 | — | — | — | — | Bind existing trade, repair, healing and storage interactions |
| P54 | pending | 53 | — | — | — | — | Assign public and restricted areas, factions and guards |
| P55 | pending | 54 | — | — | — | — | Handle occupied stations, missed shifts, closed paths and recovery |
| P56 | pending | 55 | — | — | — | — | Simulate a full day, compare morning, shift change and night in F5 |
| P57 | pending | 56 | — | — | — | — | Add town, district, parcel and building operations to the existing Mapper |
| P58 | pending | 57 | — | — | — | — | Offer three ranked previews with hard failures separated from preferences |
| P59 | pending | 58 | — | — | — | — | Lock geometry, actors, bindings, routes and manual edits |
| P60 | pending | 59 | — | — | — | — | Regenerate a selection and reconnect boundary roads and services |
| P61 | pending | 60 | — | — | — | — | Expose furnish, age, restore, populate, connect and add-floor operations |
| P62 | pending | 61 | — | — | — | — | Explain individual placements and failures |
| P63 | pending | 62 | — | — | — | — | Complete the continuing test from prose through validated inputs, protected redevelopment and reopened gameplay |
| P64 | pending | 63 | — | — | — | — | Dusthaven · Small desert settlement |
| P65 | pending | 63 | — | — | — | — | Blackpit · Complete the continuing test including freight, concealed room and mine |
| P66 | pending | 63 | — | — | — | — | Red Junction · Follow a caravan through crossing traffic, unloading and a second exit |
| P67 | pending | 63 | — | — | — | — | Ashford · Trace irrigation, field access, livestock containment and food storage |
| P68 | pending | 63 | — | — | — | — | The Hollows · Cross a dense block by public and concealed routes without roof or sorting failures |
| P69 | pending | 63 | — | — | — | — | Ironworks · Follow materials from receiving to production and dispatch across an industrial shift |
| P70 | pending | 63 | — | — | — | — | Fort Mercer · Test a controlled perimeter, guard relief, refused entry and an authorized route |
| P71 | pending | 63 | — | — | — | — | Old Providence · Navigate damaged urban blocks using surviving landmarks and alternate paths |
| P72 | pending | 63–71 | — | — | — | — | Station Twelve · Traverse a secured underground facility, save and return |
