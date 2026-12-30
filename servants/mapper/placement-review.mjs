// Check compiled entries. Names in the palette and scene IDs do not
// establish what a frame depicts, or whether its support will draw.
import {identity} from './piece-use.mjs'
import {hints} from './asset-hints.mjs'

const stem=value=>value?.match(/(?:^|[ /])([a-z0-9_-]+)\.frm\b/i)?.[1].toUpperCase()
const roles=new Map()
for(const [,role,frm] of Object.values(identity))if(frm)roles.set(frm,role)
function source(p){
  return stem(p.projectArt)||stem(p.frameFit?.frm)||stem(hints[p.id])||
    identity[p.id]?.[2]||stem(p.tags?.join(' '))||p.id
}
const wall=/^(?:URINAL[1-4]|BATH0[58]|WLAMP[1-8]|COMP3)$/
const surface=/^(?:BOOK|TROPHY|VASE1|STLTRAP1)$/
const floor=/^(?:ENCL48|DSKMILT\d|TBLMETL\d|MDESK[12]|ACOMP|IBOX0\d|LOCKER\d|SHIPSC23|MEDTBL10|YIELD2|WEED15)$/
const purpose={
  YIELD2:/\b(?:yield|traffic|road sign)\b/i,
  WEED15:/\b(?:drums?|barrels?)\b/i,
  MEDTBL10:/\b(?:bench|seat|seating)\b/i,
  WDBEAM09:/\b(?:beam|awning|shelter)\b/i,
  AWIRE:/\b(?:wire|cable)\b/i,
  PAC4000:/\bpipe\b/i
}
const surfaceBase=/^(?:ENCL48|DSKMILT\d|TBLMETL\d|MDESK[12]|TBL\d+|TABLE\d+|DESK\d+)$/
// Only a survey baseline supplied before generating the new plan may
// exempt an inherited object. Renaming an added piece cannot exempt it.
export function reviewPlacements(scene,baseline){
  const issues=[],prior=new Map(baseline?.objects.map(o=>[o.id,o]))
  for(const e of [...scene.groundObjects,...scene.fittings]){
    const {o,p}=e,old=prior.get(o.id)
    if(old===o||old&&JSON.stringify(old)===JSON.stringify(o))continue
    if(p.layer!=='props')continue
    const key=source(p),role=roles.get(key),intent=o.purpose||o.label||''
    const report=why=>issues.push(o.id+' / '+o.proto+' ('+key+') · '+why)
    if(role==='restricted'&&(!o.purpose||!o.review||key==='STAKE02'&&!/impaled|execution/i.test(intent)))
      report('Restricted subject needs a matching purpose and review evidence')
    if(purpose[key]&&!purpose[key].test(intent))report('State the verified use of the installed artwork')
    if(key==='WDBEAM09'&&(!o.bundle||!scene.groundObjects.some(part=>
      part!==e&&part.o.bundle===o.bundle&&part.solid&&part.group===e.group&&
      Math.hypot(part.o.x-o.x,part.o.y-o.y)<=128)))
      report('Beam needs a connected support in the same assembly')
    if(o.onRoof&&(floor.test(key)||role==='surface'||wall.test(key)))report('Wrong support on roof')
    const up=o.lift>0||o.offset?.[1]<0
    if(wall.test(key)||role==='wall'){
      const host=scene.ids.get(o.backing)
      if(!host||host.p.layer!=='walls'||host.group!==e.group||!!host.o.cutaway!==!!o.cutaway||
        Math.hypot(o.x-host.anchor.x,o.y-host.anchor.y)>96||
        !covered(e.rect,host.rect))report('Wall fitting needs a matching backing, contact and cutaway')
      if(/^URINAL|^BATH0[58]/.test(key)&&!/(urinal|lavatory|washroom)/i.test(intent))
        report('Sanitary fixture needs a washroom purpose')
    }else if(up||surface.test(key)||role==='surface'){
      const base=e.support
      if(floor.test(key))report('Floor furniture cannot be lifted onto a worktop')
      else if(!base||!surfaceBase.test(source(base.p))||e.group!==base.group||
        !!o.cutaway!==!!base.o.cutaway||o.depth||base.o.depth||!covered(e.rect,base.rect))
        report('Missing worktop at the drawn contact or mismatched cutaway/depth')
    }
    if(/^(?:ENCL48|DSKMILT\d)$/.test(key)&&(/paper|folder|receipt/i.test(intent)||(o.scale??1)<.8))
      report('Desk frame used at paper scale or as paperwork')
    if(/^MDESK[12]$/.test(key)){
      const sign=key==='MDESK1'?1:-1
      if(!scene.groundObjects.some(mate=>source(mate.p)===(sign===1?'MDESK2':'MDESK1')&&
        mate.o.x-o.x===84*sign&&mate.o.y-o.y===64*sign&&e.group===mate.group&&
        !o.offset&&!mate.o.offset&&(mate.o.scale??1)===1))
        report('Computer desk needs both sections on the registered seam')
    }
  }
  return issues
}
function covered(child,host){
  const x=child.x+child.w/2,y=child.y+child.h*.8
  return x>=host.x&&x<=host.x+host.w&&y>=host.y&&y<=host.y+host.h
}
