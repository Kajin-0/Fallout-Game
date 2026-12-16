# Fallout 2 combat reference

Page numbers refer to the printed English manual. Community Edition (CE) and the Unofficial Patch are later projects. Their behavior cannot establish every detail of the 1998 executable.

## Cursor and active hand

| Control | Evidence |
| --- | --- |
| Movement | The hex follows the pointer to a destination. Pausing there in combat shows the movement cost in its center. A red X means the route is unavailable or too expensive. The sources give no evidence for a second, permanent hex under the player. [Manual pp. 34, 122](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/38410/manuals/Fallout2_manual_EN.pdf?t=1572025546#page=35) · [CE placement](https://github.com/alexbatalov/fallout2-ce/blob/e97087b9582f37075db347a89898887320753f8b/src/game_mouse.cc#L2196-L2239) · [cost](https://github.com/alexbatalov/fallout2-ce/blob/e97087b9582f37075db347a89898887320753f8b/src/game_mouse.cc#L805-L834) |
| Attack | Right-click in the world cycles movement, command and, during combat, targeting. Left-click the active attack to select the crosshair directly. CE uses one attack crosshair for ordinary and aimed modes. [Manual p. 120](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/38410/manuals/Fallout2_manual_EN.pdf?t=1572025546#page=121) · [CE cycle](https://github.com/alexbatalov/fallout2-ce/blob/e97087b9582f37075db347a89898887320753f8b/src/game_mouse.cc#L1422-L1440) · [active button](https://github.com/alexbatalov/fallout2-ce/blob/e97087b9582f37075db347a89898887320753f8b/src/interface.cc#L1297-L1306) |
| Color | The manual confirms red for aimed targeting. A [player account](https://steamcommunity.com/app/38410/discussions/0/490121928352906134/) also describes the ordinary red crosshair and red movement hex. Exact original shades remain unverified. Target outlines are separate and configurable. Red can include neutrals, green marks allies and yellow indicates an obscured creature. [Manual pp. 79, 121, 130](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/38410/manuals/Fallout2_manual_EN.pdf?t=1572025546#page=131) |
| Chance | CE shows the uncalled percentage beside the crosshair before body selection, or X if the attack is unavailable. An out-of-range click reports the problem. Ordinary unarmed reach is one hex. [Cursor](https://github.com/alexbatalov/fallout2-ce/blob/e97087b9582f37075db347a89898887320753f8b/src/game_mouse.cc#L733-L796) · [validation](https://github.com/alexbatalov/fallout2-ce/blob/e97087b9582f37075db347a89898887320753f8b/src/combat.cc#L5669-L5762) · [reach](https://github.com/alexbatalov/fallout2-ce/blob/e97087b9582f37075db347a89898887320753f8b/src/item.cc#L1633-L1638) |
| Empty hand | ITEM1 gives punch, ITEM2 kick. CE leaves the item image area blank. The action name stays upper right, the AP cost lower left and the aimed indicator lower right when selected. [Manual pp. 41–42, 49](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/38410/manuals/Fallout2_manual_EN.pdf?t=1572025546#page=50) · [CE slots](https://github.com/alexbatalov/fallout2-ce/blob/e97087b9582f37075db347a89898887320753f8b/src/interface.cc#L1083-L1140) · [button drawing](https://github.com/alexbatalov/fallout2-ce/blob/e97087b9582f37075db347a89898887320753f8b/src/interface.cc#L1592-L1783) |

## Combat transitions

The player can initiate with **A** or the active attack. A hostile can initiate first. The manual gives the initiator an opening turn followed by Sequence order. The combat panel opens with green lights for the player and red for others. **End Turn** passes control and unused AP temporarily improve armor class. [Manual pp. 43, 119–120](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/38410/manuals/Fallout2_manual_EN.pdf?t=1572025546#page=120)

Combat ends automatically when opposition is gone. **End Combat** can fail while enemies want to fight. The [manual, p. 134](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/38410/manuals/Fallout2_manual_EN.pdf?t=1572025546#page=135) says rejection costs the remaining turn. [CE’s refusal path](https://github.com/alexbatalov/fallout2-ce/blob/e97087b9582f37075db347a89898887320753f8b/src/combat.cc#L3075-L3118) displays a message and [continues accepting input](https://github.com/alexbatalov/fallout2-ce/blob/e97087b9582f37075db347a89898887320753f8b/src/combat.cc#L3134-L3184) with AP intact. The original executable’s behavior remains unverified here.

## Radscorpion distance

The [temple tutorial, p. 139](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/38410/manuals/Fallout2_manual_EN.pdf?t=1572025546#page=140) describes a scorpion noticing the player, initiating combat and approaching. It gives no fixed distance. The patched [lesser scorpion](https://github.com/BGforgeNet/Fallout2_Unofficial_Patch/blob/d0ddf453526b6ab4a5990e504acfb102e67f3977/scripts_src/generic/zclscorp.ssl#L58-L74) and [Klamath scorpion](https://github.com/BGforgeNet/Fallout2_Unofficial_Patch/blob/d0ddf453526b6ab4a5990e504acfb102e67f3977/scripts_src/klamath/kcscorp.ssl#L61-L75) scripts both initiate on [sight](https://github.com/BGforgeNet/Fallout2_Unofficial_Patch/blob/d0ddf453526b6ab4a5990e504acfb102e67f3977/scripts_src/headers/command.h#L517).

The [prototype table](https://fallout.fandom.com/wiki/Resources:Fallout_2_critter_statistics) lists Perception 2 for records 00000005 and 00000006. Applying CE’s [facing](https://github.com/alexbatalov/fallout2-ce/blob/e97087b9582f37075db347a89898887320753f8b/src/actions.cc#L1523-L1533), [perception](https://github.com/alexbatalov/fallout2-ce/blob/e97087b9582f37075db347a89898887320753f8b/src/combat_ai.cc#L3499-L3553) and [visibility](https://github.com/alexbatalov/fallout2-ce/blob/e97087b9582f37075db347a89898887320753f8b/src/interpreter_extra.cc#L1781-L1808) checks gives these conditional limits for a clear path on the same elevation without stealth modifiers.

| Direction relative to creature | Exploration | Combat |
| --- | ---: | ---: |
| Forward or either adjacent facing | 10 hexes | 10 hexes |
| Remaining three facings | 2 hexes | 4 hexes |

[Effective distance](https://github.com/alexbatalov/fallout2-ce/blob/e97087b9582f37075db347a89898887320753f8b/src/object.cc#L2604-L2625) subtracts one hex per multihex actor. The [scorpion AI setting of 15](https://github.com/BGforgeNet/Fallout2_Unofficial_Patch/blob/d0ddf453526b6ab4a5990e504acfb102e67f3977/data/data/ai.txt#L7256-L7285) participates in a [conditional disengagement check](https://github.com/alexbatalov/fallout2-ce/blob/e97087b9582f37075db347a89898887320753f8b/src/combat_ai.cc#L3098-L3112). Neither it nor the table establishes a universal encounter radius.

## Pump Station 07 settings

This one-foe yard uses a five-step shortest path for detection. Both starts are six walkable steps away, leaving time to inspect the character. The courier gets the first turn. Detection interrupts a queued interaction, and moving farther away leaves the scorpion hostile. A refused attempt to end combat keeps the player's AP. Victory closes combat automatically. Right-click on open ground switches between the red crosshair and movement preview. The game keeps its single-click approach and attack shortcut.

The deterministic encounter checks use 200 seeds per technique for each entry method. All 1,200 fights reached a terminal outcome. Run from the repository root with Node.js.

```sh
node tools/simulate.cjs 200 1
node tools/simulate.cjs 200 1 approach
```

| Entry | Strong Punch wins | Jab wins | Strong Kick wins |
| --- | ---: | ---: | ---: |
| Manual | 199 | 197 | 195 |
| Detected on approach | 199 | 200 | 195 |

These runs cover automated play with a level 5 preset. The high win rate makes this encounter a tutorial.
