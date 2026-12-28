"""What a player sees on the first keeper click, without capture overhead."""
import re
from common import *
from listen import stats
import numpy as np

MONITOR="""()=>{
  let zero;
  const q=window.firstClick={frames:[],steps:[],long:[],setup:{}};
  const now=()=>performance.now();
  new PerformanceObserver(list=>{
    for(const r of list.getEntries())if(zero&&r.startTime+r.duration>=zero)q.long.push([r.startTime-zero,r.duration])
  }).observe({type:'longtask'});
  const startMusic=audio._startMusic.bind(audio),on=audio.setEnabled.bind(audio),play=audio.play.bind(audio);
  audio._startMusic=url=>{
    const t=now(),a=startMusic(url);
    q.setup.startMusic=now()-t;
    a.then(()=>q.setup.readyAt=now()-zero);
    return a;
  };
  audio.setEnabled=flag=>{const t=now(),res=on(flag);q.setup.setEnabled=now()-t;return res};
  audio.play=(id,act)=>{
    if(id==='step'||id==='select')q.steps.push([id,act,now()-zero,player.phase*640]);
    return play(id,act)
  };
  window.addEventListener('pointerup',()=>{if(!zero)zero=now()},true);
  const probe=t=>{
    if(zero&&q.steps.length){
      const s=window.PumpRig?.snapshot();
      q.frames.push([t-zero,now()-zero,player.phase*640,player.x,player.y,s?.id||null]);
      if(!player.moving){
        q.end=[player.cell.x,player.cell.y];q.active=audio.enabled;
        q.cache=window.PumpRig?.stats;return;
      }
    }
    requestAnimationFrame(probe)
  };
  requestAnimationFrame(probe)
}"""

def test(dest):
    source=ROOT/'dist/sound.js'
    fragment=re.search(r'  async _startMusic\(url\) \{[\s\S]*?\n  \}',source.read_text())[0]
    record={}
    with chromium() as b:
        for tag in ('v9','originalLoader','delivered'):
            file=ROOT/'release/Last_Draw_v9.html' if tag=='v9' else dest/'playable.html'
            with page(b,file,timeout=95000) as pg:
                if tag=='originalLoader':pg.evaluate('()=>{audio._startMusic=({'+fragment+'})._startMusic}')
                assert pg.evaluate('!audio.enabled&&!audio.ctx')
                pg.evaluate(MONITOR)
                click(pg,873,471)
                pg.wait_for_function('firstClick.end && audio.trackReady && firstClick.setup.readyAt',timeout=14000)
                data=pg.evaluate('firstClick')
                assert data['end']==[873,471] and len(data['steps'])==7 and data['active']
                assert ''.join(e[1] for e in data['steps'][1:])=='RLRLRL'
                if tag!='v9':assert data['cache']['misses']==0 and not data['cache']['failed']
                frames=data['frames']
                times=np.array([z[0] for z in frames])
                data['summary']=dict(readySeconds=pg.loadSeconds,frames=len(frames),interval=stats(list(np.diff(times))),
                    selectAfterMs=data['steps'][0][2],firstFrameMs=frames[0][1],firstMovementMs=next(z[1] for z in frames if z[3]!=579 or z[4]!=671),
                    clickToArrivalMs=frames[-1][1],firstContactPhaseMs=data['steps'][1][3],music=data['setup'])
                print(tag,data['summary'],flush=True)
                record[tag]=data
    evidence=dict(method='The same normal-speed pointer click in fresh offline contexts, with no menu or mute activation, MediaRecorder, screenshot or pixel readback during movement. The originalLoader control on the same playable uses the unchanged dist/sound.js _startMusic function before the click. The delivered player runs with its own loader. Measurements are single observations on one host. Browser audio device startup, animation frames and decoding time vary. Long tasks are main thread callbacks of at least 50 ms. Each frame lists rAF time, wall observation time, phase in ms, x, y and drawing. All times are measured from initial pointer release.',page=sha(dest/'playable.html'),sound=sha(source),observations=record)
    save(dest/'checks/first-click.json',evidence)
if __name__=='__main__':test(Path(sys.argv[1]))
