'use strict';
const fs=require('fs'),assert=require('assert/strict'),crypto=require('crypto');
process.chdir(__dirname);
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const read=f=>fs.readFileSync(f,'utf8');
const base=read('../Last_Draw_21.html');
assert.equal(hash(base),'1c6674d94e296a15d922da0a4c349b20cad14e31acc352f9cab36501d4344890');
const lines=base.split('\n'),fi=lines.findIndex(l=>l.startsWith('<script>const lastDrawFrames='));
const frames=JSON.parse(lines[fi].slice(lines[fi].indexOf('{'),-1));
const url=f=>'data:image/webp;base64,'+fs.readFileSync(f).toString('base64');
let s=lines.map((l,i)=>l.length>100000?'@@'+i+'@@':l).join('\n');
function patch(old,next){
 const i=s.indexOf(old);
 assert(i>=0&&s.indexOf(old,i+1)<0,'missing or repeated '+old.slice(0,100));
 s=s.slice(0,i)+next+s.slice(i+old.length)
}
function range(from,to,next){
 const i=s.indexOf(from),j=s.indexOf(to,i+from.length);assert(i>=0&&j>i,from);patch(s.slice(i,j),next+'\n')
}
const old=JSON.parse(s.match(/const kickContacts=(.*);/)[1]);
for(const skin of ['Metal','Jacket','Leather','Combat','T51b']){
 const name='kick-'+skin+'.webp';
 const fresh=url('art/'+name);
 assert(fresh!==frames[name]);
 frames[name]=fresh;
 old[skin]=JSON.parse(read('art/'+skin+'.json')).map(([d,x,y])=>[6,0,+x.toFixed(5),+y.toFixed(5)]);
}
range('const kickContacts=', 'const fists=', 'const kickContacts='+JSON.stringify(old)+';');
lines[fi]='<script>const lastDrawFrames='+JSON.stringify(frames)+';';
patch('(pose-119)*320,row*300,320,300,\n      x-256*z,y-378*z,512*z,480*z','(pose-119)*384,row*320,384,320,\n      x-307.2*z,y-394*z,614.4*z,512*z');
range("  }else if(a?.kind==='kick'&&a.t>=a.wind-.19","  }else if(a?.kind==='punch'&&a.t>=a.wind-.10",`  }else if(a?.kind==='kick'&&a.t>=a.wind-.14&&a.t<a.wind+.26){
    // The tail and claws rise. Keep the carapace on its own hex.
    const age=a.t-a.wind;
    i=age<0?5:a.result?.hit?(a.result.critical?8:9):1;
    if(!reduced&&age>0&&a.result?.hit)x-=dir*h*.075*Math.sin(age*Math.PI/.26);`);
patch("const row=heading(dir,p.row);","const row=!n&&c.action?.kind==='kick'?strikeView():heading(dir,p.row);");
patch("const px=a.kind==='pistol'?f.x+dir*duelOffset():mine?", "const px=mine&&a.kind==='kick'?f.x+dir*(duelOffset()-.105*h):a.kind==='pistol'?f.x+dir*duelOffset():mine?");
patch("const py=a.kind==='pistol'?f.y-h*.23:mine?", "const py=mine&&a.kind==='kick'?f.y-h*.36:a.kind==='pistol'?f.y-h*.23:mine?");
range('function openLoot(){','// One local transaction',read('src/loot.js'));
range('function openCacheLoot21() {','function ensureDropsLayer21()', '');
patch('</head>', '<style>'+read('src/loot.css').replace('HUD22',fs.readFileSync('art/Loot_HUD_Ref.webp').toString('base64'))+'</style>\n</head>');
patch("if(plan?.corpse){",`if(typeof plan==='string'&&plan.startsWith('steal:')){
    const id=plan.slice(6),q=id==='keeper'?npc:person22(id);plan=null;
    const view=toward(q.x-player.x,(q.feet||q.y)-player.y);
    player.dir=view<3?1:-1;player.row=view<3?view-1:4-view;
    return pockets22(id);
  }
  if(plan?.corpse){`);
patch('if(inBattle()||plan===t.id||tracked===t.id','if(inBattle()||plan==="steal:"+t.id||plan===t.id||tracked===t.id');
patch('if(inBattle()||modal.open||gate18||state.room||reduced||gridOn)return;', 'if(plan==="steal:walker21"||inBattle()||modal.open||gate18||state.room||reduced||gridOn)return;');
patch("acts.push({ icon: 'talk', label: 'Talk', fn: () => go(id) });",`acts.push({ icon: 'talk', label: 'Talk', fn: () => go(id) });
    if(!inBattle()&&!state.room)acts.push({icon:'skill',label:'Steal',fn:()=>approach22(id)});`);
patch("const stealthHex=Math.max", "if(!state.room)ops.push(['steal','Choose a person (3)',pick22]);\n  const stealthHex=Math.max");
patch("if(k==='g')toggleGrid();", "if(k==='3'){pick22();return}\n if(k==='g')toggleGrid();");
patch("if(k==='tab'){tabFocus=true;return}", "if(k==='f'&&!e.repeat&&!modal.open){e.preventDefault();fullscreen22();return}\n if(k==='tab'){tabFocus=true;return}");
patch("['Resume.',hide,'gold'],\n    ['Save game.'", "['Resume.',hide,'gold'],\n    [document.fullscreenElement?'Exit fullscreen (F)':'Fullscreen (F)',()=>{hide();fullscreen22()}],\n    ['Save game.'");
patch("if(e.pointerType==='mouse'||e.isPrimary===false", "if((e.pointerType==='mouse'&&!node.closest('.loot22'))||e.isPrimary===false");
patch("if(modal.open){if(modal.classList.contains('inventory'))", "if(modal.open){if(modal.classList.contains('loot22'))return;if(modal.classList.contains('inventory'))");
patch('<dt>Home</dt><dd>Recenter camera on courier</dd>', '<dt>Home / F</dt><dd>Recenter / Fullscreen</dd><dt>3</dt><dd>Steal or plant an item</dd>');
patch('function fit(){','let cameraY22=null;\nfunction fit(){');
range('  if(w/h>2.48)','  if(player&&(lastWidth',`  offsetX=(w-sceneScale*1672)/2;
  const visible=h/sceneScale;
  if(cameraY22==null||lastWidth!==w||lastHeight!==h)cameraY22=visible<680&&player?player.y-armorSize*.49:540;
  cameraY22=limit(cameraY22,visible/2,941-visible/2);
  offsetY=h/2-sceneScale*cameraY22;`);
patch('  if(h<sceneScale*861)offsetY-=Math.min(47*sceneScale,(sceneScale*861-h)*.5);','');
patch('  if(field.clientWidth>=1672*sceneScale)return;',`  if(field.clientHeight/sceneScale<685){cameraY22=(player.y+f.y)/2-armorSize*.4;fit()}
  if(field.clientWidth>=1672*sceneScale)return;`);
patch(' const w=field.clientWidth,px=player.x*sceneScale+offsetX;',` const w=field.clientWidth,px=player.x*sceneScale+offsetX;
 const half=field.clientHeight/(2*sceneScale);
 if(half<410&&player.moving){
  const y=limit(cameraY22,player.y+45-half,player.y-Math.min(armorSize+12,half*1.65)+half);
  if(y!==cameraY22){cameraY22=y;fit()}
 }`);
patch("y: e.clientY, pan, drag: false, hit","y: e.clientY, pan, cameraY22, drag: false, hit");
patch("    if (swipe && !swipe.held && Math.abs(e.clientX - swipe.x) > 6",`    if(swipe&&!swipe.held&&Math.abs(e.clientY-swipe.y)>6&&field.clientHeight<sceneScale*940){
      clearTimeout(yardHold16);swipe.drag=true;
      cameraY22=swipe.cameraY22-(e.clientY-swipe.y)/sceneScale;fit();hint('');pointer=null;return;
    }
    if (swipe && !swipe.held && Math.abs(e.clientX - swipe.x) > 6`);
patch('pan = (836 - player.x) * sceneScale; fit(); audio.play', 'cameraY22=player.y-armorSize*.49;pan = (836 - player.x) * sceneScale; fit(); audio.play');
patch('function setArea(room){','function setArea(room){\n  cameraY22=null;');
patch('function restart(){','function restart(){\n cameraY22=null;');
patch('Last Draw — Pump Station 07</title>','Last Draw — Pump Station 07 · Build 22</title>');
for(const m of s.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi))if(!m[1].includes('@@'))new Function(m[1]);
s=s.replace(/@@(\d+)@@/g,(_,i)=>lines[i]);
const out='../Last_Draw_22.html';
fs.writeFileSync(out,s);
fs.writeFileSync(out+'.sha256',hash(s)+'  Last_Draw_22.html\n');
console.log(Buffer.byteLength(s),hash(s));