'use strict';
const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict');
process.chdir(__dirname);
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const read=f=>fs.readFileSync(f,'utf8');
let html=read('../Last_Draw_30.html');
assert.equal(hash(html),'d739deeff14e13f9afde66837e00360e4a27689ebdb53346a738ac28ba32f031');
function sub(a,b){
 const i=html.indexOf(a);assert(i>=0&&i===html.lastIndexOf(a),a);
 html=html.slice(0,i)+b+html.slice(i+a.length);
}
const tag='"rad-adult.webp":"data:image/webp;base64,';
const first=html.indexOf(tag)+tag.length,last=html.indexOf('"',first);
assert(first>tag.length&&last-first>50000);
html=html.slice(0,first)+fs.readFileSync('art/adult.webp','base64')+html.slice(last);
const start=html.indexOf('function positionFoe(){'),end=html.indexOf('const radShadows=new Map();');
assert(start>0&&end>start);
html=html.slice(0,start)+read('adult.js').replace('__FRAMES__',read('art/frames.json').trim())+html.slice(end);
sub("if(id==='enemy')g.drawImage(art.rad,14*256,(state.combat.foe.deathRow??3)*205,256,205,0,88,240,192);","if(id==='enemy')adultPortrait31(g,state.combat.foe);");
sub('f.prone=true;', 'f.downRow31=adultRow31(f);a.down31=!f.prone;f.prone=true;positionFoe();');
sub("if(a.kind==='stand'){f.prone=false}","if(a.kind==='stand'){f.prone=false;delete f.downRow31;positionFoe()}");
sub('f.deathRow=toward(player.x-f.x,player.y-f.y);','f.downAtDeath31=!!f.prone;f.deathRow=f.downRow31??toward(player.x-f.x,player.y-f.y);');
sub('Pump Station 07 · Build 30</title>','Pump Station 07 · Build 31</title>');
sub("const px=mine&&a.kind==='kick'?","const sting31=a.kind==='sting'?stingPoint31(c):null;\n    const px=sting31?sting31[0]:mine&&a.kind==='kick'?");
sub("const py=mine&&a.kind==='kick'?","const py=sting31?sting31[1]:mine&&a.kind==='kick'?");
const name='Last_Draw_31.html';
fs.writeFileSync('../'+name,html);
fs.writeFileSync('../'+name+'.sha256',hash(html)+'  '+name+'\n');
console.log(name,Buffer.byteLength(html),hash(html));
