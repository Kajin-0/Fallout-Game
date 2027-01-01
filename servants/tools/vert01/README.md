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
