"""Pump 07. Normal-speed pointer sequence with an observational Web Audio tap."""
from common import *
import base64,statistics
# Record a second connection from the original speaker and effects buses. Audio
# has already been enabled by the player's first gesture when these are wired.
TAP="""()=>{
const probe=globalThis.pumpTrace={sounds:[],inputs:[],frames:[],began:performance.now(),tracks:{}};
const stamp=()=>performance.now()-probe.began;
const record=async()=>{
 const c=audio.ctx;
 probe.start={at:stamp(),sample:c.currentTime,rate:c.sampleRate};
 for(const key of ['mix','out']){
  const stream=c.createMediaStreamDestination();audio[key].connect(stream);
  const recorder=new MediaRecorder(stream.stream,{mimeType:'audio/webm;codecs=opus',audioBitsPerSecond:160000});
  const chunks=[];
  recorder.ondataavailable=e=>chunks.push(e.data);
  const done=new Promise(ok=>recorder.onstop=()=>{const reader=new FileReader();reader.onload=()=>ok(reader.result.split(',')[1]);reader.readAsDataURL(new Blob(chunks))});
  probe.tracks[key]=()=>{recorder.stop();return done};
  recorder.start();
 }
};
const play=audio.play.bind(audio),bank=audio.bank.play.bind(audio.bank),oneShot=audio._oneShot.bind(audio);
audio._oneShot=(id,pitch)=>{
 const at=audio.ctx.currentTime;
 const result=oneShot(id,pitch);
 if(item)item.source={id,pitch,at,end:audio.ctx.currentTime,sampleRate:audio.samples.get(id).sampleRate};
 return result;
};
let item;
audio.bank.play=(a,id,action)=>{item.mapped=id;return bank(a,id,action)};
audio.play=(id,action)=>{
 if(audio.ctx&&!probe.start)record();
 item={id,action,at:stamp(),sample:audio.ctx?.currentTime,phase:player.phase,xy:[player.x,player.y]};
 probe.sounds.push(item);return play(id,action);
};
for(const type of ['pointerup','keydown'])document.addEventListener(type,e=>{
 const el=e.target.closest('button');
 probe.inputs.push({at:stamp(),type,key:e.key,target:el?.id||el?.className||e.target.id});
},true);
function log(){
 const c=state.combat;
 if(probe.done)return;
 probe.frames.push([stamp(),player.x,player.y,player.phase,heading(player.dir,player.row),poseFor(player,c),player.moving,c.ap,c.turn,modal.open,window.PumpRig?.snapshot?.()?.id||null]);
 requestAnimationFrame(log)
}
requestAnimationFrame(log);
}"""
def begin(pg):pg.evaluate(TAP)
def finish(pg,out,stem):
    out.mkdir(exist_ok=True,parents=True)
    result=pg.evaluate('''async()=>{const p=pumpTrace;p.done=true; const entries=await Promise.all(Object.entries(p.tracks).map(async([key,end])=>[key,await end()]));p.tracks=Object.fromEntries(entries);return p}''')
    import numpy as np
    # Only read the unmodified buffer cache after the recorder has stopped.
    data=pg.evaluate('''()=>Object.fromEntries([...audio.samples].map(([k,v])=>{
       const a=new Uint8Array(v.getChannelData(0).buffer);let r='';
       for(let j=0;j<a.length;j+=24576)r+=btoa(String.fromCharCode(...a.subarray(j,j+24576)));
       return [k,r]
    }))''')
    if data:np.savez_compressed(out/(stem+'-templates.npz'),**{k:np.frombuffer(base64.b64decode(v),dtype='<f4') for k,v in data.items()})
    for name,content in result.pop('tracks').items():
        (out/(stem+'-'+name+'.webm')).write_bytes(base64.b64decode(content))
    result['columns']='wallMs x y phase heading gamePose moving AP turn modalOpen selectedDrawing'.split()
    return result
def play(pg,out,label,pics=True):
    evidence=out/'evidence';checks=out/'checks';story={}
    begin(pg)
    def snap(key):
        now=story[key]=current(pg);print(key,now['cell'],now['d'],now['moving'],now['turn'],now['ap'],now.get('hint'),flush=True)
        if pics:pg.screenshot(path=str(evidence/(label+'-'+key+'.jpg')),type='jpeg',quality=95)
    snap('entry')
    assert not story['entry']['combatOnly'] and not story['entry'].get('ctx')
    click(pg,873,471)
    snap('route')
    pg.wait_for_function('player.moving && player.cell.y<=591')
    snap('diagonal')
    pg.wait_for_function('player.moving && player.cell.x>=789')
    snap('pivot')
    pg.wait_for_function('!player.moving')
    pg.mouse.move(*point(pg,1036,459))
    pg.wait_for_function('!document.querySelector("#hint").hidden')
    pg.wait_for_timeout(140)
    snap('keeper')
    assert story['keeper']['cell']==[873,471] and not story['keeper']['combat']
    pg.locator('#pack').click()
    pg.wait_for_function("modal.open&&modal.classList.contains('inventory')")
    snap('inventory')
    pg.locator('.inv-done').click()
    pg.wait_for_function('!modal.open')
    snap('closed')
    click(pg,789,631)
    pg.wait_for_function('inBattle()&&!player.moving')
    pg.locator('#enemy').hover()
    pg.wait_for_function('!document.querySelector("#hint").hidden')
    pg.wait_for_timeout(140)
    snap('combat')
    assert story['combat']['combatOnly'] and story['combat']['art']=='text'
    pg.mouse.click(*point(pg,747,591),button='right')
    pg.wait_for_function('!state.combat.attackMode')
    click(pg,747,591)
    pg.wait_for_function('!player.moving')
    pg.wait_for_timeout(360);snap('spent')
    pg.locator('#next').click()
    pg.wait_for_function("state.combat.turn!='player'")
    snap('enemy')
    pg.wait_for_function("state.combat.turn==='player' && !state.combat.action && !player.moving")
    pg.wait_for_timeout(420)
    snap('neutral')
    assert story['neutral']['pose']==0 and story['neutral']['ap']==story['combat']['ap']
    result=finish(pg,checks,label)
    result.update(story=story,loadSeconds=pg.loadSeconds)
    save(checks/(label+'.json'),result)
    print('sounds',[(e['id'],e.get('mapped'),round(e['at'])) for e in result['sounds']])
    return result
if __name__=='__main__':
    file,out=map(Path,sys.argv[1:3])
    with chromium() as browser,page(browser,file) as pg:
        play(pg,out,sys.argv[3])
