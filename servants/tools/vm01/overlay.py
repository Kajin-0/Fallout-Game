"""Mount a validated sparse male review bank over the P04 private stage."""
import json


def stage(source, old, delta):
    if set(delta['actors'])!={'Vault','Metal','Combat'}:
        raise ValueError('three review actors required')
    prefix='const vmReview=reviewMotion('
    start=source.index(prefix)+len(prefix)
    base,end=json.JSONDecoder().raw_decode(source,start)
    if base!=old:
        raise ValueError('different P04 inventory')
    count=len(base['files'])
    base['files']+=delta['files']
    for actor,clips in delta['actors'].items():
        vault=actor=='Vault'
        names={'free/Walk':16,'free/Run':24,'free/Pickup':9,'stick/Equip':9,'stick/Slash':12}
        if not vault:names.update({'knife/Slash':12,'free/Kick':16})
        if {name:len(keys) for name,keys in clips.items()}!=names:
            raise ValueError('wrong scope')
        for name,frames in clips.items():
            for row in frames:
                if len(row)!=6:raise ValueError('heading missing')
                for cell in row:
                    pg,x,y,w,h,ox,oy,ppm,tip,light=cell
                    if not 0<=pg<len(delta['files']) or ppm!=170 or tip or light:raise ValueError('bad layer')
                    path,width,height,sha=delta['files'][pg]
                    if x<0 or y<0 or min(w,h)<=0 or x+w>width or y+h>height:raise ValueError('bad rectangle')
                    cell[0]+=count
            base['actors'][actor][name]=frames
    code=source[:start]+json.dumps(base,separators=(',',':'),allow_nan=False)+source[end:]
    # Restrict Vault fallback to clips present on this overlay. Keep the
    # approved bank for all remaining keys including the standing plate.
    for src,dst in [
        ("      if(skin==='Vault')return;\n      for(const name of cycle){","      for(const name of cycle){"),
        ("(skin==='Vault'||!(/^(free|body)\\//.test(clip)))","!(/^(free|body)\\//.test(clip))")
    ]:
        if code.count(src)!=1:raise ValueError('private stage changed')
        code=code.replace(src,dst)
    return code
