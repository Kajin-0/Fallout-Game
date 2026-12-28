'use strict';
// Deterministic routes in game units. Lab and audits call exactly the same
// quantizer and atlas lookup as the playable adapter.
const Route02=(()=>{
 const R=typeof module==='object'?require('./runtime.js'):Rig02;
 const add=(x,y)=>[x[0]+y[0],x[1]+y[1]],sub=(x,y)=>[x[0]-y[0],x[1]-y[1]],mul=(x,t)=>[x[0]*t,x[1]*t];
 const len=v=>Math.hypot(...v),clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 function plan(cells,height=148,face=2,first=0){
   const path=[[0,0]];
   for(const d of cells)path.push(add(path.at(-1),R.vectors[d]));
   return {cells,height,face,first,path,duration:320*cells.length};
 }
 function state(p,t){
   const {cells:c,height:h,path,face,first,duration}=p;
   const k=clamp(Math.floor(t/320),0,c.length),u=clamp(t-320*k,0,320),side=(first+k)%2;
   let q,pos=path[k],d;
   if(!c.length||t<0){
     d=face??c[0];q=R.idle(h,d);
   }else if(t<duration){
     d=c[k];q=R.clip(k===0&&face!=null?'s':'w',h,k===0?face??d:c[k-1],d,side,u);
     pos=add(pos,mul(R.vectors[d],u/320));
   }else{
     d=c.at(-1);q=t<duration+320?R.clip('e',h,d,d,side,u):R.idle(h,d);
   }
   return {q,pos,k,d,phase:((Math.max(0,t)+first*320)%640)/640,moving:t>=0&&t<duration};
 }
 function project(pt,h,p=[0,0]){
   return [p[0]+(pt[0]-160)*h/202,p[1]+(pt[1]-261)*h/202+h*.055];
 }
 function cue(p,t){
   if(!p.cells.length||t<0||t>p.duration+160)return null;
   const edge=Math.min(p.cells.length,Math.round(t/320)),side=(p.first+edge)%2,u=t-edge*320;
   const kind=u< -80?'heel':u<=80?'flat':'toe';
   const bearing=p.cells[edge-1]??p.face??p.cells[0];
   const q=edge===0&&p.face!=null?R.idle(p.height,p.face):R.clip('w',p.height,bearing,bearing,side,0);
   return {edge,side,kind,u,q,origin:p.path[edge]};
 }
 function marks(mark,side,h,p){
   const i=6*side,heel=project(mark.slice(i,i+2),h,p),toe=project(mark.slice(i+2,i+4),h,p);
   return {heel,toe,flat:mul(add(heel,toe),.5)};
 }
 return {plan,state,cue,project,marks,add,sub,mul,len,clamp};
})();
if(typeof module==='object')module.exports=Route02;
