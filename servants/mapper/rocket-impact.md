# Rocket impact in field combat

The release key consumes one round, plays the discharge cue and records the
trajectory. The battle clock owns the pending impact for 176.8 ms of game
time. The action cannot hand off before that deadline. The first tick at
or beyond it applies the saved results. Scene changes discard the packet.
The visual queue can be cleared independently. Reduced effects suppress the
burst animation and the displacement tween while keeping the same outcome.

FX01 resolved the direct hit before starting the flight. The existing area
branch only ran for throws. Launcher attacks now share one impact path for
the player, road factions, companions and hostile NPCs. Scripted pistol
helpers and thrown weapons keep their previous paths. AP is still reserved
on commitment. The attack roll belongs to the original shooter. A failed
discharge follows the fumble rules. A clean miss continues past the aim hex
to an actor, obstruction, range limit or map edge. A blocked rocket bursts
at the surface, using the last reachable incoming cell for damage rays.

## Reference and local choices

* [Fallout 2 CE item.cc](https://github.com/alexbatalov/fallout2-ce/blob/e97087b9582f37075db347a89898887320753f8b/src/item.cc#L3376-L3377)
  sets the default explosive radii to three hexes for rockets and two for
  grenades. The launcher covers 1 + 6 + 12 + 18 cells before cover checks.
* [combat.cc](https://github.com/alexbatalov/fallout2-ce/blob/e97087b9582f37075db347a89898887320753f8b/src/combat.cc#L3938-L4084)
  checks surrounding actors in rings with a separate attacker backwash.
  Keep a direct defender, up to six other defenders and the shooter.
  Secondary hits roll ordinary weapon damage separately with the loaded
  round and explosive protection. Use the campaign damage channel for
  line of effect. Resolve the victim list before moving anyone.
  Push surviving actors out by one hex per ten points, stopping at solid
  edges, occupied cells or exits. The campaign keeps its downed companion
  state, body locations on lethal hits, turn order and existing XP rules.
* [actions.cc](https://github.com/alexbatalov/fallout2-ce/blob/e97087b9582f37075db347a89898887320753f8b/src/actions.cc#L850-L887)
  spreads the central burst to adjacent hexes. Reuse the eight existing
  frames with a two-frame delay for the outer wave. Scale 2.65 is a local
  visual calibration on the field grid. The animation is illustrative.
  The damaging radius always comes from the weapon definition.
* [Death selection](https://github.com/alexbatalov/fallout2-ce/blob/e97087b9582f37075db347a89898887320753f8b/src/actions.cc#L185-L252)
  informs the 45 damage threshold and Bloody Mess override. Use the actor's
  registered Explode clip when available. Unavailable skins or cold pages
  keep their supported fall. The campaign has no CE violence-level selector.
  No actor pages or audio files change.

Run `node --test servants/mapper/test_rocket.mjs` from the repository root.
The tests execute the field functions with a small synthetic grid. For a
private installation use `tools/updates/impact_update.py` under servants
with a verified FX01 combined base and a fresh output directory. Pass the
prior cumulative archive and the registered earlier starting inventories
for release qualification. Keep all generated files private.
