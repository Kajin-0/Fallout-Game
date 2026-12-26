# Vault boots on the ground

Use Play in World Mapper. With the player stopped, use **Gait** in the playtest bar to compare **A · Original**, **B · Stride** and **C · Grounded**. The menu lasts for the editor session. The regular game uses C. Only the free, unarmed Vault player has new registration. Other outfits, carried weapons, companions and actions keep their existing animation. The idle sprite and all source art stay unchanged.

## What moves

The route still costs one hex every 320 ms walking or 180 ms running. The engine continues to own position, heading, phase, footsteps, collisions, AP and range. Only the player draw and the matching shadow receive a correction. The editor preview uses the same engine path as Act I.

A advances the walk root continuously under 16 sampled poses. At the standard height each 40 ms hold carries the planted boot up to 10.5 floor pixels in profile. The run already compensates for the theoretical pad under the boot. Its rendered leather sole has a smaller residual, especially when the heel lifts.

B uses cumulative projected distance, an approximately 9.4 px profile sweep per walk key at standard scale and a partial hold during stance. C also chooses a nearby whole step count for the destination, carries fractional progress through turns, eases the short-path correction and follows measured support through weight transfer. During the run C keeps the existing phase and corrects the visible shoe profile through loading and roll-off. It releases that adjustment during flight. The source poses are discrete. With a slow display, two pose changes can fall between refreshes.

## Reproduce

From the project root, set GATE_PROOF outside Git and serve the kit as in [the launch guide](README.md). Use Chromium and Playwright for Node. The optional `--film` flag streams a lossless recording to ffmpeg, set FFMPEG_BIN if needed.

```sh
url=http://127.0.0.1:8174/mapper/
for mode in original stride plant
do
  node servants/mapper/qa_gait.cjs "$url" "$mode" 60
done
node servants/mapper/check_gait.cjs "$GATE_PROOF/original-60.json" "$GATE_PROOF/plant-60.json"
node servants/tools/qa_run10.cjs servants/index.html "$GATE_PROOF/act-run"
```

The deterministic browser fixture opens a blank yard, samples the actual player with the native floor and scene canvases and records the transform at the actor blit. Seed 227402. The fixed camera covers 704 × 416 native pixels starting at (479,274). Six-hex lanes are centered on (831,544). Body coordinates already precede the CSS scale and camera translation. The test also exercises a single hex, a turn, a speed change with a new destination, alternating vertical travel, free AP and an injured leg. Compare equal ticks, including the final idle, with and without the correction. The inherited Act I exit fixture now navigates to the courtyard carpet defined by the zone. The former point (820,865) was outside its polygon.

## Reading the contact test

[sole-marks.json](sole-marks.json) records 83 walk and 84 run landmarks in floor pixels relative to the sprite origin at size 148. Two rows per direction, NE through NW. The walk spans are columns 14–16 then 1–5, and 6–13. Run keys are 18–19 then 0–4, and 8–14. Null entries omit hidden contacts. Run flight is excluded. A visible tread point was picked on each boot with a 5 px grid, then refined to the lower alpha edge near that point. Rear views use the visible heel edge where the forefoot is obscured. Do not interpret these as subpixel motion-capture data. Heel lift, foreshortening and manual placement contribute error.

Add the marked point to the actual drawn root. For a stance showing at least three distinct marked frames, measure each sample's distance to that stance's mean ground point. Report median, p95 and maximum. The extent measure separately reports the largest pairwise distance in each stance. Results assess presentation on the calibration sprites. The fit uses pooled support arcs from these same sheets. They do not establish independent physical accuracy. The fixed 60 Hz test is replayed simulation time, not a hardware frame-rate claim.

## Six-direction results at 60 Hz

Each triplet is median / p95 / maximum in logical floor pixels. All 22 route and transition cases share the same simulation trace. Corrections cannot eliminate the small lift visible on some rear heel samples.

| Direction | A walk | C walk | A run | C run |
|---|---|---|---|---|
| NE | 3.22 / 7.00 / 8.91 | 0.76 / 2.16 / 2.53 | 1.99 / 5.27 / 5.86 | 0.86 / 2.65 / 2.96 |
| E | 2.93 / 7.77 / 9.14 | 0.33 / 0.78 / 0.89 | 0.55 / 2.12 / 2.28 | 0.19 / 0.41 / 0.42 |
| SE | 2.36 / 6.73 / 8.24 | 0.41 / 1.06 / 1.28 | 0.52 / 2.23 / 2.27 | 0.12 / 0.24 / 0.32 |
| SW | 2.42 / 5.28 / 6.89 | 0.49 / 1.02 / 1.08 | 0.55 / 2.24 / 2.29 | 0.15 / 0.25 / 0.26 |
| W | 2.91 / 7.32 / 8.80 | 0.50 / 1.12 / 1.42 | 0.52 / 2.02 / 2.46 | 0.19 / 0.38 / 0.44 |
| NW | 3.21 / 6.17 / 8.62 | 1.09 / 2.41 / 2.56 | 1.78 / 3.99 / 6.04 | 0.65 / 1.02 / 3.15 |
| all | 2.81 / 7.12 / 9.14 | 0.52 / 1.42 / 2.56 | 1.00 / 3.00 / 6.04 | 0.21 / 1.09 / 3.15 |
