# Take a field study from a brief to F5

These nine fictional sites exercise the existing Mapper and command line. All use ordinary detached projects. A field study contains its own travel, duty assignments and inventory. Keep it outside campaign saves and leave the town registry alone.

Start with the [private setup](../../../../docs/locations/AUTHORING.md), Node 22+, `KIT` and `P10_MANIFEST`. Use a compatible private game beside the kit for F5. A matching survey catalog alone does not establish runtime compatibility. For example, the integrated engine calls `maleMotion.classPose`. An older installed animation bank can leave F5 at startup. Check the browser error and the installation digest, then use the complete compatible installation. Never transplant an individual actor page.

## In Mapper

1. Open **Build → Location Builder** in a fresh profile. Under **Field studies**, select one of the eight named locations below. For Blackpit use the four-district town and **Residents · 38 people**. Use the primary seed in the table and start with daytime.
2. Use **Compare three seeds**. Read the recorded seeds, walking costs and any hard conflicts. The first listing can differ from the primary. Check the terrain, access to each porch, lights and collision at the usual camera scale. Inspect the underground levels separately.
3. Reject to keep the old draft. Apply to take one whole proposal. Try Undo and Redo. Save, reopen and export. Test one gate while it is closed, obtain clearance through play, cross, save and return. A successful edit preview cannot establish any of those behaviors.
4. Keep hand edits in the project. Replaying the brief generates the initial state. For protected redevelopment use the [Blackpit exercise](../revision/README.md). Field studies support selection and ordinary edits. They do not inherit Blackpit's block regeneration commands.

## Choose a trip

|Study|Recipe|Seed|What to try|
|---|---|---:|---|
|Dusthaven|`study/dusthaven`|271001|Ask for shade with an empty canteen. Visit the well, rest, and check the rear delivery leaf if present. Bargain at the store.|
|Blackpit|`town/mine`, stage `residents`|271101|Follow freight clearance to the scales and lower seam. Look inside the saloon store. Take a companion and try the night return.|
|Red Junction|`study/red-junction`|271201|Take a load, follow the two hands and crossing traffic. Try the east road before unloading. Check in with the empty receipt.|
|Ashford|`study/ashford`|271301|Open the head ditch, gather seed, check the pen, fill the trough, put the grain away and close the gate.|
|The Hollows|`study/the-hollows`|271401|Try the closed workshop cover. Walk to the saloon, find the cask room and follow the drain both ways.|
|Ironworks|`study/ironworks`|271501|Obtain raw stock and meet the carrier. Prime the pump, cast the vanes, wait at dispatch and try a second delivery.|
|Fort Mercer|`study/fort-mercer`|271601|Test the perimeter, sign in, collect the cabinet key, inspect the magazine and watch the relief.|
|Old Providence|`study/old-providence`|271701|Take the clinic and lodging loop. Seek the open portions of the damaged market and motor shop. Parts of both buildings are sealed.|
|Station Twelve|`study/station-twelve`|271801|Follow the sewer to the plant. Try the reserve by stair and lift. Register, return with clearance, save below and ascend.|

## From the same request

Use a new private directory. Set `STUDY_OUT` to an unused child of your artifact directory.

```sh
node servants/tools/locations.mjs capabilities 2
printf '%s\n' '{"version":2,"recipe":"study/the-hollows","seed":271401,"time":"day"}' |
  node servants/tools/locations.mjs author "$STUDY_OUT"
node servants/tools/locations.mjs check "$STUDY_OUT/project.json"
sha256sum "$STUDY_OUT/project.json"
```

The optional time is `day` or `night`. Compare the returned project hash to Mapper Export. The manifest records the exact recipe, kit digests, stream keys, placement reports, service targets and refused partitions. Keep project and proof together. Both contain private information.

For a headless round trip, run in the repository root.

```sh
node --input-type=module <<'JS'
import {generateLocation} from './servants/tools/locations.mjs'
import {context} from './servants/tools/loc02/inputs.mjs'
import {witness} from './servants/tools/loc02/benchmarks/witness.mjs'
const inputs=context(process.env.KIT,process.env.P10_MANIFEST)
const request={version:2,recipe:'study/ashford',seed:271301}
const built=generateLocation(request,inputs)
const proof=witness(inputs,built)
console.log(built.sha256,proof.maps,proof.work,proof.actors)
JS
```

## Reproduce the automated qualification

Read the [frozen orders](BRIEFS.md) before comparing results. Keep `cases.mjs` outside generation. Run each partition once, in a clean checkout with the same private inputs.

```sh
node --test servants/tools/loc02/benchmarks/*.test.mjs
for part in 0 1
do
  nice -n 15 node servants/tools/loc02/benchmarks/qualify.mjs "$part" 2 > "$RESULTS/part-$part.jsonl"
done
node servants/tools/loc02/benchmarks/summary.mjs "$RESULTS/part-0.jsonl" "$RESULTS/part-1.jsonl" > "$RESULTS/report.json"
```

The outputs interleave in order by `number`. The third argument, if supplied, skips a count of completed records **within that partition**. Use only after checking the last whole line, inputs, contract and code. Retain the earlier fragment. A timeout is recorded after five minutes and retires that process. Check for 1,000 distinct case numbers, seeds, correct splits, and no accidental double counting. Give the report command every fragment once. It checks the frozen case fields, digest shapes, outcome types and replay witnesses. A valid report may include failures. The generator records zero extra attempts at the whole brief. `roomSearch` counts unsuccessful room partitions inside that draw. Resource peaks are per process up to that point. Timings include shared-host delays. The machine report keeps attempted placements separate from retrying a seed. In particular, `roomSearch` counts rejected internal partitions before a successful fit. A new seed never rescues a failed draw.

* Ordinary cases require a successful generation, audit, exact reopen and independent replay including the placement manifest. The witness rebuilds the play mesh. It checks the actual room sides of each door, closed and permitted paths, signed furniture, staff work stations, rosters, lift and stair approaches, occupied arrival refusal and graph return. The positive credential check follows grants and dependencies. It cannot prove a whole sequence with consumption, mobile actors or time gates. Use F5 for those.
* Negative cases first require an intact control. Corrupt only an isolated copy. The trip fails if the probe is accepted, an unrelated error occurs, or the original changes. Single-map arrival probes occupy the entry spawn. Without a district return, the reciprocal probe blocks the far jamb of an actual door. Fixed staffing studies reject any population field. The mine rejects an incorrect population.
* A passed structural test is not a human approval. Review the primary and the highest-cost alternative in both art modes, in motion. Log all stops, refusals, traffic waits, deliberate damage, visual limitations, scene costs and missed targets. Time unrecorded paired runs separately from demonstration films.
