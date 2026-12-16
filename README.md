# Last Draw · Pump Station 07

Dry Lake paid for the last tank of water. Mercy Clinic has twelve patients and a cracked cistern. As the courier, talk to Mara Voss, inspect the pump and decide where to send the water. Version 0.4.0 has three endings and an optional turn-based fight with a radscorpion.

## Play and develop

Use Node.js 22 or later with npm for testing and packaging. The local server uses Python 3. No package installation or Fallout installation is required.

```sh
npm test
npm run build
npm start
```

Open [the local game](http://127.0.0.1:8077/) to play from [dist](dist). For offline play, open `release/Last_Draw_v4.html` directly after building. Reloading starts a new shift. The browser remembers discovered endings when local storage is available.

## Controls

| Action | Control |
| --- | --- |
| Walk or interact | Click or tap the ground, a person or an object |
| Inspect | Hover for a hint on the monitor or right-click to examine |
| Pan a narrow view | Drag the yard horizontally |
| Toggle the hex grid | MAP or G |
| Open inventory | INV or I |
| Equip or remove an item | Select it and use Equip 1, Equip 2 or Unequip, or drag between pack and slots |
| Switch active slots | Round arrow button, B or Q |
| Use the active slot | Large center panel or U |
| Inspect armor and change sprite size | CHAR or C |
| Read the log and objective | LOG, L or the green monitor |
| Toggle audio | Speaker button or M |
| Open options or go back | OPT or Escape |
| Choose a response | Click, tap or press 1–4 |
| Navigate buttons | Tab to a button, then press Space or Enter to activate it |
| Start combat | A or use an empty slot |
| Approach and attack | Select the radscorpion with an empty slot active, or use that slot in combat |
| Aim | D or right-click the attack panel, then select the radscorpion. In combat, right-click the creature directly. |
| Finish the turn | End turn or Space |
| Disengage at least six hexes away | End combat or Enter |

## Combat

Exploration is real time. Combat gives you **10 action points (AP) per turn**. The radscorpion starts with 62 HP. Selecting it queues movement and a strike only if you can afford both.

| Action | AP |
| --- | ---: |
| Move one hex | 1 |
| Punch with empty slot 1 | 3 |
| Kick with empty slot 2 | 4 |
| Target the claws or tail | +1 |
| Heal from the active slot | 2 |
| Open inventory | 4 |
| Swap slots, rearrange gear or heal inside an open inventory | 0 |

Hitting the claws or tail weakens the corresponding attack. Spending your last AP ends your turn automatically. Each unspent AP adds one point of armor class during the enemy turn. After defeat, **Retry fight** restores both positions, health and supplies to their state at the start of combat.

## Project guide

| Source | Responsibility |
| --- | --- |
| [field.js](dist/field.js) and [motion.js](dist/motion.js) | 125 walkable hexes, pathfinding, camera and sprite animation |
| [game.js](dist/game.js) | Dialogue, pressure puzzle, endings and keyboard controls |
| [combat.js](dist/combat.js) and [rules.js](dist/rules.js) | Turn order, action costs, hit chances and damage |
| [hud.js](dist/hud.js), [inventory.js](dist/inventory.js) and [items.js](dist/items.js) | Instrument panel, equipment and supplies |
| [sound.js](dist/sound.js) | Original Web Audio effects and ambience, plus a looping soundtrack |
| [build.cjs](tools/build.cjs) | Embeds scripts, styles, artwork, fonts and music in one HTML file |
| [Tests](test) | All 15,500 directed routes, combat, endings, inventory, audio and offline packaging |

See the [art notes and prompts](docs/ART.md) and [sprite guide](docs/SPRITES.md) for the asset workflow. The interface draws on the [Fallout 2 manual](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/38410/manuals/Fallout2_manual_EN.pdf), printed pages 35–36 and 39–40.

## Assets and credits

One repository holds the playable [artwork and font licenses](dist/art), the supplied [Gold Slouch (Redding) MP3](dist/audio/gold-slouch.mp3) and the [actor and item references](references). The offline build uses only `dist/`. Audio starts after player interaction.

Last Draw is an unofficial fan prototype with an original station, quest and sound effects. Fallout names, imagery, music and other third-party material belong to their respective rights holders. This project is unaffiliated with the official games.
