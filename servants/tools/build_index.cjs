'use strict';
// Generates servants/index.html cleanly from engine/shell.fragment.html so
// the modular game loads offline via file:// OR http:// with zero bundler.
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
require('./item_art.cjs').check({stage:true, world:process.env.GATE_CLUB_WORLD});
const shell = fs.readFileSync(path.join(root, 'engine/shell.fragment.html'), 'utf8');

const indexHtml = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Servants of the Gate — Act I: Vault City (2274)</title>
<link rel="stylesheet" href="engine/hud.css">
</head>
<body>
${shell}
<script src="engine/frames.js"></script>
<script src="engine/music.js"></script>
<script src="engine/modules.js"></script>
<script src="engine/male.js"></script>
<script src="engine/identity-data.js"></script>
<script src="engine/identity.js"></script>
<script src="engine/world_scroll.js"></script>
<script src="data/items.js"></script>
<script src="data/zones.js"></script>
<script src="data/npcs.js"></script>
<script src="data/life.js"></script>
<script src="data/awning.js"></script>
<script src="data/baths.js"></script>
<script src="data/signals.js"></script>
<script src="data/works.js"></script>
<script src="data/custody.js"></script>
<script src="data/probate.js"></script>
<script src="data/beacon.js"></script>
<script src="data/tally.js"></script>
<script src="data/laundry.js"></script>
<script src="data/squares.js"></script>
<script src="data/handling.js"></script>
<script src="data/counterweight.js"></script>
<script src="data/fieldwork.js"></script>
<script src="data/tab.js"></script>
<script src="data/sounding.js"></script>
<script src="data/service.js"></script>
<script src="data/fence.js"></script>
<script src="data/claims.js"></script>
<script src="data/neighbors.js"></script>
<script src="data/crossroads.js"></script>
<script src="data/parley.js"></script>
<script src="data/habits.js"></script>
<script src="data/travellers.js"></script>
<script src="data/details.js"></script>
<script src="data/sights.js"></script>
<script src="data/leads.js"></script>
<script src="data/visits.js"></script>
<script src="data/asides.js"></script>
<script src="data/vacancy.js"></script>
<script src="data/kinship.js"></script>
<script src="data/accounts.js"></script>
<script src="data/marks.js"></script>
<script src="data/handovers.js"></script>
<script src="data/lessons.js"></script>
<script src="data/rounds.js"></script>
<script src="data/hearsay.js"></script>
<script src="data/salvage.js"></script>
<script src="data/clothing.js"></script>
<script src="data/afterwork.js"></script>
<script src="data/dialogs.js"></script>
<script src="engine/core.js"></script>
</body>
</html>
`;

fs.writeFileSync(path.join(root, 'index.html'), indexHtml);
console.log('Wrote servants/index.html (' + Buffer.byteLength(indexHtml) + ' bytes)');
