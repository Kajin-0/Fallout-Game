// The intake ward sits outside the survey. Keep the original posts, script
// handles and landings. Never rebuild a saved Mapper document on load.
import {plot,flat,low,narrow,repeat,strut} from '../frontier/author.mjs'
import {unproject} from '../world.mjs'

const wire={channels:{shot:false,sight:false,sound:.04,light:.1,cover:.14,damage:false}}
export function serviceWard(m,reg){
  if(!['processingGate','stacksTenements','processingAnnex'].includes(m.district))return m
  const b=plot(reg,m.id,m.title,m.width,m.height)
  Object.assign(b.m,{origin:m.origin,terrain:{...m.terrain}})
  const existing=new Map(m.objects.map(o=>[o.id,o]))
  function move(id,x,y,props={}){
    const o=existing.get(id)
    if(!o)throw Error('Missing service fitting '+id)
    return b.put(id,o.proto,x,y,{...o,x,y,...props})
  }
  const run=(key,x,y,axis,list,extra)=>b.wall(key,...unproject(m,{x,y}),axis,list,extra)
  if(m.district==='processingGate'){
    // A single worn pavement runs through the queue from the barracks.
    // Slabs stop at the service apron. The drainage ditch stays bare.
    b.paint((u,v,p)=>{
      if(v>=4&&v<6)return 'pavers'
      if(u>=0&&v<8)return 'cement'
      if(u<0&&v<4)return 'stamp'
      if(v===6&&u<0)return 'worn-pack-road'
      return 'loam'
    })
    run('salvage',14,428,'u',['scrap',['lattice',{detail:'mailSlot'}],
      ['staff-door-u',{detail:'stoop'}],'tin','scrap'])
    run('eave',14,428,'v',[['rust',{detail:'hinges'}],'rust'])
    run('gap',782,236,'v',[['net-v',{detail:'wicket'}],'net-v','net-v'],wire)
    run('mesh',782,236,'u',[...repeat('net-u',4),['net-u',{detail:'coil'}],'net-u','net-u'],wire)
    // Straight jambs and a closed shutter at the separate Annex transition.
    run('entry',974,380,'u',['pane-u','mint-portal'])
    b.put('annex-shutter','shutter',1166,332,{depth:-1,counter:'hatch'})
    run('booth',1406,272,'v',['plating-v'])
    run('post',1454,452,'u',[['pane-u',{detail:'porter'}],'plating'])
    run('receiving',1310,488,'u',['service-window'])
    move('red',1378,292,strut(119))
    move('see-district',1045,352,strut(116))
    move('see-cistern-pipe',698,266,strut(98))
    move('beam',1291,496,{scale:.76})
    move('line',982,415)
    move('chain',615,345)
    move('tag',671,296)
    move('blue',725,331)
    move('see-bundles',509,351)
    move('see-lash',466,384)
    move('standpipe',413,403)
    move('eaves',215,395)
    move('shelter',287,454)
    move('tinder',121,486)
    move('crock',222,465)
    move('see-sacks',165,502)
    // Registry, records and receiving rail share the same sloping baseline.
    b.put('drawers','files',1553,469,{...low,foot:[40,14]})
    b.put('dispatch','office',1470,498,{...low,foot:[50,15]})
    b.put('records','crt',1482,502,{...strut(43),scale:.82})
    b.put('seat','ash-chair',1495,530,{...low,foot:[21,12]})
    b.put('bench','hall-bench',806,411,{...low,foot:[44,12]})
    move('counter',1310,578,{proto:'office',scale:1.16,bundle:'registry'})
    move('spindle',1304,580,{...strut(47),scale:.72,bundle:'registry'})
    move('keypad',1410,555,{scale:1.26})
    run('bar',1450,545,'u',['safety-u'],wire)
    run('tell',850,582,'u',['safety-u'],wire)
    move('see-queue',879,580,strut(24))
    move('drain',938,785)
    move('rim',1265,740,{scale:.65})
    move('shaft',713,735)
    // The scorpion is still reachable from the southern drain. A mesh
    // return separates the spill from Lindner's walk and the public line.
    run('sump',1326,752,'u',repeat('link-u',4),wire)
    run('ditch',1326,752,'v',['link-v','link-v'],wire)
    move('spring',1546,765)
    move('curb',1568,746)
    run('yard',963,932,'u',['safety-u'],wire)
    run('west',-10,664,'u',['safety-u'],wire)
    run('south',20,944,'u',repeat('safety-u',2),wire)
  }else if(m.district==='stacksTenements'){
    // Keep the three tenements, their rooms, doors and civilian shifts.
    // Close the mess wall against its return and frame the cellar landing.
    for(const o of m.objects)move(o.id,o.x,o.y)
    run('west-end',406,306,'v',['boards-end','boards-end'])
    run('salvage',22,402,'u',['scrap','scrap'])
    run('ladder-wall',22,402,'v',['rust','rust'])
    run('north-end',1078,138,'u',['scrap','boards','scrap'])
    run('lean',1078,138,'v',[3,'rust'])
    run('rail',118,666,'u',['safety-u'],wire)
    b.put('hearth','oilcloth',538,329,{...flat,scale:.72})
    b.put('winter','bedroll',371,359,flat)
    b.put('stack','bundled-crates',1245,315,{...flat,scale:.8})
    b.put('shaft-rail','safety-u',960,457,wire)
    b.put('landing','rush-mat',1108,590,flat)
    b.put('yard-post','bent-roadlamp',1588,666,flat)
    b.put('wash','drum',1588,553,flat)
    b.put('wash-tray','basin',1634,522,flat)
    b.put('patch-bench','plank-table',1478,442,{...low,foot:[52,15]})
    b.put('spares','toolchest',1472,445,{...strut(38),scale:.56})
    b.put('drying','stained-hide',1674,467,flat)
    b.put('linen','sacks',1074,845,flat)
    for(const o of b.m.objects){
      // A broken ridge cap repeated on every square reads as open holes.
      if(o.bundle==='eleven'&&o.proto==='split-upper-batten')o.proto='oxidised-roof-spar'
      if(o.id==='see-ladder')Object.assign(o,{x:160,y:465})
      if(o.id==='see-hand-print')Object.assign(o,{x:898,y:231})
      if(o.id==='see-rounds')Object.assign(o,{x:1290,y:294})
      if(o.id==='see-fall')Object.assign(o,{x:1530,y:514})
      if(o.id==='see-pillows')Object.assign(o,{x:1205,y:342})
    }
  }else{
    for(const o of m.objects)move(o.id,o.x,o.y)
    b.put('waiting','hall-bench',310,377,low)
    b.put('filing','files',847,251,low)
  }
  return {...m,terrain:b.m.terrain,objects:b.m.objects}
}
