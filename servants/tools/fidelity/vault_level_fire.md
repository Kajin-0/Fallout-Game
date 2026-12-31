# Vault male, rifle firing study P05.9

Private review only. The input is the P05.8 review at 6a81be7. This module has no runtime selector. Use the same R16 body and rigid R03 hybrid on both sides. HS01 is out of scope.

The six facings of the supplied Vault male sheet 142, blocks 81, 83 and 84, show a low flank hold, a smaller shoulder outline and a supported recoil. Compare the original shot at fixed ground and scale before inspecting the zoom. Standard is the only matched native strip. The high route uses it as a phase reference. The level world bore at aim and discharge is the requested direction, independent of the projected stroke. Keep the game shot clocks, ranges and item behavior.

Use the private R16 pipeline to restore the four unmodified P05.8 tracks and bake them with LoweredVaultFire. Apply vault_level_fire.setpose once per original pair to make separate review tracks. Use LevelVaultFire to bake the revised tracks. Reuse the original light indices and reproject the moved gun sockets. Never apply setpose to the saved result. Keep both sets of controls and pages outside Git.

Check the actor and light cells with check_vault_level_fire.py. Measure both elbows in the chest frame, local wrist and hand contact, sleeve strain, head aim and the world bore. Inspect the early regrip, the impact of the fixed collar on the sleeve and both joins at normal playback. The fold and cap finishes only use rest coordinates and the pose. No detection or response to contact runs in this bake.

## Checks at the review handoff

The six-view plate check recovers the world bore from the exported butt and muzzle positions, including the oblique faces. It rejects both a single displaced view and the previous upward axis on a revised shot. Compare only the four review bakes. The clip order, planted contacts and original light keys must agree. The check also requires clean pixel changes, unchanged carry endpoints and a distinct standing-target height.

The level hold reduces lateral flare on both sides. The right upper arm still angles out for stock clearance. The fixed rear collar edge, low projected SW muzzle and early change from carry require visual judgment. Interpolated wrist tests during the carry change still cross the stock. The runtime holds discrete keys. Only private offline plates and clock replays were checked.
