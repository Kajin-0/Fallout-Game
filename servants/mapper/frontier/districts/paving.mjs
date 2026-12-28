import {surface} from '../surfaces.mjs'

// All wear follows the work, never the scene bounds. The paint pass
// precedes construction so lifting a house restores the old surface.
const wagon=['worn-pack-road','tread','faded-pack-road','tread','settled','tread','worn-pack-road','wheel-scar']
const hoof=['crossed-hoof-ruts','tread','tread','settled','beige-rut','faded-pack-road','tread']
const gravel=['loam','grit','fine-scree','scree','loam','shale','crack','loam','dust']
const shale=['scree','dust','fine-scree','pitted-marl','shale','grit','scree']
const slab=['cement','cement','plates','cement','plates','cement','alloy']
const tar=['gravel-bite','ground-in-gravel','worn-asphalt-shoulder','dust-over-tar']
const deck=['boards-floor','staggered-pine-boards','boards-floor','boards-floor','weathered-warehouse-boards']
const at=(row,i)=>row[(i%row.length+row.length)%row.length]
const plots={
  porches:[[-7,3,8,6],[13,4,8,9],[-10,16,4,7],[6,17,7,11]],
  brush:[[-7,2,10,5],[12,6,7,10],[-5,18,7,8]],
  pens:[[5,4,13,7],[-12,15,6,5],[12,19,6,7]],
  lees:[[-8,14,10,10],[4,16,7,8]],
  pastures:[[-6,3,12,9],[-5,18,9,7],[4,17,7,8]],
  ghost:[[-7,1,9,6],[6,12,14,7],[-6,20,10,7]],
  soak:[[15,5,7,10],[-6,14,5,6]],
  diversion:[[-7,1,8,7],[7,15,12,7]],
  heights:[[1,5,7,5],[7,11,7,7],[-7,20,10,5]]
}
const seam=(u,v)=>u*7+v*3+Math.trunc((u-v)/5)
const furrow=['dark-loess','old-grain','old-grain','broken-black-loam']
const grass=['oat-gravel-pocket','moss-gravel','gravel-crest','pocked-silt','grit','wild-lawn']
export function paving(b,{main,cross,half,avenue,via,spur,surface:kind}){
  const {m}=b,{id}=m
  const {band}=surface(b)
  band('rut',.87,[...new Set([...wagon,...hoof])])
  band('grit',.56,[...new Set([...gravel.slice(1),...shale])].filter(t=>t!=='loam'))
  band('earth',.75,furrow)
  band('bank',.79,grass.filter(t=>t!=='grit'))
  band('broken',.77,tar)
  if(kind==='garden'||kind==='public'){
    band('lawn',.78,['wild-lawn'])
    band('turf',.39,['pocked-silt','oat-gravel-pocket'])
  }
  const ore=kind==='ore',vein=id==='drift'||id==='sort'
  if(vein||kind==='sub')band('below',.89,['shadow-furrow','dark-ridges','dw-rim','broken-black-loam'])
  const garden=kind==='garden',paved=kind==='public'||garden
  const steel=kind==='apron',tarred=kind==='ash'&&id!=='heaps'
  b.paint((u,v)=>{
    const du=u-cross,dv=v-main,l=Math.abs(dv),r=Math.abs(du),k=seam(u,v)
    const h=via==='both'||via==='west'&&du<=0||via==='east'&&du>=0
    const w=spur==='both'||spur==='north'&&dv<=0||spur==='south'&&dv>=0
    const street=h&&l<=half,alley=w&&r<=avenue
    const walk=h&&l===half+1,lane=w&&r===avenue+1
    if(paved){
      if(street||alley)return (street?dv:du)===0?'paved-walk':'pavers'
      if(walk||lane)return garden?'brick-median':'pavers'
      if(garden){
        if(l<5&&r<6||r>9&&l>6)return 'wild-lawn'
        return at(['loam','oat-gravel-pocket','loam','pocked-silt','loam'],k)
      }
      if(id==='sheriff')return at(gravel,k)
      return r<=7&&l<=7?at(['warm-marble-cloud','travertine-vein','limestone-swirl'],k):r<10&&l<9?'wild-lawn':'cement'
    }
    if(steel){
      if(street)return dv===0?(alley?'grating-supports':'steel-line'):'plates'
      if(alley)return du===0?'open-cable-guides':'plates'
      if(walk||lane)return k%7===0?'caution':'cement'
      if(!m.indoor&&(l>9||r>11))return at(shale,k)
      return at(slab,Math.floor(u/4)+Math.floor(v/3)*3)
    }
    if(ore&&street&&dv===0&&u>0)return u===6?'rusted-cross-rail':'narrow-tram-channel'
    if(tarred&&street){
      if(du===0&&via==='east')return at(tar,v)
      if(!dv&&u>cross+3&&u<cross+10)return 'median'
      return (u+dv===cross-5||u===cross+9&&dv===1)?'blistered-tar':'road'
    }
    if(tarred&&walk)return at(tar,u+v)
    if(vein||kind==='sub'){
      if(street||alley)return at(vein?['fine-scree','worn-pack-road','repaired-spoil','dust']:wagon,k)
      if(walk||lane)return 'broken-black-loam'
      if(l>=7||r>8)return 'broken-black-loam'
      return at(['scree','pitted-marl','dust','shale'],k)
    }
    if(street||alley){
      if(kind==='street'&&street&&l===half)return 'wide-boardwalk'
      if(kind==='street'&&alley&&street&&r<2&&l<2)return 'rough-tiles'
      if(street&&l===0)return at(kind==='pasture'?hoof:wagon,u*3+cross)
      return at(alley?hoof:wagon,k)
    }
    if(kind==='street'&&(walk||lane)){
      if(walk&&du>-12&&du<13)return at(deck,u*3+main)
      if(lane&&dv>-6&&dv<5)return 'dusty-boardwalk'
    }
    if(ore&&walk)return at(['repaired-spoil','cinders','dark-loess','dust'],k)
    if(walk||lane)return at(shale,k)
    for(const [x,y,a,d] of plots[id]||[]){
      if(u<x||v<y||u>=x+a||v>=y+d)continue
      if(id==='ghost'&&y===12||(id==='lees'||id==='pastures')&&x===4)return at(furrow,v*3+(u>15?1:0))
      return at(grass,Math.floor(u/2)+v*5)
    }
    if(kind==='ash'||ore){
      if(du>6&&dv<0||du<0&&dv>8)return at(['pitted-marl','fine-scree','loam','scree','dust'],k)
      return at(gravel,k)
    }
    return l>8&&r>7?at(gravel,k):'loam'
  })
}
