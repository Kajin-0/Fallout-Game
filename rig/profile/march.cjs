'use strict';
// Orthographic walk action. Distances in model units, 1 unit = 1 projected px
// along the floor. Positive s denotes the leg or arm nearest the camera.
const {joint}=require('./raster.cjs');
const {cos,sin,PI,atan2,hypot,acos}=Math;
const rad=PI/180;
// Match drawSuit(h/222) and the 0.48*h horizontal stride in field.js.
const stepPx=222*.48/8;
function motion(dir,f){
  const idle=f===-1;
  const phase=idle?0:(f+(dir===1?0:4))%8;
  const step=idle?0:cos(phase*PI/4);
  const hipY=idle?156:153.6+2.85*step*step;
  const spine=(idle?0:step*-.085);
  const pelvis=(idle?.05:step*.102);
  const weight=idle?0:sin(phase*PI/4)*2.25;
  const belt=joint(0,hipY,weight,0,pelvis);
  const chest=joint(0,hipY-20,weight,0,spine);
  const head=joint(1.1,hipY-69,weight*.7,idle?0:.018*sin(phase*PI/2),spine*.31);
  function leg(s){
    const j=(phase+(s>0?0:4))%8;
    const footAngle=idle?0:[8,1,0,0,-13,-28,-16,2][j]*rad;
    const clearance=idle?0:[0,0,0,0,0,5.5,8.8,5][j];
    // Contact runs at a constant world velocity through the four stance
    // intervals. During heel and toe roll, fix the active pivot to the floor.
    const push=footAngle<0?31.4:-13.4;
    const sole=15;
    const offset=push*(1-cos(footAngle))-sole*sin(footAngle);
    const travel=j<=4?(2-j)*stepPx:[-37.6,-13,15][j-5];
    const ax=idle?11*dir*s:travel+offset;
    const ay=273-sole*cos(footAngle)+push*sin(footAngle)-clearance;
    const az=s*(idle?24:18);
    const ankle=joint(ax,ay,az,footAngle);
    const [hx,hy,hz]=belt(0,0,17*s);
    const lengthA=55,lengthB=51,dist=hypot(ax-hx,ay-hy,az-hz);
    const swing=atan2(ax-hx,hypot(ay-hy,az-hz));
    const upper=swing+acos(Math.min(1,(lengthA**2+dist**2-lengthB**2)/(2*lengthA*dist)));
    const roll=atan2(az-hz,ay-hy);
    const thigh=joint(hx,hy,hz,upper,0,roll);
    const [kx,ky,kz]=thigh(0,lengthA,0);
    const lower=atan2(ax-kx,hypot(ay-ky,az-kz));
    const shin=joint(kx,ky,kz,lower,0,atan2(az-kz,ay-ky));
    return {thigh,shin,ankle,knee:joint(kx,ky,kz,.5*(upper+lower)),upper,lower};
  }
  function arm(s){
    const ha=idle?-9*rad:(-8-23*step*s)*rad;
    const lag=cos((phase-.32)*PI/4)*s;
    const ea=idle?10*rad:(12-24*lag+6*Math.max(0,-lag))*rad;
    const [x,y,z]=chest(-2,-32,38*s);
    const shoulder=joint(x,y,z,.28*ha,spine*.5);
    const upper=joint(x,y,z,ha,spine*.35,rad*3*s);
    const elbow=upper(0,36,0);
    const fore=joint(...elbow,ea);
    const hand=joint(...fore(0,31,0),ea*.8);
    return {upper,fore,hand,shoulder,elbow:joint(...elbow,.5*(ha+ea)),ha,ea};
  }
  return {leg,arm,head,chest,belt,hipY};
}
module.exports=motion;
