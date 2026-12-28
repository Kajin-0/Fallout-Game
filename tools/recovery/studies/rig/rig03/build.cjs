'use strict';
// Both products come from private string copies of the stock package.
// Use the Rig 02 story, spacing and sound connection without its runtime.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {story,replace}=require('../rig02/sandbox.cjs');
const {bundle}=require('../../tools/build.cjs');
const sound=require('../rig02/sound.cjs');
function local(file){return fs.readFileSync(path.join(__dirname,file),'utf8')}
function integrate(src,comparison=false){
 const put=(a,b,n=1)=>{src=replace(src,a,b,n)};
 put('Last Draw — Pump Station 07</title>','Last Draw — Pump Station 07 · '+(comparison?'Exposure desk':'Rig 03')+'</title>');
 put('</head>','<!--WALK_DATA-->\n<script>'+local('walk.js')+'</script>\n</head>');
 put("if(p.moving)return clipFrame('walk',p.phase);","if(p.moving)return exposure03(p.phase);");
 put('function drawSuit(g,row,index,x,y,h){','function drawSuit(g,row,index,x,y,h){\n  if(PumpRig.draw(g,row,index,x,y,h))return;');
 put('const row=heading(dir,p.row);','const row=n?heading(dir,p.row):facing03(p,route);');
 put('const index=n?0:poseFor(p,c);','const index=n?0:poseFor(p,c);\n  if(!n)PumpRig.record(row,index);');
 put('advance(dt);battleTick(dt);','advance(dt);battleTick(dt);if(state.combat.active)positionFoe();');
 // A cold immediate click must have all six idle and action angles too.
 put('previous=performance.now()-42;','await Promise.all([warmDirections(),PumpRig.prime()]);previous=performance.now()-42;');
 put('requestAnimationFrame(()=>requestAnimationFrame(warmDirections));','');
 put('p.x-(inDuel?facing()*duelOffset():0)','p.x+(inDuel?PumpRig.heroShift():0)');
 put("el.style.left=(f.x+facing()*duelOffset())","el.style.left=(f.x+PumpRig.enemyShift())");
 put('x=f.x-dir*duelOffset(),y=f.y','x=f.x+PumpRig.enemyShift(),y=f.y');
 put('who.x+(who===player?-1:1)*facing()*duelOffset()','who.x+(who===player?PumpRig.heroShift():PumpRig.enemyShift())');
 put('player.x+dir*(h*foot[2]-duelOffset())','player.x+PumpRig.heroShift()+dir*h*foot[2]');
 put('target.x+dir*(mine?duelOffset()-h*.04:h*.16-duelOffset())','target.x+(mine?PumpRig.enemyShift()-dir*h*.04:PumpRig.heroShift()+dir*h*.16)');
 if(comparison){
   put("}else ctx.drawImage(shadowOf(row,index)", "}else if(!window.noDeskShadow)ctx.drawImage(shadowOf(row,index)");
   put("ctx.save();ctx.scale(1,.37);glow(0,-h*.05,h*.38,'#100902',.78);ctx.restore();", "if(n||!window.noDeskShadow){ctx.save();ctx.scale(1,.37);glow(0,-h*.05,h*.38,'#100902',.78);ctx.restore()}");
   put('const key=row*64+index;', "const key=PumpRig.sheet()+'/'+(row*64+index);");
   put('requestAnimationFrame(frame);','deskFrame(frame);',3);
   put('</body>','<script>\n'+local('desk.js')+'\n</script>\n</body>');
   put('ready=true;\n  loader.hidden=true;', 'ready=true;\n  loader.hidden=true;deskStart();');
 }
 return src;
}
function build(dir,compare=false,preview=false){
 const out=compare?'comparison.html':'playable.html',arts={};
 for(const name of compare?['played','source','raw','fit',...(!preview?['rig','blue']:[])]:['played']){
   arts[name]='data:image/png;base64,'+fs.readFileSync(path.join(dir,'atlases',name+'.png')).toString('base64');
 }
 let html=integrate(sound(story(bundle())),compare);
 html=replace(html,'<!--WALK_DATA-->','<script>const walkImages='+JSON.stringify(arts)+'</script>');
 for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(m[1]);
 assert(!/<script\b[^>]*\ssrc\s*=|(?:src|href)=["'](?!data:|#)/i.test(html));
 const file=path.join(dir,out);
 fs.writeFileSync(file+'.tmp',html);fs.renameSync(file+'.tmp',file);
 console.log(out,Buffer.byteLength(html));
}
if(require.main===module){
 const dir=process.argv[2];
 build(dir);if(!process.argv.includes('--game'))build(dir,true,process.argv.includes('--preview'));
}
module.exports={integrate,build};
