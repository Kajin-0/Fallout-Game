'use strict';
// OUTPUT=walk7/rearCombat node last-draw/rig/rear/combat.cjs
// Keys 0 and 9 match the separate guard. The sixth exposure is contact.
const path=require('node:path'), fs=require('node:fs/promises'), sharp=require('sharp');
const {Renderer,plus,minus,mul,unit,rotate,transform,align}=require('./render.cjs');
const {leg,rad,down,right,forward}=require('./kinematics.cjs');
const {shoulder,elbow,wrist,legs,hip,ground,scale,combine}=require('./walk.cjs');
const draw=require('./castings.cjs');
const shell=require('./shell.cjs');
const assert=require('node:assert/strict');
const drive=[0,-.06,-.15,-.1,.48,1,.91,.44,.09,0];
const winding=[0, .3,.88,1,.63,0,0,0,0,0];

// The master has open gloves. Reconstruct the palm, rolled digits and
// thumb around the wrist using the same dark glove and worn metal surfaces.
function fist(renderer,joint) {
  shell(renderer,joint,[
    [-31,-18,18,0,19,736,770,769],[-13,-43,43,0,41,737,781,768],
    [4,-51,51,0,46,737,780,770],[19,-55,55,0,49,733,783,776],
    [58,-60,60,0,51,733,783,789],[79,-54,54,0,43,739,782,805],
    [91,-32,32,0,31,742,778,807],[96,-2,2,0,2,746,771,806]
  ]);
  shell(renderer,joint,[
    [13,-40,40,0,43,264,327,1269],[19,-53,53,0,51,259,342,1261],
    [28,-58,58,0,54,258,349,1254],[56,-61,61,0,54,262,350,1228],
    [63,-56,56,0,51,270,344,1220],[65,-47,47,0,43,272,341,1212]
  ]);
  for(let i=0;i<4;i++) {
    const x=-45+30*i, y=i===3?-10:i===0?-3:0;
    shell(renderer,joint,[
      [35+y,x-8,x+8,21,9,272,283,686],
      [53+y,x-14,x+14,29,23,248,281,696],
      [76+y,x-15,x+15,23,32,252,279,710],
      [91+y,x-14,x+14,11,32,254,277,713],
      [100+y,x-12,x+12,4,26,254,276,717],
      [104+y,x-6,x+6,1,12,255,274,720],
      [106+y,x-1,x+1,0,1,258,272,722]
    ]);
    shell(renderer,joint,[
      [64+y,x-9,x+9,8,36,337,389,955],
      [72+y,x-13,x+13,10,42,331,395,950],
      [83+y,x-14,x+14,10,40,327,399,943],
      [96+y,x-13,x+13,6,31,328,397,934],
      [102+y,x-10,x+10,4,23,332,395,927],
      [104+y,x-1,x+1,2,5,337,387,919]
    ]);
  }
  shell(renderer,joint,[
    [12,-49,-31,-8,11,754,772,764],[26,-66,-34,-12,27,746,777,771],
    [56,-70,-22,-18,32,741,778,782],[68,-62,-17,-18,30,745,780,790],
    [74,-42,-24,-17,15,748,771,800],[76,-33,-30,-14,3,749,767,803]
  ]);
}

function guardOrPunch(i) {
  const t=drive[i], load=winding[i];
  const delta=plus(plus(mul(down,38+67*t+8*load),mul(forward,18+58*t)),mul(right,-49*t));
  const pelvis=transform(hip,plus(hip,delta),rotate(down,rad(-7+14*t-3*load)));
  const waist=[503,650,289];
  const turn=combine(rotate(right,rad(5+10*t)),rotate(down,rad(-10+17*t-7*load)));
  const chest=transform(waist,pelvis(waist),turn);
  const neck=[522,231,448];
  const head=transform(neck,chest(neck),rotate(right,rad(5+9*t)));
  const sides=legs.map((bind,j)=>{
    const {thigh,shin}=leg(bind,pelvis(bind[0]),bind[2],plus(forward,mul(right,(j?1:-1)*.24)));
    const boot=transform(bind[2],bind[2]);
    const shoulderPos=chest(shoulder[j]);
    const carrier=transform(shoulder[j],shoulderPos,
      combine(turn,rotate(right,rad(j?-8-7*t:-7))));
    const target=j?[
      [857,849,825,815,884,950,940,889,866,857][i],
      [388,396,431,467,519,570,563,470,400,388][i],
      [206,248,341,404,160,0,0,112,195,206][i]
    ]:[390+71*t,355+28*t,-38];
    // Solve the final forward reach in depth. Reserve some bend at the elbow.
    if(j && (i===5 || i===6)) {
      const reach=(i===5?.985:.933)*(Math.hypot(...minus(elbow[j],shoulder[j]))+Math.hypot(...minus(wrist[j],elbow[j])));
      const dx=target[0]-shoulderPos[0],dy=target[1]-shoulderPos[1];
      target[2]=shoulderPos[2]-Math.sqrt(Math.max(1,reach*reach-dx*dx-dy*dy));
    }
    const pole=j?[.15,.91,.31]:[-.87,.82,.26];
    // Reuse the same two-link solver for the upper arm and the forearm.
    const {ankle:hand,knee:hinge,thigh:arm,shin:forearm}=
      leg([shoulder[j],elbow[j],wrist[j]],shoulderPos,target,pole);
    const direction=unit(minus(hand,hinge));
    const glove=transform([0,0,0],hand,align([0,1,0],direction));
    return {thigh,shin,boot,shell:carrier,arm,forearm,
      closed:stage=>fist(stage,glove),knuckles:glove([0,85,0])};
  });
  return {head,chest,pelvis,sides};
}
async function main() {
  const out=path.resolve(process.env.OUTPUT || 'walk7/rearCombat');
  const image=await sharp(path.join(__dirname,'../masters/rear.png')).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  await fs.mkdir(out,{recursive:true});
  for(const offset of [0,190]) {
    const camera=([x,y,z])=>[224+(x-ground[0])*(offset?-scale:scale),273+(y-ground[1])*scale,z];
    let guard;
    for(const id of [36,10,11,12,13,14,15,16,17,18,19]) {
      const stage=new Renderer(image,camera,4);
      const rig=guardOrPunch(id===36?0:id-10);
      // Ribbed underlayer tucked between the back casting and far pauldron.
      shell(stage,rig.chest,[
        [223,372,429,339,24,442,522,537],[255,328,480,341,62,426,542,540],
        [332,317,487,325,65,425,535,559],[392,340,469,305,56,430,521,567],
        [417,390,443,303,22,440,503,571]
      ]);
      draw(stage,rig,!!offset);
      const file=path.join(out,String(offset+id).padStart(4,'0')+'.png');
      await stage.save(file);
      const [x,y]=camera(rig.sides[1].knuckles);
      if(id===36)guard=await fs.readFile(file);
      if(id===10||id===19)assert.ok(guard.equals(await fs.readFile(file)),file+' differs from guard');
      if(id===15) {
        assert.ok(Math.hypot(x-(offset?145:303),y-137)<3,'Missed raised claw');
        console.log(file,'contact at',x.toFixed(1),y.toFixed(1));
      }
    }
  }
}
main().catch(e=>{console.error(e);process.exitCode=1});
