// Offline Web Audio at the exact time of the captured command. Keep the
// project's Soundscape, its existing bounce, loop, .18 score, noise and wind.
// The one intercepted API is the offline scheduling clock. No new samples.
async plan=>{
 const sr=48000,original=window.AudioContext,rate=plan.fps;
 const offline=new OfflineAudioContext(3,Math.round(plan.seconds*sr),sr);
 const report=[],wind=[],tones=new Map(),refs={};
 let at=plan.events[0].time,seed=161207,tag=null;
 const random=Math.random;
 Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const clock=new Proxy(offline,{get(obj,key){
    if(key==='currentTime')return at;
    if(key==='createBufferSource')return ()=>{
       const s=obj.createBufferSource(),start=s.start.bind(s);
       s.start=(time=at,...args)=>{
          if(tag&&s.buffer&&s.buffer.numberOfChannels===1){
             if(!tones.has(s.buffer))tones.set(s.buffer,tones.size);
             report.push({...tag,scheduled:time,source:tones.get(s.buffer),speed:s.playbackRate.value,sourceRate:s.buffer.sampleRate});
          }
          return start(time,...args);
       };
       return s;
    };
    const prop=Reflect.get(obj,key,obj);
    return typeof prop==='function'?prop.bind(obj):prop;
 }});
 let audio;
 try{
    window.AudioContext=function(){return clock};
    audio=new Soundscape();
    audio._init();audio.enabled=true;
    // A third, analysis-only channel records the project synth voices
    // (select is an oscillator + noise event). Only L/R enter the movie.
    const split=offline.createChannelSplitter(2),join=offline.createChannelMerger(3);
    audio.out.disconnect();audio.out.connect(split);
    split.connect(join,0,0);split.connect(join,1,1);join.connect(offline.destination);
    const regular=audio.mix,sourceTap=offline.createGain(),mono=offline.createGain();
    mono.channelCount=1;mono.channelCountMode='explicit';
    sourceTap.connect(regular);sourceTap.connect(mono);mono.connect(join,0,2);
    const voice=audio._voice.bind(audio);
    audio._voice=(...args)=>{
       if(tag&&report.at(-1)?.frame!==tag.frame)report.push({...tag,scheduled:at,source:'voice-'+tag.frame,speed:1,sourceRate:sr});
       audio.mix=tag?sourceTap:regular;
       voice(...args);audio.mix=regular;
    };
    window.AudioContext=original;
    audio.out.gain.setTargetAtTime(1,at,.015);
    audio.out.gain.setValueAtTime(1,plan.seconds-.85);
    audio.out.gain.linearRampToValueAtTime(0,plan.seconds-.015);
    await audio._startMusic(window.LAST_DRAW_MUSIC);
    if(!audio.trackReady)throw Error('Music did not decode in the offline graph');
    let ambient=at;
    const gust=()=>{at=ambient;wind.push(at);audio._yard();clearTimeout(audio.next);ambient=audio.gustAt};
    for(const e of plan.events){
       if(Math.abs(e.frame/rate-e.time)>1e-5)throw Error('Event on wrong frame');
       while(ambient<e.time)gust();
       tag=e;at=e.time;audio.play(e.id,e.action);tag=null;
    }
    while(ambient<plan.seconds)gust();
    const buffer=await offline.startRendering();
    const encode=data=>{
       const a=new Uint8Array(data.buffer,data.byteOffset,data.byteLength);
       let result='';
       for(let j=0;j<a.length;j+=24576)result+=btoa(String.fromCharCode(...a.subarray(j,j+24576)));
       return result;
    };
    for(const [tone,i] of tones)refs[i]=encode(tone.getChannelData(0));
    for(const e of report)if(typeof e.source==='string'){
       const i=Math.round(e.scheduled*sr);
       refs[e.source]=encode(buffer.getChannelData(2).subarray(i,i+sr*.15));
    }
    const a=buffer.getChannelData(0),b=buffer.getChannelData(1),pcm=new Float32Array(a.length*2);
    for(let i=0;i<a.length;i++){pcm[2*i]=a[i];pcm[2*i+1]=b[i]}
    window.movieAudio=(start,n)=>encode(pcm.subarray(start*2,(start+n)*2));
    return {sr,channels:2,report,refs,frames:a.length,score:audio.trackReady,wind};
 } finally{
    if(audio)clearTimeout(audio.next);
    window.AudioContext=original;Math.random=random;
 }
}
