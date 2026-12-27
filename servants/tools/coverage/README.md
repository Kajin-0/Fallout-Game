# Character coverage on the L01 game

This branch contains the build recipe and optional engine hooks. Art, pose data, effects audio, character sources, comparison media and game exports stay outside Git. The prepared parent combines the L01 travel format with A02 release 83. Keep the default behavior of a game that loads without the optional registration.

## Choosing an outcome

The simulation owns the roll, cue, damage, AP, direction and destination. The presentation consumes an existing result. In particular, the class of an inventory item by itself cannot choose a death.

* Ordinary physical falls select the original front or rear sectors. The ground layer grows into the established cell. Poison retains the dry pose. An actor already down keeps the existing floor pivot.
* On registered targets, the resolved gun outcome, actual lethal explosive damage, multi-hit burst cue or critical chunk cue can select an ending. A primary explosive hit may have a committed mode but no damage type in its result. Test both primary and splash targets.
* A companion uses its own result. A surviving downed party member remains eligible for recovery. An incoming hit on the player uses the original defeat clock, retry state and appearance. In particular, district wildlife and spear thrusts also enter the enemy punch branch.
* The deployed workwear model and the independent Vault suit have separate registrations. An unsupported appearance, missing page or unverified body falls back to the earlier presentation. Preserve the distinction between a corpse and a recoverable prone actor when extending mapper saves.
* Study-only electrical, thermal, chopped and residue transfers have no verified selector. Do not infer a kill rule from a strip label, weapon name or effect color.

## Authoring

Use the accepted project registrations. `guide.py` compares joint centers independently of suit thickness. Preserve neutral surfaces, texture and UV digests. Derive controls in the appropriate rest axes. Apply body-only corrections below the head boundary. Check the inverse rigid head transform on every sampled pose. A final debris-only exposure retires the whole actor. It does not change the face.

`terminal.py`, `native_end.py` and `resident_end.py` separate standard, female and full-detail civilian binds. `vault_effects.py`, `native_effects.py` and `residue.py` hold the corresponding studies. Preserve each rig’s native proportions, clothing, feet and contact anchors. The full-detail city transfers cannot replace the reduced game meshes until their registrations match. Keep heavy and creature rigs independent.

Use the supplied sheet for block order and visible holds. No timestamp or missing view is inferred as an observation. The combined gallery uses the single supported row for wrapped strips, labels the other projections and keeps the original artwork separate. A matching final cell, a shared floor or another projection does not represent a new performance.

## Rebuild from reviewed private layers

Start at the repository root. Use fresh, private absolute destinations. Set `A1`, `A2`, `A3` to the retained collections, `DONOR` to the approved effects donor and `L01` to the verified regional input. `STAGE` is a new child of the A03 builds directory with an unused basename. `OUTPUT` is an absent directory outside the checkout and `RECEIPT` is a separate new file. Review the private engineering package for the precise dependency revisions. The order of overlays matters.

```sh
python3 servants/tools/coverage/create_view.py "$STAGE" "$A1" "$A2" "$A3" \
  --sfx-donor "$DONOR" \
  --overlay rotor01 labor01 plate00 edge01 big01 sling01 watch01 reelfit01 \
    maghit01 lower00 lower01 stall01 pass01 side01 \
  --ordnance tube01 --lair "$A3/bakes/lair01" --chunk "$A3/bakes/fv02" \
  --shell "$A3/bakes/shell01" --share-pages --blast "$A3/bakes/blast01" \
  --adult "$A3/bakes/rad01" --caravan "$A3/bakes/fv01" --stance "$A3/bakes/arms01"
python3 servants/tools/fidelity/portable.py "$L01" "$STAGE" "$OUTPUT" "$RECEIPT" \
  --sfx-donor "$DONOR"
"$OUTPUT/WorldMapper" --verify
```

Keep the verified A01 Combat pages, A02 projected registry, appearance masks, native rifle, correction tables and registered offsets. Preserve L01 aliases. Use the local launcher for Frontier and Act I. The inspection catalog is a separate offline build from `gallery_data.py`. It takes an unpacked registration before page coalescing. Never include it in production.

## Verification

Use `check_shared.py` to compare each repacked cell with its unpacked source including gutters. `check_native.py` checks terminal cells, identity masks and the renderer against the original game and approved overlay. `check_poses.py` uses the original linked gallery, bake receipts, guide directory and independent archive hashes to recheck the selected local pose samples. Supply a fresh report destination. These checks cannot certify an unknown bind or an absent mesh.

The browser checks use isolated private profiles and matched encounter inputs. Exercise `qa_fatal.cjs`, `qa_volley.cjs`, `qa_close_end.cjs`, `qa_incoming.cjs`, `qa_cover.cjs` and `qa_city.cjs` against both sides of a change. Compare the recorded rules and cues before comparing body cells. Check death, recovery, loot, reload, retry, missing pages and the six immediate facings. `qa_gallery.cjs` also checks that every composed ground phase uses the bare floor beneath its own actor. Keep the previous accepted result whenever a new take fails.
