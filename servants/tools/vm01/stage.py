"""Pure private-review overlay for an already provisioned Vault stage."""
from pathlib import Path
import json


def provision(source, bank):
    if set(bank['actors']) != {'Vault', 'Metal', 'Combat'}:
        raise ValueError('requires three review bodies')
    for body in bank['actors'].values():
        for frames in body.values():
            for rows in frames:
                if len(rows) != 6:
                    raise ValueError('incomplete headings')
                for cell in rows:
                    for r in (cell,cell[9]):
                        if r is None:
                            continue
                        page,x,y,w,h,_,_,ppm = r[:8]
                        _,width,height,_ = bank['files'][page]
                        if (min(x,y) < 0 or min(w,h,ppm) <= 0 or
                                x+w > width or y+h > height):
                            raise ValueError('invalid registration')
    js = Path(__file__).with_name('routes.js').read_text()
    data = json.dumps(bank, separators=(',',':'), allow_nan=False)
    hooks = [
        ('const vaultUnarmedBank=',js+'\nconst vmReview=reviewMotion('+data+');\nconst vaultUnarmedBank='),
        ('async function loadVaultUnarmed(){','async function loadVaultUnarmed(){\n  await vmReview.load();'),
        (' // A registered plate can change presentation only.', ''' if(p===player){
  const selected=vmReview.select(p,c,plain,gate18,motion20);
  if(selected!=null)return selected;
 }
 // A registered plate can change presentation only.'''),
        (' if(motion20)return motion20.pose;',''' if(p===player){
  const backup=vmReview.rotaryFallback(p,c,plain,gate18,motion20);
  if(backup!=null)return backup;
 }
 if(motion20)return motion20.pose;'''),
        ('function flashPoint18(a){','''function flashPoint18(a){
 const mark=vmReview.point(a,heading(player.dir,player.row),[Math.round(player.x-facing()*duelOffset()),Math.round(player.y)]);
 if(mark)return mark;'''),
        ('  const unarmed=vaultUnarmedCell(hero,skin,identity,pose,row);','''  const pilot=hero&&!identity&&vmReview.cell(skin,pose,row);
  const unarmed=!pilot&&vaultUnarmedCell(hero,skin,identity,pose,row);'''),
        ("  if(typeof pose!=='string'||!maleMotion.shade(ctx,skin,row,pose,h)){",
         "  if(pilot||typeof pose!=='string'||!maleMotion.shade(ctx,skin,row,pose,h)){"),
        ("const key=(unarmed?'v13u':identity||'')", "const key=(pilot?'vm01':unarmed?'v13u':identity||'')"),
        ('if(unarmed)blitVaultUnarmed(g,unarmed,shade.ox,shade.oy,116.25);',
         'if(pilot)vmReview.blit(g,pilot,shade.ox,shade.oy,116.25);\n      else if(unarmed)blitVaultUnarmed(g,unarmed,shade.ox,shade.oy,116.25);'),
        ('if(unarmed)blitVaultUnarmed(ctx,unarmed,0,0,h);','''if(pilot){
    vmReview.blit(ctx,pilot,0,0,h);
    vmReview.light(ctx,pilot,h,state.combat.action);
  }else if(unarmed)blitVaultUnarmed(ctx,unarmed,0,0,h);'''),
        ("if(hero&&typeof pose==='string')maleMotion.discharge(ctx", "if(!pilot&&hero&&typeof pose==='string')maleMotion.discharge(ctx"),
    ]
    for find,replace in hooks:
        if source.count(find)!=1:
            raise ValueError('wrong base for '+find)
        source=source.replace(find,replace)
    return source
