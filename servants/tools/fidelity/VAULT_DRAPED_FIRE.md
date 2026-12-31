# Vault male rifle shot • W01-P05.10

Review only. The input is the level R16 review at 9700e5b. The reference is the supplied Vault male, sheet 142, aim 81, single 83 and burst 84. The original has a higher apparent muzzle in SW while E was already close. Lifting the entire hold to match SW would overshoot E. The left shoulder also formed a point where cloth follows the rigid neck. Keep the low shoulders, backward lean, discharge cadence and level world pitch at final aim and discharge.

## Reproduce in private staging

1. Use the existing registered Vault R16 master with its original weights and the approved rigid R03 shared rifle. Load the P05.9 matrices and metadata for huntingRifle Raise, RaiseHigh, Fire and FireHigh. Preserve the original carry.
2. Instantiate vault_draped_fire.DrapedVaultFire and apply setpose once to each input pair. Use this baker for the returned poses. The little garment offsets use rest coordinates, the chest frame and the firing blend. They do not depend on a camera or collision test. The head partition stays rigid. Bake the normal light layers at keys 00, 02 and 04. The single and laser clocks skip the extra pulse pairs.
3. Run `python check_vault_draped_fire.py BASELINE CANDIDATE` on the paired private atlas directories. This compares decoded images and reconstructs the bore and muzzle motion from all six views. Check actual pinned sprites, hands, upper sleeves and the rear collar in motion as well.

The revised visual bore turns four degrees right for standard and five for high, level at discharge. No targeting code changes. The residual SW error, extra reach in depth, rear collar lip and contact during the initial carry change require manual review. The final recovery key keeps the support clavicle close to its preceding rotation to prevent a brief inside-sleeve crossing. No production selection, installation or merge is authorized by this review.
