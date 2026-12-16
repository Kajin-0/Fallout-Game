# Last Draw · Local sound effects

Open **Field menu → Sound effects**. Leave **Match by filename** selected to choose several audio files at once. For a clip with any other name, pick the event first, then choose one file. A check mark means that event has its own recording. **Preview** plays the selected event, or the last assigned clip in automatic mode. Turn on sound with **M** if needed.

The browser reads files locally. Each input must be at most 2 MiB, at most five seconds long, and mono or stereo. PCM WAV is the safest interchange format. MP3, OGG and other formats depend on browser decoding support. Convert raw ACM audio to WAV first. Changing the file extension alone does not convert it. Select individual files, not an archive.

The built-in effects remain available for every missing cue. The game ships without the original sound recordings. **Restore defaults** clears this game's local assignments after confirmation. It leaves your source files, score and campaign state alone.

## Filename matching

Matching ignores case, punctuation between words such as hyphens and underscores, and the final file extension. For example, `HMXXXXAP.wav`, `hmxxxxap.acm.wav`, `rear-hit.ogg`, `hit2.wav` and `brace.mp3` all select the same rear reaction. The first valid match per event wins within one selection. Further imports replace only the events they match. A failed decode keeps any existing recording.

| Event in this game | Filename stem | Legacy alias |
| --- | --- | --- |
| Button press | `ui` | `IB1P1XX1` |
| Button release | `buttonUp` | `IB1LU1X1` |
| Switch | `tick` | `TOGGLE` |
| Take an item | `pickup` | `IPICKUP1` |
| Put down an item | `drop` | `IPUTDOWN` |
| Combat controls open | `engage` | `ICIBOXX1` |
| Combat controls close after victory | `victory` | `ICIBCXX1` |
| Enemy turn, red lights | `turn` | `ICOMBAT1` |
| Player turn, green lights | `ready` | `ICOMBAT2` |
| Dodge | `dodge` | `HMXXXXAN` |
| Hit from the front | `recoil` | `HMXXXXAO` |
| Hit from behind | `brace` | `HMXXXXAP` |
| Punch swing | `punch` | `HMXXXXAQ` |
| Punch contact | `impact` | `HMXXXXZQ` |
| Kick swing | `kick` | `HMXXXXAR` |
| Kick contact | `kickImpact` | `HMXXXXZR` |

The other stems are `select`, `denied`, `lift`, `step` (left boot), `stepAlt` (right boot), `critical`, `miss`, `scuttle`, `claw`, `sting`, `death` (scorpion), `defeat` (player), `talk`, `power` and `pump`. Event labels also work, such as `scorpion-walk.wav`. Use manual selection for uncertain legacy filenames.

## Playback and storage

The [sound engine](../dist/sound.js) chooses the concrete foot or contact cue before consulting [the bank](../dist/samplebank.js). Uploaded clips play at their original pitch on the existing effects bus, with the same mute switch, tab visibility check and duplicate filter. See [cue timing](audio-v8.md) for swing and contact events. Trim leading silence from short effects to keep the audible attack on its animation frame.

- A single boot clip covers both feet until the second is assigned. A take-item clip also covers lifting unless a separate lift clip is assigned.
- Critical hits use the matching punch or kick contact when a dedicated critical clip is absent. Swing and contact still fire separately.
- The menu emits one activation. If both button clips are assigned, the release starts 65 ms after the press. This delay is a design choice for this game.
- A browser with an offline audio context decodes to 44.1 kHz. Both channels share one gain reduction only when their peak exceeds 0.55 (about −5.2 dBFS). At that rate five seconds of stereo Float32 PCM occupy 1,764,000 bytes.
- IndexedDB stores decoded channels under `last-draw-effects` in the current browser profile and origin. Loading them never gates the game startup. Storage failures leave session playback available. Old assignments may return on reload if the browser blocked a write or reset. A separate preview URL or offline file may use a different store.

## Mapping references

- The [animation code table](https://fodev.net/files/fo2/anim_names.html) and [sound lookup notes](https://fodev.net/files/fo2/sound_effects.html) describe the generic male fallback, front and rear responses, and the separate Z contact code.
- The community engine records [button callbacks](https://github.com/alexbatalov/fallout2-ce/blob/main/src/game_sound.cc#L1485-L1512), [inventory sounds](https://github.com/alexbatalov/fallout2-ce/blob/main/src/inventory.cc#L2364-L2383) and [combat controls and light changes](https://github.com/alexbatalov/fallout2-ce/blob/main/src/interface.cc#L1397-L1526). The mappings adapt those event names to this game's existing cues.
- The [human](https://sounds.spriters-resource.com/pc_computer/fallout2/asset/420058/) and [interface](https://sounds.spriters-resource.com/pc_computer/fallout2/asset/420059/) indexes list WAV filenames. The interface index includes the medium button release `IB2LU1X1`. To use it as the red button release, assign it manually.

Run `node --test test/samples-v9.test.cjs test/sound.test.cjs` to exercise assignment, caching, reset, disabled storage, output failures and synthesized fallback.
