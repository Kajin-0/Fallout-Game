#!/bin/bash
set -eu
cd "$(dirname "$0")"
mkdir -p tmp
sed -e "s|'Last_Draw_23.html'|'../Last_Draw_24.html'|g;s|'../Fallout-Game/Last_Draw_22.html'|'../Last_Draw_23.html'|g;s|../lastdraw-19/src/browser.cjs|../build22/browser.cjs|;s|'proof'|'tmp/audio'|" ../build23/qa23.cjs >tmp-audio.cjs
sed -e "s|Last_Draw_22.html|Last_Draw_24.html|g;s|./browser.cjs|../build22/browser.cjs|;s|'proof'|'tmp/game'|g;s|proof/kicks|tmp/game/kicks|" ../build22/qa.cjs >tmp-game.cjs
node tmp-audio.cjs
QUICK=1 node tmp-game.cjs
node qa24.cjs
