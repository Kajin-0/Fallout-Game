# Last Draw · Pump Station 07

## Latest Playable Build — Build 20 (Fallout 2 CE Remaster)

Open [`Last_Draw_20.html`](Last_Draw_20.html) directly in any modern browser (fully offline standalone build, no server or install required).

Build 20 unifies the **10mm Pistol**, **Spiked Metal Armor**, **Silver T-51b Power Armor**, and **Male Peasant** yard civilian from Builds 18–19 with a **Fallout 2 Community Edition (`fallout2-ce`) remaster layer** and an **authentic Fallout 2 SFX & Music auto-mapper**:

- **Six Wearable Outfits & 10mm Pistol**: Vault Jumpsuit, Leather Jacket, Leather Armor, Metal Armor (`PID 2`, all 6 DT/DR pairs), Combat Armor, and Silver T-51b Power Armor — all drag-and-drop equipped in the live-stat Inventory screen with an animated AC rolling gate, 10mm pistol low/high aimed fire + projected muzzle flashes, draw/holster sequences, and `R`/`D`/pack reloading.
- **Fallout 2 Mechanical HUD & Audio**: Rolling white-on-black HP/AC odometer drums, machined metal combat shutter, hover AP cost preview pips (amber spend / red insufficient), yellow aimed-shot bullseye, clickable status pills (`POISONED`, `SNEAK`, `CRITICAL`, `RUN`), Fallout 2 prose combat log, and armor-aware footsteps.
- **Fallout 2 Yard Controls**: 3-mode right-click cursor cycling (`Red Hex` ↔ `Gold Command Arrow` ↔ `Red Crosshair`), left-hold vertical brushed-steel **Action Drop-Down Bar** (`Look`, `Talk`/`Use`, `Shoot`/`Aimed Shot`, `Skill`, `Item`, `Push`), double-click / Shift-click / Always Run movement, `Shift` target highlight, `Home` camera recenter, and concurrent overhead floating barks & combat text.
- **Combat Depth & Real Skilldex**: Sequence ambush initiative (`2 × PE`), critical fumbles, melee knockback + wall-slam + prone stand-up, Radscorpion venom + cures (`Doctor`, `Super Stimpak`, `Nurse Ceniceros`), and real **Skilldex** rolls (`Sneak`, `First Aid`, `Doctor`, `Lockpick`, `Repair`, `Science`, `Speech`, `Outdoorsman`).
- **Fallout 2 SFX & Music Auto-Mapper**: Open `Esc` → **Sound effects** or **Music tracks** and click **Choose folder…** to auto-map authentic Fallout 2 `SOUND/SFX` (43 priority-ranked events including Interface, Humans/Power Armor, 10mm Pistol, and Radscorpion) and `SOUND/MUSIC` (Yard / Pump House / Combat crossfader) into local IndexedDB storage.

See [`build20/CONTROLS.md`](build20/CONTROLS.md), [`build20/REPORT.md`](build20/REPORT.md), and [`build20/proof/`](build20/proof) for full controls, QA results, and screenshots.

---

## Earlier Modular Web Source (v0.9.0 · Proof of Life)

At 05:40, a man died wearing your number. At 06:00, you got the job. Open **LOG → Read your death notice** and talk to Mara Voss. Dry Lake paid for the last tank of water. Mercy Clinic has twelve patients and a cracked cistern. Neither can wait for the claims rider.

**Version 0.9.0 · Proof of Life** adds a playable second decision to the station shift. Dispatch the water, then choose **Meet the claims rider**. Three water outcomes combine with three insurance filings. Two filings are always available. A service tag or 55% Speech unlocks the third. [Campaign brief and implementation prompt](docs/campaign-v9.md) contains spoilers.

## Play

Testing and packaging use Node.js 22 or later with npm. The local server uses Python 3. No package installation is required.

```sh
npm test
npm run build
npm start
```

Play [locally](http://127.0.0.1:8077/) or open `release/Last_Draw_v9.html` offline after building. Reload to start a new shift. Local storage remembers discovered water outcomes and the latest claims checkpoint. Open LOG to resume the interview or review the last filing. Position, combat and inventory reset on reload.

For static hosting, run `npm run build:web` and serve the generated `out/` directory. Both `index.html` and `play-090.html` load a single script and stylesheet from the same content-addressed directory as the images and music. The older `play-080.html` and `play-071.html` bookmarks also open the current release.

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
| Assign or preview local audio clips | OPT → Sound effects |
| Toggle audio | Speaker button or M |
| Open options or go back | OPT or Escape |
| Choose a response | Click, tap or press 1–4 |

## Character

Press **C** to inspect the courier. Select an attribute, condition, statistic or skill to see its illustrated card. On phones, switch between **Character** and **Skills**. The portrait turns through all six directions.

Select a skill and use **+** or **−** on the panel or keyboard. White rows are tagged. **Done** commits the draft for this shift. **Cancel** or Escape discards it. **Print** downloads the displayed record as `Courier.txt`. Combat locks training. The **Style** scale setting is a display preference and takes effect immediately.

The starting courier has 15 points. Training Unarmed changes hit chances and can unlock techniques. Tagged Speech starts at 45%. Five points take it to 55% for the inquiry. Commit training before dispatch. Additional perks, leveling and a reputation simulation remain future work. **Style → View outfits** shows five still studies with three reverse views. The courier keeps the same animated suit in the yard.

## Inventory

Select a stack and choose **Equip 1** or **Equip 2**, or drag it to either hand. Drag it back to the pack or press **×** to unequip. Empty slots stay blank. **Item 1** gives punches and **Item 2** gives kicks.

Select the portrait for stats, the T-51b helmet to inspect the equipped suit or the dial to switch hands. Press **Done** to return.

## Radscorpion combat

Entering combat preserves the standing pose and heading. An attack from one of the three rear hexes uses the rear hit clip. A miss plays a dodge. Combat starts within **five walkable hexes** of the radscorpion or when you press **A**. You act first with **10 AP**. The radscorpion has **36 HP** and stays hostile even if you retreat. **End Combat** stays disabled while it lives.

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

The [new sheets and studies](references/actors/v9) supply 48 walking poses, 36 rear reactions, 48 scorpion steps and eight outfit views. The [armor importer](rig/import-v9.cjs) retains 240 poses from the [v8 sources](references/actors/v8) across six 54-frame atlases. The [scorpion](rig/scorpion-v9.cjs) and [outfit](rig/skins-v9.cjs) importers have separate manifests. The earlier defeat pose remains in use. Optional asset builds use Node.js 22+ with sharp 0.35.6. No importer runs on game startup.

- [Original green display font](docs/typography-v9.md) and [local effects, event aliases and storage](docs/audio-v9.md)
- [Earlier motion notes](docs/motion-v8.md) and [seeded v9 motion replay](tools/motion-demo.cjs)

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
