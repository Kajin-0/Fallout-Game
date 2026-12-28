"""Derive the handoff numbers from the actual library, logs and captures."""
from common import *
from datetime import datetime,timezone
from collections import Counter
import re
from evaluate import E,ref
from pack import get
from plan import clip

def select(x,keys):
    return {k:x[k] for k in keys.split()}

def distribution(seq):
    v=sorted(seq);n=len(v)
    return dict(n=n,min=v[0],p50=v[math.ceil(.5*n)-1],p95=v[math.ceil(.95*n)-1],max=v[-1])

def attach_position(rec):
    """Index the exact bracket on the viewer's clock and the test clock."""
    kind,a,b,foot,suit,h,hz=rec['id'].split('/')
    # The motion matrix places its measurement edge at 320 ms, except
    # starts. The viewer uses a neutral first step and 2 or 3 incoming cells.
    edge=0 if kind=='start' else 320
    n=0 if kind=='start' else 3 if foot=='R' else 2
    cells=[a]*n
    if kind not in ('stop','interrupt'):cells.append(b)
    if kind=='start':cells.append(b)
    return dict(**rec,phaseMs=rec['at'],probeMs=[edge+t for t in rec['at']],bearing=a,destination=b,
       foot=foot,outfit=suit,heightPx=int(h),initialBearing=a,route=cells,playbackMs=[max(0,n*320+t) for t in rec['at']])

def sweep(groups):
    r={}
    for k,v in groups.items():
        if k=='n':r['n']=v;continue
        r[k]=dict(p50=v['p50'],p95=v['p95'],max=attach_position(v['max']))
    return r

def balance(folder):
    f=folder/'checks'
    past=read(f/'locked01/scores.json');new=read(folder/'evidence/scores.json')
    keys='meanIoU visibleMean visibleMax visibleCount visibleWithin3 worst'
    blocks={}
    for k in HEAD+['fit','seenDiagnostic','all']:
        a=past['splits'][k];b=new['splits'][k]
        assert a['v9MeanIoU']==b['v9MeanIoU']
        blocks[k]=dict(v9=b['v9MeanIoU'],rig01=select(a,keys),rig02=select(b,keys),changePoints=100*(b['meanIoU']-a['meanIoU']))
    neutral={}
    for k,b in new['neutral'].items():
        def row(data):
            return dict(**select(data,'iou visibleMean visibleCount visibleWithin3 shoulderBandErrorPercent stanceErrorPercent meanFootDelta projected'),luma=data['luma']['render'])
        neutral[k]=dict(source=b['reference'],luma=b['luma']['source'],rig01=row(past['neutral'][k]),rig02=row(b))
    neutral['armor-SE']['v9']=E.iou(ref('armor-SE',None)[0],E.old('SE',0))
    poses={}
    for d in HEAD:
        for old,b in zip(past['walk'][d],new['walk'][d]):
            assert old['label']==b['label'] and old['v9IoU']==b['v9IoU']
            poses[b['label']]=dict(v9=b['v9IoU'],rig01=old['iou'],rig02=b['iou'],
                changePoints=100*(b['iou']-old['iou']),visiblePx=b['visibleMean'],crownDeltaPx=b['landmarks']['crown']['delta'],
                timeMs=80*(b['pose']-1),phase=(b['pose']-1)/8)
    h=read(f/'search-summary.json')
    assert h['shaded']['mean']==blocks['all']['rig02']['meanIoU']
    assert len(poses)==48 and len(neutral)==3
    return dict(registration=new['registration'],scorer=new['sha256'],reference=read(f/'projection.json')['walkBlock'][0],
        groups=blocks,poses=poses,neutral=neutral,calibration=read(f/'calibration.json'),
        description='One fixed eight-exposure sequence per bearing. The 32 fit samples are E SE NW W. NE and SW are 16 previously seen diagnostic images. All final evaluations use shaded WebP. Landmark distances are at the 202 px reference scale. Luma is PIL grayscale at alpha >=128. See scores.json for all component losses.',
        search=select(h,'calls distinctSettings seed objectiveCalls seconds unlit'),details=['evidence/scores.json','checks/locked01/scores.json','checks/search-summary.json','checks/materials.json','checks/calibration.json'])

def height_profile(folder):
    # Use the named step that can be checked directly in the actual
    # browser trace. Measure the crown relative to the common foot origin.
    out={}
    for h in [96,148,214]:
        table={}
        for d in ['W','SE','NE']:
            k=HEAD.index(d)
            history=[]
            for i in [0,1]:
                name=clip('walk',k,k,i,h)['key']
                for t in range(0,320,10):
                    im,j=get(folder,'armor',name,t)
                    a=im.getchannel('A').point(lambda v:255 if v>=128 else 0).getbbox()
                    history.append(dict(phase=i*320+t,topPx=(a[1]-261)*h/202+.055*h,footPx=(a[3]-261)*h/202+.055*h,
                       opaqueHeightPx=(a[3]-a[1])*h/202,crownPx=(j['features']['crown'][1]-261)*h/202+.055*h,hipPx=(j['joints']['pelvis'][1]-261)*h/202+.055*h))
            def span(key):return max(v[key] for v in history)-min(v[key] for v in history)
            table[d]=dict(topSpanPx=span('topPx'),crownSpanPx=span('crownPx'),hipSpanPx=span('hipPx'),
               shortest=min(history,key=lambda v:v['opaqueHeightPx']),highestCrown=min(history,key=lambda v:v['crownPx']),
               lowestCrown=max(history,key=lambda v:v['crownPx']),at160=history[16])
        out[str(h)]=table
    return dict(bySize=out,method='Every 10 ms plate on the final T-51b straight cycle. Native pixels from root, positive y down. Top and bottom are alpha extents at 128, crown and hip are projected landmarks. These are pose diagnostics. The standing and moving actors use one scale within each run.',evidence=['evidence/scale-focus.jpg','evidence/scale.jpg'])

def routes(f):
    data=read(f/'field-routes.json')
    def run(rows):
        return dict(n=len(rows),tickDelayMs=distribution(v['delay'] for v in rows),
            maxCueDelayMs=distribution(v['maxCueDelay'] for v in rows),rootResidualPx=max(v['rootResidual'] for v in rows),
            finish=max(rows,key=lambda v:v['delay'])['id'],latestCue=max(rows,key=lambda v:v['maxCueDelay'])['id'],
            longest=max(rows,key=lambda v:v['steps'])['steps'],largestWallOverrunMs=max(v['wall']-v['expected'] for v in rows),
            cues=sum(len(r['events']) for r in rows))
    result={k:run([r for r in data['matrix'] if k=='all' or '/'+k in r['id']]) for k in ['all','hz30','hz60','hz120','sparse']}
    assert len(data['matrix'])==108 and len(data['replans'])==48
    assert all(v['steps']=='RLRLRLRLR' and v['ap']==[10,9,10] for v in data['hostiles'])
    return dict(prior=len(read(f/'prior-routes.json')['all']),routes=result,replans=run(data['replans']),
        hostileEntries=len(data['hostiles']),closeDepartures=len(data['duels']),heroDrift=max(v['heroDrift'] for v in data['hostiles']),
        v9SplitAbsMax=max(v['previousSplitPx'] for v in data['hostiles']),spacingErrorMax=max(v['closeSpacingDelta'] for v in data['hostiles']),
        method='Two game contexts must agree on every tick, event and cell. Delivery and v9 have the same simulated clock. The endpoint is observed at the first enclosing tick. Sparse wall time includes the original 75 ms catch-up ceiling. See checks/field-routes.json and yard02.cjs.')

def motion(f):
    mat=read(f/'matrix.json');base=read(f/'baseline.json');seams=read(f/'seams.json')
    assert base['all126TracesMatched']
    alt=read(f/'alternatives.json')
    groups={}
    for tag in ['main','additional','boundaries']:
        root=mat[tag]
        groups[tag]=dict(all=sweep(root['all']))
        for h in ['96','148','214']:
            groups[tag][h]={k:sweep(q) for k,q in root[h].items() if q['n']}
    assert [groups[g]['all']['n'] for g in groups]==[1296,1080,720]
    changes={}
    for tag in ['turn','large','stop']:
        new=seams[tag];old=base[tag]
        before=old['instant']['flat'];after=new['measure']['flat']['px']
        changes[tag]=dict(suit=new['suit'],support=new['side'],height=new['h'],time=new['after']['t'],rig01Epsilon=before,
            rig01OneMs=old['oneMs']['flat'],rig02Epsilon=new['instant']['mid'],rig02OneMs=new['oneMs']['mid'],
            rig02WholePlant=new['measure']['flat'],oneMsReduction=1-new['oneMs']['mid']/old['oneMs']['flat'],
            conservativeReduction=1-after/before)
    rates={n:{k:{m:d['max']['px'] for m,d in v[k].items() if m!='n'} for k in ('plain','capped')} for n,v in mat['sampling'].items()}
    pickup=read(f/'pickup-matrix.json')['summary'];restart=read(f/'restart.json')
    return dict(stepMs=320,cycleMs=640,secondsPerCell=.32,windowsMs=dict(heel=[-160,-80],flat=[-80,80],toe=[80,160]),cueMs=[160,480],
        definition='One foot across the whole contact. Flat is the maximum over all pairs of positions of the heel, midsole or toe, without comparing different points. Heel and toe are tracked separately over the adjacent rolls. Times in phaseMs are relative to a single arrival. Probe time and longer replay time index that same local transition. Negative probe times refer to the initial held stance, shown at 0 ms in playback. The display sampling clock is local to the probe. Jumps are per display sample. Local jitter is the second difference of pelvis minus simulated root. Dense thresholds are independent of display-rate statistics.',
        observed='Measurements from the delivered atlas rows through the actual sampler. The raster section checks pixels independently.',
        baseline=base['maxFlat148'],seams=changes,groups=groups,rates=rates,projection=alt['ground'],
        strategies={k:v['summary'] for k,v in alt.items() if 'summary' in v},matrixMethod=mat['note'],pickup=pickup,
        restart=dict(clicks=len(restart['applied']),audioSideReset=sum(bool(v['resetDiffers']) for v in restart['applied']),comparisons=restart['stats']),field=routes(f),
        details=['checks/baseline.json','checks/seams.json','checks/matrix.json','checks/matrix-rows.json','checks/restart.json','checks/pickup-matrix.json','checks/field-routes.json'])

def source_proof(folder):
    f=folder/'checks'
    data=read(f/'proof.json');cases=data['cases']
    assert data['armatures']==1 and data['externalImages']==[]
    assert data['sourceSha256']==sha(folder/'character.blend')
    changed={}
    for look,edit in cases['edit'].items():
        base=cases['before'][look]
        assert base['rgbaSha256']==cases['restored'][look]['rgbaSha256']!=edit['rgbaSha256']
        changed[look]=select(edit,'wristDisplacement meshDisplacement pixelChangeAt16')
    trials=data['rebake']
    return dict(**select(data,'sourceSha256 armatures action bones curveCount fps markers externalImages collections materials frame curve deltaDegrees loopMatrixDelta maxCameraDeltaPixels restoredMaxMatrixDelta fileUnchanged'),
        verifiedSamples=len(data['sampleFrames']),edits=changed,rebakes=len(trials),rebakeMaxAlphaError=max(v['alphaMax'] for v in trials),
        rebakeMaxRGBmae=max(v['RGBmae'] for v in trials),rebakeMaxJointDelta=max(v['jointMax'] for v in trials))

def optics(data):
    out={}
    for k,r in data['cases'].items():
        a=select(r,'spec origin pair readable count coverRange')
        hit=r['pair'];opt=hit.get('optical')
        # Do not promote an occluded/unstable pair to a measurement.
        good=opt and opt['closure']<.5 and min(hit['visible'])>=.55
        a['pairReadPx']=opt['magnitude'] if good and a['spec']['window']=='flat' else None
        for v in ('maximumVisible','maxDifference'):
            if v in r:a[v]=r[v]
        out[k]=a
    return dict(method=data['method'],cases=out,**({'pages':data['pages']} if 'pages' in data else {}))

def listen(f,tag):
    live=read(f/(tag+'.json'));sound=read(f/(tag+'-audio.json'));align=read(f/(tag+'-alignment.json'))
    story=live['story'];events=live['sounds']
    assert sound['footfalls']==9 and align['steps']==9 and sound['trackReady'] and sound['peakMono']<1
    assert [e['action'] for e in events if e['id']=='step']==list('RLRLRLRLR')
    assert [story[k]['cell'] for k in ('entry','keeper','combat','spent','neutral')]==[[579,671],[873,471],[789,551],[747,591],[747,591]]
    ap=[story[k]['ap'] for k in ('combat','spent','enemy','neutral')]
    assert ap==[10,9,0,10] and story['neutral']['pose']==0
    assert not story['keeper']['combatOnly'] and story['combat']['combatOnly'] and story['combat']['art']=='text'
    info=dict(recording='checks/'+tag+'.json',ap=ap,cues=dict(Counter(e['id'] for e in events)),count=len(events),
        recorded=select(sound,'footfalls stepDryDB movingFrameIntervalMs loadSeconds peakMono duration trackReady'),
        alignment=select(align,'mix out steps events sampled simulationLagMs panel'),
        stepSides=''.join(e['action'] for e in events if e['id']=='step'))
    if tag=='v9':return info
    assert story['keeper']['hint']=='Talk to Mrs. Mendia'
    assert not any(row[-1] in (None,'v9/loading') for row in live['frames'])
    ids={k:r['lab']['id'] for k,r in story.items()}
    assert ids['neutral']==ids['spent'] and ids['neutral'].endswith('i148330@0')
    assert ids['inventory']==ids['closed'] and ids['inventory'].endswith('i148110@0')
    info['plates']=ids;info['plateLagMs']=align['plateLagMs']
    fall=[r for r in live['frames'] if r[-1].startswith('v9/')]
    info['actionFallback']=dict(observedFrames=len(fall),ids=sorted({x[-1] for x in fall}))
    return info

def story(f):
    audio=read(f/'turn-audio.json')
    ns=read(f/'names.json')
    extra={}
    click=read(f/'pickup.json')
    for k in ['armor','blue']:
        h=read(f/('heading-'+k+'.json'))
        assert h['match'] and not h['stats']['misses']
        extra[k]=dict(afterAction=h['spots']['rest']['lab']['id'],apAfterAction=h['spots']['rest']['ap'],
            freshClickAgeMs=click[k]['restart'],secondClickSequence=[z['action'] for z in click[k]['eventsRaw'] if z['id']=='step'])
    return dict(names=select(ns,'hover method'),checks=list(ns),labelEvidence='checks/names.json',
        recorded={key:listen(f,key) for key in ('v9','fieldArmor','fieldBlue')},turnSignals=select(audio,'gains dbChange earlierMaxDelta method sandboxStartSecond'),
        controlPeaks={k:audio[k]['peak'] for k in ('v9','sandbox')},extra=extra,
        sources='Existing project synthesis, ambience and embedded dist/audio/gold-slouch.mp3. No replacement samples. No claim that synthesized effects are original commercial recordings.',
        timing='Live Opus records the effects and output buses against the game animation loop. Signed offsets include capture and codec start latency. Match statistics use the first 118 ms. An independent 55 ms attack measure uses 700–4000 Hz. The inventory and turn cues also have event and observed game state timestamps. Direct-over-residual is a masking proxy. Screenshots may stall the live frame observer. See checks/*-alignment.json and *-audio.json.')

def pages(f):
    snap=read(f/'browser.json')
    out=select(snap,'browser method mode')
    for k in ['playable','comparison']:
        s=snap[k];first,again=s['opens'];last=first['final'];cache=last['cache']
        assert sha(f.parent/(k+'.html'))==s['sha256'] and s['externalRequests']==s['errors']==0
        assert not any(cache[q] for q in ('misses','failed','absent'))
        assert cache['peak']<=cache['limit']
        assert last['bitmaps']['pending']==0
        row=dict(**select(s,'sha256 bytes errors externalRequests'),initialReadySec=first['secondsReady'],secondReadySec=again['secondsReady'],
            current=last,atLaunch=first['atLaunch'],frames=first['frameIntervalMs'])
        if k=='comparison':
            row.update(selections=len(first['selections']),rapidSelections=first['rapidSelections'],realTimeEvents=first['realTimeEvents'])
        else:row.update(muteAndResume=first['muteAndResume'],liveSwitches=first['liveSwitches'])
        out[k]=row
    gesture=read(f/'first-click.json')
    assert gesture['page']==out['playable']['sha256']
    out['gesture']={k:v['summary'] for k,v in gesture['observations'].items()}
    return out

def movie(f):
    video=read(f/'movie/verified-video.json');plan=read(f/'movie/plan.json')
    meta=read(f/'movie/render.json')
    assert video['fps']==60 and video['frames']==plan['frames'] and 45<=video['seconds']<=90
    assert video['game']['steps']==9 and video['frameTimingErrors']==0
    assert video['sha256']==sha(f.parent/'walkthrough.mp4') and video['sync']['events']==len(plan['events'])
    game=read(f/'movie/armor-capture.json')['story']
    recorded=[(v['id'],v.get('action')) for v in plan['events'] if v['chapter']==0]
    cue_comparison={}
    for label in ['v9','fieldArmor','fieldBlue']:
        cues=[(v['id'],v.get('action')) for v in read(f/(label+'.json'))['sounds']]
        cue_comparison[label]=dict(count=len(cues),differences=[dict(number=j+1,live=x,movie=y)
            for j,(x,y) in enumerate(zip(cues,recorded)) if x!=y])
        assert len(cues)==len(recorded)
    assert [e for e in recorded if e[0]=='step']==[('step',s) for s in 'RLRLRLRLR']
    def first(condition):
        k=next(r[0] for r in game if condition(r))
        return dict(frame=k,sec=k/60)
    beats=dict(pivot=first(lambda r:r[5]=='armor/w214011@0'),inventory=first(lambda r:r[10]),
               combat=first(lambda r:r[8]==10),spent=first(lambda r:r[8]==9 and r[1:3]==[747,591] and not r[4]))
    for name,clip,at in [('old','old',960),('turn','flat',None),('toe','toe',None)]:
        shot=next(s for s in plan['chapters'] if s.get('selection',{}).get('clip')==clip and s['selection']['soles'])
        if at is None:
            focus=read(f/'raster.json')['cases']['worst148' if name=='turn' else 'rollOut']
            at=focus['pair']['total'][0]
        k=math.ceil((at-shot['start'])*60/(1000*shot['selection']['speed'])-1e-7)
        assert 0<=k<shot['frames']
        frame=shot['first']+k
        beats[name]=dict(frame=frame,sec=frame/60,routeMs=at)
    return dict(**{k:v for k,v in video.items() if k!='frameComparisons'},creationSeconds=meta['elapsedSeconds'],
       marks=beats,liveCueComparison=cue_comparison,sampleImages=len(video['frameComparisons']),worstSampleMAE=max(v['mae'] for v in video['frameComparisons']),
       index=[dict(frame=x['first'],startSec=x['first']/60,title=' '.join(x['title'].split())) for x in plan['chapters']])

def release(f):
    r=read(f/'revision.json')
    def tests(log):
        text=(f/log).read_text()
        fields={k:int(re.search('^# '+k+' (\\d+)',text,re.MULTILINE)[1]) for k in ('tests','pass','fail','skipped','cancelled')}
        assert fields['tests']==fields['pass'] and fields['fail']==0
        return fields
    r['original']=tests('base-test.txt');r['withRig02']=tests('final-test.txt')
    assert r['original']['tests']==155
    assert not r['status']['feature'] and r['reachable']
    r['sourceArchive']=read(f/'source.json')
    assert sha(f.parent/'source.zip')==r['sourceArchive']['sha256']
    r['webKey']=re.search(r"key: '([^']+)'",(f/'final-web.txt').read_text())[1]
    hashes=(f/'default.sha256').read_text().splitlines()
    assert len(hashes)==32 and all(sha(ROOT/row.split('  ',1)[1])==row[:64] for row in hashes)
    r['matchedOutputs']=len(hashes)
    r['earlierFiles']=(f/'rig01-verified.txt').read_text().count(': OK')
    assert r['earlierFiles']==138
    assert r['defaultSha256']==sha(ROOT/'release/Last_Draw_v9.html')
    r['releaseBytes']=(ROOT/'release/Last_Draw_v9.html').stat().st_size
    return {k:v for k,v in r.items() if k not in ['paths']}

def assemble(folder):
    f=folder/'checks';a=read(folder/'atlases/manifest.json')
    geo=read(f/'geometry.json')
    assert geo['checked']==24108 and geo['pairs']==12054 and geo['base']==396
    assert geo['source']==sha(folder/'character.blend') and geo['manifest']==sha(folder/'atlases/manifest.json')
    assert geo['config']==a['rigSha256']==sha(HERE/'config.json')
    methods=['Waveform alignment is objective. The assessment of style, weight and readability is editorial.',
       'V9 sole estimates use manual points. The old peak crossing and new farthest-pair plant measure different intervals.',
       'Whole-plant sweep and independent optical checks are different measurements. Occluded zeros are never imputed.',
       'Early Cycles drawings disagreed with the simulated pose and were discarded. See checks/rejected/README.md.']
    data=dict(name='Last Draw · Rig 02',station='Pump Station 07',notes=methods,release=release(f),scene=source_proof(folder),
        fit=balance(folder),height=height_profile(folder),motion=motion(f),raster=optics(read(f/'raster.json')),sameGround=read(f/'same-ground.json'),
        geometry=geo,continuity=read(f/'continuity.json'),atlas=a['summary'],checks=read(f/'mesh-summary.json'),pages=pages(f),play=story(f),movie=movie(f),
        costs=read(f/'render-cost.json'))
    assert data['continuity']['manifest']==geo['manifest']
    pixels=data['raster']['pages']
    for k in ('playable','comparison'):
        assert pixels[k+'Sha256']==data['pages'][k]['sha256']
    for label,total in pixels['identical'].items():
        assert total==data['raster']['cases'][label]['count']
    assert len(pixels['identical'])==10 and pixels['yardOnly'][0]['case']=='overall148'
    start=datetime.fromisoformat('2026-12-16T05:45:14+00:00');stamp=datetime.now(timezone.utc).replace(microsecond=0)
    data['timing']=dict(start=start.isoformat(),reportUTC=stamp.isoformat(),throughReportSec=(stamp-start).total_seconds(),
        definition='Wall time to report generation. See the sibling VERIFICATION.json for final archive and extracted checks. Production process CPU and elapsed time are listed separately.')
    save(folder/'metrics.json',data)
    return data
if __name__=='__main__':
    result=assemble(Path(sys.argv[1]).resolve())
    print(result['release']['feature'],result['atlas']['placements'],result['movie']['frames'])
