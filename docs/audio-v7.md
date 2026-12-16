# Last Draw · Sound effects

The [Fallout 2 sound catalog](https://sounds.spriters-resource.com/pc_computer/fallout2/) lists separate Interface, Humans, Radscorpion and Movers entries. Its category list helped identify events that needed distinct feedback. [Soundscape](../dist/sound.js) synthesizes the effects locally from oscillators and filtered noise. The only external recording bundled with the game is the supplied Gold Slouch soundtrack.

## Cues

Call `audio.play(id, action)` from the game event. The second argument is optional. Each trigger below uses the same sound switch, hidden-tab guard and effects bus.

| Event | Call | Response |
| --- | --- | --- |
| Foot touches ground | `play('step')` | Alternating armored boots, each with a heel, toe, buckle and short motor sound |
| Panel click | `play('ui')` | Metal detent followed by a spring return 57 ms later |
| Selection or dial | `play('tick')` | A lighter single click |
| Drag begins | `play('lift')` | A fast rustle as an item leaves the pack |
| Gear moves between wells | `play('drop')` | A clunk followed by a smaller bounce |
| Loot collected | `play('pickup')` | The landing sound plus a two-note confirmation |
| Combat starts | `play('engage')` | A heavy latch |
| Enemy turn then player turn | `play('turn')`, `play('ready')` | A descending ratchet followed on hand-back by an ascending ratchet with a short ringing tone |
| Swing | `play('punch')`, `play('kick')` | Motor drive and air movement beginning 145 or 210 ms before contact |
| Ordinary hit | `play('impact', action)` | A shell crack and brief creature response. Passing `'kick'` adds a deeper impact and a longer scatter of debris |
| Other results | `play('critical')`, `play('miss')`, `play('armorHit')` | Each result has one dedicated sound |
| Radscorpion | `play('scuttle')`, `play('claw')`, `play('sting')`, `play('death')` | Foot taps, clicks, a rising rasp and a final collapse |

The [movement clock](../dist/field.js) triggers two footfalls per stride. A boot sample lasts 228 ms. At its slowest pitch it ends within 238 ms, before the next diagonal footfall at 247 ms. A 140 ms debounce filters duplicate step events before alternating boots. The [combat clock](../dist/combat.js) resolves hits at animation contact. A swing can finish in a miss without playing an impact.

## Mix and verification

Each short effect renders on first use and replays through a fresh buffer source. Character and creature effects vary in playback rate by up to 4%. The panel and turn cues keep a fixed pitch. The effects bus has a 132 ms room reflection filtered at 1,850 Hz. The music follows a separate dry path.

The full cache of 22 mono effects occupies 522,412 bytes of float PCM at 22,050 Hz, excluding the soundtrack, ambience and browser overhead. Individual sample peaks stay below 0.7 before the mixer. Actual output depends on which sounds overlap.

Run the [sample checks](../test/sound.test.cjs) and encounter tests from the repository root.

```sh
node --test test/sound.test.cjs test/battle.test.cjs test/inventory.test.cjs test/loot.test.cjs
```
