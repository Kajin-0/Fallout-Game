'use strict';
const {plus,minus,mul,dot,cross,unit,rotate,transform,align}=require('./render.cjs');

// In camera space, the right boot is closer, forward is up and to the right.
// The 21 degree orthographic tilt and azimuth match the game field.
const down=[0,.93358,-.35837], right=[.866025,.179185,.46679];
const forward=cross(right,down).map(v=>-v);
const length=v=>Math.hypot(...v);
const rad=degrees=>degrees*Math.PI/180;

// Solve the leg in three dimensions while holding both shell lengths fixed.
// A slight outward pole prevents the legs intersecting in the passing pose.
function leg(bind,hip,target,pole) {
  const [h,k,a]=bind;
  const u=minus(k,h), v=minus(a,k);
  const upper=length(u), lower=length(v);
  const d=minus(target,hip), axis=unit(d);
  const distance=Math.min(length(d),upper+lower-.001);
  const normal=unit(minus(pole,mul(axis,dot(axis,pole))));
  const along=(distance**2+upper**2-lower**2)/(2*distance);
  const lift=Math.sqrt(Math.max(0,upper**2-along**2));
  const knee=plus(hip,plus(mul(axis,along),mul(normal,lift)));
  const ankle=plus(hip,mul(axis,distance));
  return {knee,ankle,thigh:transform(h,hip,align(u,minus(knee,hip))),
    shin:transform(k,knee,align(v,minus(ankle,knee)))};
}
module.exports={leg,rad,down,right,forward};
