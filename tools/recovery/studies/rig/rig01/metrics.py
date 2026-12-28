"""Summarise the saved measurements. Preserve references to every raw trace."""
from pathlib import Path
import json, re, statistics, subprocess, sys
from project import ROOT, HEAD, hashfile
from score import read, save

def git(*args):
    return subprocess.check_output(['git','-C',str(ROOT),*args],text=True,timeout=10).strip()

def builds(checks):
    result={}
    for stage in ('base','candidate'):
        log=checks/(stage+'-test.txt')
        if not log.exists():
            continue  # The capture-only reproduction does not rerun historical builds.
        text=log.read_text()
        one={k:int(re.search(r'(?m)^# '+k+r' (\d+)',text)[1]) for k in ('tests','pass','fail','skipped')}
        assert one['pass']==one['tests'] and one['fail']==0
        html=(checks/(stage+'-build.txt')).read_text()
        one['htmlBytes']=int(re.search(r'html (\d+) bytes',html)[1])
        one['htmlSHA256']=re.search(r'SHA-256 (\w+)',html)[1]
        one['webKey']=re.search(r"key: '([^']+)'",(checks/(stage+'-build:web.txt')).read_text())[1]
        result[stage]=one
    if len(result)==2:
        result['sameRelease']=all(result['base'][k]==result['candidate'][k] for k in ('htmlBytes','htmlSHA256','webKey'))
        assert result['sameRelease']
    return result

def timing(rows):
    assert len(rows)==150
    summary={}
    for rate in ('hz30','hz60','hz120','slow','interrupt'):
        group=[r for r in rows if r['rate']==rate]
        for r in group:
            n=1 if r['interrupt'] else 4
            assert [s['side'] for s in r['steps']]==list('RLRL'[:n])
            assert r['mapped']==['stepAlt','step','stepAlt','step'][:n]
            assert r['charged']==(n if r['active'] else 0)
            assert len(r['cellsAt'])==n and not any(r['neutral'])
        summary[rate]=dict(trials=len(group),maxCueOrCellDelayMs=max(r['delayMs'] for r in group),
            lastUpdateSimMs=max(r['elapsed'] for r in group),lastUpdateWallMs=max(r['wall'] for r in group),
            maxPathErrorPx=max(r['maxPositionError'] for r in group) if rate!='interrupt' else None)
    return dict(source='Unmodified v9 yard, sound dispatcher and movement code. Forced valid paths. FRM timing unavailable.',
        hexMs=320,poseMs=80,cycleMs=640,calculatedEastRootPerHoldPx=84*80/320,
        scheduledCueMs=[160,480,800,1120],cues=['stepAlt','step','stepAlt','step'],
        combatAPPerCell=1,freeAPPerCell=0,combatChargesUpfront=True,neutralIndex=0,
        trials=len(rows),hostileInterruptions=sum(r['interrupt'] for r in rows),
        slowWallIntervalsMs=[16,33,127,16,55,99,17,48],simulationClampMs=75,rates=summary,raw='checks/clock.json')

def contacts(rows):
    assert len(rows)==126
    summary=[]
    for height in (96,148,214):
        for suit,method in dict.fromkeys((r['suit'],r['method']) for r in rows):
            group=[r for r in rows if (r['suit'],r['method'],r['h'])==(suit,method,height)]
            assert [r['heading'] for r in group]==HEAD
            agg=dict(outfit=suit,method=method,height=height)
            for key in ['held','boundary','flatInterval','all','rootJump','display60']:
                top=max(group,key=lambda r:r[key]['peak'])
                agg[key]=dict(mean=statistics.mean(r[key]['mean'] for r in group),
                     peak=top[key]['peak'],worst=top[key]['worst'],start=top['heading'])
            if group[0]['mode']=='route':
                for key in ['seam','turn','stop']:
                    agg[key+'Max']=max(r[key] for r in group)
            summary.append(agg)
    return summary

def build(out):
    checks=out/'checks'
    def check(name):return read(checks/(name+'.json'))
    scores=read(out/'evidence/scores.json')
    manifest=read(out/'atlases/manifest.json')
    proof=check('propagation')
    assert proof['sourceSha256']==hashfile(out/'character.blend')
    assert len(manifest['placements'])==108
    source=dict(branch=git('branch','--show-current'),commit=git('rev-parse','HEAD'),checkout=str(ROOT),
                base=manifest['provenance']['v9'],fit=manifest['provenance']['fitCommit'],
                build='rig/rig01/reproduce.sh',scope='Local checkout and local origin/main at v9. No remote fetch.')
    snapshots=[]
    for i in (1,2,3):
        f=out/'fit'/str(i)/'scores.json'
        if f.is_file():
            sc=read(f)
            snapshots.append(dict(number=i,maskIoU={k:v['iou'] for k,v in sc['neutral'].items()},
                                  walk=sc['splits']['all'],raw=str(f.relative_to(out))))
    walk=scores['splits']['all']
    assert sum(len(v) for v in scores['walk'].values())==48
    rows=check('routes')
    byHeading=[{k:r[k] for k in ['heading','suit','method','held','boundary','flatInterval','all','seam','turn','stop']}
        for r in rows if r['h']==148 and r['method']!='lock']
    top=max(r['flatInterval']['peak'] for r in byHeading if r['suit']!='v9')
    neutral=scores['neutral'];visible=[v['visibleMax'] for v in neutral.values()]
    tests=dict(visibleNeutralMaxPx=dict(target=3,measured=max(visible),passed=max(visible)<=3),
        flatPlant148Px=dict(target=2,measured=top,passed=top<=2))
    for k in ['stanceErrorPercent','shoulderBandErrorPercent']:
        peak=max(abs(v[k]) for v in neutral.values())
        tests[k]=dict(targetAbs=5,maxAbs=peak,passed=peak<=5)
    freq=check('sampling')
    assert check('packing')['identicalJoints'] and len(check('rig')['actions'])==1
    meta=dict(experiment='Last Draw Rig 01',source=source,
        verdict=dict(walk='v9' if walk['v9MeanIoU']>walk['meanIoU'] else 'candidate',criteria=tests),
        reference=check('projection'),settings=read(out/'fit/3/fit.json'),rig=check('rig'),editProof=proof,
        fit=dict(selected=3,maskPasses=snapshots,finalNeutral=neutral,finalWalk=scores['splits'],
            raw='evidence/scores.json',observations='evidence/reference-points.json',projected='atlases/points.json',
            units='Tile px at fixed 202 px armor scale. Blue references fixed at 190 px. Confidence >= 0.5 counted visible.',
            masks='IoU on alpha >= 128. Source masks and point registration fixed across passes. NE/SW walk diagnostic split was not blinded.'),
        timing=timing(check('clock')['all']),playback=dict(
            units='World scene pixels. One observation per 80 ms hold and per instantaneous boundary. All includes transfers and stops.',
            source='Projected boot markers on the rig. v9 observations estimated manually, especially trailing toes. Same foot and pivot across an edge.',
            definitions={'held':'Endpoint distance within a pose','boundary':'Distance immediately across a pose change',
            'flatInterval':'Largest pair distance during two flat holds including the edge, or the stop into neutral',
            'all':'Equal weighting for 16 holds and 16 edges','seam':'8 to 1 at 640 ms','turn':'4 to 5 at 960 ms',
            'stop':'8 to idle at 1280 ms','rootJump':'Instantaneous body motion across each edge',
            'display60':'Root travel over a 60 Hz display interval','bounded':'Max 1 px correction, tapers at turns and stops',
            'lock':'Exposure-held body with calibrated offsets, eased at route endpoints. Diagnostic only.'},
            route=contacts(rows),straight=contacts(check('straight')),byHeading148=byHeading,worst=check('worst'),
            raw=['checks/routes.json','checks/straight.json'],
            sampling=dict(method=freq['method'],worst148=freq['worst148'],raw='checks/sampling.json')),
        packing=check('packing'),atlas='atlases/manifest.json',movie=check('verified'),
        browser=dict(cases=len(check('browser')['cases']),chromium=check('browser')['version'],offline=True,raw='checks/browser.json'),
        builds=builds(checks),estimates=['Decoded memory is width × height × four bytes, excluding overhead.',
        'Support phases, hidden joints, masks, confidence and sole markers are interpretations. No original FRM clock or calibrated cameras.',
        'Playback values measure the specified projected markers. They are not optical measurements of shoe leather.'],
        files={name:dict(bytes=(out/name).stat().st_size,sha256=hashfile(out/name)) for name in
               ['character.blend','comparison.html','walkthrough.mp4','atlases/manifest.json']})
    (out/'metrics.json').write_text(json.dumps(meta,indent=2,ensure_ascii=False,allow_nan=False)+'\n')
    print(meta['source'],meta['verdict'],meta['builds'])

if __name__=='__main__':build(Path(sys.argv[1]))
