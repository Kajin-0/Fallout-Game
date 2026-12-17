# Last Draw · Build 20

Open `Last_Draw_20.html` directly in a desktop browser. No server, installation or network connection is needed to play. The single file is 76,228,133 bytes. Its SHA-256 is `2ebb38aa216b7af3c7685b8409662f674b42d709c1117c41c395d13b5d551d07`.

## Where to click

1. **Pick up a Stimpak.** From a fresh landscape start, look two hexes left of the silver suit, below the red wheel. Click the little syringe with the yellow ring on the ground. Shift highlights it. The courier walks to the adjacent hex and kneels. The syringe disappears and the count changes from two to three on source frame 17. Open INV after recovery to check the stack. There is one loose dose per shift.
2. **Use the wheel.** Click the red handwheel on the large pump at the left edge. This is available from the start. The courier reaches for the hub, tests the lock on frame 21 and steps back before the dialogue opens. With Ma Tibbett’s key, choose a priming method at the wheel. Turning by hand primes the pump and costs 10 HP at contact. The wrench avoids that damage.
3. **Use the terminal.** Once clear of the radscorpion, click the green terminal’s keyboard at the right of the yard. The reach activates the existing dispatch interaction. The screen reports no flow until you prime the main pump.

The action finishes automatically. An active pistol is holstered first and drawn again afterward, with its hand slot and ammunition intact. These are exploration interactions. Combat can interrupt the walk to a fixture. Choose the target again after combat. The keeper, cache, indoor controls, inventory and skill shortcuts retain their own interactions. See `CONTROLS.md` for keys and optional local audio import.

## Art and motion

The builder checks the original Build 19 HTML against SHA-256 `a47cf801ea58531db1d8fa14cf84935a32c67f4d22b42bd076dd2c89670b7bcf`. It retains the prepared Build 20 controls, HUD and audio work. Only the 15 movement, attack, response and pistol sheets belonging to the three fitted outfits change among the earlier game sheets. Six new sheets supply Pickup and Use. The existing blue suit, jacket, silver T-51b and supporting cast retain their previous art.

The supplied midpoint chest measurements in millimeters are below. The original fitted files in `rigs/` are unchanged.

| Outfit | Before | Fitted |
| --- | ---: | ---: |
| Vault | 394 | 394 |
| Leather Armor | 371 | 406 |
| Combat Armor | 352 | 420 |
| Metal Armor | 346 | 397 |

Each revised outfit uses 324 unarmed and 132 pistol renders. The same game sheets drive the rotating inventory portrait. All six outfits have 120 new interaction cells each. That gives 2,088 newly rendered views. The six directions use the existing camera, scale, grip, muzzle projection and foot pivot. The T-51b reach sheet has extra transparent space beneath the pivot.

`motion20.py` uses the requested −0.097 rear foot shift. The left knee center measures 83.385 mm on Pickup frame 17. The shared Use track is unchanged. Blender actions 51 and 52 are in `actions/Actions20_*.blend`. Set the end frame to 41 to play all of Use in Blender. The game samples every fourth frame at 44 fps, giving nine and eleven poses at 11 per second. Pickup commits on the fifth pose and Use on the sixth. The T-51b takes joint deltas from its own standing pose and uses a deeper fold and a two-link leg solve. Render-time grounding offsets are recorded in meters in `proof/ground-*.json`. No full-body stretch is applied.

## Offline verification

The standalone HTML passed 66 checks in headless Chromium with networking disabled on this VPS. The browser reported no script errors or external requests. The run used 1280 × 864 and 1440 × 960 viewports. See `proof/results.json` and `proof/qa.log`.

- The builder changed 15 sheets and added six. All 26 remaining entries in the original frame bank match Build 19 byte for byte.
- In the game, all 720 interaction cells and 3,276 earlier pose calls drew successfully. The three revised inventory dolls matched their live game sheets. The tests covered all 36 outfit transitions, 72 muzzle placements, 36 kick contacts and six Vault punch contacts. The maximum muzzle distance to an opaque pixel over 126 revised firing keys was 0.8 source pixels.
- The HUD passed 300 hover and AP checks across 14 unarmed techniques, both hands and all six outfits. The tests included aimed mode, keyboard and right-click cycling, pistol removal, hand switching and reopening the pack. The 25 AC steps in each direction took 435 ms down and 424 ms up.
- The game recorded 22 action sequences. Live clicks checked pickup and wheel use in all six outfits, all six pickup headings, all three character sizes, holster and redraw, repeat clicks, route changes, combat rejection, retry and restart. Manual priming applied the 10 HP cost once at frame 21. The console test started with the radscorpion cleared. The priming test granted the keeper key before clicking the control.
- Existing tests also exercised the civilian, inventory, combat, skills, interface controls and audio mappings. They did not audition imported audio libraries or test other browsers.

Open `proof/yard-views.png` for all six headings. The label margin was increased after the full test and the in-game view and doll checks reran on the same HTML. `proof/pickup-in-game.png` and `proof/use-in-game.png` show live play with the HUD. `proof/pickup-*.png`, `proof/wheel-*.png` and `proof/terminal-use.png` include world captures on the exact contact keys. `proof/punch-panel.png`, `proof/kick-panel.png` and `proof/empty-after-pistol.png` show the actual action panel.

## Visual review and limits

I inspected the game views against the supplied direction and motion references. Leather retains the exposed arms and shoulder caps. Combat reads wider through the chest, with distinct forearm guards and a backpack. Metal keeps the bright shoulder spikes and separated gauntlets. The three silhouettes remain close to the Vault body in height, with the silver T-51b visibly larger. In the deepest power-armor crouch the near gauntlet can obscure the syringe. Its removal and the inventory count use the same contact event. The reference check is visual. The tests check projected edges, timing and contact, and do not certify collision-free armor surfaces in every interpolated Blender frame.

## Rebuild on this VPS

Run the following commands in `/home/User/lastdraw-20`.

- `./rebuild.sh --verify` embeds the retained sheets, runs the offline Chromium tests and refreshes checksums. `./rebuild.sh` only rebuilds and checks consistency with the retained test digest.
- `sha256sum -c SHA256SUMS` verifies the retained deliverables.
- `./bake20.sh` is the optional, slower source route. It recreates the NumPy tracks, six Blender action files, renders, compressed atlases, HTML and tests. This replaces generated Build 20 files. It uses the local Blender 4.4.3 and Python environment in Build 15, SciPy path and unchanged rigs from Build 16, authored pistol motion and prop from Build 17, fire keys from Build 18 and release HTML and Chromium helpers from Build 19. No earlier files are written. A fresh render can differ at the pixel or file-hash level.

The packed art in `art/` is sufficient for the short rebuild. The player needs only the HTML file.
