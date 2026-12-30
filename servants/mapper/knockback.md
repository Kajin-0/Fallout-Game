# Combat falls and travel

FX03 gives each affected actor a reaction clock starting on the combat impact tick. The attack owns the turn through the later of its normal recovery and the last required reaction. A movement reservation is made during combat resolution. Before the first paint the actor returns to its contact point, then travels with the combat clock. World coordinates, cell, depth, outline, shadow and labels use this single movement. An actor's signed atlas pins still describe the pose around that point.

## Reference and limits

The reference is [Fallout 2 Community Edition, e97087b](https://github.com/alexbatalov/fallout2-ce/tree/e97087b9582f37075db347a89898887320753f8b/src).

* actions.cc lines 102–151 and 394–437 check obstructions and exits, run the fall during displacement and chain an ordinary push to a stand. Knockdown and knockout stay down. The facing comparison near line 1512 groups a heading with its two neighbors. A victim facing along the impulse goes onto the chest. A victim facing against it lands on the back.
* tile.cc lines 675–709 and animation.cc lines 1951–2139, 2421–2452 and 2650–2700 give native steps of 32 by 0 or 16 by 12, four dominant-axis pixels per path sample, and completion gated by both the path and final art frame. CE counts both endpoints. The local clock starts at zero on impact and interpolates the intervals, braking over the last four pixels. CE can differ by one tick at the boundary.
* animation.cc lines 3287–3309 and art.cc lines 713–719 use art rate with a 10 Hz fallback. The supplied sheets are static. They carry no original FRM timing. Using the fallback gives 800 ms per horizontal hex or 400 ms per diagonal hex. These are reconstructions. Travel stops at the last legal cell, without copying CE's second distance decrement on obstruction.
* The seven registered human banks have 10 back and 6 forward fall keys, matching flat holds, 17 back rise and 11 chest rise keys. The first low contacts precede the final settled keys. Original 109 has two hit strips, flat holds and 15 and 11 rise keys. The original installed strip lacks falls. It supplies the hit and reversed recovery fallback if the private landing pair is unavailable. The scorpion uses the existing drop and reverse. Unsupported actors keep their own hit response and resolve position immediately. Reduced motion also resolves the push immediately.

## Gameplay contract

Keep local combat rules. CE combat.cc lines 4633–4657 describe a different eligibility formula. Rockets use FX02 damage, three-hex coverage and one step per ten applied damage. Each victim reserves its initial cell and path. Blast casualties keep their existing terminal selectors. No push is added to a lethal result. A blocked push can fall in place. For nonrockets use the existing player heavy unarmed, close shotgun and critical gates in makeImpact. A thrown grenade has no separate splash push. Ordinary NPC shots and flinches keep their current behavior.

A temporary recovery does not set prone or charge AP. A real knockdown holds until its existing turn and stand payment. KO recovery consumes only the existing lost turn. No scheduler waits on a future turn, art load or sound. A new area or combat discards the old tracks.

Run node --test servants/mapper/test_impact_motion.mjs servants/mapper/test_rocket.mjs from the repository root. The simulation tests use numeric cells. Full play verification requires the private M01 installation with its approved maps, actor pages and packed field coverage.

## Standard Super Mutant

The living 109 paint path uses dedicated chest and back falls. The 19 and
31 exposures span 18 and 30 intervals at 30 Hz. FX03 still owns the
600 and 1000 ms boundaries. For longer travel, repeat the grounded last
cell until the slide ends. Each matches the first sample of the corresponding
63 or 53 exposure rise. Automatic recovery uses the elapsed time since the
floor boundary. A paid stand uses the action phase. Both retain the original
1.1 or 1.5 second duration. A death, explicit preview pose or terminal
animation keeps the existing selector.

The restored bank loads a pair per landing side on a 109 landing. Failure
of either member leaves that side on the old strips. The field keeps its
original position, movement, bounds and contact clock. No extra slide is
baked into a pin.

Run the synthetic checks and then the private Chromium comparison with
Playwright available. The latter exercises both ground and body layers at
approval and current field heights.

```sh
node --test servants/mapper/test_{falls109,impact_motion,rocket,actor_layers,walk109,equipment109}.mjs
node servants/mapper/qa_falls109.cjs "$PRIVATE_M01" "$R134_PAGES"
```
