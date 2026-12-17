'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
process.chdir(__dirname);
const read=f=>fs.readFileSync(f,'utf8'),json=f=>JSON.parse(read(f)),sha=v=>crypto.createHash('sha256').update(v).digest('hex');
const src=read('../lastdraw-18/Last_Draw_18.html');
assert.equal(sha(src),'2051814d377373bd8dca721f55e98cb906f2a57704eb208ab87e3ac9d965fe24');
const lines=src.split('\n');
function bank(prefix,edit){
 const i=lines.findIndex(v=>v.startsWith(prefix));assert(i>0);
 const b=JSON.parse(lines[i].slice(prefix.length,-1));edit(b);
 lines[i]=prefix+JSON.stringify(b)+';';
}
const embed=path=>'data:image/webp;base64,'+fs.readFileSync(path).toString('base64');
bank('<script>const lastDrawFrames=',bank=>{
 for(const kind of ['shift','punch','kick','react']){
  const name=kind+'-T51b.webp';
  bank[name]=embed('../lastdraw-16/'+(kind==='shift'?'proof/base-T51b.webp':'art/'+name));
 }
 for(const key of ['shift-Peasant','shift-Metal','kick-Metal','react-Metal','punch-Metal','gun-T51b','gun-Metal'])
  bank[key+'.webp']=embed('art/'+key+'.webp');
});
bank('    const sources = ',b=>{b['--power16']=embed('art/power-icon.webp');b['--metal19']=embed('art/metal-icon.webp')});
bank('const muzzle18=',b=>{for(const k of ['T51b','Metal'])b[k]=json('art/muzzle-'+k+'.json')});
bank('const kickContacts=',b=>{
 const bones=json('proof/Metal-rig.json')['31-19'].bones;
 const [x,y,z]=bones['foot.R'].map((v,i)=>(v+bones['toe.R'][i])/2);
 const f=170*.94/310;
 b.Metal=[150,90,30,-30,-90,-150].map((deg,i)=>{
  const a=deg*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  const reach=f*Math.abs(y*s-x*c),h=f*(z*Math.cos(Math.PI/8)-(x*s+y*c)*Math.sin(Math.PI/8));
  return [6,h-[.135,.16,.18,.18,.16,.135][i],reach,h].map(n=>+n.toFixed(5));
 });
});
let s=lines.map((l,i)=>l.length>100000?'@@ASSET'+i+'@@':l).join('\n');
function patch(a,b){
 const i=s.indexOf(a);
 assert(i!==-1&&s.indexOf(a,i+1)===-1,'Ambiguous source location '+a);
 s=s.slice(0,i)+b+s.slice(i+a.length);
}
patch('content="18-real"','content="19-real"');
patch("const goods = {",`const goods = {
  metal:{name:'Metal Armor',kind:'Armor',skin:'Metal',pid:2,weight:35,value:1100,ac:10,dt:4,dr:30,st:0,equippable:false,
   resist:{normal:[4,30],laser:[6,75],fire:[4,10],plasma:[4,20],electrical:[0,0],explosive:[4,25]},
   description:'Spiked steel plates. Heavy, with strong laser protection.'},`);
patch('jacket:1,combat:1,ammo:24','jacket:1,combat:1,metal:1,ammo:24');
patch('const ratings16={',`const ratings16={
 metal:['laser','fire','plasma','explosive'].map(k=>goods.metal.resist[k]),`);
patch('const weights16={pistol:3','const weights16={metal:goods.metal.weight,pistol:3');
patch('function icon(id){',`function icon(id){
 if(id==='metal')return '<span class="inv-metal lootArt" aria-hidden="true"></span>';`);
patch("if(item.kind==='Armor'){\n   const removing",`if(id==='metal'){
   const next=protection(state,'metal');
   text+=stat('Value','1,100')+'<hr>'+stat('Armor Class',next.ac+' (+10)')+stat('Strength',next.strength);
   for(const [name,pair] of Object.entries(item.resist)){
    text+=stat(name[0].toUpperCase()+name.slice(1),pair[0]+' / '+pair[1]+'%');
   }
  }else if(item.kind==='Armor'){
   const removing`);
patch('</head>',`<style>
.bag16 .inv-metal.lootArt{display:block;aspect-ratio:1.22;mix-blend-mode:normal;background:var(--metal19) center / contain no-repeat!important}
.bag16 .inv-pack .inv-metal.lootArt{width:12cqw;max-height:96%}
.bag16 .inv-armor .inv-metal.lootArt{width:auto;height:94%}
.bag16 .inv-pack .inv-helmet.lootArt{height:auto;width:10.2cqw;max-height:96%}
.bag16 .inv-armor .inv-helmet.lootArt{aspect-ratio:284/268}
.look canvas{width:100%;height:100%;display:block}
</style>
</head>`);
patch("const reverse=style<3;","const reverse=style<=3;");
patch("wardrobe(back,i,i<3?side:0)","wardrobe(back,i,i<=3?side:0)");
patch("  [...$('.rack').children].forEach",`  if(style===3){
    const node=$('.look'),v=document.createElement('canvas');
    node.style.backgroundImage='none';node.append(v);v.width=270;v.height=480;
    castFrame(v.getContext('2d'),'Metal',side?5:2,0,135,429,401);
  }
  [...$('.rack').children].forEach`);
patch("cols=skin==='T51b'||skin==='Enclave'?9:17","cols=skin==='T51b'||skin==='Enclave'||skin==='Peasant'?9:17");
patch("const skins=['T51b','Enclave','Vest','Vault','Skirt','Leather','Jacket','Combat'];",
 "const skins=['T51b','Enclave','Vest','Vault','Skirt','Leather','Jacket','Combat','Metal','Peasant'];");
patch("const players=['T51b','Vault','Leather','Jacket','Combat'];","const players=['T51b','Vault','Leather','Jacket','Combat','Metal'];");
patch('startupProgress(++n,33)','startupProgress(++n,39)');
patch('startupProgress(0,33)','startupProgress(0,39)');
patch('function workShift(dt){',read('src/yard.js')+'\nfunction workShift(dt){\n  walkYard19(dt);');
patch('crew.forEach(resetWorker);','crew.forEach(resetWorker);resetWalker19();');
patch('const actors=[...crew.map','const actors=[{y:walker19.feet,draw:paintWalker19},...crew.map');
patch('!crew.some(t=>t.pose)&&ms-previous<38','!crew.some(t=>t.pose)&&!walker19.pose&&ms-previous<38');
const out=s.replace(/@@ASSET(\d+)@@/g,(_,i)=>lines[+i]);
fs.writeFileSync('Last_Draw_19.html',out);
console.log('Last_Draw_19.html',Buffer.byteLength(out),sha(out));
