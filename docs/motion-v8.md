# Pump Station 07 · Motion in v8

## Rebuild

The game runs from the committed atlases. The standard build and test commands need no external packages. Optional art and replay tools use Node.js 22+, sharp 0.35.6, @napi-rs/canvas 0.1.100 and FFmpeg with libx264 and AAC.

```sh
npm install --no-save --package-lock=false sharp@0.35.6 @napi-rs/canvas@0.1.100
node rig/import-v8.cjs
npm test
npm run build
npm run build:web
node tools/motion-demo.cjs
```

Set `ATLAS_DIR` to build a comparison in another directory. Without it, the importer writes six WebPs in `dist/art` and updates [the manifest](../rig/manifest-v8.json). It records the source and output SHA-256 values, source rectangles, tile offsets and tile dimensions. The source order is NE, E, SE, SW, W, NW.

## Artwork

The [remastered WebPs](../references/actors/v8) are preserved byte for byte. The actor comes from those sheets directly. No image generation or 3D posing pass is involved in v8. Some changes in the helmet, shoulders and the foreshortened southeast kick are in the source. The roundhouse sheet has less detail per pose than the walk.

The compiler uses separate row and column boundaries because the panels are uneven. It removes the cool neutral backdrop, suppresses the old ground shadows and retains dark boot details between shin and toe highlights. One scale factor per sheet preserves the pose proportions. The walk uses the hips to register horizontal motion. Stationary poses favor the support foot. A common pivot at (160, 261) and a 202 px height reference keep frames aligned within each 320 × 272 tile. Each bearing occupies one 2560 × 2176 texture. Together they use 3,113,666 compressed bytes, roughly 127.5 MiB as full RGBA. The game requests the five optional bearings in pairs and invalidates each temporary southeast shadow as a bearing arrives.

| In-game clip | Zero-based cells | Poses per bearing | Duration |
| --- | --- | ---: | ---: |
| Walk | 1–8 | 8 | 640 ms |
| Punch | 9–18 | 10 | 667 ms |
| Roundhouse | 19–34 | 16 | 1,000 ms |
| Dodge | 38–45 | 8 | 500 ms |
| Stagger | 46–51 | 6 | 400 ms |
| Brace | 52–57 | 6 | 400 ms |

The six actions account for 324 source placements. Idle (0), guard (35) and the legacy reel slot (36) reuse those cells. Defeat (37) reuses the previous release's kneeling pose. The remaining six slots per view are empty.

## Synchronization

The [DarkFO walk analysis](https://darkf.github.io/2014/06/19/darkfo_devlog_pt_3.html) describes four frames per step for the jumpsuit. This release uses the same subdivision with the eight supplied walk frames. Each projected hex takes 320 ms, independent of suit size or direction. Steps land at 160 and 480 ms in the loop. Armor-specific speed and strike times are local choices based on the sheets. Neither [the Arroyo walkthrough](https://www.youtube.com/watch?v=VtcEckNbZxM) nor the [Temple of Trials chapter](https://www.youtube.com/watch?v=4eg9JY-SFpE&t=417s) played during this check. No frame rate or audio was taken from them.

The attack rolls once during the wind-up. The target can evade before contact. Damage, sparks and the [result sound](audio-v8.md) arrive at contact. Punches resolve at 300 ms. Kicks resolve at 343.75 ms for SE, W and NW, or 406.25 ms for NE, E and SW. The scorpion raises its claws or tail on a hit and ducks back on a miss. Its ground shadow stays put during the upward motion. A missed enemy attack cues a dodge 125 ms before contact. Damage of 8 or more triggers a stagger. A lighter hit triggers a brace.

## Review

Use **CHAR → Style** in the game for all six headings, looping playback and pause. The optional replay writes `release/Last_Draw_Motion_v8.mp4` at 1280 × 720, 60 fps with stereo AAC. It follows a seeded encounter using the game renderer and an offline audio mix with the supplied music. The close crop omits the DOM instrument panel. The combat samples use the game's synthesizer. Two selection tones are approximated offline. The clip does not measure hardware or browser output latency.
