'use strict';
// Offline, disposable browser. The preview cannot dispatch actor actions.
const {chromium}=require('playwright');
const {resolve,join,basename}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const [input,output,subject='Vault',key='knife/Thrust']=process.argv.slice(2);

function playChecks(){
  const panel=document.querySelector('#a01Field');
  const [prev,play,next,turn,speed,close]=panel.querySelectorAll('button');
  const heading=panel.querySelector('output');
  const params=new URLSearchParams(location.hash.slice(1));
  const name=params.get('actor'),key=params.get('clip');
  const actor=A01_BANK.actors.find(x=>x.id===name);
  const clip=actor.clips.find(x=>x.id===key);
  const stateView=()=>JSON.stringify([state.bag,state.active,state.hp,state.combat.ap,
        state.appearance,player.x,player.y,player.dir,player.moving,player.phase,state.history]);
  const pre=stateView();
  if(play.textContent==='Pause')play.click();
  const control=maleMotion.sample();
  const checks=[];
  function check(ok,label){if(!ok)throw Error(label);checks.push(label)}
  check(control?.a01&&control.skin===name&&control.pose===key,'matching preview sample');
  check(play.textContent==='Play'&&speed.textContent==='0.25×','selected clock');
  const p=heading.textContent;
  next.click();check(p!==heading.textContent,'advance');
  prev.click();check(p===heading.textContent,'reverse');
  speed.click();check(speed.textContent==='0.5×','change speed');
  if(clip.turn){
    const expected=key.endsWith('Left')?-1:1;
    check(clip.turn===expected,'direction of pivot');
    for(let n=1;n<=6;n++){
      for(let i=0;i<clip.frames.length;i++)next.click();
      check(maleMotion.sample().row===(1+expected*n+6)%6,'adjacent handoff '+n);
    }
    check(heading.textContent===p,'complete revolution retains the selected frame');
    for(let i=0;i<clip.frames.length;i++)prev.click();
    check(maleMotion.sample().row===(1-expected+6)%6,'reverse handoff');
    for(let i=0;i<clip.frames.length;i++)next.click();
    check(stateView()===pre,'turn without mutating the live direction');
  }
  const old=ctx.drawImage;
  const calls=[];
  const samples=[];
  try{
    ctx.drawImage=function(im,...args){
      calls.push([im.currentSrc.split('/').pop(),...args]);
      return old.apply(this,arguments);
    };
    ctx.save();
    ctx.resetTransform();
    for(let d=0;d<6;d++){
      const frame=maleMotion.sample();
      check(frame.row===(d+1)%6,'heading '+d);
      const i=Number(heading.textContent.match(/(\d+)\//)[1])-1;
      const cell=clip.frames[i][frame.row],expected=cell[0].split('/').pop();
      calls.length=0;
      maleMotion.stage(frame,156,200,148);
      const a=calls.at(-1);
      check(a&&a[0]===expected&&cell.slice(1,5).every((x,j)=>a[j+1]===x),'source '+d);
      check(Math.abs(a[7]/cell[3]*cell[7]-actor.ppm148)<.001,'scale '+d);
      check(Math.abs(a[5]+cell[5]*a[7]/cell[3]-156)<.001&&
            Math.abs(a[6]+cell[6]*a[8]/cell[4]-200)<.001,'registration '+d);
      if(cell[8])check(calls.length>=2&&calls.at(-2)[0]===cell[8][0].split('/').pop(),'shadow '+d);
      samples.push({row:frame.row,i,draws:calls.slice()});
      turn.click();
    }
  }finally{ctx.drawImage=old;ctx.restore()}
  for(const [obj,name,v] of [[player,'moving',true],[state.combat,'active',true],
      [state.combat,'action',{}],[state.combat,'death',{}],[state,'room',true]]){
    const old=obj[name],had=Object.hasOwn(obj,name);
    try{
      obj[name]=v;
      check(!maleMotion.sample()?.a01,'yield to '+name);
    }finally{if(had)obj[name]=old;else delete obj[name]}
  }
  check(maleMotion.sample()?.a01,'resume after action');
  check(stateView()===pre,'inventory, AP, pose, route, appearance and journal intact');
  const goal=Math.min(4,clip.frames.length-1);
  for(let n=0;n<clip.frames.length;n++){
    const i=Number(heading.textContent.match(/(\d+)\//)[1])-1;
    if(i===goal)break;
    next.click();
  }
  return {name,key,checks,samples,meta:heading.textContent,
     cues:audio.bank.clips.size+(audio.bank.extras32?.size||0),
     width:document.documentElement.scrollWidth};
}

async function verify(){
  fs.mkdirSync(output,{recursive:true});
  const url=pathToFileURL(resolve(input)).href;
  const hash=new URLSearchParams({actor:subject,clip:key,d:1,i:4,s:.25});
  const report={file:basename(input),subject,key,errors:[],requests:[],field:[]};
  const save=()=>fs.writeFileSync(join(output,'field.json'),JSON.stringify(report,null,1));
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,
    args:['--disable-dev-shm-usage','--allow-file-access-from-files','--autoplay-policy=user-gesture-required']});
  try{
    const page=await browser.newPage({offline:true,viewport:{width:1480,height:930}});
    page.on('pageerror',e=>report.errors.push(e.message.slice(0,120)));
    page.on('console',e=>{if(e.type()==='error')report.errors.push(e.text().slice(0,125))});
    page.on('requestfailed',r=>report.errors.push(r.url().split('/').pop().slice(-90)));
    page.on('request',r=>{
      if(/^https?:/.test(r.url()))report.requests.push('network');
      if(r.url().startsWith('file:'))report.field.push(r.url().split('/').pop().slice(0,144));
    });
    const boot=Date.now();
    await page.goto(url+'?motionLab=1&a01=1#'+hash,{timeout:320000});
    await page.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:280000});
    report.ready=Date.now()-boot;save();
    await page.waitForSelector('#a01Field',{timeout:80000});
    report.controls=await page.evaluate(playChecks);
    assert.equal(report.controls.cues,input.includes('Private')?82:0);save();
    await page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))));
    await page.screenshot({path:join(output,'preview.png'),timeout:85000});
    await page.getByRole('button',{name:'Resume game'}).click();
    report.after=await page.evaluate(()=>{
      const same=maleMotion.sample===GateMotionLab.sample;
      const accepted=GateMotionLab.play('Forward','Vault',2);
      const down=maleMotion.sample();
      GateMotionLab.stop();
      return {same,accepted,pose:down?.pose,hidden:!document.querySelector('#a01Field'),nil:maleMotion.sample()===null};
    });
    assert.deepEqual(report.after,{same:true,accepted:true,pose:'body/Forward:0',hidden:true,nil:true});
    await page.screenshot({path:join(output,'restored.png'),timeout:85000});
    assert.deepEqual(report.errors,[]);assert.deepEqual(report.requests,[]);
    report.pass=true;
    console.log(report.file,subject,key,report.controls.checks.length,'checks',report.ready,'ms',report.controls.cues,'cues');
  }finally{save();await browser.close()}
}
verify().catch(e=>{console.error(e.stack.slice(0,960));process.exitCode=1});
