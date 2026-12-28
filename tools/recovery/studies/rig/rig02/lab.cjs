'use strict';
const fs=require('node:fs'),path=require('node:path');
const {compile,writeHtml,source,read}=require('./embed.cjs');
const R=require('./runtime.js');
const b64=p=>fs.readFileSync(p).toString('base64');
function recipe(row){
 const [kind,a,b,side,suit,h]=row.id.split('/');
 return {kind,a:R.dirs.indexOf(a),b:R.dirs.indexOf(b),side:side==='R'?1:0,suit,h:Number(h),...row};
}
function build(folder,work){
 const root=path.resolve(__dirname,'../../dist'),legacy=path.join(work,'legacy');
 const casesFile=path.join(folder,'checks/matrix.json');
 const defaults={id:'turn/NE/E/R/armor/214/120',px:0,at:[0,0]};
 const data=fs.existsSync(casesFile)?read(casesFile):null;
 const focus={
  flat:recipe(data?.boundaries?.[148].turn.flat.max||defaults),
  global:recipe(data?.boundaries?.all.flat.max||defaults),
  toe:recipe(data?.boundaries?.all.toe.max||defaults),
  start:recipe(data?.additional?.[148].start.localJitter.max||defaults)
 };
 const plateFile=p=>b64(path.join(root,'art',p));
 const history={yard:plateFile('station.png'),marks:read(path.join(legacy,'points.json')),focus,images:{}};
 for(const look of ['v9','armor','blue'])for(const d of R.dirs){
   history.images[look+'/'+d]=b64(path.join(legacy,look+'-'+d+'.webp'));
 }
 const audio='window.LAST_DRAW_MUSIC="data:audio/mpeg;base64,'+b64(path.join(root,'audio/gold-slouch.mp3'))+'";\n'+require('./sound.cjs')(source('../../dist/sound.js'));
 let html=source('lab.html');
 for(const [slot,val] of Object.entries({MONO:plateFile('crt.ttf'),PANEL:plateFile('panel.ttf'),
   LEGACY:'const reference='+JSON.stringify(history)+';',HISTORY:source('../rig01/motion.js'),
   SOUND:audio,ROUTE:source('route.js'),LAB:source('lab.js')})){
   if(!html.includes('@'+slot+'@'))throw Error('Slot missing '+slot);
   html=html.replace('@'+slot+'@',()=>val.replace(/<\/script/gi,'<\\/script'));
 }
 // Keep every walk strip for the six-by-six turn selector. Only package
 // start poses actually available from this script's presets.
 const used=c=>c.mode!=='resume'&&(c.mode!=='start'||c.inc===c.out||c.inc===2&&c.out===0||c.inc===1&&c.out===3||
   Object.values(focus).some(r=>r.kind==='start'&&c.inc===r.a&&c.out===r.b));
 writeHtml(path.join(folder,'comparison.html'),html,compile(folder,true,used));
}
if(require.main===module)build(process.argv[2],process.argv[3]);
module.exports={build,recipe};
