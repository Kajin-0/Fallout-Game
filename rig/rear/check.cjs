'use strict';
const sharp = require('sharp');
const assert = require('node:assert/strict');
const {plus} = require('./render.cjs');

// Verify the decoded silhouette, not just the vertices sent to the camera.
// Negative spaces between arm and torso or the two legs are expected.
async function check(file, rig, camera, mirror, target) {
  const {data,info} = await sharp(file).extractChannel('alpha').raw()
    .toBuffer({resolveWithObject:true});
  const {width:w,height:h}=info;
  assert.equal(w,448);
  assert.equal(h,336);
  const visible=Uint8Array.from(data, a=>a>=145);
  let top=h,bottom=0,left=w,right=0,n=0;
  for(let i=0;i<visible.length;i++) {
    if(!visible[i]) continue;
    const x=i%w, y=(i-x)/w;
    left=Math.min(left,x);
    right=Math.max(right,x);
    top=Math.min(top,y);
    bottom=Math.max(bottom,y);
    n++;
  }
  assert.ok(n>0 && left>0 && right<w-1 && top>0 && bottom<h-1, file+' clipped or blank');
  const todo=[visible.indexOf(1)];
  visible[todo[0]]=0;
  for(let i=0;i<todo.length;i++) {
    const p=todo[i];
    for(const neighbor of [p-1,p+1,p-w,p+w,p-w+1,p-w-1,p+w+1,p+w-1]) {
      if(visible[neighbor]) {
        todo.push(neighbor);
        visible[neighbor]=0;
      }
    }
  }
  assert.equal(todo.length,n,file+' disconnected armor');
  assert.ok(top>=54 && top<=60 && bottom-top>=213 && bottom-top<=233,
    file+' outside expected height range');
  let drift=0;
  if(target)for(let i=0;i<2;i++) {
    const s=rig.sides[i];
    const [x,y]=camera(s.boot(plus(s.pivot,[0,87,-32])));
    const [u,v]=target.treads[mirror?1-i:i];
    drift=Math.max(drift,Math.hypot(x-u,y-v));
  }
  assert.ok(drift<1,file+' sole position drifted by '+drift+' pixels');
  return {height:bottom-top+1,top,area:n,drift};
}

function report(name,series) {
  const walk=series.slice(1);
  for(let i=0;i<walk.length;i++) {
    const prev=walk[(i+walk.length-1)%walk.length];
    assert.ok(Math.abs(walk[i].top-prev.top)<=3,name+' crown popped');
    assert.ok(Math.abs(walk[i].area/prev.area-1)<.09,name+' silhouette changed abruptly');
  }
  const heights=series.map(m=>m.height),drift=series.map(m=>m.drift);
  console.log(name,series.length,'connected frames, height',Math.min(...heights),'to',
    Math.max(...heights),'px, maximum walk anchor error',Math.max(...drift).toFixed(3),'px');
}
module.exports={check,report};
