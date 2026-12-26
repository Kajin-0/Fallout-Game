// F04 surface passes follow the floor axes. Keep the two fords on the
// caravan track and the original unbroken strip at both travel ends.
const dirt=['settled','crack','loam','loam','loam','rut','loam','sun-dried','loam']
const sand=['scree-path','quartz-sand','alkali','sun-dried','scree','pitted-marl','loam','grit']
const shale=['oat-gravel-pocket','scree-drift','screed','ridges','clinker','eddy','lower-scree-bank']
const stone=['talus','large-shingle','cobbled-spill','black-shingle','scree-drift']
const silt=['bank-wear','gully-bend','hardpan-crack','pocked-silt','dark-loess','rippled-mud']
const ruts=['worn-pack-road','pebble-bed','faded-pack-road','worn-pack-road','gutter-scar']
const crust=['paddock','stamped-grit','paddock','backfill','shallow-cut']
const rubble=['gravel-bite','two-stones','abandoned-tyre','midden','rough-pavement-patch','broken']
const trough=['rutted','moss-gravel','clinker','eddy','screed','lower-scree-bank']
export function ground(b,card){
  const {land,id}=card
  const wash=land==='creek'||land==='runoff',grade=land==='pass'||land==='canyon'
  const asphalt=['service','blacktop','wreck'].includes(land)
  // The bands are part of the editable document. Replace one worn tile
  // with another in the same family to keep a continuous bank.
  const bands={
    scree:[grade ? .48 : land==='runoff' ? .82 : .59,[...shale,...stone,'hill-crest-stone','bedrock','moss-gravel','inspection-trench','fallen-culvert','rutted']],
    marl:[.68,[...silt,...sand,'settled']],
    track:[.67,ruts],
    tilled:[.67,crust],
    ditch:[.5,['shadow-furrow','dark-ridges']],
    tailings:[.82,[...rubble,'embossed']]
  }
  const banks={}
  for(const [name,[density,materials]] of Object.entries(bands)){
    for(const key of materials)if(key!=='loam')banks[key]=[name,density]
  }
  // This weathering pass is independent of the edge plant stream.
  let state=card.seed
  for(const c of id)state=Math.imul(31,state)+c.charCodeAt(0)
  b.paint((u,v,p,base)=>{
    const n=((Math.imul(state^Math.imul(u,81373)^Math.imul(v,15731),48271)>>>0)%8191)/8191
    const pick=colors=>colors[Math.floor(n*colors.length)]
    if(asphalt){
      if(land==='service'&&u>=-1&&u<=6&&v<4&&v>=0){
        if(v===0&&u<2)return pick(rubble)
        if(v===3&&u===4)return 'broken-inspection-collar'
        if(v===1&&u===6)return 'blistered-tar'
        if(u===0&&v===2)return 'ground-in-gravel'
        return base
      }
      if(v>2&&v<8){
        if(v===3&&n<.28)return 'dust-over-tar'
        if(v===7&&n>.75)return 'crumbled-asphalt-edge'
        if(v===4&&u===4&&land==='wreck')return 'filled-crater'
        if(v===6&&n<.08)return 'tar-spatter'
        return base
      }
      if(v===2||v===8)return n<.38?'verge':pick(sand)
      if(land==='wreck'&&Math.abs(v-5)<6&&n<.26)return pick(sand)
      return pick(dirt)
    }
    if(wash){
      const hot=land==='runoff'
      const ford=v===5||v===6
      // The upper pipe feeds a mineral seam. Below the ford the channel
      // steps sideways into reeds. The other wash is seasonally dry.
      const line=2+(v<=2&&id!=='clinic'?1:v>9?-1:0)
      const bank=Math.abs(u-line)
      if(bank===0&&hot&&v===2)return 'fallen-culvert'
      if(bank===0&&hot&&v===8)return 'inspection-trench'
      if(ford&&bank<=1)return pick(hot?silt:sand)
      if(bank===0)return pick(hot?['hill-crest-stone','bedrock','moss-gravel','eddy']:trough)
      if(bank===1&&(hot||n>.45))return pick(trough)
      if(bank===1||bank===2&&n>.65)return pick(silt)
      if(bank<4&&v!==5)return pick(sand)
    }
    if(grade){
      const cut=id==='camp'?4.1:id==='flour'?3.4:2.6
      const dist=Math.abs(v-5.5)-Math.sin(u*.75)*.8
      if(dist>cut+1.7)return pick(stone)
      if(dist>cut+.3)return pick(shale)
      if(dist>1.1)return pick(sand)
      return pick(ruts)
    }
    if(land==='works'){
      if(u>=0&&u<=7&&v>=-1&&v<=3){
        if(v===-1||v===3&&u>4)return pick(rubble)
        if(v===1&&u===2)return 'drawer'
        if(v===2&&u===6)return 'blistered-tar'
        return base
      }
      if(v>=7&&v<=10&&u>=-1&&u<=3)return (v===8&&u>0||v===9&&u>1)?'embossed':pick(rubble)
      if(v===4||v===1||v===7||v===10)return pick(sand)
    }
    if(land==='homestead'){
      if(u>=2&&u<5&&v>=-2&&v<0)return 'aged-roof'
      if(v>=9&&v<=10&&u>-3&&u<3)return pick(crust)
      if((u===1||u===2)&&v>2)return pick(silt)
    }
    if(land==='graves'&&(v<2&&u>=-2&&u<=3||v>8&&u>=-2&&u<=4))return pick(crust)
    if(land==='field'){
      if(v>9&&u>=-9&&u<6)return v%3!==0?pick(crust):pick(silt)
      if(v<=1&&u<8){
        if(v===0&&u<=1||v===-2&&u>1)return pick(['shadow-furrow','dark-ridges'])
        return pick(crust)
      }
      if(v===9)return pick(sand)
    }
    if(v===5||v===6&&id==='wheel')return pick(ruts)
    if(land==='desert'){
      if(v<-1||v>10)return pick(sand)
      if(id==='wheel'&&Math.abs(u-6)<2&&v<3)return pick(shale)
      if(id==='screen'&&v===2&&u>=4&&u<=7)return 'pavers'
      return pick(n>.4?dirt:silt)
    }
    return pick(dirt)
  })
  const used=new Set(Object.values(b.m.terrain))
  b.m.banks=Object.fromEntries(Object.entries(banks).filter(([key])=>used.has(key)))
}
