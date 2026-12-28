"""Render exact world-space bindings. All keys refer to the single source action."""
from pathlib import Path
import bpy,gait,sys,time,math,os,json
from common import read,save,HEAD
def execute(ns):
    job=ns['job'];out=ns['out'];cfg=ns['cfg'];scene=ns['scene'];rig=ns['rig']
    scene.render.threads=int(os.getenv('THREADS',4))
    scene.render.image_settings.color_depth='8'
    scene.render.image_settings.compression=12
    scene.render.resolution_percentage=job.get('percent',100)
    scene.cycles.samples=job.get('samples',12)
    scene.cycles.use_denoising=job.get('denoise',False)
    if scene.cycles.use_denoising:
        scene.cycles.denoiser='OPENIMAGEDENOISE'
        scene.cycles.denoising_prefilter='FAST'
    if job.get('mask',False):ns['unlit']()
    clock=time.perf_counter();cpu=time.process_time()
    total=0
    clips=job['clips']
    path=out/'images';path.mkdir(parents=True,exist_ok=True)
    for ix,item in enumerate(clips):
        mode=item['mode'];i=item['side'];inc=item['inc'];end=item['out']
        size=item['height'];id=item['key'];dt=item['dt']
        poses=gait.track(cfg,inc,end,i,size,mode)
        rows=[]
        for suit in item.get('looks',job.get('looks',['armor','blue'])):
            block=path/suit/id
            if (block/'done.json').is_file() and not job.get('replace',False):continue
            block.mkdir(parents=True,exist_ok=True)
            trace=[];start_cpu=time.process_time();start_wall=time.perf_counter()
            times=item.get('times',[0] if mode=='idle' else range(0,320,dt))
            for t in times:
                q=poses[t//10];k=(t//10+i*32)%64
                if mode=='idle' or (mode=='start' and not t):k=-1
                if mode=='stop':k=-1 if t>=280 else i*32
                dest=block/f'{t:03}.png'
                result=ns['probe'](suit,q,k,t)
                result['time']=t
                result['sourceFrame']=1 if k<0 else 5+k/2
                result['yaw']=q['yaw']
                if job.get('skipImages',False):result['seconds']=0
                else:result['seconds']=ns['render'](dest)
                result['maxResidual']=max(result['mathError'].values())
                result['hipShiftM']=list(q['pelvis'])
                result['footYaw']={side:q['feet'][s][4]+q['yaw'] for side,s in gait.SIDES}
                trace.append(result)
            total+=len(trace)
            data=dict(clip=item,look=suit,frames=trace,renderSeconds=sum(x['seconds'] for x in trace),
               wallSeconds=time.perf_counter()-start_wall,cpuSeconds=time.process_time()-start_cpu,samples=scene.cycles.samples,denoise=scene.cycles.use_denoising,percent=scene.render.resolution_percentage)
            save(block/'done.tmp',data,None);(block/'done.tmp').replace(block/'done.json')
            print('PROGRESS',ix+1,len(clips),suit,id,'count',total,'ms',round(1000*data['renderSeconds']/len(trace)),
              'residual',round(max(x['maxResidual'] for x in trace),4),'sec',round(time.perf_counter()-clock,2),flush=True)
    print('TOTAL',total,'sec',time.perf_counter()-clock,'cpu',time.process_time()-cpu,flush=True)
