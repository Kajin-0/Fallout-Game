'use strict';
// Usage: node rig/profile/verify.cjs [output-directory]
const assert=require('node:assert/strict');
const path=require('node:path');
const {read,regions,extract,measure}=require('../exposures.cjs');
const pose=require('./march.cjs');
const out=path.resolve(process.argv[2]||'walk7');
async function check(dir,start){
  const h=[],crown=[],tops=[],belt=[],err=[];
  for(let f=-1;f<8;f++){
    const im=await read(path.join(out,String(start+1+f).padStart(4,'0')+'.png'));
    assert.equal(im.w,448);assert.equal(im.h,336);
    const boxes=regions(im,150);
    assert.equal(boxes.length,1,'disconnected armor');
    const box=boxes[0];
    for(let i=0;i<im.label.length;i++)if(im.data[i*4+3]>=150)assert.equal(im.label[i],box.id,'loose pixel');
    assert(box.h>=214&&box.h<=229);
    h.push(box.h);crown.push(box.t);
    const m=measure(extract(im,box));
    if(f>=0)tops.push(m.shoulder.w/box.h);
    assert(m.belt.support>4);
    belt.push(m.belt.y/box.h);
    for(let s of [-1,1]){
      const leg=pose(dir,f).leg(s);
      const [x,y,z]=leg.ankle(0,0,0);
      const [sx,sy,sz]=leg.shin(0,51,0);
      assert(Math.hypot(sx-x,sy-y,sz-z)<1e-6,'leg did not reach ankle');
      const j=(f+(dir===1?0:4)+(s===1?0:4))%8;
      if(f===-1||j>4)continue;
      // The heel stays on the ground at heel-strike. At toe-off, the toe
      // stays fixed. Between them, the full outsole travels at -stride/8.
      const pivot=j===4?31.4:-13.4;
      const [px,py]=leg.ankle(pivot,15,0);
      err.push(Math.hypot(py-273,px-pivot+(j-2)*222*.48/8));
    }
  }
  assert(Math.max(...err)<1e-6,'plant drift');
  tops.sort((a,b)=>a-b);
  const range=a=>[Math.min(...a),Math.max(...a)];
  const result={dir,height:range(h),crown:range(crown),belt:range(belt),
    medianUpper:(tops[3]+tops[4])/2,contacts:err.length,plantError:Math.max(...err)};
  console.log(result);
}
(async()=>{await check(1,39);await check(-1,153)})().catch(e=>{console.error(e);process.exitCode=1});
