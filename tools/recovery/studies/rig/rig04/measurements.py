"""Print human-readable tables from full precision records."""
from pathlib import Path
import json
HERE=Path(__file__).resolve().parent
views=['NE','E','SE','SW','W','NW']
def read(name):return json.loads((HERE/'review/checks'/(name+'.json')).read_text())
def make():
    lines=[]
    line=lines.append
    def table(fields,rows):
        line('| '+' | '.join(fields)+' |');line('| '+' | '.join(['---']+['---:']*(len(fields)-1))+' |')
        for r in rows:line('| '+' | '.join(map(str,r))+' |')
        line('')
    t=read('turnaround');scores=read('score');m=read('movement');g=read('ground')
    line('# Rig 04 measurements\n')
    line('## Standing registration\n')
    line('Read each triplet as **supplied drawing / original motion study / Rig 04**. The unit is one pixel in a 320 × 368 cell at 160 pixels per scene unit. Values are projections. The artwork gives no absolute physical height. The reference point for each row is frozen in [turnaround.json](turnaround.json). The camera uses 22.5° elevation and the six original yaw angles. The original shadow remains visible on the [review board](../stills/Six-views.png). The mask omits it using hand-traced heel and toe regions.\n')
    line('The contact offset gives the lower edge of the nearest sole below the registered floor origin at row 326. Height is the entire shadow-free silhouette. The helmet includes the visible respirator or hose. The near knee is the plate or hinge center below the crown. Waist and helmet limits are less certain than visible hinge centers.\n')
    def triplet(v,n):
        return ' / '.join(str(v[k]['contactRelativeToFloor'] if n=='ground' else v[k]['pixels'][n]) for k in ['art','study','rig04'])
    table(['View','Height','Shoulders','Helmet','Waist','Knee','Contact offset'],[[d]+[triplet(v,n) for n in ['height','shoulder','helmet','waist','knee','ground']] for d,v in t['views'].items()])
    line('Vertical limb spans use the same ordering. The wrist and tip mark the visible rim and finger end. The rear belt and some profile fingers are occluded.\n')
    table(['View','Belt to knee','Knee to ankle','Knee to sole','Elbow to wrist','Wrist to tip'],[[d]+[triplet(v,n) for n in ['beltToKnee','kneeToAnkle','kneeToSole','elbowToWrist','wristToTip']] for d,v in t['views'].items()])
    line('The rear fan centers in full-sheet pixels are (110, 115) / (111, 112) / (108, 116) in NE and (146, 1812) / (141, 1806) / (146, 1810) in NW. They are obscured in the remaining views.\n')
    line('### Agreement with the supplied art\n')
    line('Each span is divided by its own projected height. The table gives Rig 04 minus the drawing in percentage points. The last two columns compare the original study and Rig 04 to the same drawing.\n')
    table(['View','Shoulders','Helmet','Waist','Knee','Mask IoU %','Median reliable error, px'],
        [[d]+['%+.2f'%v['vsRig04']['spanDeltaPP'][n] for n in ['shoulder','helmet','waist','knee']]+['%.2f / %.2f'%(v['vsStudy'][n],v['vsRig04'][n]) for n in ['iouPct','medianReliable']] for d,v in t['views'].items()])
    line('The median reliable location error dropped from 2.697% to 0.719% of reference height. Three high-confidence points exceed 2%. The NE fingertip and the SE and SW toes are each 6.71 px from the drawing. Of 30 higher-confidence spans, 28 fall within two percentage points. The elbow-to-wrist projections are long in SE (+3.11) and SW (+2.79). The less certain NW belt-to-knee span is short (−2.61). These readings use the visible surfaces. [Mask, clay and shading](Geometry.png) · [All marks and confidence](turnaround.json)\n')
    line('## Walk silhouettes\n')
    line('The original 104 × 148 crop maps (52, 134) to (160, 245) at a scale of 202/137. The separate game pivot is (160, 261). All candidates use the locked reference matte, an alpha threshold of 128 and fixed Rig 03 floor marks. The candidate comes from a cold 320 × 272 Cycles render at the exact key. No floor pass enters that alpha. Mean IoU averages 48 independent ratios. All comparisons are in sample.\n')
    a=scores['locked']['rig04']
    table(['View']+[str(i) for i in range(1,9)]+['Mean'],[[d]+['%.2f'%(a['byKey'][d+str(i)]*100) for i in range(1,9)]+['%.2f'%(100*a['directions'][d])] for d in views])
    table(['Candidate']+views+['Mean','SE3','Lowest'],[[name]+['%.2f'%(100*rec['directions'][d]) for d in views]+['%.2f'%(100*rec['average']),'%.2f'%(100*rec['SE3']),rec['worst']+' %.2f'%(100*rec['minimum'])] for name,rec in [(name,scores['locked'][n]) for name,n in [('Rig 03','rig03'),('Rig 04','rig04'),('Direct 2D, Rig 03 placement','direct03')]]])
    line('**44 of 48** improve over Rig 03. W5, E1, SE1 and NW1 regress by 0.99, 0.94, 0.92 and 0.40 points respectively. NE7 improves from 74.45% to 79.39%. In rows 170–271 alone, the mean rises from 73.90% to 76.68% and SE3 from 69.08% to 71.12%. In SE3, 925 of 4,039 projected trailing-boot samples are still visible at 2×, with 2,059 covered by the near greave. [Comparison](../stills/Walk-comparison.png) · [Geometry visibility](movement.json)\n')
    line('A separate diagnostic uses the second Rig 03 reference matte. Its Rig 04 mean is 84.09% with 82.40% on SE3. The original matte can omit dark boot pixels and fill small gaps. The locked figures above govern the comparison. [All scores](score.json) · [Native images](native.png)\n')
    line('## Projected landmarks\n')
    line('Errors are Euclidean distances in the 320 × 272 tile. Weights of 0.5 or higher count as visible. The common set follows the Rig 03 exclusions. The anatomical check uses the actual forearm, hand and shin bone heads against the marked elbows, wrists and knees. The drawing only shows exterior armor, so the inferred joint locations are uncertain.\n')
    p=scores['landmarks']
    def metric(a,b):
        return [a['n'],'%.2f'%a['mean'],'%.2f'%b['mean'],'%.2f'%a['p95'],'%.2f'%b['p95']]
    rows=[[name]+metric(p[k+'03']['overall'],p[k+'04']['overall']) for name,k in [('Common surface marks','common'),('All visible surface marks','visible'),('All three joint types','pivots')]]
    for n in ['elbow','wrist','knee']:
        rows.append([n.title()]+metric(p['pivots03']['bothSides'][n],p['pivots04']['bothSides'][n]))
    table(['Sample','Count','Rig 03 mean','Rig 04 mean','Rig 03 p95','Rig 04 p95'],rows)
    line('The E3 right wrist moves from 9.66 to 8.43 px error. The W3 left wrist moves from 13.19 to 14.31 px. The largest common residual is the SE1 right heel at 34.18 px. At NE1 the left knee pivot misses by 23.31 px. The single body keeps fixed lengths when different drawings disagree. [Per-mark positions and errors](correspondence.json)\n')
    line('## Timing and weight transfer\n')
    line('Each line shows the actual heading of a segment around local Z in degrees. The eight constants on A last 80 ms each. B alternates the same keys with one evaluated intermediate at 40 ms. The cycle takes 640 ms at 50 fps. The right heel marker is at 160 ms and the left at 480 ms. These are project timings.\n')
    table(['Key','ms','Pelvis','Torso','Head'],[[i+1,q['timeMs']]+['%+.2f'%q['heading'][n] for n in ['pelvis','torso','head']] for i in range(8) for q in [m['keys'][str(i*2)]]])
    line('The SE6→7 crown rises 4.87 px versus 11.80 in the drawing. At SE8→1 it moves 11.07 px left and 0.92 px down. B is continuous across this turn. All 27 bone matrices agree exactly at the eight A keys and closure. Cyclic handle slopes agree within 1.21 × 10⁻⁶ per frame. The maximum difference of one-sided matrix velocities drops from 0.000953 to 0.000076 per frame as the probe interval falls from 2.5 to 0.625 ms. [Reopened scene](reopened.json) · [Motion traces](movement.json)\n')
    line('### Planted treads\n')
    line('The world-space test follows the same two edge midpoints on each foot. Heel and toe are separate contacts. The rolling ankle can travel well beyond either of them. The span is the largest distance between any two samples in that load window. The profile column applies the camera elevation to ground travel at the 148 px scale.\n')
    table(['Point','Support in ms','Ground span, units','Net travel, units','Profile span, px'],[[q['point'],'–'.join(map(str,q['ms'])),'%.5f'%q['groundXY']['span'],'%.5f'%q['groundXY']['net'],'%.2f'%q['profile148']['span']] for q in g['B']['support']])
    line('The 2.5 ms checks include 257 cycle and 1,345 travel samples. The lowest lug undershoots the floor by 0.000181 scene units at most, under 0.02 native pixel. Both feet rise together by at most 0.000002 units. Both knees stay on the pole side. Shoulder motion relative to the torso peaks below 0.23° per 2.5 ms cycle sample. The transition sweep clears the hands after a small arm arc change. The underhood and socket nest in the rear shell. Three flexible left hose windings touch the inner lining around key 2. [Cycle sweep](contactsB.json) · [Start and stop sweep](contactsD.json)\n')
    line('### Moving game root\n')
    line('The game moves its root every 20 ms in the test. Each 320 ms hex advances 84 px horizontally in profile or 42 px across and 40 px vertically on the diagonal. The 22.5° camera would project a 27.84 px diagonal rise. Holding the original marks leaves some diagonal slip.\n')
    line('Mean displacement uses the same 40 visible marked pairs at consecutive 80 ms pose starts as Rig 03, including wrap. Both new cadences have the same endpoints. The last two columns give the largest excursion within such an interval, including its endpoint, at 50 fps.\n')
    table(['Height','Rig 03 mean','Rig 04 mean','8 poses max','16 poses max'],[[h,'%.2f'%a['rig03']['mean'],'%.2f'%a['same40']['continuous']['endToEnd']['mean'],'%.2f'%a['same40']['A']['span50fps']['max'],'%.2f'%a['same40']['B']['span50fps']['max']] for h,a in g['game']['projected'].items()])
    line('The held profile foot travels with the root by 15.75 px during the first 60 ms on A and 5.25 px during the first 20 ms on B. The translated shot shows this at 2.5× display scale. The mesh stays centered for lighting and the ground translation from D is applied every 20 ms. [Ground metrics](ground.json) · [B samples](world-B.csv) · [D samples](world-D.csv) · [Root curve and exposures](travel.json)\n')
    (HERE/'review/checks/Measurements.md').write_text('\n'.join(lines))
if __name__=='__main__':make()
