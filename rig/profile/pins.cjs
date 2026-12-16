'use strict';
// Rounded swivels project out of the opposed armour plates. The exposed
// faces are six nested rings with shaded chamfers along the outer faces.
function axle(loft,bone,s,x,y,d,r){
  const cylinder=(u,v,w)=>bone(u+x,y+w,d+v);
  const section=[[0,.02,.52],[.06,1,.49],[.26,1,.53],[.38,.94,1.25],
                 [.41,.78,1.11],[.36,.75,.44],[.34,.51,.22],[.44,.5,.76],
                 [.5,.45,1.08],[.515,.1,.83],[.515,0,.8]];
  loft(cylinder,section.map(([k,rad])=>[k*r,-rad*r,rad*r,rad*r]),
    (x,y,z,a,b,n)=>[0,0,section[n][2]*(1-.28*a-.5*b+.35*Math.pow(Math.max(0,-.7*a-.7*b),5))],
    {color:s===1?[115,112,104]:[78,74,68],shade:0,count:32});
}
module.exports=axle;
