"""Recheck the real shaded material controls and unlit finalist masks after
the corrective render pass. Candidate selection is independent of these runs.
"""
from common import *
import evaluate as E,materials
from plan import clip,experiment
def render(dst,params,job):
    dst.mkdir(exist_ok=True,parents=True)
    save(dst/'config.json',dict(params,camera=dict(params['camera'],tile=[320,320])))
    save(dst/'plan.json',job)
    subprocess.run(['bash','blender.sh',str(dst),'production',str(dst/'config.json'),str(dst/'plan.json')],cwd=HERE,check=True)
def apply(work,dest,what):
    checks=dest/'checks'
    if what=='masks':
        variants={'seed':read(HERE/'seed.json')}
        for k,p in [('fit1','fit1/search-result'),('fit2','fit2/search-result'),('fit3','variants/neutral-search')]:
            variants[k]=read(checks/(p+'.json'))['best']
        variants['final-unlit']=read(HERE/'config.json')
        for k,cfg in variants.items():
            out=work/k;render(out,cfg,experiment('targets'))
            data=E.run(out,checks/k,boards=True)
            print('VALIDATED',k,data['splits']['all']['meanIoU'],data['splits']['all']['worst'],flush=True)
    if what=='materials':
        opts={}
        for k in ['untouched','contour','patina','sun','quiet','final']:
            cfg=read(HERE/'config.json' if k=='final' else checks/'variants'/(k+'.json'))
            out=work/('surface-'+k)
            plates=[clip('idle',d,d,0,looks=look) for d,look in [(2,['armor']),(3,['blue']),(0,['armor','blue']),(4,['armor'])]]
            plates.append(clip('walk',4,4,0,214,10,[160]))
            render(out,cfg,dict(clips=plates,samples=20,denoise=True))
            opts['original' if k=='untouched' else k]=out
        materials.board(opts,dest)
if __name__=='__main__':
    for what in sys.argv[3:]:apply(Path(sys.argv[1]),Path(sys.argv[2]),what)
