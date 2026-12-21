# Vault 13 male terminal takes

The editable performance is Python over the production Vault mesh, bind matrices, hand rig and material stack. Frame zero is confirmed lethal contact. All directions share the same world-space simulation. There are no image inputs for animation or effects.

| Take | Samples | Last pose begins | End of action |
| --- | ---: | ---: | ---: |
| Ripped | 0–21 | 1.995 s | 2.755 s |
| Explode | 0–18 | 1.710 s | 2.470 s |

One sample is 95 ms. The final sample has an extra 665 ms hold. The player remains in the final pose until retry. NPC records retain the heading, take and time through a save. Reduced motion draws the last sample at contact.

## Editing

- `performance.py` holds the 20-bone performance, monotone cubic controls, limb targets and support changes. Coordinates are metres, +Y forward, +Z up.
- `takes.py` evaluates the rig at separation, selects surfaces in bind space, directs the impulses and solves the fallen leg orientations against their two ends. Explode retains the launch pose in the bone track after sample 2. The independent part transforms are evaluated in `Take.frame`.
- `fracture.py` carries UVs and material flags, caps the boundaries, integrates spin and translation with gravity and floor contacts, and generates the spray and pools. `plume.py` integrates transient gas volumes against the visible depth.
- `plates_death.py` uses the existing orthographic renderer. Rows 0–5 are NE, E, SE, SW, W, NW. The elevation eases from 22.5° to 28° on the floor. Color uses 191.25 pixels per metre, rendered at twice that density and downsampled. Shadows have a separate 0.58 × 127.5 density and registered pivots.
- `heads.py` derives the replacement head rotations from the same takes. `bake_deaths.py` exports packed cells, per-surface masks, geometry measurements and the evaluated 20-bone track. The first terminal angle is a no-head marker for Ripped samples 5–21. Its hand tint remains active.
- `register.py` appends to the two pre-death R21 tables. It rejects already extended inputs. It keeps the last two human sheets reserved for ground and projectile data.

## Baking

Use the private Vault production extraction, native libraries, skin maps and identity environment described in the parent tools. Set `M` to the absolute path of `tools/male`, `O` to private scratch, `R` to the production registry inputs and `PY` to the production Python interpreter. Run from `servants`. Keep the original production search paths after these entries.

```sh
export PYTHONPATH="$M/deaths:$M:$M/identity:$M/r14:$M/r16:$PYTHONPATH"
export OMP_NUM_THREADS=2 OPENBLAS_NUM_THREADS=1
"$PY" "$M/deaths/heads.py"
"$PY" "$M/deaths/bake_deaths.py"
mkdir -p "$O/repack/engine" "$O/repack/art/human" "$O/repack/art/identity"
for db in frames identity-data; do
    git show "707a242:servants/engine/$db.js" > "$O/repack/engine/$db.js"
done
(cd "$O/repack" && "$PY" "$M/deaths/register.py")
```

Compare staged files with the installed ones. To install a changed bake on that base, copy just the two generated tables and the new `Vault-deaths-*.webp` files from `repack` to their matching directories. Keep scratch outside the repository.

## Browser coverage

Use the local Playwright environment with `NODE_PATH` and `CHROME_BIN` set.

```sh
node tools/qa_vault_deaths.cjs "$O/checks" --capture
node tools/qa_motion.cjs index.html "$O/motion"
node tools/qa_combat5.cjs index.html "$O/combat"
node tools/qa_combat5.cjs index.html "$O/combat" --resets
```

The first test drives the ordinary modular game offline. It controls encounter positions and rolls in the browser, including four cases using the real projectile rolls with a fixed random source. It checks pre-contact, locked orientation and pivot, actor ordering, shadow, every displayed key, hold, single resolution, retries, XP, corpse targeting, loot, persistence, skin banks and reduced motion. Optional capture writes private scene frames at 30 Hz. No debug mode or test control is added to the game.
