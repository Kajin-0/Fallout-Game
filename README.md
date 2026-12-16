# Last Draw · Pump Station 07

A courier reaches a desert pumping station with one tank of water and two towns on the line. Talk to Mara Voss, look around the yard and decide who gets the water. One encounter, three endings.

![The remastered injector, blue soda bottle and wrench](dist/art/supplies.png)

## Run the game

Use Node.js 22 or later for testing and packaging. Python 3 serves the development build. There are no third-party runtime or build dependencies.

```sh
npm test
npm run build
npm start
```

Open [the local game](http://127.0.0.1:8077/) or open `release/Last_Draw_v3.html` directly in a browser after building. The single-file release contains the scripts, fonts, textures and active audio assets. No server is needed to play that file.

## Controls

| Action | Control |
| --- | --- |
| Walk or interact | Click or tap the ground, a person or an object |
| Look | Hover briefly to read a hint on the lower monitor. Right-click for a description. |
| Pan a narrow view | Drag the yard horizontally |
| Show hexes and points of interest | MAP or G |
| Prepare or use an item | INV or I |
| Swap the two prepared items | Round arrow button or Q |
| Use the active item | Large item panel or U |
| Compare armor views and adjust scale | CHAR or A |
| Review events and the objective | LOG, L or the green monitor |
| Toggle audio | Speaker button or M |
| Options and back | OPT or Escape |
| Select a response | Number keys or click |

Exploration is continuous. No combat mode or turn timer is active. The game stores discovered endings locally if browser storage is available. Reloading starts a new shift.

## Project guide

| File | Role |
| --- | --- |
| [field.js](dist/field.js) | Projected hex grid, pathfinding, object hit boxes, camera, sprite playback |
| [game.js](dist/game.js) | Station dialogue, choices, pressure puzzle, endings |
| [items.js](dist/items.js) | Inventory rules, healing, tools, prepared slots |
| [hud.js](dist/hud.js) and [style.css](dist/style.css) | Instrument panel, item art, armor inspection, responsive layout |
| [sound.js](dist/sound.js) | Web Audio ambience, effects and optional music loop |
| [tools](tools) | Self-contained HTML build and public source export |
| [test](test) | All 15,500 directed routes, encounter outcomes, item effects and packaging |

The [art notes and prompts](docs/ART.md) and [animation guide](docs/SPRITES.md) document the assets, pose selection and known limitations. The exploration controls draw on the [Fallout 2 manual](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/38410/manuals/Fallout2_manual_EN.pdf), printed pages 35–36 and 39–40.

## Source editions

This is an unofficial fan prototype with an original quest, location and interface. The character illustrations were supplied for the project. The six inventory illustrations were remastered from supplied references. No game installation or reference sheets are needed. The two font licenses are in [dist/art](dist/art).

The public checkout uses synthesized ambience and effects. To play a local recording, put an MP3 in `dist/audio/`, create `dist/audio/music.js` containing `window.LAST_DRAW_MUSIC='audio/score.mp3';` with the matching filename, and load that script immediately before `sound.js` in the local HTML. Play begins after an interaction. The private build embeds the configured file, so keep that standalone HTML private.

Run `npm run export:public` to prepare a clean source tree under `release/`. The command uses an explicit file list and removes the optional music loader. It never publishes or pushes files. Run the tests inside the exported directory before sharing it. Keep the HTML release and any separate development history containing source media out of the public repository.
