"""Map observations to distinct performances. A heading is never an action."""
import json
from pathlib import Path

# The key is a physical block in the supplied original male vault atlas.
# Each pair links an optional remaster index to a versioned control label.
VAULT={
    0:(None,'free/Idle'),1:(93,'free/Walk'),2:(35,'body/Climb'),
    3:(82,'free/Pickup'),4:(92,'free/Use'),5:(None,'free/Dodge'),
    6:(None,'free/Hit1'),7:(None,'free/Hit2'),8:(None,'free/Punch'),
    9:(None,'free/Kick'),10:(91,'free/Throw'),11:(44,'free/Run'),
    12:(36,'body/Back'),13:(37,'body/Forward'),14:(34,'body/Chunk'),
    16:(90,'body/Ripped'),17:(33,'body/Chest'),19:(67,'body/Chopped'),
    22:(69,'body/Explode'),25:(None,'body/BleedBack'),26:(None,'body/BleedChest'),
    27:(52,'body/RiseChest'),28:(51,'body/RiseBack'),
    29:(76,'knife/Idle'),30:(81,'knife/Walk'),31:(75,'knife/Equip'),
    32:(80,'knife/Unequip'),33:(74,'knife/Dodge'),34:(79,'knife/Thrust'),
    35:(77,'knife/Slash'),36:(78,'knife/Throw'),
    37:(None,'stick/Idle'),38:(None,'stick/Walk'),39:(None,'stick/Equip'),
    40:(None,'stick/Unequip'),41:(None,'stick/Dodge'),42:(None,'stick/Thrust'),
    43:(None,'stick/Slash'),
    44:(71,'hammer/Idle'),45:(73,'hammer/Walk'),46:(68,'hammer/Equip'),
    47:(72,'hammer/Unequip'),48:(70,'hammer/Dodge'),49:(None,'hammer/Thrust'),
    50:(None,'hammer/Slash'),51:(None,'spear/Idle'),52:(50,'spear/Walk'),
    53:(47,'spear/Equip'),54:(None,'spear/Unequip'),55:(None,'spear/Dodge'),
    56:(49,'spear/Thrust'),57:(None,'spear/Swing'),58:(None,'spear/Throw'),
    59:(84,'pistol/Idle'),60:(88,'pistol/Walk'),61:(83,'pistol/Equip'),
    62:(None,'pistol/Unequip'),63:(None,'pistol/Dodge'),64:(85,'pistol/High'),
    65:(86,'pistol/Low'),66:(87,'pistol/Fire'),67:(None,'smg10/Idle'),
    68:(46,'smg10/Walk'),69:(None,'smg10/Equip'),70:(None,'smg10/Unequip'),
    71:(None,'smg10/Dodge'),72:(None,'smg10/Raise'),73:(None,'smg10/Lower'),
    74:(None,'smg10/Single'),75:(45,'smg10/Fire'),76:(41,'huntingRifle/Idle'),
    77:(43,'huntingRifle/Walk'),78:(None,'huntingRifle/Equip'),79:(None,'huntingRifle/Unequip'),
    80:(None,'huntingRifle/Dodge'),81:(42,'huntingRifle/Raise'),82:(None,'huntingRifle/Lower'),
    83:(None,'huntingRifle/Single'),84:(40,'huntingRifle/Fire'),
    112:(38,'body/Supine'),113:(None,'body/Prone'),124:(None,'body/PoolBack'),
    125:(39,'body/Pool')
}
R6_NAMES={33:'Chest_Burst',34:'Chunk_Death',35:'Climb_Up',36:'Knockdown_Backwards',
          37:'Knockdown_Forwards',38:'LavStill_On_Back',39:'LavStill_On_Chest_Bloodpool',
          40:'Rifle_Burst',41:'Rifle_Idle',42:'Rifle_Shot1',43:'Rifle_Walk',45:'SMG_Burst',
          46:'SMG_Walk',47:'Spear_Equip',48:'Spear_Ref',49:'Spear_Thrust',
          50:'Spear_Walk',51:'Stand_Up_On_Back',52:'Stand_Up_On-Chest'}
# Historical calibration units. One constant for the entire sheet.
R6_SCALE={33:88,34:76,35:161,36:119,37:178,38:175,39:175,40:172,41:114,
          42:185,43:173,45:129,46:181,47:98,48:159,49:92,50:114,51:68,52:86}


def observations(folder):
    r=Path(folder)
    sheets={s['id']:s for s in json.loads((r/'sheets.json').read_text())}
    original=json.loads((r/'old/grids.json').read_text())['142']
    result={}
    for block,(remaster,action) in VAULT.items():
        row=original[block]
        if remaster is not None:
            source=sheets[remaster]
            assert source['old_block']==block
        else:source=None
        kind=row['kind']
        facing=kind=='facing'
        count=row['rows']*row['cols'] if kind=='wrap' else 1 if facing else row['cols']
        views=1 if kind=='wrap' else row['cols'] if facing else row['rows']
        result[action]=dict(original=block,remaster=remaster,caption=row['label'],count=count,
                            views=views,layout=kind,source_duration=None,
                            interpretation=source['interpretation'] if source else None,
                            direction_basis='inferred NW only' if views==1 else 'inferred NE E SE SW W NW')
    assert len([x for x in result.values() if x['remaster'] is not None])==45
    return result


def pairing(action,nsource,ntarget):
    """For each source cell return its corresponding control key, or None."""
    if not ntarget:
        return [None]*nsource,'unavailable'
    if nsource==ntarget:
        return list(range(ntarget)),'direct'
    if action in ('free/Walk','free/Run') and ntarget>=nsource*2:
        return list(range(0,2*nsource,2)),'direct half keys'
    if action=='pistol/Idle' and nsource==9 and ntarget==11:
        return list(range(9)),'R4 correspondence, 2 recovery keys'
    if action=='pistol/High' and nsource==4 and ntarget==9:
        return [0,1,2,3],'R4 raise only'
    if action=='pistol/Low' and nsource==3 and ntarget==7:
        return [2,5,6],'R4 lower only'
    if action=='free/Idle' and ntarget==1:
        return [0]+[None]*(nsource-1),'first key only'
    return [None]*nsource,'unverified time correspondence'
