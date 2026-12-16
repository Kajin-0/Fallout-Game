'use strict';
// Side view combat action. Exposure 6 aligns with the gameplay event
// (5/15 seconds into a 10/15 second clip). Both boots retain their world marks.
const {joint}=require('./raster.cjs');
const {sin,cos,atan2,acos,PI,hypot}=Math;
const R=PI/180;
module.exports=function guard(dir,f){
  const drive=[0,-.115,-.25,.11,.57,1,.85,.43,.12,0][f];
  const push=Math.max(0,drive);
  const hipY=159+push*9-drive*.8;
  const dx=-1+drive*24;
  const twist=dir*(-.17+.89*drive);
  const bend=-.11-.32*drive;
  const pelvis=joint(dx,hipY,0,0,dir*(-.105+.25*drive));
  const orbit=joint(dx,hipY,0,bend);
  const chest=joint(...orbit(0,-20,0),bend,twist);
  const crown=orbit(1+push*3,-69,0);
  const head=joint(...crown,-.13-.045*drive,twist*.12);
  function leg(s){
    const [x,y,z]=pelvis(0,0,17*s);
    const ax=-s*dir*22,ay=258,az=22*s;
    const L=55,K=51,d=hypot(ax-x,ay-y,az-z);
    if(d>L+K)throw Error('Foot outside reach');
    const a=atan2(ax-x,hypot(ay-y,az-z))+acos((L*L+d*d-K*K)/(2*L*d));
    const thigh=joint(x,y,z,a,0,atan2(az-z,ay-y));
    const [kx,ky,kz]=thigh(0,L,0);
    const b=atan2(ax-kx,hypot(ay-ky,az-kz));
    const shin=joint(kx,ky,kz,b,0,atan2(az-kz,ay-ky));
    return {thigh,shin,knee:joint(kx,ky,kz,(a+b)*.5),ankle:joint(ax,ay,az)};
  }
  function arm(s){
    const active=s*dir===1;
    const far=active&&dir<0;
    const close=1-push;
    const ha=R*(active?[33,25,14,28,39,42,40,35,33,33][f]:[44,48,50,43,33,29,30,37,41,44][f]);
    const ea=R*(active?[141,140,135,115,87,60,72,106,134,141][f]:[137,138,140,138,140,138,139,139,137,137][f])-R*(far?close*7:0);
    // The opposite shoulder rolls forward inside its socket as the arm
    // extends, so both silhouettes reach the same screen-space cue.
    const root=chest(-2+(active?0:6*push),active?-32+(far?8.2:5)*push:-32+3*push,38*s);
    if(far){root[0]+=push*1.1+close*3;root[1]+=push*7}
    if(!active&&s<0){root[0]+=3*close;root[1]+=5;}
    const shoulder=joint(...root,ha*.34+bend*.22,twist*.35);
    const upper=joint(...root,ha,0,-s*(active?.08*push:-.03));
    const wristAngle=ea+R*(active?7-7*push:6);
    const origin=upper(0,36,0);
    const fore=joint(...origin,ea,0,-s*(active?.12+.045*push:.13));
    const hand=joint(...fore(0,31,0),wristAngle,0,-s*.1);
    return {upper,fore,hand,shoulder,elbow:joint(...origin,(ha+ea)*.5)};
  }
  return {leg,arm,head,chest,belt:pelvis,hipY,closed:true};
};
