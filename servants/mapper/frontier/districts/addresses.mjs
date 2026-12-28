// Twelve silhouettes for the four approach plans in docs/frontier/f05.
// A landmark is still a room. Each fitting, inlay and post can be moved.
// Route links, access rules and people belong to a particular instance.
import {flat,low,narrow} from '../fixtures.mjs'
const up=(scale=1)=>({...flat,onRoof:true,scale})
const sign=(height=124,scale=.92)=>({...flat,cutaway:true,offset:[0,-height],scale,depth:33})
const station={...low,foot:[58,22],slope:-.24}
const bin={foot:[30,13]}
const iron={foot:[53,26]}
const switchbox={...narrow,foot:[27,11]}
const seat={...low,foot:[18,9]}
const strip=(x,y,n,p)=>Array.from({length:n},(_,i)=>[x,y+i,p])

export const landmarks={
  // Vault City · a checkpoint, civic monument and the clean air intake
  customs:['security','Customs inspection scale',7,4,[
    ['mic','enamel-signal-horn',1.35,1.95,up()],['vent','duct-left',5.56,.93,up()],
    ['inspection','armoured-ticket-booth',1.04,1.14,{...iron,scale:.88}],
    ['gate','entry-keypad',2.62,.83,switchbox],['counter','clean-steel-desk',5.37,1.97,station],
    ['chair','steel-chair',5.62,.82,seat],['seizures','army-strongbox',6.26,2.83,bin],
    ['queue','hall-bench',1.26,2.88,station]],{inlay:strip(3,0,4,'steel-line')}],
  charter:['civic','Citizens’ hall of records',7,6,[
    ['crown','dome-silo-cap',3.39,2.37,up(1.48)],['honours','hall-statue',3.49,1.08,iron],
    ['register','clerk-rolltop',1.26,2.67,station],['files','office',.83,1.07,bin],
    ['files-east','office',5.81,1.07,bin],['vases','planter',5.84,2.36,bin],
    ['audience','lounge-seat',5.72,3.91,station],['reading','reading-desk',1.28,4.61,station],
    ['plaque','tarnished-plaque',1.41,6.01,sign(46,.79)]],
    {inlay:[...strip(3,2,4,'rose-inlay'),[2,1,'warm-marble-cloud'],[4,1,'warm-marble-cloud']]}],
  filter:['vault','Shelter medical airlock',5,5,[
    ['in','vent-stack',.91,1.52,up(1.16)],['out','vent-stack',1.77,1.48,up(1.16)],
    ['name','clinic-sign',.89,5.02,sign(113,.78)],
    ['gurney','diagnostic-pallet',1.37,.98,station],['wash','steri-bin',.78,2.43,bin],
    ['interlock','sealed-quarantine-chest',3.99,.88,iron],
    ['doser','dosage-meter',4.26,2.38,switchbox],['alarm','call-station',4.31,3.99,switchbox]],
    {inlay:[[1,4,'caution'],[2,4,'caution'],[3,4,'caution']]}],

  // Gecko · public bar, a second life for motors and purple water
  schooner:['patch','Dogleg public bar',7,5,[
    ['chimney','chimney',1.28,1.18,up()],['drain','roof-drum',5.63,2.02,up()],
    ['arrow','bar-arrow',5.66,5.03,sign(108)],
    ['brass','pub-counter',1.66,2.27,station],['return','pub-end',.85,2.97,switchbox],
    ['casks','tapped-barrel',.92,.86,bin],['radio','radio-u',2.23,.58,switchbox],
    ['booth','lounge-seat',5.43,1.02,station],['table','round-corner-table',5.39,2.29,station],
    ['seat','torn-backed-stool',5.72,3.48,seat]],{inlay:strip(4,0,5,'dark-wood')}],
  reclaim:['patch','Motor exchange and kiln',6,5,[
    ['stack','ceramic-chimney',1.08,1.08,up(1.42)],['cowl','duct',4.65,3.35,up()],
    ['furnace','spherical-furnace',.91,1.11,iron],['scrap','damaged-mechanism',1.36,3.25,station],
    ['stock','engine-cover',2.56,.91,station],['press','dismantling-table',4.66,2.68,station],
    ['feed','waste-feed-station',5.13,.93,bin],['dirt','scorch',1.09,1.83,flat]],
    {inlay:[[0,0,'plates'],[0,1,'plates'],[1,0,'oxide'],[1,1,'oxide']]}],
  river:['plant','Twin cooling wells',7,5,[
    ['drum','bound-storage-tank',1.51,2.11,up(.91)],
    ['supply','bound-storage-tank',3.72,2.11,up(.91)],['dry','vent-stack',6.15,2.45,up()],
    ['pump','green-treatment-pump',1.46,1.15,iron],['lead','engine-room-cables',1.04,2.31,flat],
    ['bleed','stop-valve',1.02,3.73,switchbox],['clean','coolant-mixer',5.5,.86,iron],
    ['sensors','dial-panel-u',5.47,3.41,station],['pressure','gauge-post',4.13,1.67,bin]],
    {inlay:strip(2,0,5,'diamond-cast')}],

  // Modoc · well, hide trade and a granary on the dry side
  wellhouse:['earth','Court of the last bucket',5,5,[
    ['air','arch-vent',2.47,2.13,up()],['post','water-sign',2.34,4.51,up(.97)],
    ['water','round-well',2.42,1.44,iron],['pump','iron-spout',3.97,.92,bin],
    ['urn','bucket-lid',1.07,2.08,low],['trough','basin',4.06,3.54,switchbox],
    ['bench','empty-pew-u',1.11,3.34,station]],{inlay:strip(2,1,4,'pavers')}],
  cure:['farm','Hide curing shed',7,4,[
    ['out','duct-left',2.09,1.88,up(.96)],['smoke','ceramic-chimney',5.87,1.21,up()],
    ['beam','hanger',.84,1.13,bin],['vat','salvaged-bath',2.32,.96,station],
    ['split','work-bench',5.26,2.46,station],['tub','heater',5.85,.89,bin],
    ['hide','hide',1.48,2.74,flat],['drain','long-drain',4.45,1.12,flat]],
    {inlay:strip(2,0,4,'grit')}],
  crib:['farm','Seed loft and lamp post',6,6,[
    ['dome','dome-silo-cap',4.29,2.67,up(1.24)],['light','yard-beacon',1.38,4.97,up(.93)],
    ['charge','hopper',1.16,1.04,iron],['stock','sacks',2.66,.81,station],
    ['switch','flood',.93,4.49,switchbox],['scale','metered-parts-hopper',4.98,1.09,iron],
    ['jars','can-stack',5.27,2.76,bin],['clean','prep-table',4.4,4.41,station],
    ['seed','dried-corn',1.26,2.88,flat]],{inlay:strip(3,0,6,'bleached-timber-floor')}],

  // Redding · gaming hall, pit winding house and assay exchange
  jackpot:['trade','Lucky horseshoe cashier',7,5,[
    ['sign','hotel-panel',1.37,5.03,sign(106)],['vent','duct-left',5.34,1.07,up()],
    ['till','betting-counter',1.53,2.29,station],['side','betting-counter-return',.71,2.97,bin],
    ['lock','safe',.78,.85,bin],['machine','jukebox-front',5.99,.83,bin],
    ['chair','tobacco-swivel',5.23,1.58,seat],['game','card-table',5.44,2.78,station],
    ['stool','leather-stool',5.2,3.94,seat]],{inlay:strip(3,0,5,'dark-wood')}],
  tipple:['mine','Headworks and cage signal',6,5,[
    ['mast','windlass-signal',1.14,2.42,up()],['vent','vent-stack',4.29,1.77,up(.88)],
    ['motor','reciprocating-pump',1.81,1.24,{...iron,foot:[102,24],slope:-.25}],
    ['rope','reel',1.03,3.03,bin],['shaft','lift-machinery-pit',4.64,1.56,iron],
    ['lever','hand-brake',4.43,2.77,switchbox],['horn','call-bell-standard',5.26,3.86,switchbox]],
    {inlay:strip(4,1,4,'narrow-tram-channel')}],
  silver:['trade','Municipal gold room',6,5,[
    ['crest','roof-drum',2.24,1.58,up(.94)],['shutter','arch-vent',4.74,1.18,up(.91)],
    ['clock','metal-grandfather-clock',.86,.88,bin],['lock','safe',2.04,.76,bin],
    ['dust','assay-sample-shelves',4.72,.86,station],
    ['desk','office-correspondence-desk',4.78,2.62,station],['chair','riveter-chair-rear',4.78,1.63,seat],
    ['rail','coat-check-counter',1.23,2.54,station],['accounts','files',1.08,3.86,bin]],
    {inlay:[[2,2,'blush-diagonal'],[3,2,'blush-diagonal'],[2,3,'blush-diagonal'],[3,3,'blush-diagonal']]}]
}
