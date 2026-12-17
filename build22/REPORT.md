# Last Draw · Build 22

[Download the offline game](https://github.com/Kajin-0/Fallout-Game/raw/main/Last_Draw_22.html) and open the saved file in a desktop browser. This build uses the Build 21 save layout. A browser can isolate local saves by HTML path.

## Try it in the yard

* Press **F** or choose Fullscreen from the Escape menu. Drag the ground to pan when the yard extends beyond the view. **Home** recenters on the courier. The background fills the field at a uniform scale. Wide screens expose metal side panels around the bottom controls.
* Choose the second empty hand (**B** swaps hands) and attack the radscorpion. The Vault 13 roundhouse now drives every suit. After combat ends, select the remains. The supply drums in the southeast use the same screen.
* Your items appear on the left, the source on the right. Drag between columns or click an item to move it. Right-click for its description. Use the wheel, arrows or Page Up/Down on each column. Set a stack quantity or choose All, then Done. Escape cancels the quantity or closes the panel. Take All collects the remaining contents of containers and corpses.
* Select **Steal** in Skilldex, press **3**, or hold left-click on a yard NPC and select Steal. Move items either way. The striped cover replaces Take All. Equipped items and the station key and tag stay protected. Merchants share funds and stock with the barter screen.
* The demo uses its own Steal roll. Sneaking adds 15 percentage points. Each earlier attempt in the session costs 5 points. Item weight costs 2 points/lb up to 25, stack size costs 3 × ceil(log2(quantity)) up to 30. Success is bounded to 5–95%. Failure closes the window, breaks Sneak and leaves the attempted transfer untouched. No new NPC combat or reputation system is included.

[Fallout 2 manual](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/38410/manuals/Fallout2_manual_EN.pdf) covers Steal and planting in the skill section, and looting on printed page 135. The supplied HUD capture provides the metal surround. Portraits, quantities and inventory contents are drawn from the current game.

## Motion and display

The Build 21 Vault clip stays byte-identical. The four light suits and T-51b replace their older kick banks with 480 Blender renders using the Vault motion. Each sheet has six rows and 16 columns of 384 × 320 frames. Contact is on frame seven, 406.25 ms into the one-second cycle. The scorpion stays grounded. A high kick can visibly clear the creature's back. Damage uses the combat roll, without a pixel collision requirement.

[All six outfits](proof/kicks.png) · [Supply drums](proof/supply.png) · [Corpse](proof/corpse.png) · [Steal](proof/steal.png) · [Ultrawide](proof/wide.png)

## Rebuild and verify

From the repository root with Node.js 22, run `node build22/build.cjs` and `sha256sum -c Last_Draw_22.html.sha256`. The builder verifies the exact Build 21 input before applying changes. The checked-in art is sufficient. The optional Blender render and sharp packing scripts refer to the original local production directories, including the source rigs and solved motion.

For the offline tests, install Playwright with Chromium and run `node build22/qa.cjs` and `node build22/regression.cjs`. Set CHROME_BIN for an existing Chromium installation. The first suite exercises transfers, NPCs, fullscreen, combat and 576 pose selections. Layout checks cover 1024×768, 1280×720, 1440×900, 1920×1080, 2560×1080 and 3840×1080. The second suite adapts the Build 21 checks, replacing the old airborne-contact assumptions with the new kick checks in qa.cjs.
