// Install only after startup. DOM events are genuine Chromium mouse inputs.
// A software pointer substitutes for the OS pointer omitted by screenshots.
// Neither this driver nor the pointer is part of the handoff's playable HTML.
seed=>{
 const fps=60,base=3000;
 let time=base,number=0,rand=seed,timer=0,down=false;
 const queue=new Map(),starts=new WeakMap(),calls=[],taps=[],story=[];
 const originalNow=performance.now.bind(performance);
 if(typeof yardFrame!=='function')throw Error('The game frame function was not captured');
 Math.random=()=>((rand=(Math.imul(rand,1664525)+1013904223)>>>0)/4294967296);
 Object.defineProperty(performance,'now',{configurable:true,value:()=>time});
 previous=base-45;
 const later=window.setTimeout.bind(window),clear=window.clearTimeout.bind(window);
 window.setTimeout=(fn,delay,...args)=>{
   if(typeof fn!=='function'||![215].includes(delay)&&!(delay>=2800&&delay<3651))return later(fn,delay,...args);
   const k=--timer;queue.set(k,{end:time+delay,call:()=>fn(...args)});return k;
 };
 window.clearTimeout=k=>k<0?queue.delete(k):clear(k);
 const originalPlay=audio.play.bind(audio);
 audio.play=(id,action)=>{
   calls.push({frame:number,time:number/fps,id,action:action??null,phase:player.phase,x:player.x,y:player.y});
   return originalPlay(id,action);
 };
 const ptr=document.createElement('div');
 ptr.setAttribute('aria-hidden','true');ptr.setAttribute('popover','manual');
 ptr.style.cssText='pointer-events:none;position:fixed;inset:0 auto auto 0;overflow:visible;background:none;border:0;outline:none;margin:0;padding:0;line-height:0;width:24px;height:28px;z-index:10000';
 ptr.innerHTML='<svg width="24" height="28" viewBox="0 0 24 28"><path d="M2 2 L2 22 L8 16.8 L12.3 26 L16.3 24 L12 15 L20.6 14.8 Z" fill="#e1dabe" stroke="#201e18" stroke-width="1.7" stroke-linejoin="round"/></svg>';
 document.body.append(ptr);ptr.showPopover();
 let x=-45,y=-45,shown=false;
 for(const name of ['pointermove','pointerdown','pointerup'])document.addEventListener(name,e=>{
   x=e.clientX;y=e.clientY;
   if(name==='pointermove')return;
   down=name==='pointerdown';
   taps.push({frame:number,name,button:e.button,target:e.target.closest('button')?.id||e.target.className?.baseVal||e.target.id||String(e.target.className),x,y});
 },true);
 function setup(frameIndex){
   number=frameIndex;time=base+number*1000/fps;
   for(const [k,v] of queue)if(v.end<=time){queue.delete(k);v.call()}
 }
 function tick(){
    const callback=yardFrame;window.yardFrame=null;callback(time);
    if(!window.yardFrame)throw Error('Dropped callback');
    if(modal.open!==shown){
       ptr.hidePopover();ptr.showPopover();shown=modal.open;
    }
    ptr.style.transform='translate('+(x-2)+'px,'+(y-2)+'px) scale('+(down?.85:1)+')';
    ptr.style.opacity=getComputedStyle(document.getElementById('reticle')).display==='none'?1:0;
    for(const a of document.getAnimations()){
       if(!starts.has(a)){a.pause();starts.set(a,time)}
       a.currentTime=time-starts.get(a);
    }
    const shot=PumpRig.snapshot();
    story.push([number,player.x,player.y,player.phase,player.moving,shot.id,shot.fallback||false,
      state.combat.turn,state.combat.ap,state.combat.action?.kind||null,modal.open,shot.shift??null]);
    return {miss:shot.misses,modal:modal.open};
 }
 function result(){return {events:calls,inputs:taps,story,stats:{...PumpRig.stats},audio:audio.trackReady}}
 window.recordYard={setup,tick,result,realNow:originalNow};
}
