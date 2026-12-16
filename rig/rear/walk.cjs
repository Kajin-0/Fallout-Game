'use strict';
// Usage: OUTPUT=walk7 node last-draw/rig/rear/walk.cjs
const sharp=require('sharp'),path=require('node:path'),fs=require('node:fs/promises');
const {Renderer,plus,minus,mul,rotate,transform}=require('./render.cjs');
const {leg,rad,down,right,forward}=require('./kinematics.cjs');
const anchors=require('../anchors.json');
const draw=require('./castings.cjs');
const {check,report}=require('./check.cjs');
const scale=.162;
const ground=[504,1416,0],hip=[503,710,271];
const shoulder=[[284,354,300],[701,408,477]];
const elbow=[[248,557,268],[737,605,450]];
const wrist=[[242,715,188],[777,783,361]];
const legs=[
 [[427,682,244],[361,964,-5],[301,1255,-7]],
 [[578,724,316],[602,1008,110],[603,1334,74]]
];
const combine=(a,b)=>p=>a(b(p));
function pose(frame) {
  const idle=frame===0;
  const phase=(frame-1)*Math.PI/4;
  const step=idle?0:Math.cos(phase);
  const shift=idle?0:Math.sin(phase);
  const delta=plus(mul(right,shift*14),mul(down,Math.abs(step)*12));
  const pelvis=transform(hip,plus(hip,delta),rotate(down,rad(5*step)));
  const waist=[503,650,289];
  const twist=rotate(down,rad(-6*step));
  const chest=transform(waist,pelvis(waist),twist);
  const neck=[522,231,448];
  const head=transform(neck,chest(neck),rotate(down,rad(-1.4*step)));
  const sides=legs.map((bind,i)=>{
    const s=2*i-1;
    const upper=combine(twist,rotate(right,rad(21*s*step)));
    const lower=combine(twist,rotate(right,rad(19*s*step)));
    const arm=transform(shoulder[i],chest(shoulder[i]),upper);
    const shell=transform(shoulder[i],chest(shoulder[i]),
      combine(twist,rotate(right,rad(5*s*step))));
    const forearm=transform(elbow[i],arm(elbow[i]),lower);
    const glove=transform(wrist[i],forearm(wrist[i]),lower);
    if(idle){
      const hold=transform(hip,hip);
      return {shell,arm,forearm,glove,thigh:hold,shin:hold,boot:hold};
    }
    // Recover the third component of the old rig's foot circuit, with its
    // planted sole pinned at the corresponding projected anchor.
    const index=(frame-1+(i?0:4))%8;
    const surge=[.238,.119,0,-.119,-.238,-.206,-.04,.13][index];
    const lift=[.164,.149,.145,.149,.192,.302,.286,.206][index];
    const [x,y]=anchors[frame].treads[i];
    const a=plus(plus(mul(forward,surge),mul(right,.176*s)),mul(down,-lift));
    const angle=[-7,-2,0,1,13,26,18,-2][index];
    const rock=rotate(right,rad(angle));
    const sole=rock([0,87,-32]);
    const ankleTarget=[ground[0]+(x-224)/scale-sole[0],ground[1]+(y-273)/scale-sole[1],
      a[2]*96.4/scale];
    const {thigh,shin,ankle}=leg(bind,pelvis(bind[0]),ankleTarget,plus(forward,mul(right,s*.17)));
    const boot=transform(bind[2],ankle,rock);
    return {shell,arm,forearm,glove,thigh,shin,boot,pivot:bind[2]};
  });
  return {head,chest,pelvis,sides};
}
async function run() {
  const out=path.resolve(process.env.OUTPUT || 'walk7');
  const image=await sharp(path.join(__dirname,'../masters/rear.png')).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  if(image.info.width!==1024 || image.info.height!==1536)throw Error('Unexpected rear view resolution');
  await fs.mkdir(out,{recursive:true});
  for(const mirror of [false,true]) {
    const series=[];
    const project=([x,y,z])=>[224+(x-ground[0])*(mirror?-scale:scale),273+(y-ground[1])*scale,z];
    for(let f=0;f<=8;f++) {
      // Offset the opposite view by half a gait so the right heel
      // leads both cycles, even though the camera basis is reflected.
      const frame=mirror&&f?(f+3)%8+1:f;
      const rig=pose(frame);
      const stage=new Renderer(image,project,4);
      draw(stage,rig,mirror);
      const id=(mirror?191:1)+f;
      const file=path.join(out,String(id).padStart(4,'0')+'.png');
      await stage.save(file);
      series.push(await check(file,rig,project,mirror,f?anchors[id-1]:null));
    }
    report(mirror?'NW':'NE',series);
  }
}
module.exports={shoulder,elbow,wrist,legs,hip,ground,scale,combine};
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1});
