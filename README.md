# Last Draw · Pump Station 07

Dry Lake paid for the last tank of water. Mercy Clinic has twelve patients and a cracked cistern. Talk to Mara Voss, inspect the pump and decide where to send the water. There are three endings.

Version 0.6.0 adds a redesigned inventory, illustrated armor animations, a red targeting crosshair and a radscorpion that can start a fight.

## Play

Testing and packaging use Node.js 22 or later with npm. The local server uses Python 3. No package installation is required.

```sh
npm test
npm run build
npm start
```

Play [locally](http://127.0.0.1:8077/) or open `release/Last_Draw_v6.html` offline after building. Reload to start a new shift. Local storage remembers discovered endings.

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
| Preview movement, change size or choose a preset | CHAR or C |
| Toggle audio | Speaker button or M |
| Open options or go back | OPT or Escape |
| Choose a response | Click, tap or press 1–4 |

## Inventory

Select a stack and choose **Equip 1** or **Equip 2**, or drag it to either hand. Drag it back to the pack or press **×** to unequip. Empty slots stay blank. **Item 1** gives punches and **Item 2** gives kicks.

Select the portrait for stats, the armor plate to inspect the suit or the dial to switch hands. Press **Done** to return.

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

The [Blender rig](rig/Courier.blend) supplies the corrected proportions for six directions. The [sprite builder](rig/illustrate.cjs) aligns each [illustrated exposure](rig/illustrations) with its pose. The southeast idle uses the supplied armor portrait. All 228 frames share one pivot and scale during playback.

- [Sprite workflow](docs/SPRITES.md) and [six-angle motion reel](rig/Courier_motion.mp4)
- [Combat and HUD reference](docs/reference-v6.md) and [art notes and prompts](docs/ART.md)
- [Playable files](dist), [automated tests](test) and [offline packager](tools/build.cjs)

## Credits

The repository includes [art and font licenses](dist/art), the supplied [Gold Slouch (Redding) MP3](dist/audio/gold-slouch.mp3) and [reference material](references). Audio starts after player interaction.

Last Draw is an unofficial fan prototype with an original station, quest and sound effects. Fallout names, imagery, music and other third-party material belong to their respective rights holders. This project is unaffiliated with the official games.
