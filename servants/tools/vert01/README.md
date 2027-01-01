# VERT01 · vertical travel studies

Keep the workshop, street, threshold and roof on one surface. Use explicit fixtures for an underground transfer, a real ground exit area for an aperture, and an independent landing and access decision for every direction. Check the climb and return under the player camera. The Gecko shaft, Klamath ladders, Reno basement stairs, Redding routes, five cave mouths and Sierra service lift are the references. No campaign binding.

## P01–04 · Offline evidence

Run from this directory with Python 3.13 and Node 22. Supply the private original MASTER.DAT with its sibling maps.txt, the src directory of CE e97087b and the approved survey kit. Use an output directory outside the repository.

```sh
python3 study.py "$DAT" "$CE_SRC" "$KIT" "$NEW_PRIVATE_DIRECTORY"
```

Use the original 155 map streams including 221 stored elevations. Count top-level objects by prototype subtype, skipping nested equipment. Classify existence separately from access. CE obj_types.h uses a 26-bit tile, three rotation bits at 26 and three elevation bits at 29. Reject built tile −1 first. Stairs read built tile before map and transition only for a positive map. Ladders reverse the order and transition on any nonzero map. Seven transition calls name the same file. Local placement does not apply packed facing. CE map.cc also treats sentinel transitions, tile 0 and certain named map starts specially. A resolved tile alone never authorizes a transfer.

The script pass walks the serialized SID extent lists, checks the real binding and scans compiled procedure bodies for direct use overrides, moves and loads. It does not execute arbitrary scripts or infer outcomes of branches, indirect calls or changed state. Treat a stored script index without a bound SID as insufficient. CE scripts.cc and elevator.cc use stop tables and script requests. Proximity or sequential numbering of markers is insufficient. Never use a Survey return, a lift inspection link or a suppressed branch to grant travel.

Measure reach on registered floor support with hidden movement pins, solid multi-hex contacts and doors modeled all shut or all open. The two states bracket geometric reach. Ignore dynamic actors. Test the exact arrival including misses. Count reverse routes to any measured mouth that names the source layer independently. Camera offsets use the Mapper scroll fence where supplied. Roof and nearby foreground-solid counts are proxies, separate from legal floor. Group aperture cells by matching destination, facing and true hex connectivity. No automatic travel permission follows from these diagnostics.

## P05–08 · Frozen design

Use both workshop draws 271501 and 271502, each with a Klamath ladder and a Reno stair alternative. Use a separate cellar layout stream. Reserve native hardware, arrivals, party pads and circulation before furnishing. An independent service hatch has an authored inside release. Test both directions, denial, explicit release, interruption, return, occupancy, party, save, reopen, play and both art paths. Keep refusals. No P09 or GEN02 extension campaign.

## Building and replaying a study

Use the private kit and the reviewed GEN02 P10 library manifest with its adjacent assembly files. Output paths must be new and outside Git.

```sh
node test.mjs "$KIT" "$P10_MANIFEST"
node cli.mjs "$KIT" "$P10_MANIFEST" ladder 271501 "$STUDY/shaft"
node cli.mjs "$KIT" "$P10_MANIFEST" stairs 271502 "$STUDY/flight"
```

The programmatic entry is `generate(measure(kit, manifest), seed, type)` from workshop.mjs and gen02/modular/native.mjs. It returns an editable project, canonical text and proofs. The CLI writes project.json and evidence.json only after both floors and all four directed connections pass. Generate into a new folder to avoid replacing edits. Terrain, wall seats, invisible movement contacts, fittings and their signed object-local overrides remain ordinary project data. There is no runtime generation or automatic rebase over hand edits.

The workshop and front door use one continuous walk mesh. The lower floor uses a separate modular shop draw keyed by the surface seed, with the old exterior opening sealed, a blocked rim, a service partition and two warm work lights. Its roof is a reveal mask. Screen rotation and elevation index alone do not identify a floor. The link names its source fixture, exact operating cell, target map and return fixture, separate arrival and adjacent companion pad. The detached grammar currently pairs surface and underground roles only. Both legs validate independently. The main fixture is always available in ordinary free play. The two service legs separately require the unbarred visit flag. Releasing the catch is a fictional study action and grants no campaign permission.

Use Mapper with references enabled. Import project.json, save a local copy, reopen and press F5. Recruit the porter near the front door. Enter through the door, inspect the repair station and click the shaft or stair itself. In the cellar inspect the receiving counter, open the partition and try the back ladder. Use the stockroom catch before retrying. Return through the street hatch, cross the cellar and go back up by the main fixture. F6 holds a validated in-memory record for this study only. Shift+F7 recreates the play session from it. F5 ends the preview and discards the slot. No release or story saves are involved.

### Supported contacts and limits

- The ladder pair uses KLATOXCV 20879 and 15148. The stairs use NEWR2 10464 and NEWRBA 17902. See mapper/vertical.mjs for the signed subset of surrounding support pins used for these rebuilt seats. The down stair anchor represents its donor's invisible stop. Neighboring wall pins are excluded. No rotations, sprite scaling or assumptions about new hardware.
- Reserve the fixture, work hex, landing and party pad before furnishing. Re-seat pins and both directed records together when moving a fixture. Invalid seats refuse serialization. One recruited walking companion is supported. Source faces, arrival and companion pads must be free, including reserved next steps. There is no automatic neighboring-hex fallback. A player on an operating cell stays there until explicit use.
- CE actions.cc climbs from the southeast, faces the object, charges three AP in combat, puts away the weapon, climbs, requests use and restores the weapon. For the supported outfit the preview uses the registered entry, climb and exit keys. Down uses a ground reach. Stairs use a short facing hold without a reach. These are transfers at discrete fittings. There is no interpolated staircase walk, continuous descent or imported INT execution. The existing combat ban is stronger than CE's three-AP check. No travel or AP debit during combat. Packed CE transition facing is audited separately and is not applied to a fictional landing.
- Do not turn a cellar hatch into a step-on area. Keep real outdoor openings on the perimeter grid system. Never infer a lift grant from a marker, reverse a one-way script or enter a fallback map on failure.

A following porter uses the existing corner-follow and passing-place rules on these detached maps. After pausing at the counter they can yield the sole southeast operating hex. Use stays unavailable until the step finishes. An immobilized or ordered-to-wait companion can still deny an approach. Never move the hero through an occupied face.
