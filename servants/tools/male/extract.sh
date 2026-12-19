#!/bin/bash
set -eu
extract(){
 for k in "$@";do
 f=$A/lastdraw-20/actions/Actions20_$k.blend
 if [[ $k == Peasant ]];then f=$A/lastdraw-19/rigs/Rig19_Peasant.blend;fi
 "$BL" -b --disable-autoexec -t 2 "$f" --python-exit-code 1 -P tools/male/extract.py -- "$k" >"$O/export-$k.log" 2>&1 || { tail -14 "$O/export-$k.log"; return 1; }
 done
}
extract Vault Jacket & one=$!
extract T51b Combat & two=$!
extract Metal Leather & three=$!
extract Peasant
wait "$one";wait "$two";wait "$three"
