'use strict';
// All changes apply to a private in-memory copy of the existing bundle.
// Keep v9 source, assets, game IDs, campaign checkpoint and both release builds intact.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {bundle}=require('../../tools/build.cjs');
const names=[
 ['Talk to Mara Voss','Talk to Mrs. Mendia',1],
 ["'Mara Voss'","'Mrs. Mendia'",1],
 ['<canvas id="speaker"','<canvas role="img" aria-label="Mrs. Mendia, station keeper" id="speaker"',1],
 ['Voss folds','Mrs. Mendia folds',1],['so Voss can hear it','so Mrs. Mendia can hear it',1],
 ['Somebody had mended that boot with blue thread. My girl does that so she can tell her work from her father’s.','Blue thread on the boot. That’s my girl’s work. At the Mendia shop her father always used black.',1],
 ['Kit Vale','Carbons',3],['You get Kit to admit a route worker can post a wage bond.','Carbons admits you can post a wage bond.',1],
 ['Kit punches','Carbons punches',1],['Kit gives','Carbons gives',1],['Kit peels','Carbons peels',1],
 ['Ride with the clinic driver to the boot shop.','Ride with the driver to the Mendia boot shop.',1],
 ['The Mutual holds a month’s wages for seven days. Find his name in time or lose the bond.','The drivers call him Carbons. Every slip comes in duplicate.</p><p class="note">One month’s wages. Seven days to find a name or lose the bond.',1]
];
function replace(src,from,to,count=1){
  assert.equal(src.split(from).length-1,count,'v9 fragment changed: '+from);
  return src.replaceAll(from,()=>to);
}
function story(src){
  for(const args of names)src=replace(src,...args);
  assert(!/\b(?:Kit Vale|Mara Voss|Voss|Kit|Mara)\b/.test(src));
  return src;
}
const {source,compile,writeHtml}=require('./embed.cjs');
function integrate(src){
 const insert=(a,b,n=1)=>{src=replace(src,a,b,n)};
 insert('Last Draw — Pump Station 07</title>','Last Draw — Pump Station 07 · Rig 02</title>');
 insert('</head>','<!--RIG02_DATA-->\n<script>'+source('adapter.js')+'</script>\n</head>');
 insert("['Resume.',hide,'gold'],['Character sheet.'","['Resume.',hide,'gold'],['Field appearance.',PumpRig.menuLooks],['Character sheet.'");
 insert("if(k==='g')toggleGrid();","if(/^[123]$/.test(k)){PumpRig.choose(Number(k)-1);return}\n if(k==='g')toggleGrid();");
 insert('const index=n?0:poseFor(p,c);','const index=n?0:poseFor(p,c);\n  if(!n&&PumpRig.paint(ctx,p,h,index,row))return;');
 insert('if(!player.moving&&!state.combat.action&&ms-previous<38)','if(!player.moving&&!state.combat.action&&!PumpRig.active()&&ms-previous<38)');
 insert('advance(dt);battleTick(dt);','PumpRig.before(dt);advance(dt);battleTick(dt);PumpRig.after();');
 insert('const dest=route[0],dx=dest.x-player.x,dy=dest.y-player.y;','const dest=route[0],dx=dest.x-player.x,dy=dest.y-player.y;PumpRig.enter(dest);');
 insert('player.cell=route.shift();player.x=dest.x;player.y=dest.y;','player.cell=route.shift();player.x=dest.x;player.y=dest.y;PumpRig.land(budget);');
 insert("audio.play('select');player.moving=true;","audio.play('select');player.moving=true;PumpRig.warm();");
 insert("route=path;player.moving=true;player.phase=0;","route=path;player.moving=true;player.phase=0;PumpRig.warm();");
 insert('armorSize=n;','armorSize=n;PumpRig.warm();');
 // Move the existing separation into the approaching creature's screen
 // trajectory. Use that same projection for the button, damage and fallback.
 insert('p.x-(inDuel?facing()*duelOffset():0)','p.x+(inDuel?PumpRig.heroShift():0)');
 insert("el.style.left=(f.x+facing()*duelOffset())","el.style.left=(f.x+PumpRig.enemyShift())");
 insert('x=f.x-dir*duelOffset(),y=f.y','x=f.x+PumpRig.enemyShift(),y=f.y');
 insert('who.x+(who===player?-1:1)*facing()*duelOffset()','who.x+(who===player?PumpRig.heroShift():PumpRig.enemyShift())');
 insert('player.x+dir*(h*foot[2]-duelOffset())','player.x+PumpRig.heroShift()+dir*h*foot[2]');
 insert('target.x+dir*(mine?duelOffset()-h*.04:h*.16-duelOffset())','target.x+(mine?PumpRig.enemyShift()-dir*h*.04:PumpRig.heroShift()+dir*h*.16)');
 insert('previous=performance.now()-42;','await PumpRig.prime();previous=performance.now()-42;');
 return src;
}
function build(dir,baseline=false){
 const src=story(bundle()),file=path.join(dir,'playable.html');
 if(baseline){fs.writeFileSync(file,src);return}
 writeHtml(file,require('./sound.cjs')(integrate(src)),compile(dir));
}
if(require.main===module)build(process.argv[2],process.argv.includes('--story-only'));
module.exports={story,replace,names,build,integrate};
