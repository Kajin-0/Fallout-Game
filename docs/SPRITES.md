# Pose and movement guide

The courier wears the olive suit. Mara Voss wears the darker one. Press C to compare the courier’s standing views at the same scale.

## Movement

The 1672 × 941 yard uses an odd-row grid with 84 px between column centers, a 42 px stagger and a 40 px row step. Distances use a 1.9 vertical correction. The 125 walkable hexes exclude the keeper and scenery. Breadth-first routing finds a shortest path around the creature. Ties prefer the next hex nearest the destination.

The front standing renders use path masks to separate the character from its background and baked shadow. Transparent sheets provide the remaining poses. The renderer sorts actors by foot position and draws the shadow, contact ring, actor and particles independently.

| File in dist/art | Grid | Use |
| --- | --- | --- |
| T-51b.webp and Enclave.webp | 2048 × 2048 each | Supplied front renders |
| walk.png and alternate.png | 6 × 2 each | Eight steps per diagonal view and a rear rest pose |
| side.png | 4 × 2 | Eight lateral steps |
| strike.png | 4 × 2 | Guard, punch, kick, recoil and defeat |
| scorpion.png | 4 × 3 | Locomotion, threat, claw, sting, flinch and collapse |
| unarmed.png | 2 × 1 | Gauntlet and boot for empty slots |

The older forward and rear renders are in [references/actors](../references/actors) along with both supplied armor sheets, the adult creature sheet and the creature model. The three large sheets were supplied with GIF names and PNG contents. Their original bytes are stored with PNG extensions. Reference files stay out of the playable bundle.

## Scale checks

A moving figure used to change scale as the heel came up. In v4, [motion.js](../dist/motion.js) uses the cropped image only to locate a pose. The scale stays fixed for each sheet. Each pose has a horizontal pivot near the belt. Headroom is constant across the walk, with a small vertical bob. The two diagonal sheets have their fill light reduced at load time to match the darker standing armor. The source files stay unchanged.

Run `node --test test/motion.test.cjs` to measure the actual frames registered by the game. The test reads the PNG alpha channel and takes the horizontal silhouette span in a band 13–22% below the top of each pose, at alpha ≥171. It multiplies that span by the renderer’s scale. The denominator is the selected world height, independent of the lifted foot.

| View | Projected shoulder width as a share of world height |
| --- | --- |
| Front diagonal | 46.0–47.4% |
| Rear diagonal and rest | 45.6–46.7% |
| Side | 31.4–32.1% |

The old rear sheet measured 39–43% of each individual crop’s height. That older measurement uses the variable crop as its denominator. The new regression check compares projected widths directly and will catch a narrower replacement sheet.

## Combat playback

Contact occurs at 145 ms for Punch, 210 ms for Kick, 125 ms for Claw and 165 ms for Sting. A single combat clock applies damage once, schedules the hit or miss sound, and drives the defender’s reaction. Both actors shift slightly in screen space when adjacent so the wide armor remains legible. The movement grid and AP calculation keep their original hex coordinates.

## Limits

Left headings mirror the right headings, including the asymmetric plates. The new rear vent is an interpretation of the supplied art. Individual illustrated frames still allow foot drift and small changes to armor details. For a production pass, render six independent headings from one rig and one orthographic camera. Export rest and eight walk frames per heading with the same origin and marked heel strikes. Measure planted-foot drift at 96, 148 and 214 world pixels.
