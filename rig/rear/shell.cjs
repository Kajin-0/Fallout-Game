'use strict';
// The casting profiles follow the contour in camera coordinates. Each ring
// is a closed ellipse with its own depth radius and bind-pose UV interval.
const {unit,dot}=require('./render.cjs');
const sun=unit([-.42,-.55,.72]);

function shell(renderer,joint,sections) {
  const k=32;
  let prior;
  for(const row of sections) {
    const [y,l,r,z,radius,ul=l,ur=r,v=y] = row;
    const ring=[];
    for(let i=0;i<k;i++) {
      const a=(i/k-.25)*2*Math.PI;
      const sx=Math.sin(a),sz=Math.cos(a);
      const pos=joint([(l+r)/2+sx*(r-l)/2,y,z+sz*radius]);
      const n=[sx,0,sz];
      const normal=joint.rotate(n);
      const exposure=1+.19*(dot(normal,sun)-dot(n,sun));
      // Dim the unobserved far side where a rotation reveals the seam.
      const reflectance = exposure*(1+.57*Math.min(0,sz));
      ring.push(renderer.vertex(pos,(ul+ur)/2+sx*(ur-ul)/2,v,reflectance));
    }
    if(prior)for(let i=0;i<k;i++){
      const j=(i+1)%k;
      renderer.triangle(prior[i],prior[j],ring[j]);
      renderer.triangle(prior[i],ring[j],ring[i]);
    }
    prior=ring;
  }
}
module.exports=shell;
