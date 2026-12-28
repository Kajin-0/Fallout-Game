# Cumulative M01 update

The private VC01 build uses the two preserved releases as provenance for
private index data and the packed core. It checks their adjacent SHA256SUMS
files, reads the approved engine module from Git and requires the exact
final Annex inventory. Only the release builder needs these source inputs.
Keep inputs, inventories, scratch trees and output outside the checkout.

Run from this directory on Linux with Git history, Python 3.10 or later,
the verified base and a new output directory. The QA command needs pwsh,
a non-root account and a new scratch path on the base filesystem. Unchanged
assets are hard-linked. Keep the game and base closed during staging.

```sh
python3 complete.py "$M01" "$P02A_ZIP" "$P02B_ZIP" "$OUTPUT"
python3 test_complete.py "$M01" "$P02A_ZIP" "$P02B_ZIP" \
  "$OUTPUT/VC01-P02B-Complete.zip" "$SCRATCH"
"$SCRATCH/A M01/M01" --port 8175
```

The test extracts the delivery and runs the PowerShell commands from both
launchers. It covers the four input inventories, repeat use, rollback,
unknown files and a mid-write failure. The Linux verifier reads the same
inventory. Test native Windows separately. Follow the [survey checks](../../mapper/survey/README.md)
with a real Annex save before delivery.

Keep the cumulative folder and its validated Backup with the game.
Rollback restores replaced files and removes only listed additions that
still match the release. Earlier patch backups are independent. If automatic
recovery cannot verify the installation, stop and preserve the error, Backup
and Rollback.txt. Never bypass a hash mismatch.
