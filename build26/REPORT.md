# Last Draw · Build 26

Built on Gemini's Build 25 (3244fef). The standalone release retains the ZIP importer and the original audio mappings. Load the four supplied archives under Esc → Sound effects. The archives and private bake stay outside Git.

- Search the supply drums to use the existing 11-frame two-handed interaction. The reach meets the lid with foreground occlusion, then withdraws before the loot window opens.
- The dead radscorpion keeps its final facing and map location, including after save and load. Older saves infer the facing once.
- NCR coins appear in the pack list. The normal stats header shows the character name. Loot, barter, balances and save fields carry over.
- Take All commits once and shows incoming stacks six at a time. The last group stays visible for about half a second after arrival. Reduced motion skips the slide.
- Hover near a map edge, press arrows, scroll the wheel or drag the map. Home centers on the courier within the map bounds. These controls spend no AP.
- Pistol shots now use separate timed poses for lift, contact, recoil and return. The low shot fires at 290 ms and lasts 875 ms. The high shot fires at 355 ms and lasts 1010 ms. These are tuned timings for our rig. The shot, ammo debit and flash share one action event at frames 330 and 328 respectively.

## Tests

With Node, Playwright and CHROME_BIN set for a local Chromium executable, run from this folder.

    node build26.cjs
    node qa26.cjs
    node alignment.cjs
    bash regression.sh

The regression script reuses the Build 25 sound and Build 22 gameplay tests, allowing time for Take All to finish. The real ZIP check runs when the original archives are present. The alignment sheet shows Vault, jacket, leather, combat, metal and power armor at the same contact pose.

[Drums](proof/drums.png) · [All outfits](proof/alignment.png) · [Take All](proof/received.png) · [Inventory](proof/inventory.png)
