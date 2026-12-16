'use strict';
// Build the glove around a closed palm. Four knuckles follow the arched
// metacarpal plate, with individual folded finger plates and a tucked thumb.
module.exports=function fist(loft,cast,hand,gain,east){
  const ring=[[-2,-5,5,5],[0,-6,6,6],[4,-8,8,7],[9,-9,9,7.7],
              [12,-9.4,9.4,7.7],[15,-8,8,7.4],[16,-6,6,7]];
  cast(hand,ring,east?
    [[735,456,486],[747,448,495],[763,450,510],[780,449,510],[794,452,512],[802,459,515],[810,459,512]]:
    [[712,568,538],[721,570,531],[733,575,517],[746,579,512],[758,577,513],[769,570,507],[782,557,518]],
    gain,.29,.22,.18);
  function segment(at,rings,metal){
    loft(at,rings,(x,y,z,a,b,n)=>[0,0,gain*(.66+.39*b+.24*a+.62*Math.pow(Math.max(0,.82*b+.54*a),12))*[.44,.91,1.08,.66,.32][n]],
      {color:metal,count:18,shade:.15});
  }
  for(let j=0;j<4;j++){
    const tx=(j-1.5)*4.26;
    const ty=14.8-.42*(j-1.8)**2;
    segment((x,y,z)=>hand(x+tx,y+ty,z),[[-3,-1.6,1.6,6],[-1,-2.06,2.06,7],
      [1.2,-2.03,2.03,8.6],[3.8,-1.9,1.9,7.8],[4.7,-1.4,1.4,4.2]],[123,121,109]);
  }
  segment((x,y,z)=>hand(7.5+x-.24*y,y+6,z+1),[[-2,-2,1,3],[0,-3,3,4],[4,-3.3,3,5],[7,-2,2,4],[8,-1,1,1]],[95,91,80]);
};
