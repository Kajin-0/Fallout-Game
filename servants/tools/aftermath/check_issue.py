"""Check installed suit provenance, including the retained bare fallback."""
from pathlib import Path
import argparse
import json
from PIL import Image
from issue_overlay import REUSE, ACTIONS, ACTOR, PACK, PREFIX, sha, read_inventory
from issue_sheets import SHEETS


def validate(stage):
    inventory=read_inventory(stage)
    script=(stage/PACK).read_bytes()
    assert sha(script)==inventory[PACK]
    text=script.decode()
    data=json.JSONDecoder().raw_decode(text.split(PREFIX)[1])[0]
    assert '/* claimant fittings */' not in text
    contacts=json.JSONDecoder().raw_decode(text.split('const contacts=',1)[1])[0]
    assert list(contacts)==['free/Walk'] and len(contacts['free/Walk'][1])==8
    banks={'Vault':data['cast'][ACTOR],**data['issueOutfits']}
    assert set(banks)=={v[0] for v in SHEETS.values()}
    checked={}
    result={}
    for sid,(skin,_) in SHEETS.items():
        b=banks[skin]
        done=0
        for key,t in b.items():
            rel='servants/'+t['src']
            assert t['source'][0]==sid and rel.startswith('servants/art/takes/VaultFemale/')
            plain=skin=='Vault' and key.startswith('free/')
            if plain:
                name=key.split('/')[1]
                block,n=((0,1 if name=='Idle' else 18) if name in ('Idle','Survey')
                         else dict(ACTIONS,Walk=(1,8),Punch=(8,9))[name])
                assert t['source'][1]==block and len(t['frames'])==n
                assert not t.get('unfinished')
                if name in REUSE:
                    assert inventory[rel]==REUSE[name][2]
                else:
                    assert Path(rel).name.startswith('issue-')
                done+=1
            else:
                assert t['unfinished'] and Path(rel).name.startswith('ref-'+skin+'-')
                assert t['views']==6 or key.startswith('body/')
            if rel not in checked:
                assert sha((stage/rel).read_bytes())==inventory[rel]
                with Image.open(stage/rel) as im:
                    im.load()
                    checked[rel]=list(im.size)
            assert t['size']==checked[rel]
            width,height=t['size']
            for frame in t['frames']:
                assert len(frame)==6
                for pair in frame:
                    for x,y,w,h,ox,oy,ppm in pair:
                        assert 0<=x<x+w<=width and 0<=y<y+h<=height and ppm>0
        for group in ('pistol','smg10','heavy','minigun','huntingRifle','rocketLauncher','knife','spear'):
            for action in ('Idle','Walk','Equip','Unequip','Dodge'):
                assert group+'/'+action in b
        assert b['free/Idle']['frames']==b['free/Survey']['frames'][:1]
        if skin=='Vault':
            assert done==12 and b['free/Idle']['frames'][0]==b['free/Survey']['frames'][-1]
        result[skin]=dict(modeled=done,temporary=len(b)-done)
    return dict(pages=len(checked),installed=inventory[PACK],roles=result)


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('stage',type=Path)
    print(json.dumps(validate(p.parse_args().stage),indent=2))
