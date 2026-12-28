const fs=require('node:fs');
const url=(p,mime)=>'data:'+mime+';base64,'+fs.readFileSync(p).toString('base64');
require('./assets.cjs').assets().then(({reg,paths})=>{
 const template=fs.readFileSync('viewer.src','utf8')
  .replace('/* STAGE */',()=>fs.readFileSync('stage.js','utf8'))
  .replace('REG_DATA',()=>JSON.stringify(reg))
  .replace('F_PANEL',()=>url('fonts/panel.ttf','font/ttf'))
  .replace('F_MONO',()=>url('fonts/crt.ttf','font/ttf'));
 for(const k in paths)paths[k]=url(paths[k],paths[k].endsWith('.png')?'image/png':'image/webp');
 const licenses=['Barlow','DM-Mono'].map(x=>fs.readFileSync('fonts/LICENSE-'+x+'.txt','utf8'));
 fs.writeFileSync('T51b_Compare.html',template.replace('PATH_DATA',()=>JSON.stringify(paths)).replace('</head>',()=>'<script type="text/plain" id="licenses">'+licenses.join('\n')+'</script></head>'));
});
