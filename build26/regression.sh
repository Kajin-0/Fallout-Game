#!/bin/bash
set -eu
cd "$(dirname "$0")"
mkdir -p tmp
sed -e "s|Last_Draw_25.html|../Last_Draw_26.html|g;s|../Fallout-Game/Last_Draw_24.html|../Last_Draw_25.html|;s|../lastdraw-19/src/browser.cjs|../build22/browser.cjs|;s|'proof'|'tmp/audio'|" ../build25/qa25.cjs >tmp-audio.cjs
sed -e "s|Last_Draw_22.html|Last_Draw_26.html|g;s|./browser.cjs|../build22/browser.cjs|;s|'proof'|'tmp/game'|g;s|proof/kicks|tmp/game/kicks|;s|await click('.take')|await click('.take');await wait(()=>!modal.open)|" ../build22/qa.cjs >tmp-game.cjs
node tmp-audio.cjs
node tmp-game.cjs
