"""Build a Vault-only playback delta against a verified private R01 stage."""
import json
from pathlib import Path


def replace(text, old, new):
    if text.count(old) != 1:
        raise ValueError('expected one registration: '+old[:68])
    return text.replace(old,new)


def stage(code,bank,strides):
    prefix='const vmReview=reviewMotion('
    start=code.index(prefix)+len(prefix)
    base,end=json.JSONDecoder().raw_decode(code,start)
    old=len(base['files'])
    scope={'free/Survey':12,'free/Pickup':9,'stick/Idle':12,'stick/Walk':8,
           'stick/Equip':9,'stick/Unequip':8,'stick/Slash':12,'stick/Dodge':8}
    if {k:len(v) for k,v in bank['clips'].items()}!=scope:
        raise ValueError('review scope')
    for name,rows in bank['clips'].items():
        for sequence in rows:
            if len(sequence)!=6:raise ValueError('directions')
            for rect in sequence:
                page,x,y,w,h,_,_,ppm,tip,flash=rect
                _,width,height,_=bank['files'][page]
                if min(x,y)<0 or min(w,h)<=0 or x+w>width or y+h>height or ppm!=170 or tip or flash:
                    raise ValueError('rectangle')
                rect[0]+=old
        base['actors']['Vault'][name]=rows
    base['files']+=bank['files']
    dump=lambda v:json.dumps(v,allow_nan=False,separators=(',',':'))
    code=code[:start]+dump(base)+code[end:]
    if any(len(strides[c])!=6 or any(len(d['offsets'])!=n or len(d['plant'])!=2*n or d['tick']!=ms
           for d in strides[c]) for c,n,ms in [('AB',8,100),('AT',10,50)]):
        raise ValueError('clock')
    helper=Path(__file__).with_name('cadence.js').read_text()
    code=replace(code,prefix,helper+'\nconst vaultClock=vaultCadence('+dump(strides)+');\n'+prefix)
    code=replace(code,'let budget=dt/(player.running?.18:.32);',
        '''let budget=vaultClock.advance(dt,player,route,
   !inBattle()&&!state.appearance&&playerSkin()==='Vault'&&unarmed(handAction(state))&&
   !motion20&&!gate18?.gear&&!state.combat.action);''')
    # A residual below a billionth of a cell can leave the old tile
    # queued for one update, resetting the next measured stride.
    code=replace(code,'const d=dist(dx,dy)/width,f=Math.min(1,budget/Math.max(d,.0001));',
                 '''const d=dist(dx,dy)/width;
   const f=vaultClock.active&&Math.abs(d-budget)<1e-9?1:Math.min(1,budget/Math.max(d,.0001));''')
    code=replace(code,'budget-=d;if(f<1)break;',
                 '''budget-=d;if(f<1)break;
   if(vaultClock.active&&budget<1e-9)budget=0;''')
    code=replace(code,'const support=hero&&player.moving&&maleMotion.gait.adjust(skin,row,pose);',
        '''const measured=hero&&player.moving&&skin==='Vault'&&!identity&&vaultClock.support(player,pose);
  const support=measured||hero&&player.moving&&maleMotion.gait.adjust(skin,row,pose);''')
    code=replace(code,'if(fast){\n    const [dx,dy]=maleMotion.runShift(row);',
                 'if(fast&&!measured){\n    const [dx,dy]=maleMotion.runShift(row);')
    code=replace(code,'function arrive(){\n  maleMotion.finishStep();',
                 'function arrive(){\n  maleMotion.finishStep();vaultClock.reset();')
    code=replace(code,'player.phase=0;maleMotion.beginStep()','player.phase=0;vaultClock.reset();maleMotion.beginStep()')
    return code


def survey(code):
    return replace(code,"const ms=gesture?.ms||issueClock||bank?.['free/Survey']?.ms;",
        """const ms=!gesture&&!issueClock&&skin==='Vault'&&!state.appearance?
      Array(12).fill(125):gesture?.ms||issueClock||bank?.['free/Survey']?.ms;""")
