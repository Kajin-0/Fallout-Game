# Last Draw · Armored movement and combat

[Soundscape](../dist/sound.js) builds these effects in memory from oscillators and filtered noise. The new cues use the existing sound switch, room reflection and tab visibility controls. The supplied music stays on its own channel. No new recordings or network requests are needed.

## Cue timing

Call `audio.play('step', 'L')` or `audio.play('step', 'R')` when the corresponding foot lands. Omit the side for automatic alternation. The 140 ms duplicate filter runs before changing the next foot. Left and right boots have different heel pitches, toe delays of 27 and 39 ms, buckle timing and opposite servo glides. At the slowest playback rate the dry sample ends within 229 ms.

Start a swing once at the lead time below. Play exactly one result at contact. Pass the swing name as the optional second argument to the result, for example `audio.play('brace', 'claw')`.

| Swing | Lead time | Contact cues |
| --- | --- | --- |
| `punch` | 145 ms | `impact`, `critical` or `miss` |
| `kick` | 210 ms | `impact`, `critical` or `miss` |
| `claw` | 125 ms | `dodge`, `brace` or `recoil` |
| `sting` | 165 ms | `dodge`, `brace` or `recoil` |

A kick starts with a planted boot and carries a lower sweep into contact. Its ordinary hit automatically selects a heavier sample. Its miss or critical plays 8.5 percentage points slower than the corresponding punch before random variation. A claw starts with short clicks and a sting rises into a rasp. Each player response shifts down 4.7 percentage points for a claw or up 4.7 for a sting, keeping the two pitch ranges separate even with ±4% variation.

## Levels

These are isolated mono samples at normal speed before the effects bus. RMS uses the entire stored waveform.

| Cue | Duration | Peak in dBFS | RMS in dBFS |
| --- | --- | --- | --- |
| Left boot | 219 ms | −9.3 | −24.4 |
| Right boot | 219 ms | −8.2 | −23.9 |
| Missed swing | 165 ms | −12.9 | −28.5 |
| Punch impact | 228 ms | −5.8 | −21.6 |
| Kick impact | 260 ms | −6.3 | −20.7 |
| Critical impact | 268 ms | −5.4 | −19.9 |
| Dodge with a boot scuff | 206 ms | −15.0 | −29.3 |
| Brace with a metallic scrape | 255 ms | −8.9 | −25.7 |
| Recoil with a second thud | 320 ms | −6.3 | −21.7 |

All 25 cached effects occupy 511,724 bytes of mono float PCM at 22,050 Hz. The renderer trims tails below −60 dBFS with a short fade, leaving the initial timing intact. This figure excludes the music, ambience and browser overhead.

## Verification

Run `node --test test/sound.test.cjs` from the repository root. The [11-second encounter](../test/sound.test.cjs) uses centered pitch variation, a 0.75 effects gain and a filtered reflection delayed 132 ms at gain 0.155. Its effects peak at −7.7 dBFS.

An offline audition mixed that sequence with seconds 28–39 of the supplied soundtrack at gain 0.18. FFmpeg measured −22.1 LUFS integrated and −5.2 dBTP using EBU R128. No clipping occurred in this excerpt. The test approximates the room filter and omits the random yard ambience. Other combinations of events can produce different levels.
