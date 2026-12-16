'use strict';
// Offline capture. Run node tools/motion-demo.cjs with @napi-rs/canvas and
// ffmpeg installed. The game itself requires neither of these tools.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { once } = require('node:events');
const { spawn, execFileSync } = require('node:child_process');
const { createCanvas, loadImage, Path2D, GlobalFonts } = require('@napi-rs/canvas');
const { yard } = require('./yard.cjs');

const root = path.resolve(__dirname,'..'), dist = path.join(root,'dist');
const art = name => path.join(dist,'art', name);
const script = name => fs.readFileSync(path.join(dist,name+'.js'),'utf8');
const fps = 60, width = 1280, height = 720;
const output = path.join(root,'release','Last_Draw_Motion_v9.mp4');

// Replay ordinary player commands. Keep entropy for dust and Foley separate
// from the seeded combat rolls so pixels and sound cannot change the outcome.
function encounter(seed) {
  const world = yard(seed);
  const {game, player, state, cells} = world;
  const cell=(x,y)=>cells.find(q=>q.x===x && q.y===y);
  const c=state.combat;
  const events=[];
  const audio=vm.runInContext('audio',game);
  let time=0, next=.68, move=0, strike=0, ended=null;
  const advance=game.advance;
  let dust=4711;
  game.dust=()=>((dust=Math.imul(dust,1664525)+1013904223>>>0)/2**32);
  const useDust=vm.runInContext('() => {Math.random=dust}', game);
  const useGame=vm.runInContext('() => {Math.random=random}', game);
  game.advance=dt=>{useDust();advance(dt);useGame();};
  game.performance.now=()=>100+1000*time;
  audio.play=(id,action)=>events.push({time,id,action});
  function command() {
    if(time<next || !game.canManage() || ended!==null)return;
    if(!move) {
      move++;
      game.navigate(cell(747,591));
    } else if(move===1) {
      move++;
      game.toggleAttackMode();
      game.navigate(cell(579,751));
    } else if(move===2 || c.ap<3) {
      move++;
      game.endTurn();
    } else {
      const kick=(strike++%2===1) && c.ap>=4;
      if(state.active!==Number(kick))game.cycleItem();
      game.attackTarget();
    }
    next=Infinity;
  }
  function step(frame,draw) {
    time=frame/fps;
    command();
    if(draw)draw(100+1000*time);
    else {game.advance(1/fps);game.battleTick(1/fps);}
    if(!c.active && !c.foe.hp) ended??=time;
    if(game.canManage() && next===Infinity)next=time+(move===1?.41:move===2?.26:.31);
    return ended!==null && time-ended>=1.42;
  }
  return {game,player,state,events,step};
}

// Retain the desktop game's frame function and draw order. Its test harness
// has no canvas, so bind the three functions that close over ctx together.
async function camera(game) {
  const load=name=>loadImage(art(name));
  const [station,keeper,creature,scorpionWalk,...sheets]=await Promise.all([
    'station.png','Enclave.webp','scorpion.png','scorpion-walk.webp',...['ne','e','se','sw','w','nw'].map(d=>'courier-'+d+'.webp')
  ].map(load));
  GlobalFonts.registerFromPath(art('crt.ttf'),'CRT');
  const scene=createCanvas(1672,941), movie=createCanvas(width,height);
  const g=movie.getContext('2d');
  const make=game.document.createElement;
  game.document.createElement=tag=>tag==='canvas'?createCanvas(1,1):make(tag);
  game.layer=scene.getContext('2d');
  game.Path2D=Path2D;
  game.requestAnimationFrame=()=>{};
  const paint=vm.runInContext(`(() => {
    const ctx=layer;
    ${game.drawHex}
    ${game.glow}
    ${script('motion')}
    ${game.frame}
    return {frame,art,splitFrames};
  })()`,game);
  Object.assign(paint.art,{sheets,scorpionWalk,dark:game.stand(keeper,1),creature:paint.splitFrames(creature,4,3)});
  // Recreate the station's edge shading over the final viewport.
  const shade=g.createRadialGradient(640,360,330,640,360,747);
  shade.addColorStop(0,'#170f0300');
  shade.addColorStop(1,'#170f0352');
  const smooth=u=>u<=0?0:u>=1?1:u*u*(3-2*u);
  g.imageSmoothingQuality='high';
  return {
    draw:paint.frame,
    pixels(time) {
      const u=smooth((time-1.72)/3.6);
      const span=1380-705*u, h=span*height/width;
      const left=800-183*u-span/2,top=488+154*u-h/2;
      g.drawImage(station,left,top,span,h,0,0,width,height);
      g.drawImage(scene,left,top,span,h,0,0,width,height);
      g.fillStyle=shade; g.fillRect(0,0,width,height);
      return Buffer.from(movie.data());
    }
  };
}

// Feed the game's own play() and _oneShot() methods a PCM sink. Preserve
// per-event pitch, alternate boots, cue gating and the short wall reflection.
const rate=48000;
function soundtrack(events,duration) {
  const pcm=new Float32Array(Math.ceil(rate*duration));
  let seed=1979;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32);
  const sound=vm.runInNewContext(script('sound')+'\nMath.random=random;new Soundscape()', {document:{hidden:false},random});
  const context={
    currentTime:0,
    createBuffer(channels,n,sampleRate) {
      const data=new Float32Array(n);
      return {sampleRate,getChannelData:()=>data};
    },
    createBufferSource() {
      return {playbackRate:{value:1},connect(){},start() {
        const data=this.buffer.getChannelData(0);
        const speed=this.buffer.sampleRate*this.playbackRate.value/rate;
        const start=Math.round(context.currentTime*rate);
        for(let i=start;i<pcm.length;i++){
          const f=(i-start)*speed, j=Math.floor(f);
          if(j+1>=data.length)break;
          pcm[i]+=data[j]+(data[j+1]-data[j])*(f-j);
        }
      }};
    }
  };
  Object.assign(sound,{enabled:true,ctx:context,last:{}});
  // The select sound uses short oscillators instead of a cached sample.
  sound._voice=(hz,gain,len,wait=0,end=hz,kind='sine',attack=.004)=>{
    let phase=0;
    const start=Math.round((context.currentTime+wait)*rate);
    for(let i=0;i<len*rate && start+i<pcm.length;i++){
      const t=i/rate,env=t<attack?t/attack:Math.pow(.002,(t-attack)/(len-attack));
      phase+=2*Math.PI*hz*Math.pow(end/hz,t/len)/rate;
      const wave=typeof kind==='number'?random()-.5:kind==='triangle'?2*Math.asin(Math.sin(phase))/Math.PI:Math.sin(phase);
      pcm[start+i]+=gain*env*wave;
    }
  };
  for(const e of events){
    context.currentTime=e.time;
    sound.play(e.id,e.action);
  }
  const mix=new Float32Array(pcm.length);
  let bounce=0;
  const delay=Math.round(.132*rate);
  for(let i=0;i<pcm.length;i++){
    bounce+=.215*((i>=delay?pcm[i-delay]:0)-bounce);
    mix[i]=.93*(pcm[i]+.155*bounce);
  }
  return Buffer.from(mix.buffer);
}

async function main(){
  const tmp=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'last-draw-'));
  const video=path.join(tmp,'yard.mp4');
  const world=encounter(48);
  const {draw,pixels}=await camera(world.game);
  const ff=spawn('ffmpeg',['-v','error','-f','rawvideo','-pix_fmt','rgba','-s',width+'x'+height,
    '-r',String(fps),'-i','pipe:0','-an','-c:v','libx264','-threads','4','-preset','veryfast',
    '-crf','16','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709',
    '-color_trc','bt709','-vf','scale=out_color_matrix=bt709',video],
    {stdio:['pipe','ignore','inherit']});
  const closed=once(ff,'close');
  try {
    let frames=0, done=false;
    while(!done && frames<fps*22){
      done=world.step(frames,draw);
      if(!ff.stdin.write(pixels(frames/fps)))await once(ff.stdin,'drain');
      frames++;
    }
    ff.stdin.end();
    const [code]=await closed;
    if(code!==0)throw Error('Video encoding failed');
    const events=world.events,seconds=frames/fps;
    for(const name of ['step','punch','kick','dodge','brace','recoil','victory']){
      if(!events.some(e=>e.id===name))throw Error('Missing action '+name+'. Check the replay seed.');
    }
    const sound=soundtrack(events,seconds);
    const audio='[1:a]aformat=channel_layouts=stereo[fx];'+
      '[2:a]volume=0.14,afade=t=in:d=0.5,afade=t=out:st='+(seconds-1.2)+':d=1.2[score];'+
      '[fx][score]amix=inputs=2:duration=first:normalize=0,alimiter=limit=.95:level=false:latency=true[mix]';
    fs.mkdirSync(path.dirname(output),{recursive:true});
    execFileSync('ffmpeg',['-v','error','-y','-i',video,'-f','f32le','-ar',String(rate),'-ac','1','-i','pipe:0',
      '-ss','20','-i',path.join(dist,'audio','gold-slouch.mp3'),'-filter_complex',audio,
      '-map','0:v','-map','[mix]','-c:v','copy','-c:a','aac','-b:a','192k','-movflags','+faststart',
      '-metadata','title=Last Draw • Pump Station 07','-t',String(seconds),output],{input:sound});
    console.log(world.state.history.join('\n'));
    console.log(events.map(e=>e.time.toFixed(3)+' '+e.id).join(' | '));
    console.log(output,frames+' frames',seconds.toFixed(3)+' s',fs.statSync(output).size+' bytes');
  } finally {
    if(ff.exitCode===null)ff.kill();
    fs.rmSync(tmp,{recursive:true,force:true});
  }
}
main().catch(error=>{console.error(error);process.exitCode=1;});

