'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
process.chdir(__dirname);
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const base=fs.readFileSync('../Last_Draw_27.html','utf8');
assert.equal(sha(base),'6f7b6f7075e5a935b3fdd0814c71d4695e8ebe8d4e800fcfca74e29382f25eab');
const start=base.indexOf('  // Commit once, then show a read-only receipt');
const end=base.indexOf('\n };\n done.onclick=close;',start);
assert(start>0 && end>start && end-start<2600);
const transfer=`  // Transfer every stack in this click, including rows beyond the viewport.
  for(const [i,k] of items.entries())move(1,k,amounts[i]);
  const rest=list(0).filter(k=>!items.includes(k));
  receipt=[[...items,...rest],[]];
  base.inert=true;
  page=[0,0];
  redraw();
  audio.play('pickup');
  update('Took everything from '+name+'.');
  setTimeout(()=>{
   if(!closed&&state===owner&&modal.open&&base.isConnected)close();
  },250);`;
const html=(base.slice(0,start)+transfer+base.slice(end)).replace('Build 27</title>','Build 28</title>');
assert(html.includes('Build 28</title>'));
for(const m of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi))new Function(m[1]);
const name='Last_Draw_28.html';
fs.writeFileSync('../'+name,html);
fs.writeFileSync('../'+name+'.sha256',sha(html)+'  '+name+'\n');
console.log(name,Buffer.byteLength(html),sha(html));
