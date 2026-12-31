// Optional local-only comparison. Read numeric fields, never extract files.
// Use the embedded PID: for example, 00000001.PRO is not item 1.
import assert from 'node:assert/strict'
import {openSync,closeSync,fstatSync,readSync,readFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import vm from 'node:vm'
import {pathToFileURL} from 'node:url'
import {resolve,sep} from 'node:path'
const [, , archive, source]=process.argv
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
function prototypes(file) {
  const fd=openSync(file,'r'),size=fstatSync(fd).size,records=new Map()
  function at(offset,length){
    assert(offset>=0&&length>=0&&length<=16*1024*1024&&offset+length<=size)
    const b=Buffer.alloc(length)
    assert.equal(readSync(fd,b,0,length,offset),length)
    return b
  }
  try {
    const footer=at(size-8,8),length=footer.readUInt32LE(0)
    assert.equal(footer.readUInt32LE(4),size,'Invalid DAT archive length')
    const index=at(size-8-length,length)
    let cursor=4
    for(let i=0;i<index.readUInt32LE(0);i++){
      const n=index.readUInt32LE(cursor)
      cursor+=4
      const key=index.toString('latin1',cursor,cursor+n).replaceAll('\\','/')
      cursor+=n
      const z=index[cursor],bytes=index.readUInt32LE(cursor+1),packed=index.readUInt32LE(cursor+5),offset=index.readUInt32LE(cursor+9)
      cursor+=13
      if(!/^proto\/items\/\d+\.pro$/i.test(key))continue
      const data=at(offset,packed),b=z?inflateSync(data,{maxOutputLength:65536}):data
      assert.equal(b.length,bytes)
      records.set(b.readInt32BE(0),b)
    }
    assert.equal(cursor,length)
  } finally {closeSync(fd)}
  return records
}
const records=prototypes(archive)
const failed=new Set(),mapping={...ammo,...weapons}
for(const [id,pid] of Object.entries(mapping)){
  const item=ctx.items[id],b=records.get(pid)
  assert(item&&b,'Missing item '+id)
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
  check('two hands',!!w.twoHanded,!!(flags&0x200))
  check('burst only',!!w.burstOnly,(flags&255)===7)
  check('min',w.min,num(1))
  check('max',w.max,num(2))
  check('range',w.range,num(4))
  check('ST',item.minST,num(7))
  check('AP',w.ap??(w.capacity||w.throwOnly?5:4),Math.max(1,num(8)))
  check('capacity',w.chargeCapacity||w.capacity,num(15))
  if(w.burst){
    check('burst',w.burst,num(12))
    check('burst range',w.burstRange,num(5)||num(4))
    check('burst AP',w.burstAp??6,num(9)||num(8))
  }
  for(const type of w.ammo)check('caliber '+type,records.get(ammo[type]).readInt32BE(57),num(13))
}
const total=Object.keys(mapping).length
console.log('Matched '+(total-failed.size)+'/'+total+' records on selected fields')
if(failed.size)process.exitCode=1
