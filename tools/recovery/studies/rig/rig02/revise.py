"""Rebake just the keys changed by the shared balance arc in early groups.

One-off production bookkeeping. The final config can also be rendered in
one go with produce.sh. In either case all 32 timings and pivots agree.
"""
from common import *
from library import orders
import gait,shutil,copy
def affected(keys,cfg):
    before=copy.deepcopy(cfg)
    before['walk'].pop('balance',None)
    rows=[]
    for group in keys:
        for item in orders()[group]:
            if item['mode'] not in ('walk','start'):continue
            def solve(c):
                return gait.track(c,item['inc'],item['out'],item['side'],item['height'],item['mode'])
            a,b=solve(before),solve(cfg)
            times=[]
            for i,(old,new) in enumerate(zip(a,b)):
                if old['arms']==new['arms']:continue
                assert 0<i<32 and new['feet']==old['feet'] and new['pelvis']==old['pelvis']
                times.append(i*10)
            if times:rows.append(dict(item,times=times))
    return rows
def merge(master,patch,dest):
    log={'changed':{},'priorCfg':read(master/'config.json'),'cfg':read('config.json')}
    log['groups']=read(patch/'affected.json')['groups']
    for f in sorted((patch/'images').glob('*/*/done.json')):
        suit,key=f.parts[-3:-1]
        new=read(f);path=master/'images'/suit/key
        old=read(path/'done.json')
        assert old['samples']==new['samples']==14 and old['denoise'] and new['denoise']
        changes=[]
        for frame in new['frames']:
            t=frame['time'];i=t//10;prev=old['frames'][i]
            assert prev['time']==t
            assert prev['markers']['soles']==frame['markers']['soles']
            assert prev['markers']['joints']['pelvis']==frame['markers']['joints']['pelvis']
            fn=f'{t:03}.png';source=f.parent/fn
            changes.append(dict(time=t,before=sha(path/fn),after=sha(source)))
            shutil.copyfile(source,path/'revised.tmp')
            (path/'revised.tmp').replace(path/fn)
            old['frames'][i]=frame
        for tag in ['wallSeconds','cpuSeconds']:old[tag]+=new[tag]
        old['renderSeconds']=sum(r['seconds'] for r in old['frames'])
        log['changed'][suit+'/'+key]=changes
        save(path/'done.tmp',old,None);(path/'done.tmp').replace(path/'done.json')
    log['total']=sum(map(len,log['changed'].values()))
    assert log['total']==sum(len(c['times'])*2 for c in read(patch/'affected.json')['clips'])
    save(dest/'checks/production/balance.json',log)
    shutil.copyfile('config.json',master/'config.json')
    print('Merged',log['total'],'updated frames, all planted markers unchanged')
if __name__=='__main__':
    if sys.argv[1]=='plan':
        d=Path(sys.argv[2]);d.mkdir(exist_ok=True,parents=True)
        groups=sys.argv[3:]
        items=affected(groups,read('config.json'))
        save(d/'affected.json',dict(clips=items,groups=groups,samples=14,denoise=True))
        print(len(items),'clips',sum(len(c['times'])*2 for c in items),'drawings')
    elif sys.argv[1]=='merge':merge(*map(Path,sys.argv[2:]))
