# Junkie NPC · J08 recovery checkpoint

Private Blender source archived with symmetric GnuPG AES256 encryption. Keep the key outside Git. The NPC is staged for future use. No encounter, map, runtime animation or story change is included.

From this directory on Linux with GnuPG, GNU coreutils and tar, restore into a new private folder outside the checkout. Use the separately saved J08-Recovery.txt or the protected VPS copy named J08-Recovery.key.

```bash
bash restore.sh /absolute/path/J08-Recovery.txt "$HOME/junkie-restored"
cd "$HOME/junkie-restored/J08"
blender -b --factory-startup -Y -t 4 master.blend --python-exit-code 1 -P scripts/portable.py
```

Use Blender 4.3.2. Keep the four 4096 maps next to the J08 master under maps/. J07-R02 is the approved retopo fallback. J06-RIG-R02 is the approved high-poly source. J07 is included for earlier topology recovery. The archive includes working masters and supporting scripts and checks. Historical references, previews and intermediate build dependencies are omitted. SHA256SUMS is the recovery inventory.

The 48-bone rig has 22 poses, two archival variants and seven inferred test sequences. See pose-index.csv and sequence.json. Test timing is provisional. Review foot contact, punch sleeve stretch and atlas padding beyond mip 3 before deployment. J08 awaits art review. Preserve the six-direction silhouette and use the actor's own poses.
