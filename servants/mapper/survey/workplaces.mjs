// Fixed dressing in occupied rooms. No item stacks, action scripts or exits.
// Screwed-on hardware and inset grilles have no second collision volume.
import {flat,low,narrow,light,strut} from '../frontier/author.mjs'

export function workplaces(m){
  const objects=[...m.objects]
  const set=(id,proto,x,y,fields)=>objects.push({id,proto,x,y,...fields})
  const stock=(id,proto,x,y,scale=1)=>set(id,proto,x,y,{...low,scale})
  const inset=(id,proto,x,y,raise=0,scale=1)=>set(id,proto,x,y,{...strut(raise),scale})
  const beacon=(id,x,y,raise=0)=>set(id,'blue-light',x,y,{...strut(raise),...light(.53,160)})
  function seat(id,x,y){
    set(id,'hall-bench',x,y,{...low,foot:[62,18],slope:.29})
  }
  switch(m.district){
    case 'processingAnnex':
      // Two sides of the same room. Dry forms line the counter, the
      // return main and its attendant's tools stay by the floor opening.
      stock('carbon','files',529,299)
      stock('archives','shelf-u',1009,193)
      stock('returns-bank','files',428,321)
      stock('secure-bank','green-locker',1176,242)
      stock('feed-main','pipes',1264,302)
      stock('pressure','standpipe',1392,372)
      stock('effects','shelf-u',343,485,.86)
      seat('called',778,655)
      inset('counter-pad','tray',654,345,63)
      set('desk-light','oil-light',580,288,{...strut(116,60),...light(.5,150)})
      set('floor-light','ground-light',896,574,{...narrow,...light(.48,157)})
      stock('inward','clean-steel-desk',461,596)
      inset('duplicate','book',450,599,68)
      inset('dispatch','tray',509,586,68)
      stock('clerk-seat','steel-chair',417,531)
      stock('service-rack','tool-bench',1313,592)
      inset('spanners','case',1341,581,63,.77)
      inset('sump','long-drain',1115,545)
      stock('drain-valve','stop-valve',1224,513)
      stock('run','feed-pipe',1312,497)
      set('mouth','hazard-board',990,416,narrow)
      beacon('access',318,352,130)
      break
    case 'vcSpittoon':
      // Patrons face the stage of play. Storage follows the serving bar.
      stock('bottle-rack','shelf-u',828,333)
      stock('keg','tapped-barrel',942,325)
      stock('seat-near','canteen-chair-face',721,638)
      stock('seat-far','canteen-chair-back',738,516)
      inset('half-empty','pewter-cup',752,584,40)
      inset('house-tray','tray',1126,654,61,.79)
      stock('warm-chair','worn-chair',1355,607)
      stock('fuel','split-wood',1470,629,.8)
      break
    case 'vcMaintenance':
      // Clear work aisle between the precision bench and the hot table.
      stock('jigs','tool-rack-base',263,437,.8)
      stock('spare-parts','shelf-u',915,268)
      stock('turning','prep-table',1125,693)
      inset('vice','jack',1143,704,57,.66)
      stock('repairs','riveter-chair',1037,661)
      stock('burner','spherical-furnace',1503,545,.86)
      inset('runoff','long-drain',818,623)
      inset('feed','iron-grate',965,590)
      beacon('exit-call',222,436,128)
      break
    case 'vcCouncilChamber':
      // A furnished dais faces the unsheltered public benches.
      stock('casebook','shelf-u',602,304)
      stock('orders','files',922,246)
      stock('orders-next','files',975,233)
      inset('minutes','book',944,363,67)
      stock('visitor-row','hall-bench',687,638)
      set('urn','planter',1314,517,{...flat,depth:-20,scale:.84})
      beacon('hearing',1133,203,78)
      break
    case 'maintenanceTunnels':
      // A continuous line of drain covers between runs. No extra passage.
      inset('collector-west','long-drain',631,642)
      inset('collector-east','long-drain',823,594)
      inset('riser-cover','iron-grate',954,567)
      stock('flange','turn-rust',1330,423,.9)
      stock('riser','standpipe-west',1466,460)
      stock('tools','toolchest',1262,236)
      stock('linen','sacks',480,357,.83)
      set('call','alarm',267,373,{...strut(107),...light(.54,130),scale:.8})
      break
    case 'vcOverflowCistern':
      // Keep the fighting floor, evidence and return ladder unobstructed.
      inset('sump-slots','long-drain',906,606)
      inset('second-slots','long-drain',1098,558)
      inset('silt','spill',1288,511)
      inset('screen','round-grate',1195,540)
      inset('road-end','iron-grate',540,690)
      set('lamp','alarm',1137,215,{...strut(89),...light(.57,175)})
      break
    case 'vcPerimeterRidge':
      stock('return-line','feed-pipe',1372,338)
      stock('electrics','relay-front',1482,358)
      inset('cables','engine-room-cables',985,314,111)
      stock('shelter','stacked-trestle',204,387,.89)
      inset('bed','bedroll',264,506)
      inset('ash','burnt-patch',282,397,0,.68)
      break
    case 'outerCourtyard':
      // Place the monitor at the head of the old bed.
      inset('field-monitor','sv-s92-13',10744,4099,28,.77)
      // The sentry sees both queues. Keep the middle of the road free.
      stock('petition','clean-steel-desk',8265,3840,.96)
      inset('permits','tray',8265,3840,86)
      stock('gate-terminal','kiosk',8140,3872)
      seat('appeal',8937,3680)
      stock('gate-signal','court-lamp',8811,3584)
      inset('records','files',12339,5408,0,.93)
      inset('scale-pan','tray',11619,5440,103,.86)
      beacon('duty',11555,5643,154)
      inset('clerk-files','book',12171,5568,98)
      inset('freight-drain','long-drain',12213,6432)
      inset('gate-drain','long-drain',11961,6496)
      break
    case 'vcDowntown':
      stock('guard-station','kiosk',11877,6944)
      stock('gate-light','court-lamp',11961,6880)
      inset('declaration','iron-grate',11751,6944)
      seat('medical-line',11961,4512)
      stock('intake-bin','bin',11835,4608)
      inset('airlock','sunburst-iron-grate',12843,3840)
      inset('amber','alarm',13011,3904,165)
      inset('call-plate','switchboard',13053,3968,24,.74)
      inset('tally','book',12321,4285,84)
      inset('cooler','green-supply-case',12482,4256,0,.83)
      inset('clearance','blue-light',12132,4416,197)
      inset('locker-call','alarm',11247,3776,209,.79)
      inset('intake-tread','iron-grate',10239,4608)
      break
    case 'vcCouncil':
      inset('folio','book',8895,4800,86)
      beacon('report',8990,4750,134)
      inset('case-list','dusty-corkboard',9581,4493,98,.94)
      inset('petition-light','blue-light',9797,4498,151)
      seat('clerks-row',12423,6592)
      seat('public-row',9693,4992)
      stock('public-stand','clean-desk',12633,6496)
      stock('verge-light','court-lamp',12255,6656)
      break
    case 'vcVault8':
      inset('washline','long-drain',9950,4250)
      inset('return','sunburst-iron-grate',9805,4290)
      inset('linen-receipt','book',10407,3808,94)
      inset('triage-light','glass-light',10365,3808,191)
      inset('line-call','alarm',9341,5764,123)
      inset('outer-seal','iron-grate',9357,5888)
      inset('outer-seal-end','iron-grate',9441,5856)
      inset('call-unit','sv-s92-13',9273,5776,8,.77)
      break
    default:return m
  }
  return {...m,objects}
}
