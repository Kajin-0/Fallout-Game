'use strict';
// Exercise the unmodified game clock and cue dispatcher against the same
// directions as the visual presentation. No DOM or network dependency.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const {yard}=require('../../tools/yard.cjs');
const A=require('./motion.js');
const source=name=>fs.readFileSync(path.resolve(__dirname,'../../dist/'+name+'.js'),'utf8');
function trace(d,dt,h,active,interrupt=false){
  const {game:g,player:p,state:s,cells}=yard(26);
  vm.runInContext(source('motion'),g);g.positionFoe=()=>{};
  const order=A.route(d);
  const plus=(cell,r)=>cell.near.find(n=>n.x===cell.x+A.vectors[r][0]&&n.y===cell.y+A.vectors[r][1]);
  const paths=cells.map(c=>{
    const list=[c];
    for(const r of order){const n=plus(list.at(-1),r);if(!n)return null;list.push(n)}
    return list;
  }).filter(Boolean);
  const score=list=>Math.hypot(list[1].x-705,list[1].y-591);
  paths.sort((a,b)=>score(a)-score(b));
  const path=interrupt?paths.find(p=>cells.some(f=>!p.includes(f)&&!f.near.includes(p.at(-1))&&
    g.findPath(p[0],f).length===6&&g.findPath(p[1],f).length===5)):paths[0];
  const c=s.combat,start=path[0],finish=path.at(-1);
  const foe=cells.find(f=>!path.includes(f)&&!f.near.includes(finish)&&
    (interrupt?g.findPath(start,f).length===6&&g.findPath(path[1],f).length===5:active||path.every(v=>g.findPath(v,f).length>5)));
  assert.ok(foe);
  Object.assign(c.foe,{x:foe.x,y:foe.y,cell:foe});
  Object.assign(p,{x:start.x,y:start.y,cell:start,dir:1,row:1,phase:0,moving:false,step:-1});
  g.setSize(h);
  const steps=[],mapped=[],cellsAt=[],playback=[];
  const sound=vm.runInNewContext(source('sound')+';new Soundscape()',{document:{hidden:false}});
  Object.assign(sound,{ctx:{currentTime:0},enabled:true,last:{},bank:{play:(_,id)=>{mapped.push(id);return true}}});
  let elapsed=0,wall=0,frames=0;
  const audio=vm.runInContext('audio',g);
  audio.play=(id,side)=>{
    if(id!=='step')return;
    steps.push({side,sim:elapsed,wall});sound.ctx.currentTime=wall/1000;sound.play(id,side)
  };
  const idleOut=g.poseFor(p,c);
  if(active)g.startCombat();
  const oldAP=c.ap;
  // Bypass the shortest path picker to force this valid 3 + 1 hex route.
  if(active)g.moveCombat(path.slice(1));
  else {g.testPath=path.slice(1);vm.runInContext('route=testPath;player.moving=true',g)}
  const charged=oldAP-c.ap;
  let prev=p.cell,direction=-1,maxPositionError=0,maxInterval=0;
  while(p.moving&&frames<500){
    const display=Array.isArray(dt)?dt[frames%dt.length]:dt;
    const delta=Math.min(display,75); // field.frame's wall time cap
    elapsed+=delta;wall+=display;maxInterval=Math.max(maxInterval,delta);frames++;
    g.advance(delta/1000);
    if(prev!==p.cell){cellsAt.push({sim:elapsed,wall,xy:[p.cell.x,p.cell.y]});prev=p.cell}
    if(!interrupt)maxPositionError=Math.max(maxPositionError,A.norm(A.sub([p.x-start.x,p.y-start.y],A.clock(elapsed,d).p)));
    const next=g.heading(p.dir,p.row);
    if(next!==direction){direction=next;playback.push({heading:A.directions[next],at:elapsed})}
  }
  const lastDir=direction,stop=g.poseFor(p,c),beforeEntry=[p.x,p.y];
  if(!active&&!interrupt)g.startCombat();
  const entry=g.poseFor(p,c);
  g.advance(.06);g.battleTick(.06);
  const settled=g.poseFor(p,c);
  assert.equal(g.heading(p.dir,p.row),lastDir);
  assert.deepEqual([p.x,p.y],beforeEntry);
  const n=interrupt?1:4;
  assert.equal(c.active,true);assert.equal(p.moving,false);
  assert.equal(cellsAt.length,n);assert.equal(charged,active?n:0);
  assert.deepEqual([idleOut,stop,entry,settled],[0,0,0,0]);
  assert.deepEqual(steps.map(e=>e.side),['R','L','R','L'].slice(0,n));
  assert.deepEqual(mapped,['stepAlt','step','stepAlt','step'].slice(0,n));
  assert.equal(p.cell,path[n]);assert.ok(maxPositionError<.001);
  const lags=steps.map((e,i)=>e.sim-160-i*320).concat(cellsAt.map((e,i)=>e.sim-320-i*320));
  assert.ok(Math.max(...lags)<=maxInterval+.001&&Math.min(...lags)>-.001);
  return {heading:A.directions[d],h,active,interrupt,frames,elapsed,wall,charged,steps,mapped,cellsAt,
    playback,neutral:[idleOut,stop,entry,settled],maxPositionError,delayMs:Math.max(...lags),path:path.map(v=>[v.x,v.y])};
}
function run(){
  const all=[],starts=[];
  for(let d=0;d<6;d++){
    for(const h of [96,148,214])for(const [label,dt] of Object.entries({hz30:1000/30,hz60:1000/60,hz120:1000/120,slow:[16,33,127,16,55,99,17,48]})){
      for(const active of [true,false]){
        const rec=trace(d,dt,h,active);all.push({rate:label,...rec});
        if(h===148&&active&&label==='hz60')starts.push(rec.path[0])
      }
    }
    const rec=trace(d,1000/60,148,false,true);if(rec)all.push({rate:'interrupt',...rec});
  }
  return {starts,all};
}
module.exports={run,trace};
if(require.main===module){
  const data=run();
  if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(data,null,2));
  console.log(data.starts,data.all.length,'real yard trials',data.all.filter(x=>x.rate==='interrupt').length,'hostile entries');
}
