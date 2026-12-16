# Last Draw · Pump Station 07

Dry Lake paid for the last tank of water. Mercy Clinic has twelve patients and a cracked cistern. Talk to Mara Voss, inspect the pump and decide where to send the water. There are three endings.

Version 0.8.0 uses six supplied remastered armor sheets. The courier walks, punches, kicks, dodges and reacts to hits in six directions. The player hex, movement markers and crosshair are red. The yard and southeast view load first, followed by the other five bearings.

## Play

Testing and packaging use Node.js 22 or later with npm. The local server uses Python 3. No package installation is required.

```sh
npm test
npm run build
npm start
```

Play [locally](http://127.0.0.1:8077/) or open `release/Last_Draw_v8.html` offline after building. Reload to start a new shift. Local storage remembers discovered endings.

For static hosting, run `npm run build:web` and serve the generated `out/` directory. Both `index.html` and `play-080.html` load a single script and stylesheet from the same content-addressed directory as the images and music. The previous `play-071.html` bookmark also opens the current release.

| Action | Control |
| --- | --- |
| Walk or interact | Click or tap a destination, person or object |
| Inspect | Hover for a hint or right-click to examine |
| Pan a narrow view | Drag the yard horizontally |
| Toggle the grid | MAP or G |
| Read the objective and log | Green monitor, LOG or L |
| Open inventory | INV or I |
| Switch hands | Round arrow button, B or Q |
| Use the active hand | Center panel or U |
| Open the character record | CHAR or C |
| Preview movement, change size or choose a preset | CHAR → Style |
| Toggle audio | Speaker button or M |
| Open options or go back | OPT or Escape |
| Choose a response | Click, tap or press 1–4 |

## Character

Press **C** to inspect the courier. Select an attribute, condition, statistic or skill to see its illustrated card. On phones, switch between **Character** and **Skills**. The portrait turns through all six directions.

Select a skill and use **+** or **−** on the panel or keyboard. White rows are tagged. **Done** commits the draft for this shift. **Cancel** or Escape discards it. **Print** downloads the displayed record as `Courier.txt`. Combat locks training. The **Style** scale setting is a display preference and takes effect immediately.

The starting courier has 15 points. Training Unarmed changes hit chances and can unlock techniques. The other 17 ratings are recorded for this shift. Quest checks, additional perks, leveling and a reputation simulation remain outside this encounter.

## Inventory

Select a stack and choose **Equip 1** or **Equip 2**, or drag it to either hand. Drag it back to the pack or press **×** to unequip. Empty slots stay blank. **Item 1** gives punches and **Item 2** gives kicks.

Select the portrait for stats, the T-51b helmet to inspect the equipped suit or the dial to switch hands. Press **Done** to return.

## Radscorpion combat

Combat starts within **five walkable hexes** of the radscorpion or when you press **A**. You act first with **10 AP**. The radscorpion has **36 HP** and stays hostile even if you retreat. **End Combat** stays disabled while it lives.

| Action | Control |
| --- | --- |
| Toggle crosshair and movement preview | Right-click open ground with an empty hand active |
| Approach and strike | Click the scorpion with an empty hand active and enough AP for both actions |
| Cycle techniques and aimed modes | Right-click the center panel or press D |
| Pick one of eight body parts | Right-click the foe during combat or click it in aimed mode. Select a location or press 1–8. |
| Pass the turn | End Turn or Space. Each unused AP adds 1 armor class during the enemy turn. |
| Search after victory | Click or tap the remains, then drag the tail into the pack or choose Take all |

The default level 5 courier spends 3 AP on Strong Punch or Jab and 4 AP on Strong Kick. Aiming adds 1 AP. Walking costs 1 AP per hex. Healing from the active hand costs 2 AP. Opening inventory costs 4 AP and covers rearranging gear and healing inside it. Swapping hands is free.

Combat ends automatically on victory. **Retry fight** after defeat restores your starting positions, health and supplies.

## Art and development

**CHAR → Style** previews the current armor. Pick a motion, turn with the arrow keys, or pause to inspect a pose. The same clip selector draws the player in the yard.

The [six source files](references/actors/v8) provide 324 poses. The [importer](rig/import-v8.cjs) cuts, keys, registers and packs the frames into six transparent atlases. [Build notes](docs/motion-v8.md) cover anchors, contact timing, reproducibility and the optional [motion replay](tools/motion-demo.cjs). Only the defeat pose still comes from the earlier build.

For the older rig and pose studies, run `node tools/pose-review.cjs` to build the **v7 archive**. The [Blender model](rig/Courier.blend) and [v7 atlases](rig/v7) remain available for comparison.

- [Character production plan and measured timing](docs/character-pipeline.md), [pose audit](rig/audit-motion.cjs) and [local timing inspector](tools/clip-timing.cjs)
- [Character calculations and sources](docs/stats-v7.md) and [v8 sound design](docs/audio-v8.md)
- [Illustration prompts](references/cards/prompts.json) and [armor reference prompts](rig/masters/prompts.json)
- [Sprite workflow](docs/SPRITES.md) and [archived v7 motion reel](rig/Courier_motion.mp4)
- [Combat and HUD reference](docs/reference-v6.md) and [art notes and prompts](docs/ART.md)
- [Playable files](dist), [automated tests](test) and [offline packager](tools/build.cjs)

## Credits

The repository includes [art and font licenses](dist/art), the supplied [Gold Slouch (Redding) MP3](dist/audio/gold-slouch.mp3) and [reference material](references). Audio starts after player interaction.

Last Draw is an unofficial fan prototype with an original station, quest and sound effects. Fallout names, imagery, music and other third-party material belong to their respective rights holders. This project is unaffiliated with the official games.
