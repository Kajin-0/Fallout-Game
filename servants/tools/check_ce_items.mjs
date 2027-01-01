// Optional local-only comparison. Read numeric fields, never extract files.
// Use the embedded PID: for example, 00000001.PRO is not item 1.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {effectiveItems} from './ce_records.mjs'
import vm from 'node:vm'
import {pathToFileURL} from 'node:url'
import {resolve,sep} from 'node:path'
const [, , archive, source,...overlays]=process.argv
assert(archive,'Pass the original MASTER.DAT and optionally the installed servants directory')
const root=source?pathToFileURL(resolve(source)+sep):new URL('../',import.meta.url)
const read=file=>readFileSync(new URL(file,root),'utf8')
function block(file,first,last) {
  const s=read(file),i=s.indexOf(first),j=s.indexOf(last,i)
  assert(i>=0&&j>i,first)
  return s.slice(i,j)
}
const ctx={window:{}}
vm.runInNewContext([
  read('data/items.js'),
  block('engine/modules.js','const goods = {','function newLoadout('),
  block('engine/core.js','const AMMO21 =','const TRAITS21 ='),
  'this.items=Object.assign(goods,window.SERVANTS_ITEMS);this.mods=AMMO21'
].join('\n'),ctx)
const ammo={
  ammo:29,ammoAP:30,ammo44JHP:31,flamerFuel:32,ammo14mmAP:33,fmj223:34,ammo5mmJHP:35,ammo5mmAP:36,
  rocketAP:37,smallCell:38,fusionCell:39,shells12:95,ammo44FMJ:111,ammo9mmBall:121,ammo45:357,
  ammo2mmEC:358,ammo47mm:359,ammo9mm:360,needlerCartridge:361,ammo762:363,rocketExplosive:14
}
const weapons={
  spear:7,pistol:8,smg10:9,huntingRifle:10,flamer:11,rocketLauncher:13,plasmaRifle:15,crowbar:20,
  pistol14mm:22,plasmaPistol:24,fragGrenade:25,plasmaGrenade:26,pulseGrenade:27,gatlingLaser:28,
  flare:79,ripper:116,laserRifle:118,sniperRifle:143,molotov:159,pistol223:241,combatShotgun:242,
  sharpenedSpear:280,tommyGun:283,hkP90c:296,bozar:350,hkG11:352,pancorJackhammer:354,
  lightSupportWeapon:355,m60:387,needlerPistol:388,gaussRifle:392,gaussPistol:394,vindicatorMinigun:395,
  pulsePistol:396,pulseRifle:397,laserRifleExt:401,megaPowerFist:407,greaseGun:332
}
const {records,changes,collisions}=effectiveItems([archive,...overlays])
for(const event of changes)console.log(JSON.stringify(event))
if(collisions.size)process.exitCode=1
const bulk={...ammo,...weapons,caps:41,...{"shot":40,"super":144,"soda":106,"jet":259,"jetAntidote":260,"mentats":53,"psycho":110,"buffout":87,"radX":109,"radAway":48,"antidote":49,"healingPowder":273,"dynamite":51,"plasticExplosives":85,"whiskey":125,"beer":124,"gammaGulpBeer":310,"roentgenRum":311,"rotGut":469,"leather":1,"metal":2,"power":3,"combat":17,"jacket":74,"wrench":384,"radio":100,"rope":127,"shovel":289,"firstAidKit":47,"fieldMedicKit":408,"doctorsBag":91,"lockpicks":84,"expandedLockpicks":410,"electronicLockpick":77,"electronicLockpickMk2":411,"tool":75,"superToolKit":308,"motionSensor":59,"geigerCounter":52,"bookFirstAid":80,"bookScience":73,"bookGuns":102,"bookOutdoorsman":86,"bookElectronics":76,"mutatedFruit":71,"meatJerky":284,"iguanaOnAStick":81,"boxOfNoodles":226,"cheezyPoofs":295,"rubberBoots":262,"redPassKey":96,"bluePassKey":97,"yellowPassKey":223,"deckOfCards":436,"dice":325,"redCondom":316,"mirroredShades":433,"lighter":101}}
for(const [id,pid] of Object.entries(bulk))assert.equal(ctx.window.SERVANTS_SIZES[id],records.get(pid)?.readInt32BE(40),id+' size')
console.log('Matched '+Object.keys(bulk).length+' pocket sizes')
const failed=new Set(),mapping={...ammo,...weapons}
for(const [id,pid] of Object.entries(mapping)){
  const item=ctx.items[id],b=records.get(pid)
  if(!item||!b){failed.add(id);console.error('Missing item',id,pid);continue}
  const num=i=>b.readInt32BE(57+4*i)
  function check(field,actual,expected){
    if(actual===expected)return
    failed.add(id)
    console.error(id,field,actual,'expected',expected)
  }
  check('weight',item.weight,b.readInt32BE(44))
  check('cost',Math.round(item.value*(item.box||1)),b.readInt32BE(48))
  if(id in ammo){
    const mod=ctx.mods[id]||item.modifiers
    check('box',item.box,num(1))
    check('AC',mod.acMod,num(2))
    check('DR',mod.drMod,num(3))
    check('damage',mod.dmgMult,num(4)/num(5))
    check('DT',mod.dtDelta??0,0)
    continue
  }
  const w=item.weapon,flags=b.readUInt32BE(24)
  check('animation class',w.animationCode,num(0))
  check('failure class',w.failureClass,num(10))
  check('two hands',!!w.twoHanded,!!(flags&0x200))
  check('burst only',!!w.burstOnly,(flags&255)===7)
  check('min',w.min,num(1))
  check('max',w.max,num(2))
  check('range',w.range,num(4))
  check('ST',item.minST,num(7))
  check('AP',w.ap??(w.capacity||w.throwOnly?5:4),Math.max(1,num(8)))
  check('capacity',w.chargeCapacity||w.capacity,num(15))
  if(w.throwable){
    check('secondary throw',flags>>4&15,5)
    check('throw range',w.throwRange,num(5))
    check('throw AP',w.throwAp,num(9))
  }
  if(w.burst){
    check('burst',w.burst,num(12))
    check('burst range',w.burstRange,num(5)||num(4))
    check('burst AP',w.burstAp??6,num(9)||num(8))
  }
  for(const type of w.ammo)check('caliber '+type,records.get(ammo[type])?.readInt32BE(57),num(13))
}
const total=Object.keys(mapping).length
console.log('Matched '+(total-failed.size)+'/'+total+' records on selected fields')
if(failed.size)process.exitCode=1
