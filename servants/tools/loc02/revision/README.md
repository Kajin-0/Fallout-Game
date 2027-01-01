# Working on an existing town

[Location Builder setup](../../../../docs/locations/AUTHORING.md) · [Construction stages](../README.md) · [Register](../../../../docs/locations/LOC02.md)

These operations work on detached Blackpit projects. Keep the root, ordinary maps, manual edits, actor records and the small `location` block together. Planning is a construction-time activity. Gameplay loads the baked maps.

## From a brief to a preview

A workable brief asks for a declining mine, four wards, 38 residents, a saloon cellar and an alternate supply road through the abandoned block. Use the fixed `town/mine` economic graph and its `residents` stage. Do not mix free-text or unsupported requirements into JSON. Check the profile, population, four journeys, service ends, non-public doors and aggregate warnings in the returned manifest before accepting a candidate. A rank is one preference about walking distance.

In **Build → Location Builder**, choose Blackpit, Residents, day, 271101. **Compare three seeds** checks the entered seed and the next two in order. Hard failures stay in the list and cannot be selected. Among the surviving drafts, lower cost is preferred. Each lot contributes one hub-to-entrance and one hub-to-yard walk in hex steps with the other approach held. Cost is the mean of the longest walk and the arithmetic mean of all walks. A tie goes to the lower seed. No benchmark scores, validation seeds or holdout maps enter this rule.

Use **Map layer** for street routes, density, lighting, movement and site selection. Density counts non-roof pieces per 4 × 4 native floor squares. Light shows the registered source fans over a night preview. It includes switched fixtures. Inspect real switch state and intensity in F5. Collision is the current closed-door mesh. The site colors show sampled earthwork cost on selected footprints. They do not certify every empty lot. Use **Switch floor** and **Find** or click a visible object. Try `saloon-unit-entry`, `utility-strlit1`, `crew-saloon-bar`. Reasons come from links, delivery slots, lamp source witnesses and work assignments. An unknown record has no inferred use.

## Revise in place

Save and export a private copy first. A fresh project uses the existing independent save slot rules. **Revise this town** instead prepares a change to the current slot, including any hand edits. Switch from **New project** if needed. Each action uses **Preview edit**, then **Reject** or **Apply**. Escape cancels a pending request or rejects a preview. Undo and redo each use one project-wide history entry. Save explicitly. Open the saved project and check F5 in a disposable profile. Limited browser storage can reject an additional large save. Keep the export.

| Selection or step | Operation in the form | Request fields in addition to op | Limits |
|---|---|---|---|
| Whole town | Inspect | `inspect` | Replays the pinned basis. Read only. |
| Surface district | Rebuild district | `district`, map, seed | Replans local plots, terrain, connectors and staff positions. External roads, grid cells and all other maps must match. |
| Parcel | Restock parcel | `parcel`, map, lot, supply | Select empty, rationed or plentiful on the reserved loading pads. Unavailable or identical changes refuse. |
| Building | Refit building floors | `building`, map, lot, wealth | Select poor, working or prosperous. The use determines the native floor series. Only floors in this lot may change. |
| Service route | Join delivery yards | `connect`, map, lot, other | Reserves a new corridor before dressing. May change ground and scenery anywhere within this district. |
| Buildings | Furnish and light | `furnish` | Enters Interiors. Existing service posts stay usable. |
| Interiors or history | Age one period | `age` | Enters the boom from Interiors. Advances one period within History. |
| History | Restore one period | `restore` | Returns to the previous recorded period. Buildings lost in that period can disappear. Check the preview. |
| Decline | Build mine and loft | `add-floor` | Reserves and fits both mine levels and the lodging floor. Existing cellar remains a real floor. |
| Levels | Place working residents | `populate` | Fits the 38-person duty roster and required beds. Starts from the fixed late economy. |
| Whole floor or lot | Protect or release | `lock` or `unlock`, map, optional lot, layer | Supply the same layer and scope on release. Use the whole floor on attached levels. |

These stages are conditional presets. Switching to a history period uses its own occupancy and operating conditions. Inspect **Changes** before accepting. Mint marks additions, gold changes and red removals. Positions are anchors. The exported diagnosis includes the non-spatial changes and collection order too. Rebuilding a selected floor cannot silently modify a vertical partner. Edit the wider study separately if its landing would move.

## Reproducible agent example

Run from the repository root with Node 22, KIT and P10_MANIFEST set. All files below belong in private storage outside Git. Use a fresh OUT. The example exercises the same editor commands and does no writes of its own.

```sh
L=servants/tools/locations.mjs
R=servants/tools/loc02/revision
printf '%s\n' '{"version":2,"recipe":"town/mine","seed":271101,"stage":"residents"}' |
  node "$L" author "$OUT/crew"
node "$R/example.mjs" < "$OUT/crew/project.json"
node --test "$R/revision.test.mjs"
```

The example moves the saloon bookcase from 121,209 to 120,208 while keeping its usable side, labels it Ledger shelves and removes the spilled trash. It locks the saloon, attempts a conflicting refit, then redevelops the west at 632101. It asserts the denial, identity of the other seven maps, west exits and the reopened result. Import `protectedRoad(ctx, text, onStep)` from [example.mjs](example.mjs) to receive each exact export and the final manifest. The fixtures and assert coordinates belong to this worked example only.

```js
import {readFileSync} from 'node:fs'
import {reviseLocation} from './servants/tools/locations.mjs'
import {context} from './servants/tools/loc02/inputs.mjs'
const ctx=context(process.env.KIT,process.env.P10_MANIFEST)
const project=JSON.parse(readFileSync(process.env.INPUT))
const action={op:'district',map:'abandoned-west',seed:632101}
const response=reviseLocation({version:1,project,action},ctx)
if(!response.choices.length)console.error(response.incident)
else console.log(response.choices[0].sha256,response.evidence.changes.byMap)
```

The JSON equivalent goes to `node "$L" revise` on standard input. `{version:1,action:"rank",spec}` accepts the town brief instead. Protocol 1 is the revision request version. The embedded location spec remains version 2. Use the exact text in the chosen response for SHA-256 comparisons, including its newline. Rank produces ordered choices and one row per attempted seed. A valid refused operation returns no choices with an incident. Invalid input or missing assets may reject the request itself. Neither outcome advances a seed. In the local editor the original endpoint still accepts only a 512-byte brief. Revision input is limited to 6 MiB, same-origin loopback only, with no file names or commands accepted as operations.

## Protection and recovery

* Geometry covers surfaces, pieces and physical metadata. Actors include schedules. Bindings cover interactions, tokens, dialogues and live links. A route lock conservatively keeps the whole connected district's approaches and blockers. **All** is suitable for the saloon and its occupants. Manual protection freezes the selected set of existing edits, including removals. A broad lock can intentionally reject a shared project change.
* Each rebuild compares the input to the deterministic, unedited basis. A saved plan stores a hash of that basis plus normalized orders and locks. Manual changes survive by floor address, object, exit or actor ID, binding key or metadata field. Two changes to the same record conflict even when individual fields differ. A new ID cannot take a hand-edited fixture's signed contact. Changes to record order, hand changes on attached levels, prototype overrides or disappearing protected lots may require a separate copy. A successful diagnosis reports changed and retained keys. It is not permission to enter those drafts into the campaign.
* **Locate** returns to the affected floor and highlights the conflicting record if it has a location. **Diagnosis** downloads the smallest recorded cause, action, construction recipe, locks and possibly one conflicting hand record. Keep it private. Run `node "$L" reproduce < diagnosis.json` on a refusal. A single-record or lock conflict can be replayed without the full town. For compound causes requiring more history keep the whole private project. No hidden edits are made on refusal.
* If the basis changes, restore the original project and pinned inputs first. Use Open → Recovery or an exported backup. Release only an intended protection. Preserve the original and use a fresh export for a different design. Do not remove planning metadata to force an edit through. Verify both directions at every edge and landing, talk to staff, try the locked door, reload below and return at night.
