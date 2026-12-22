'use strict';
// Run with a packed file or index.html. Require gesture policy even for local playback.
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url');
const assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,
    args:['--disable-dev-shm-usage','--autoplay-policy=user-gesture-required']});
  try {
    for(const fallback of [false,true]){
      const p=await browser.newPage({offline:true}),errors=[];
      p.on('pageerror',e=>errors.push(e.message.slice(0,200)));
      await p.addInitScript(block=>{
        window.starts=window.devices=0;
        const AC=window.AudioContext;
        window.AudioContext=class extends AC {
          constructor(...args){
            if(block&&!navigator.userActivation.isActive)throw Error('Gesture required');
            super(...args);
            window.devices++;
          }
        };
        for(const proto of [AudioBufferSourceNode.prototype,OscillatorNode.prototype]){
          const start=proto.start;
          proto.start=function(...args){window.starts++;return start.apply(this,args)};
        }
      },fallback);
      // Exercise construction rejection on the small modular edition.
      const file=fallback?path.join(__dirname,'../index.html'):process.argv[2];
      await p.goto(pathToFileURL(file).href,{timeout:90000});
      await p.waitForFunction(()=>typeof ready!=='undefined'&&ready&&modal.open);
      assert.deepEqual(await p.evaluate(()=>[audio.enabled,starts,devices,audio.ctx?.state||null]),
        [false,0,+!fallback,fallback?null:'suspended']);
      const mute=()=>p.keyboard.press('m');
      if(fallback){
        await mute();
        await p.locator('[data-csturn]').first().click();
        assert.deepEqual(await p.evaluate(()=>[wantSound,starts,devices]),[false,0,0]);
        await mute();
      }else{
        await p.evaluate(()=>{
          window.cues=[];
          const play=audio.play;
          audio.play=function(...args){cues.push([args[0],this.enabled]);return play.apply(this,args)};
        });
        await p.locator('#modal .choices button').first().click();
        assert.deepEqual(await p.evaluate(()=>cues[0]),['ui',true]);
      }
      const live=()=>p.waitForFunction(()=>audio.enabled&&audio.ctx?.state==='running'&&audio.trackReady);
      const silent=()=>p.waitForFunction(()=>audio.ctx.state==='suspended',null,{polling:25});
      await live();
      await p.evaluate(()=>{window.meter=audio.ctx.createAnalyser();audio.out.connect(meter)});
      const peak=await p.waitForFunction(()=>{
        const a=new Float32Array(meter.fftSize);
        meter.getFloatTimeDomainData(a);
        const peak=Math.max(...a);
        return peak>.0001&&peak;
      });
      await mute();await silent();await mute();await live();
      await mute();await mute();await live();
      const visible=on=>p.evaluate(v=>{
        if(v)delete document.hidden;
        else Object.defineProperty(document,'hidden',{configurable:true,value:true});
        document.dispatchEvent(new Event('visibilitychange'));
      },on);
      await visible(false);await silent();await visible(true);await live();
      assert.equal(await p.evaluate(()=>devices),1);
      assert.deepEqual(errors,[]);
      console.log({fallback,peak:await peak.jsonValue(),starts:await p.evaluate(()=>starts),errors});
      await p.close();
    }
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
