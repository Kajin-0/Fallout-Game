"""Reader's decision first. The numeric tables use only the retained checks."""
from results import *
def pc(f):return f'{100*f:.2f}%'
def clock(s):
    ss=round(s)
    return f'{ss//3600:d}h {ss//60%60:02d}m {ss%60:02d}s'
def mib(x):return f'{x/1048576:.1f}'
def stats(v):
    return ' / '.join(f'{x:.2f}' for x in (v['p50'],v['p95'],v['max']['px']))
def maximum(r):
    return f"{r['px']:.3f} px · {r['bearing']} → {r['destination']} · {r['foot']} · {r['outfit']} · {r['heightPx']} px · "+' to '.join(f'{z:.6f}'.rstrip('0').rstrip('.') for z in r['playbackMs'])+' ms'
def simple_table(rows):
    def line(row):return '| '+' | '.join(map(str,row))+' |'
    return '\n'.join([line(rows[0]),line(['---']*len(rows[0]))]+[line(row) for row in rows[1:]])

def before(data):
    m=data['fit'];same=data['sameGround']['cases']
    out=[['Measurement','v9 armor','Rig 01','Rig 02']]
    for k,key,method in [('Keeper NE → E · 214 · whole flat','keeper-armor','full'),('E4 → SE5 · 148 · whole flat','old-armor','full'),
                         ('E4 → SE5 · 148 · old midpoint test','old-armor','rig01Definition'),('NW4 → W5 · 148 · old midpoint test','legacyNW-armor','rig01Definition'),
                         ('W4 → NW5 · 214 · old midpoint test','large-armor','rig01Definition')]:
        if key not in same:continue
        vals=same[key]['methods']
        out.append([k]+[f"{vals[tag][method]['px']:.2f} px" for tag in ['v9','rig01','rig02']])
    a=m['groups']['all']
    out.append(['Walk overlap · 48 poses',pc(a['v9']),pc(a['rig01']['meanIoU']),pc(a['rig02']['meanIoU'])])
    for k,label in [('W1','West 1'),('SE3','Southeast 3')]:
        out.append([label]+[pc(m['poses'][k][tag]) for tag in ['v9','rig01','rig02']])
    for k,item in m['neutral'].items():
        out.append(['Neutral · '+k,pc(item['v9']) if 'v9' in item else '—',pc(item['rig01']['iou']),pc(item['rig02']['iou'])])
    return simple_table(out)

def silhouettes(f):
    table=[['Fixed exposure group','v9','Rig 01','Rig 02','Lowest Rig 02','Visible error']]
    for d in ['E','SE','NW','W','fit','NE','SW','seenDiagnostic','all']:
        a=f['groups'][d];b=a['rig02']
        table.append([{'fit':'Fit · 32','seenDiagnostic':'Seen diagnostic · 16','all':'All · 48'}.get(d,d),
            pc(a['v9']),pc(a['rig01']['meanIoU']),pc(b['meanIoU']),b['worst'][1]+' · '+pc(b['worst'][0]),f"{b['visibleMean']:.2f} px"])
    static=[['Neutral','Shoulders','Stance','Landmarks','Source','Rig 01','Rig 02']]
    def lum(v):return ' / '.join(str(round(x)) for x in v['quantiles'])
    for name,v in f['neutral'].items():
        b=v['rig02']
        static.append([name,f"{b['shoulderBandErrorPercent']:+.2f}%",f"{b['stanceErrorPercent']:+.2f}%",f"{b['visibleMean']:.2f} px",
           lum(v['luma']),lum(v['rig01']['luma']),lum(b['luma'])])
    t=f['search'];old=f['groups']['all']['rig01'];new=f['groups']['all']['rig02']
    return f"""## Shape, gait and light

[Compare the drawings](evidence/walk-match.png) · [All 48 masks](evidence/overlap.png) · [Neutral poses](evidence/neutral.png) · [Armor](evidence/bearings-armor.png) · [Blue 13](evidence/bearings-blue.png)

{simple_table(table)}

West 1 improved from {pc(f['poses']['W1']['rig01'])} to {pc(f['poses']['W1']['rig02'])}, still short of 70%. The four tuned bearings gained {f['groups']['fit']['changePoints']:.2f} points. The drop on NE and SW erased that gain overall. Both the mean and the worst pose regressed. The 80% walk goal and 83% stretch remain open. Mean visible landmark error rose from {old['visibleMean']:.2f} to {new['visibleMean']:.2f} px on the 202 px reference body. At SE3 the advancing right heel takes weight at 160 ms. The opposing leg has to reach back. The crown is {f['poses']['SE3']['crownDeltaPx'][1]:.2f} reference pixels low. The [actual third step](evidence/scale-focus.jpg) shows the dip on the southeast path at 148 px. It is less distracting at the default [214 px](evidence/scale.jpg).

The [original sheet](evidence/sheet-map.png) places the walk at {f['reference']['rect']} with luma correlation {f['reference']['pearsonLuma']:.3f}. The detailed crop supplies the eight fixed 80 ms exposures. The standing cell, old timestamps, floor and hidden joints are inferred. The scoring gate stayed 320 × 272 with floor (160, 245), pivot (160, 261) and alpha ≥128. No per-frame translation, rescaling or phase selection. The two study images informed appearance only. NE and SW had already been seen.

[Search ledger](checks/search-summary.json) records {t['calls']} objective evaluations, {t['distinctSettings']} distinct parameter sets, seed {t['seed']} and {t['seconds']:.2f} s in the measured searches. Projected triangle masks screened shared torso pitch, shoulder and hip twist, arm swing, step width, trailing leg, knee timing and stance parameters. Unlit multiview replays preceded the shaded review. The winning proxy alone could not justify crossed shins, a glove inside the thigh or a sliding support foot.

**Neutral geometry and tone.** Width and stance are signed errors relative to the original masks. The final three columns give p5 / p50 / p99 grayscale on foreground pixels.

{simple_table(static)}

Armor cleared the 82% floor and narrowly missed 85%. Both blue views missed 80%. All three mean neutral landmark errors exceed 3 px. Blue NE stance is slightly outside ±5%. The [shoulder study](evidence/registration.png) found a 46 px torso underneath 58 px sleeves. The new sleeves bring the measured band to 50 px against 48 px. The marked blue feet average {abs(f['calibration']['markerDeltas'][1]):.2f} px high, ranging from {abs(f['calibration']['views']['blue-SW'][2]['bootMarkerDy']):.2f} px in SW to {abs(f['calibration']['views']['blue-NE'][2]['bootMarkerDy']):.2f} px in NE. The alpha edges disagree by foot and view, so moving the floor would conceal error.

[Material comparisons](evidence/materials.png) use the same camera. Visor and respirator, rounded vent, routed hoses, ribbing, plate edges, gloves and soles retain their different left and right shapes. The blue face, collar, belt, seams, folds and back number use the same light. The intermediate key preserves more cloth detail than the hard sun. The face and helmet are still softer than the station artwork at small sizes. The highlights on the blue outfit exceed the reference upper tail."""
def contact(data):
    mot=data['motion'];mg=mot['groups'];t=mg['boundaries']
    main=mg['main'];special=mg['additional'];field=mot['field'];alt=mot['strategies']
    peak=t['all'];worst=t['148']['turn']['flat']['max'];s=mot['seams']
    table=[['Height and path','n','Flat','Heel','Toe','Flat jump','Pelvis Δ²','Root error']]
    for h in ['96','148','214']:
        for kind in ('straight','turn'):
            vals=main[h][kind]
            table.append([h+' · '+kind,vals['n']]+[stats(vals[k]) for k in ('flat','heel','toe','flatJump','localJitter','rootDeviation')])
    limits=[['Dense test','Worst pair or frame · replay time']]
    for name,v in [('148 px turn flat',worst),('148 px including starts',t['148']['all']['flat']['max']),('All flat',peak['flat']['max']),('Heel roll',peak['heel']['max']),('Toe roll',peak['toe']['max']),
                   ('Start · 148 px pelvis Δ²',special['148']['start']['localJitter']['max'])]:
        limits.append([name,maximum(v)])
    q=data['continuity']
    edge=max(q['entry'][k]['maxMaskLoss']['maskLoss'] for k in ['w','s'])
    heads=q['all']['values']['headStepPx']['peak']
    sam=' / '.join(f"{mot['rates'][k]['capped']['flat']:.2f}" for k in ['8','16','32','64'])
    restart=mot['restart'];lift=restart['comparisons']['lift']['after']['oldFoot']['max'];swing=restart['comparisons']['flat']['after']['opposite']['max']
    case=data['raster']['cases'];e=case['old']
    optical=[['Flat contact','Reliable / sampled','At selected pair','Largest readable span']]
    labels={'old':'E4 → SE5','keeper':'Keeper turn','worst148':'148 · largest turn','overall148':'148 · including starts',
            'worst214':'214 · largest turn','worst96':'96 · largest turn','worst':'All sizes · largest flat',
            'zoom':'E4 → SE5 · 2× camera','worstZoom':'148 · largest turn · 2× camera'}
    for key,name in labels.items():
        v=case[key]
        shown='Occluded or uncertain' if v['pairReadPx'] is None else f"{v['pairReadPx']:.3f} px"
        extent=v.get('maximumVisible',{}).get('viaReference')
        optical.append([name,str(v['readable'])+' / '+str(v['count']),shown,'—' if extent is None else f'{extent:.3f} px'])
    return f"""## What stays planted

A cell still costs 320 ms. Right then left heel strikes occur at 160 and 480 ms in one 640 ms cycle. Relative to a loaded cell boundary, heel support spans −160 to −80 ms, flat −80 to +80, toe +80 to +160, then release. Flat travel is the farthest pair of positions of any one of heel, midsole or toe. The old test used only the midpoint and excluded +80 ms. [Synchronized marks](checks/same-ground.json) use identical viewer clocks and one physical side. The original v9 maximum of 36.14 px was NW → W. The Rig 01 maximum of 28.86 px was E → SE.

[126 original traces](checks/baseline.json) reproduced. Between 959 and 960 ms on E → SE, the right midsole jumped {s['turn']['rig01OneMs']:.3f} px in Rig 01 and {s['turn']['rig02OneMs']:.3f} px here. The independent pixel match measured {e['pairReadPx']:.3f} px. Even comparing the new entire flat against the old switch gives a {pc(s['turn']['conservativeReduction'])} reduction. The 214 px W → NW right switch was {s['large']['rig01Epsilon']:.3f} px. At 1280 ms, the earlier left-foot blue stop was {s['stop']['rig01Epsilon']:.3f} px. Its new 1279–1280 ms change is {s['stop']['rig02OneMs']:.3f} px. [Both sides of each seam](checks/seams.json) include heel, toe, ankle, hips, head and root.

**Solution.** Delaying stance yaw alone left {alt['delay']['flat']['max']:.1f} px drift. Snapping the root preserved the mathematical anchor but introduced {alt['snap']['seamYaw']['max']:.0f}° yaw and {alt['snap']['hipStep']['max']:.2f} px pelvis movement per 10 ms. The selected transition inverts world heel and toe targets through a smoothly rotating body. It turns the free boot around the stance leg, limits knee reach and transfers weight before gathering. The game needs just the incoming support and the committed destination. Whole bodies are baked for each transition. The root continues through each exposure with a bounded registration adjustment.

A geometric diagonal at 22.5° gives (42, 27.84). The game needs (42, 40). Inverse projection needs a 1.022 m step at 214 px and 1.478 m at 148. At 96 the diagonal needs 2.279 m and even a side step needs 1.700 m. The reachable portion is capped at 1.506 m through the rolls. **The small actor visibly slides during roll.** Scaling the whole camera is a separate diagnostic. The 148 px whole-plant maxima at 8 / 16 / 32 / 64 samples per cycle were {sam} px with a common 0.54 px correction cap. The player uses the 64-sample timing.

**Playback matrix.** Entries are p50 / p95 / max in native px. Turns include reversals. Jumps compare successive displayed samples. Pelvis Δ² measures the change between successive pelvis displacements relative to the traveling root, including deliberate weight shifts.

{simple_table(table)}

[All 1,296 combinations](checks/matrix-rows.json) include six approaches, six exits, both feet, both outfits, three heights and 30 / 60 / 120 Hz. Another {special['all']['n']:,} starts, stops and interruptions and {peak['n']} dense probes cover both sides of 5 ms thresholds at ±0.000001 ms. Dense probes include values between displayed frames. The [metrics](metrics.json) include probe time, corresponding replay time and direction at every maximum. The replay clock starts from rest. Negative probe times hold the initial pose. The largest head and pelvis discontinuities at the actual cell boundary were {peak['headBoundary']['max']['px']:.6f} and {peak['hipBoundary']['max']['px']:.6f} px.

{simple_table(limits)}

[Full strips](checks/continuity.json) also cover the second half of a turn and its handoff to the following drawing. Comparing each first walk pose against its gather and each start against the resting body gave a maximum mask difference of {pc(edge)}. The largest head change relative to the moving root was {heads['value']:.2f} px in 10 ms on {heads['strip']} at {heads['interval'][0]}–{heads['interval'][1]} ms. This is a pose interval, independent of display refresh.

[Chromium pixel evidence](evidence/contact.png) uses the actual atlas decoder and draw function on a transparent field. Mesh depth identifies visible tread. The translation search uses image pixels. It rejects sparse or less than 55% visible tread and inconsistent forward and backward matches. Spans use a common reference. The comparison and yard produced byte-identical readbacks on {sum(data['raster']['pages']['identical'].values())} crops, including the rolls. An extra {case['overall148']['count']} samples through the yard’s decoder cover the 148 px maximum including starts. The 2× camera readings are divided back to native units. Heel and toe roll change the shape of the tread, so their drift numbers are projections. In the 96 px NW → SE reversal the right tread disappears at 1,040 ms. At 1,045 ms only {pc(case['rollOut']['pair']['visible'][0])} of that band is visible. A rigid pixel match would be unreliable. See [readings](checks/raster.json).

{simple_table(optical)}

**Routes and interventions.** The prior {field['prior']} routes and {field['routes']['all']['n']} paired v9 replays covered long circuits, reversals, zigzags, stops, cycle wraps and sparse frames. All {field['replans']['n']} replans, {field['hostileEntries']} hostile interruptions and {field['closeDepartures']} departures matched the game clock, cells, event order and AP. Worst arrival observation lag was {field['routes']['all']['tickDelayMs']['max']:.2f} ms. The sparse pattern delayed a cue by up to {field['routes']['sparse']['maxCueDelayMs']['max']:.0f} ms in simulation time. Both games cap long frames at 75 ms, so elapsed wall time can increase.

A second click within 60 ms continues the walk. At 60–210 ms the [short pickup](evidence/second-click.png) preserves the support and rejoins the shared step at 60 ms. Later clicks start from neutral. The {mot['pickup']['n']} pickup cases peaked at {mot['pickup']['flat']['max']['px']:.3f} px over the tested flat segment. On an early restart the swinging left foot can jump {swing['px']:.2f} px (Blue 13, 214 px, SE at 59.99 ms) while the right remains planted. On a late restart the released left foot can jump {lift['px']:.2f} px (Blue 13, 214 px, NW at 210.01 ms). See [restart measurements](checks/restart.json). After an odd number of steps a quick fresh click resets the original sound to right while the continuous stance can require a left strike. This occurred in {restart['audioSideReset']} of {restart['clicks']} deliberately timed boundary checks. The original event order is retained. The ordinary Pump route has nine matching sides.

A [one-frame miss](checks/rejected/preload/README.md) occurred when detection canceled the route and the player moved again immediately. Decoding a pickup at the stop itself could still be too late. The yard now prepares the six short pickups on approach to a cell. Both [armor](checks/heading-armor.json) and [blue](checks/heading-blue.json) displayed the right strip on the first movement after interruption with no cache misses."""

def player(data):
    field=data['play'];a=field['recorded'];v=data['movie'];m=v['sync']
    panel=[['Real run','Events / boots','Boot vs simulation ms','Mixed offset ms','Min match','Boot / residual dB','Peak mono']]
    for key,name in [('v9','Release v9'),('fieldArmor','T-51b'),('fieldBlue','Blue 13')]:
        r=a[key];q=r['alignment'];o=q['out'];lag=q['simulationLagMs']
        panel.append([name,f"{r['count']} / {q['steps']}",f"{lag['p50']:.1f} / {lag['max']:.1f}",f"{o['offsetMs']['p50']:+.1f} / {o['maxAbsoluteMs']:.1f}",
          f"{o['minCorrelation']:.2f}",f"{o['directOverResidualDB']['p50']:+.1f}",f"{r['recorded']['peakMono']:.3f}"])
    signal=field['turnSignals'];gains=signal['gains'];marks=v['marks']
    phrases=[]
    for label,trace in v['liveCueComparison'].items():
        for row in trace['differences']:
            name={'fieldArmor':'T-51b','fieldBlue':'Blue 13','v9':'v9'}[label]
            phrases.append(f"{name} cue {row['number']} was `{row['live'][0]}`. The film used `{row['movie'][0]}`.")
    cue_note=' '.join(phrases) or 'All live cue IDs and action parameters matched the movie.'
    return f"""## One shift at normal speed

[Actual field sequence](evidence/arrival.jpg) · [Encounter](evidence/encounter.jpg) · [Inventory](evidence/fieldArmor-inventory.jpg) · [Movie frames](evidence/movie.jpg)

**Visual judgment.** In the 214 px yard, one click crosses five northeast cells. The slight shoulder counter-rotation and boot roll carry the right support through the east turn at 1,600 ms. Both earlier versions change direction abruptly at the fence. The new arm comes down clear of the leg and the courier gathers beside the keeper. I prefer the heavier plate response here. Olive reads separately from worn silver. Blue reads clearly from behind. The shadow runs toward the same upper right as the pump's. The short darkening at each tread helps the stance sit on the dust.

The green monitor stays readable beside a quiet red player hex. There are no permanent study labels in the yard. The keeper hover gives **Mrs. Mendia**. Open and close inventory, then walk southwest. Detection at (789, 551) exposes the AP lamps, text-only unarmed control and red target. Cancel attack mode, walk to (747, 591) and pass. AP runs 10 → 9 → 0 → 10. The player returns to southwest neutral while combat continues. The original close-range separation now moves the creature, avoiding a {data['motion']['field']['v9SplitAbsMax']:.2f} px player shove. Spacing, target, gameplay cells and AP still agree.

**Boundary of the study.** [Player actions](evidence/heading-blue-action.jpg) and reactions display a labeled v9 armor fallback. The change is conspicuous on Blue 13. Both outfits return to the game's last facing. The [development comparison](evidence/heading.jpg) shows an earlier facing error. An independent attack check [returned east](evidence/heading-blue-rest.jpg) with 7 AP. The two ending texts, speaker and hover labels use Mrs. Mendia. The claims rider is **Carbons** because the drivers get every slip in duplicate. [Dialogue and reload checks](checks/names.json) cover the shop, speech result and all three filings. These substitutions are confined to the sandbox. The regular game, IDs and save schema stay intact.

### Sound

{simple_table(panel)}

All three live sequences produced R L R L R L R L R once each, with music enabled. Simulation values are median / maximum delay from scheduled strike. Mixed offsets are signed median / largest absolute deviation from the audio clock including Opus start latency. Boot-to-residual is the median matched signal relative to the remaining sound. The captures use native animation frames, actual pointer events and two audio bus taps. Screen grabs can delay frames. Each [alignment file](checks/fieldArmor-alignment.json) includes button times, turn indicators, phase and a recording match for each sampled cue. The game generates the sounds and wind. The score is the supplied Gold Slouch. No external recordings were added or authenticated.

The first displayed drawing after each boot cue showed the expected heel in both outfits. Its phase was up to {a['fieldArmor']['plateLagMs']['max']:.0f} ms past contact in armor and {a['fieldBlue']['plateLagMs']['max']:.0f} ms in blue. These are sampling offsets on the game clock. The movie and live runs share a route. Combat outcomes can vary. {cue_note} The controlled sound comparison holds all cue requests fixed.

The low ratchet following End Turn and the green return cue were partly masked. A private 1.5× lift (+3.52 dB) on those two built-in effects raised their matched attacks by {gains['turn']['attackDB']:.2f} and {gains['ready']['attackDB']:.2f} dB in the controlled replay. The [A/B](evidence/turn-audio.wav) switches to the new level at {signal['sandboxStartSecond']:.2f} s. The score, reflection, wind, boots and event order are unchanged. This judgment uses recorded waveform measurements. A quieter panel than boots still suits the scene.

[Walkthrough](walkthrough.mp4) begins with gameplay. The film feeds the game's frame callback exact 60 Hz times, uses real page input and repeats the route. Browser screenshots omit the system cursor, so a software pointer follows the recorded input. The game draws the red sight. The viewer follows with comparisons and labeled speed changes. Game audio is scheduled on the captured event frames through an offline Web Audio mix. [Full decode](checks/movie/verified-video.json) verified {v['frames']:,} H.264 frames at 1600 × 900, {v['seconds']:.3f} s, {v['chapters']} chapters and 48 kHz stereo AAC. Every PTS passed. All {m['events']} cues matched, including {m['steps']} boots. Maximum offsets were {m['maxMs']:.3f} ms overall and {m['bootMaxMs']:.3f} ms for boots. The weakest correlation was {m['minCorrelation']:.2f}. These film timings are separate from live playback.

**Where to look.** At {marks['pivot']['sec']:.2f} s the armor pivots by Mrs. Mendia. Inventory opens at {marks['inventory']['sec']:.2f} s and combat begins at {marks['combat']['sec']:.2f} s. For the close views, the old E4 → SE5 crossing is at {marks['old']['sec']:.2f} s. The 148 px reversal reaches its measured pair at {marks['turn']['sec']:.2f} s. The 96 px toe starts slipping at about {marks['toe']['sec']:.2f} s."""

def engineering(data):
    p=data['pages'];a=data['atlas'];r=data['release'];f=data['scene'];g=data['geometry'];v=data['movie']
    table=[['Offline page','File MiB','Ready s · first / repeat','Tick ms · p50 / p95 / max','Rig peak MiB','All bitmaps MiB','Closed','Misses']]
    for k in ('playable','comparison'):
        s=p[k];q=s['current'];cache=q['cache'];live=q['bitmaps'];dt=s['frames']['stats']
        table.append([k,mib(s['bytes']),f"{s['initialReadySec']:.2f} / {s['secondReadySec']:.2f}",
          ' / '.join(f"{dt[u]:.1f}" for u in ('p50','p95','max')),mib(cache['peak']),mib(live['peak']),live['closed'],cache['misses']])
    a0,a1=p['gesture']['originalLoader'],p['gesture']['delivered']
    cost=data['costs'];ok=cost['accepted'];no=cost['rejected'];sil=g['silhouette']
    released=r['withRig02'];start=data['timing']
    return f"""## Reproduction and checks

**Shared edit.** [One armature](character.blend), {f['bones']} bones, {f['curveCount']} curves, one neutral, one walk, one camera, four lights and no external images. In the reopened scene a {f['deltaDegrees']}° right upper-arm key edit at frame {f['frame']} moved each wrist {f['edits']['blue']['wristDisplacement']:.3f} source px. [Visible edit](evidence/shared-key.png) affected {f['edits']['armor']['pixelChangeAt16']:,} armor and {f['edits']['blue']['pixelChangeAt16']:,} blue pixels above threshold. Restoring the control restored the image hashes and {f['verifiedSamples']} matrix samples with {f['restoredMaxMatrixDelta']:.6f} maximum error. The {f['rebakes']} direct rebakes had exact alpha and maximum foreground mean RGB error {f['rebakeMaxRGBmae']:.2f}.

**Production.** The 396 canonical placements are 32 phases × six headings × two looks plus 12 neutrals. The [manifest](atlases/manifest.json) contains {a['placements']:,} total placements in {a['strips']:,} strips including those 396. Each exposure is a new 3D pose. There is no mirroring or frame-dependent scaling. The 320 px film extends 48 px below the evaluation gate to preserve the far heel. {g['types']['lockedOpaquePixelsBeyondReference']} foreground pixels lie below the old gate in the locked set. Two transparent guard pixels surround each crop. WebP alpha matched every PNG. Masked PSNR min / median were {a['psnrMinMedianMax'][0]:.2f} / {a['psnrMinMedianMax'][1]:.2f} dB. Files total {mib(a['webpBytes'])} MiB compressed versus {mib(a['eagerDecodedBytes'])} MiB decoded together.

[Geometry checks](checks/geometry.json) covered all {g['pairs']:,} paired poses. Maximum joint difference {g['max']['pairedJointPx']['value']:.6f} px, projection residual {g['max']['projectionPx']['value']:.4f} px, reach residual {1000*g['max']['reachM']['value']:.3f} mm. Independent triangle coverage on one seeded frame per strip matched decoded alpha at {pc(sil['mean'])} mean overlap and {pc(sil['min']['iou'])} minimum. [Mesh probes](checks/mesh-summary.json) cleared 512 targeted poses, 702 arm checks and 682 restart poses per outfit. These samples do not rule out every collision.

{simple_table(table)}

Chromium {p['browser']} used separate offline contexts, no server, no external requests or console errors. File cache may persist between launches. First-ready includes parsing and initial art. Ticks describe the live keeper test, with active outfit changes in the playable. Rig 02 has a 64 MiB LRU including pending decodes. Total bitmap peak also counts legacy images in the viewer. These estimates exclude compressed content, canvas backing, JS memory, audio and decoder or GPU copies. [Browser logs](checks/browser.json) separate those counters and record selector, pause, mute, step and overlay checks. The standalone files are large.

**First click.** The sandbox passes the embedded MP3 directly to the browser decoder when supported. The same page with the old data-URL fetch spent {a0['music']['startMusic']:.1f} ms in synchronous score setup. Direct decode took {a1['music']['startMusic']:.1f} ms. First visible movement after pointer release was {a0['firstMovementMs']:.1f} / {a1['firstMovementMs']:.1f} ms respectively in the [test without screen or audio capture](checks/first-click.json). The comparison uses one run per condition. Native audio startup and the later decode callback can still cause a hitch.

**Failures and decisions.** An early Cycles export reapplied the original curve after the IK adjustment. Projected controls looked correct, but the boot image disagreed. [Mismatch](evidence/render-mismatch.png) and [rejection log](checks/rejected/README.md) document the discard. Detaching the evaluated action during each render and checking matrices before and after fixed it. A thigh intersection on the keeper departure was corrected by load-dependent [arm travel](evidence/arm-clearance.png). The comparison could exhaust its cache during rapid changes. It now completes outstanding decodes before preparing the latest selection. The 24-change replay passed. The early check of the last 5 ms was also wrong about which support drawing the sampler rounds to. The tightened phase check passed. The maximum over all sizes occurred during a start. The three-lane check initially requested the frame before playback began. It now records 0–80 ms for a start and leaves unavailable comparisons empty. The matrix retains the held pose before zero.

**Cost.** Through {start['reportUTC']} this run took {clock(start['throughReportSec'])} wall time, including development and concurrent verification. [Accepted Blender stages](checks/render-cost.json) took {ok['wallSumSec']:.2f} s elapsed and {ok['cpuSumSec']:.2f} CPU s. The production window including packing was {ok['wallIncludingPackSec']:.0f} s. Rejected production consumed {no['cpuSumSec']:.2f} measured CPU s including interrupted jobs. Earlier exploratory renders were not all metered. Movie capture, mix and encode took {v['creationSeconds']:.2f} s. Full video decode took {v['decodedSeconds']:.2f} s. Final zip and extraction times are in the adjacent ARCHIVE.json and VERIFICATION.json.

**Local source.** `{r['feature']}` on `{r['branch']}`, based on Rig 01 `{r['rig01']}`. Clean tracked and untracked status at handoff. [Diff](checks/diffstat.txt) against Rig 01 contains {r['summary']}. No release path was edited. The original {r['original']['pass']} tests and all [expanded tests](checks/final-test.txt) ({released['pass']}/{released['tests']}) passed. Both npm builds matched all {r['matchedOutputs']} default files. Web key `{r['webKey']}`. Offline v9 SHA-256 `{r['defaultSha256']}`, {r['releaseBytes']:,} bytes. All {r['earlierFiles']} Rig 01 checksums verified. [Source and instructions](source.zip) include `Last-Draw/rig/rig02/README.md`. See [provenance](references/PROVENANCE.md) and [the brief](MISSION.md). No core file is intentionally omitted.

**Next fixes if work resumes.** First address the long southeast reach with a common leg and heel-transfer revision while preserving the fixed clock. Resolve the 96 px scale conflict through a separate presentation decision. Then replace the labeled action fallback with a shared action set. Additional costumes and moves stayed outside this handoff."""

def report(d,folder):
    m=d['motion'];f=m['groups']['boundaries']['all']['flat']['max']
    shift=d['sameGround']['cases']['keeper-armor']['methods']
    summary=f"""# Last Draw · Rig 02

**Decision · use Rig 02 for the Pump 07 walk.** At 214 px it beats v9 and Rig 01 on the approach to the keeper, the planted turn and the return to rest. I would keep v9 as the release. Its eight silhouettes per direction follow the supplied walk more closely on average. Rig 02 still dips on long southeast strides, slips on the small actor's rolls and changes back to v9 armor for actions. The change is local to this study.

[Play](playable.html) · [Compare](comparison.html) · [Watch](walkthrough.mp4) · [Open the scene](character.blend) · [Read the numbers](metrics.json)

{before(d)}

The first rows use the same displayed route and ground markers for each column. v9 marks are estimates. At the keeper pivot, projected whole-flat travel fell from {shift['rig01']['full']['px']:.2f} to {shift['rig02']['full']['px']:.2f} px. Largest remaining projected flat across all sizes and dense cases is **{maximum(f)}**. The separate raster test and larger roll residuals are below.

{player(d)}

{contact(d)}

{silhouettes(d['fit'])}

{engineering(d)}

## tmux summary

```text
Rig 02  |  local feature {d['release']['feature'][:12]}  |  v9 and Rig 01 preserved
{d['atlas']['placements']:,} drawings  |  1,296 main cases  |  {d['movie']['frames']:,} frames at 60 Hz  |  {d['release']['withRig02']['pass']} tests
{folder}/playable.html
{folder}/comparison.html
{folder}/walkthrough.mp4
{folder}/character.blend
{folder}/atlases/manifest.json
{folder}/metrics.json
{folder}/REPORT.md
{folder}/README.md
{folder}/source.zip
{folder}/SHA256SUMS
{folder.parent}/Last-Draw-Rig-02.zip
{folder.parent}/VERIFICATION.json
```
"""
    (folder/'REPORT.md').write_text(summary)
    return summary

if __name__=='__main__':
    root=Path(sys.argv[1]).resolve()
    body=report(read(root/'metrics.json'),root)
    missing=[x for x in re.findall(r'\]\(([^)]+)\)',body) if not (root/x).exists()]
    assert not missing,missing
    print('REPORT',len(body.split()),'words')
