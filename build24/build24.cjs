'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
process.chdir(__dirname);
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const read=f=>fs.readFileSync(f);
let html=read('../Last_Draw_23.html').toString();
assert.equal(sha(html),'198fe2848999d9055277ced34405ece49b0b0292f5303397f8440d464d8da1ff');
function change(src,dest,count=1){
 const parts=html.split(src);
 assert.equal(parts.length-1,count,src);
 html=parts.join(dest);
}
const assets={
  "10mm_JHP.webp": "b95870a73ada3e1f0e93007e1112c67ba8097915982250e3e0b7ccdf57039b19",
  "10mm_AP.webp": "4b8016a5711dbacafd003f20260ab08fe5c1fd3e2bc8829d6156d6ca7d1a5894",
  "NCR_Currency.webp": "6facc431cdfb3b70e4810fe868db9e6831dc64833ec2ce6e5b0ad588c9772d3f"
};
const images=Object.entries(assets).map(([name,digest])=>{
 const bytes=read('art/'+name);assert.equal(sha(bytes),digest);
 return '--item-'+name.slice(0,-5)+':url("data:image/webp;base64,'+bytes.toString('base64')+'");';
});
change('</head>','<style>\n:root{\n'+images.join('\n')+'\n}\n'+read('items.css')+'\n</style>\n</head>');
for(const [id,cls] of [['ammo','ammo18'],['ammoAP','ammo18 ammoAP21']]){
 change('if(id===\''+id+'\')return \'<span class="lootArt '+cls+'" aria-hidden="true">'+'<i></i>'.repeat(5)+'</span>\';',
 'if(id===\''+id+'\')return \'<span class="lootArt cartridge24 '+(id==='ammo'?'jhp24':'ap24')+'" aria-hidden="true"></span>\';');
}
html=html.replace(/^\.lootArt\.(ammo18|ammoAP21)[^\n<]*/gm,'').replace(/^\.loot22 \.well \.(ammoAP21|money22)[^\n<]*/gm,'');
change('Bottle caps','NCR dollars',2);
change('Currency for trading at the station.','Gold coins issued by the New California Republic. Each coin is worth one NCR dollar.');
const coin='<span class="money24" aria-hidden="true"></span>';
change('<span class="lootArt money22"></span>','<span class="lootArt money24" aria-hidden="true"></span>');
change('<h3>Courier</h3>','<h3>Courier<span class="wallet24">'+coin+'NCR $\'+(state.caps??0)+\'</span></h3>');
change('${state.caps ?? 150} CAPS',coin+' NCR $${state.caps ?? 150}');
change('Your Caps: ${state.caps ?? 0}',coin+' NCR $${state.caps ?? 0}');
change('${merch.name} Caps: ${merch.caps}','${merch.name} '+coin+' NCR $${merch.caps}');
change('Caps ×',coin+'NCR $',2);
change('}c</span></button>', '}</span></button>',2);
change('class="price21">','class="price21">$',2);
for(const k of ['pVal','mVal'])change('(${'+k+'} caps)','(NCR $${'+k+'})');
change('Balance w/ Caps','Balance with NCR $');
change(' more caps value.',' more NCR dollars.');
html=html.replace(/(<title>[^<]*?)(?: · Build \d+)?<\/title>/,'$1 · Build 24</title>');
for(const m of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi))new Function(m[1]);
assert(!html.includes('money22')&&!html.includes('ammo18"'));
const file='Last_Draw_24.html';
fs.writeFileSync('../'+file,html);
fs.writeFileSync('../'+file+'.sha256',sha(html)+'  '+file+'\n');
console.log(file,Buffer.byteLength(html),sha(html));
