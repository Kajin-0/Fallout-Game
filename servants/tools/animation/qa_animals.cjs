'use strict';
// Read the game's atlas selectors and event clocks in an isolated offline
// game. The temporary inputs are restored synchronously in the same task.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');

function observe(size){
  const prior=armorSize,priorAction=state.combat.action;
  const summary={size,tips:[],cells:{},counts:{},checks:0,failures:[]};
  function check(ok,key){
    summary.checks++;
    if(!ok&&summary.failures.length<20)summary.failures.push(key);
  }
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=540;
  const g=canvas.getContext('2d',{willReadFrequently:true});
  function render(frame){
    const [u,v,w,h,px,py]=frame;
    g.clearRect(0,0,540,540);
    combatPages.blit(g,art.rad,u,v,w,h,270-px,270-py,w,h);
    const pixels=g.getImageData(0,0,540,540).data;
    let count=0,hash=0;
    for(let i=3;i<pixels.length;i+=4)if(pixels[i]){
      count++;hash=Math.imul((hash^i^pixels[i-2]^pixels[i]),16777619);
    }
    return [count,hash];
  }
  try{
    armorSize=size;
    const actor={skin:'Vault13Female',attackPose:'punch',dir:1,scale:.95};
    const punch={attacker:actor,kind:'npcPunch',wind:.26,span:.76};
    state.combat.action=punch;
    const first={};
    for(let ms=0;ms<760;ms++){
      punch.t=ms/1000;
      const [clip,key]=cityCast.sample(actor);
      first[key]??=ms;
      check(clip==='punch'&&key>=0&&key<9,'female range '+ms);
    }
    check(first[3]===260&&first[4]===336,'female contact and hold');
    summary.female=first;
    const rat={dir:2,dead:false,hitT:0};
    const bite={attacker:rat,kind:'npcPunch',wind:.25,span:.56};
    state.combat.action=bite;
    const ratKeys={};
    for(let ms=0;ms<560;ms++){
      bite.t=ms/1000;
      const [clip,key]=rats.sample(rat);
      ratKeys[key]??=ms;
      check(clip==='bite'&&key===(ms<110?0:ms<250?1:ms<395?2:3),'rat bite '+ms);
    }
    summary.rat=ratKeys;
    state.combat.action=null;
    for(let i=0;i<3;i++){
      rat.hitT=.28-.095*i;
      check(rats.sample(rat).join()==='hit,'+i,'rat hit '+i);
    }
    rat.dead=true;
    for(let i=0;i<6;i++){
      rat.fallT=.092*i+.0001;
      check(rats.sample(rat).join()==='fall,'+i,'rat dead '+i);
    }
    for(const clip of ['idle','walk','run'])for(let i=0;i<8;i++){
      const d={x:312,y:419,phase:i/8,clip,fleeSteps:1};
      const [kind,key,x,y]=yardDog.sample(d);
      check(kind===clip&&i===key&&x===312&&y===419,'dog '+clip+i);
    }
    for(let d=0;d<6;d++){
      const [dx,dy]=[[42,-32],[84,0],[42,32],[-42,32],[-84,0],[-42,-32]][d];
      const f={hp:10,x:player.x-dx,y:player.y-dy,phase:0};
      function pose(action){
        state.combat.action=action;
        const c={action,active:true,foe:f};
        const p=adultPose31(c);
        if(p.row!==d)throw new Error('Unexpected heading '+d+' to '+p.row);
        if(p.name==='strike'&&p.i===3){
          const [x,y]=stingPoint31(c),z=adultScale31();
          const loc=[(x-p.x)/z,(y-p.y)/z];
          const [,,w,h,a,b]=p.frame;
          check(loc[0]+a>=-5&&loc[0]+a<=w+5&&loc[1]+b>=-5&&loc[1]+b<=h+5,'sting registration '+d);
          if(!summary.tips[d])summary.tips[d]=loc;
        }
        return p;
      }
      function scan(key,span,action){
        let prev='';
        const transitions=[];
        for(let ms=0;ms<span;ms++){
          const p=pose({...action,t:ms/1000});
          const name=p.name+':'+p.i;
          if(name!==prev){transitions.push([ms,p.name,p.i,p.mirror,p.spread]);prev=name}
        }
        summary.counts[d+'/'+key]=transitions;
        return transitions;
      }
      const sting=scan('sting',710,{kind:'sting',wind:.25,span:.71});
      check(sting.length===11&&sting[3][0]===250&&sting[3][1]==='strike'&&sting[3][2]===3,'sting '+d);
      const claw=scan('claw',620,{kind:'claw',wind:.16,span:.62});
      check(claw.some(([at,name,key])=>at===160&&name==='dodge'&&key===4),'claw '+d);
      const miss=scan('dodge',650,{kind:'pistol',wind:.2,span:.65,result:{hit:false}});
      check(miss.filter(t=>t[1]==='dodge').length===9,'dodge '+d);
      const hit=scan('hit',650,{kind:'pistol',wind:.2,span:.65,result:{hit:true},contact:true});
      check(hit.some(t=>t[0]===200&&t[2]===0)&&hit.at(-1)[2]===5,'hit '+d);
      for(const base of [0,4]){
        f.phase=base;
        const step=scan('walk'+base,310,{kind:'scuttle',span:.31,from:{x:0,y:0},to:{x:dx,y:dy}});
        check(step.length===4&&step.every((t,i)=>t[2]===base+i),'scuttle '+d);
      }
      f.prone=true;f.downRow31=d;
      const stand=scan('stand',300,{kind:'stand',span:.3});
      check(stand[0][1]==='back'&&stand.at(-1)[2]===(d===0||d===5?0:3),'stand '+d);
      f.hp=0;f.deathRow=d;f.prone=false;
      const fall=scan('fall',800,{kind:'fall',span:.8});
      check(fall[0][1]===(d===0||d===5?'fall':'hit')&&fall.some(t=>t[0]===400&&t[1]==='back')&&fall.at(-1)[1]==='pool','drop '+d);
      if(d===0||d===5){
        check(fall.filter(t=>t[1]==='bleed').length===4,'pool animation '+d);
        check(fall[0][3]===(d===0),'inherited rear reflection '+d);
      }else{
        check(pose({kind:'fall',t:.46}).spread===.36,'pool radius '+d);
      }
    }
    for(const [k,poses] of Object.entries(adultFrames31)){
      const records=[];
      for(const [d,row] of poses.entries())for(const [i,frame] of row.entries()){
        const sample=render(frame);
        check(sample[0]>100,k+' '+d+' '+i+' empty');
        if(k==='strike'&&i===3){
          const [x,y]=summary.tips[d];
          const alpha=g.getImageData(Math.round(270+x)-1,Math.round(270+y)-1,3,3).data;
          check(alpha.some((n,j)=>j%4===3&&n>=64),'empty tip '+d);
        }
        records.push([d,i,...sample]);
      }
      summary.cells[k]=records;
    }
    check(Object.values(summary.cells).flat().length===204,'204 distinct source addresses');
  }finally{
    armorSize=prior;
    state.combat.action=priorAction;
  }
  return summary;
}

(async()=>{
  const [file,out]=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:[
    '--disable-dev-shm-usage','--allow-file-access-from-files','--autoplay-policy=user-gesture-required']});
  const report={errors:[],runs:[]};
  try{
    const page=await browser.newPage({viewport:{width:1440,height:900},offline:true});
    page.on('pageerror',e=>report.errors.push(e.message.slice(0,100)));
    page.on('request',r=>{if(/^https?:/.test(r.url()))report.errors.push('network')});
    await page.goto(pathToFileURL(path.resolve(file)).href,{timeout:180000});
    await page.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:150000});
    await page.evaluate(()=>{restart();hide()});
    for(const size of [148,214]){
      const result=await page.evaluate(observe,size);
      report.runs.push(result);
      console.log('clocks and atlas',size,result.checks,result.failures);
    }
    assert.deepEqual(report.errors,[]);
    for(const r of report.runs)assert.deepEqual(r.failures,[]);
    assert.deepEqual(report.runs[0].counts,report.runs[1].counts);
  }finally{
    fs.writeFileSync(path.join(out,'families.json'),JSON.stringify(report,null,1));
    await browser.close();
  }
})().catch(e=>{console.error(e.stack.slice(0,850));process.exitCode=1});
