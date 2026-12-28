// Executed in the offline comparison. Draw the actual WebP and sampler at
// the same origin as a hex. Disable contact shadow for the isolation pass.
async spec=>{
 const R=Rig02,Q=Route02,{lib}=walkLab;
 const {side,h,look,a,b,kind,scale,window:period,peak}=spec;
 const n=spec.n??(kind==='start'?0:side?3:2);
 const cells=Array(n).fill(a);
 if(!['stop','interrupt'].includes(kind))cells.push(b,b);
 const route=Q.plan(cells,h,kind==='start'?a:null),origin=route.path[n];
 const [first,last]=period==='flat'?[-80,80]:period==='heel'?[-160,-80]:[80,160];
 const time=new Set([first,last,...peak]);
 for(let x=first;x<=last;x+=5){
   time.add(x);
   if(x%10&&x>first)time.add(x-.000001);
 }
 if(period==='flat')for(const x of [-1,-.000001,.000001,1])time.add(x);
 for(const x of [...time])if(x<first||x>last)time.delete(x);
 const stamps=[...time].sort((a,b)=>a-b),edge=n*320;
 const loaded=new Set();
 for(const t of stamps){
    const {q}=Q.state(route,edge+t);
    loaded.add(look+'/'+R.sample(q,10).id);
 }
 await Promise.all([...loaded].map(id=>lib.load(id)));
 const canvas=document.createElement('canvas');
 canvas.width=180*scale;canvas.height=128*scale;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 ctx.scale(scale,scale);
 ctx.imageSmoothingQuality='high';
 const picks=[];
 for(const t of stamps){
    const {q,pos}=Q.state(route,edge+t),row=lib.lookup(look,q);
    if(!row.bmp)throw Error(row.id+' unavailable');
    const p=Q.add([90,72],Q.sub(pos,origin)),o=Q.add(p,[row.p.dx,row.p.dy]);
    ctx.clearRect(0,0,180,128);
    R.draw(ctx,row,...p,h,null,false);
    const {heel,toe,flat}=Q.marks(row.mark,side,h,o);
    picks.push({t,total:edge+t,p,o,id:row.id,plate:row.p.ms,heel,toe,flat,
       png:canvas.toDataURL('image/png').split(',')[1]});
 }
 return {picks,edge,period,scale,loaded:[...loaded],stats:{...lib.stats}};
}
