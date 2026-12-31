// Change the passing company on some NEW tickets. Keep the paid leg,
// family, story slot, cover, approach and avoidance draws untouched.
// Save a stable variant key. Never resolve an older ticket by its seed.
import {hash,mix} from './author.mjs'

const wildlife=(skin,name,hp,reach,xp,profile,skill)=>({
  skin,name,hp,reach,xp,profile,skills:{unarmed:skill},stats:{agility:4,perception:4},
  ai:'hostile',side:skin,faction:'creature',scale:.94
})
const cattle={...wildlife('Brahmin','Pack brahmin',30,2,0,'brawler',47),ai:'wander',side:'wagons',
  examine:'The pack straps have rubbed two clean paths through the dust.'}
const ant=wildlife('GiantAnt','Giant ant',7,4,6,'pack',42)
const mantis=wildlife('Mantis','Giant mantis',10,4,7,'pack',45)
const mole=wildlife('MoleRat','Mole rat',14,4,10,'pack',48)
const gold=wildlife('GoldenGecko','Golden gecko',19,5,17,'predator',55)
const fire=wildlife('FireGecko','Fire gecko',22,6,21,'predator',55)

const both=(a,b)=>[a+'/'+b,b+'/'+a]
const rows=[]
function allow(id,families,routes,chance,cast,hint){
  rows.push({id,families:families.split(' '),routes,chance,cast,hint})
}
const replace=(actor,n=Infinity)=>cast=>cast.slice(0,n).map(([,x,y])=>[actor,x,y])
allow('ants','burrow',[],.31,replace(ant),
  'Small cones of grit on both banks. A column of giant ants is coming through the cut.')
allow('grass','grain',[],.34,replace(mantis),
  'Something the color of a dry stalk unfolds beside a torn sack. There are more of them in the stubble.')
allow('tunnels','rooters',[],.4,replace(mole,2),
  'The ground heaves. Mole rats have found the buried provisions.')
allow('gold','burrow',both('den','klamath'),.65,replace(gold,2),
  'A glint of gold in the rocks. A long tail scrapes across the path.')
allow('embers','steam',[...both('modoc','den'),...both('modoc','redding')],.45,replace(fire,1),
  'The brush at the crossing is burned off at knee height. A gecko opens its jaws and the air ripples.')
allow('cattle','convoy',[],.4,cast=>[...cast,[cattle,681,492],[cattle,723,871]])

export function companies(card){
  return rows.filter(row=>row.families.includes(card.family)).map(row=>{
    const id=card.id+'-'+row.id
    return {...card,id,map:'trail-'+id,original:card.id,company:row.id,routes:row.routes,
      title:titles[row.id]||card.title,chance:row.chance,hint:row.hint||card.hint,cast:row.cast(card.cast,card.variant)}
  })
}
export function bookCompany(options,bearing,stamp){
  for(const o of options){
    if(o.routes.length&&!o.routes.includes(bearing))continue
    if(mix(hash('occupants/'+o.company+'/'+bearing+'/'+stamp))()<o.chance)return o.company
  }
}

// Ordinary shift workers, separate from the named people in town.
// Keep the original sides even when a digger or foreman changes.
const citySteam=both('city','gecko')
const hills=[...both('reno','hills'),...both('hills','city')]
const late=[...both('reno','depot'),...both('reno','vault')]
const mines=[...both('modoc','redding'),...both('den','redding')]
allow('shift','dig',citySteam,.64,cast=>cast.map(([a,x,y])=>[
  a.side==='diggers'?{...a,skin:a.weapon?'Ghoul':'GlowingGhoul'}:a,x,y]))
allow('relief','dig',hills,.66,(cast,i)=>cast.map(([a,x,y])=>[
  a.side==='diggers'&&!a.weapon?{...a,skin:i===1?'MutantLeather':'SuperMutant'}:a,x,y]))
allow('watch','claim',hills,.39,cast=>cast.map(([a,x,y])=>[
  ['spear','huntingRifle','combatShotgun'].includes(a.weapon)?{...a,skin:'Ghoul'}:
    a.skin==='Dog'?a:{...a,skin:a.weapon?'FieldJacket':'MutantLeather'},x,y]))
const centaur=wildlife('Centaur','Centaur',39,5,30,'predator',57)
const floater=wildlife('Floater','Floater',31,5,25,'pack',55)
allow('strays','brood',late,.3,cast=>cast.slice(0,2).map(([,x,y],i)=>[i?floater:centaur,x,y]),
  'A dragging trail doubles back over a line of handprints. Two shapes are moving up the wash.')
allow('pods','ford',[...both('wells','modoc'),...both('modoc','den')],.3,
  replace(wildlife('MutantPlant','Mutant plant',14,1,9,'predator',53)),
  'The weeds at the ford grow teeth. There is room on the bank to skirt the roots.')
allow('shaft','claim',mines,.26,replace(wildlife('Wanamingo','Wanamingo',44,5,34,'predator',60),1),
  'A long black feeler slides out of an old prospect hole. The tools are still outside.')

// Passers-by do not join either side merely because a skirmish is nearby.
// The civilian profile spends turns getting clear if the party provokes it.
function passer(skin,name,description,job=false){
  return {skin,name,examine:description,bystander:true,job,side:'passers',profile:'civilian',
    ai:job?'idle':'wander',reach:2,faction:'neutral',scale:.94,xp:0,caps:0,hp:20}
}
const hands=[
  passer('FieldHand','Wagon hand','He checks the knots on a torn freight sling.',true),
  passer('Homesteader','Grower','She keeps counting the sacks, even with grain pouring out of one.'),
  passer('Child','Child','A child stands well back, holding an empty grain scoop.')
]
const aid=[
  passer('Physician','Traveling doctor','The doctor snaps a brass catch on a weathered case.',true),
  passer('RoadLocal','Passenger','He has rolled one sleeve carefully above a fresh dressing.'),
  passer('RaggedRobe','Orderly','A strip of clean cloth peeks out of a frayed cuff.')
]
const relay=[
  passer('VaultWorker','Pump hand','The blue cloth is worn thin where the wrench hangs.',true),
  passer('Settler','Water carrier','Two slings, one empty. She steadies the other with a hand.')
]
const market=[
  passer('StreetLocal','Market runner','She taps a column of figures on a badly folded bill.',true),
  passer('Farmer','Teamster','There is a spare yoke under his arm. It has seen better days.')
]
const beside=(group,...positions)=>cast=>[...cast,...group.map((a,i)=>[a,...positions[i]])]
const layBy=group=>beside(group,[619,703],[871,869],[714,821])
allow('graincart','grain',[...both('city','modoc'),...both('wells','modoc')],.72,layBy(hands))
allow('dressings','ford',[...both('city','wells'),...both('den','redding')],.48,layBy(aid))
allow('relay','steam',citySteam,.54,layBy(relay))
allow('market','rooters',[...both('modoc','den'),...both('city','wells')],.67,layBy(market))

// Change only the look of these anonymous jobs. Preserve charge, side,
// ammunition, protection, drops and profile. Don't outfit quest actors.
function looks(pick){
  return (cast,v)=>cast.map(([actor,x,y],i)=>{
    const skin=pick(actor,v,i)
    return [skin?{...actor,skin}:actor,x,y]
  })
}
allow('reserve','patrol cordon',[],.52,looks(a=>({
  Combat:'FieldCombat',Metal:'FieldMetal',Leather:'FieldLeather',Jacket:'FieldJacket'
})[a.skin]))
allow('flank','pincer rush',[],.48,looks((a,v,i)=>
  a.weapon==='pistol'?(i===0?'FieldJacket':v===1?'LongHairJacket':'StreetLocal'):null))
allow('booth','wrecker',[],.42,looks((a,v)=>a.weapon==='pistol'?
  ['Homesteader','FieldJacket','StreetLocal'][v]:a.weapon==='spear'?'RaggedRobe':null))
allow('hedge','stakes',[],.47,looks((a,v,i)=>a.weapon==='spear'?
  ['PrimitiveMale','PrimitiveFemale','RaggedRobe'][(v+i)%3]:null))
allow('ridge','overlook',[],.45,looks((a,v)=>a.weapon==='huntingRifle'?
  ['FieldHand','Homesteader','FieldJacket'][v]:null))
allow('yard','gang',[],.48,looks((a,v)=>a.weapon==='smg10'?
  ['Farmer','Settler','LongHairJacket'][v]:null))
allow('bends','wreckers',[],.42,looks(a=>a.weapon==='combatShotgun'?'FieldLeather':null))
allow('relayguard','convoy',citySteam,.52,looks(a=>a.side==='wagons'&&a.weapon?'VaultWorker':null))
allow('reliefguard','roadblock',[],.54,looks(a=>a.weapon==='huntingRifle'?'FieldJacket':
  a.side==='wagons'&&a.weapon==='pistol'?(a.skin==='Metal'?'FieldMetal':'FieldLeather'):null))

// Mixed freight on the ore roads. The ticket owns the company, so gaining
// a level or crossing the same road again cannot change a booked party.
const ore=[...hills,...both('den','redding'),...both('redding','reno')]
const titles={carriers:'A loose shoe',claimers:'The toll rope',escort:'The last wagon',
  outrider:'Riding point',salvo:'The powder cart'}
export function oreCompany(bearing,stamp,level){
  if(!ore.includes(bearing))return
  const p=mix(hash('ore/'+stamp+'/'+bearing))()*(hills.includes(bearing)?1:3)
  if(level>=12&&p<.024)return 'salvo'
  if(level>=10&&p<.057)return 'outrider'
  if(level>=8&&p<.115)return 'escort'
  if(level>=6&&p<.19)return 'claimers'
  if(p<.32)return 'carriers'
}
function crew(name,skin,hp,side,weapon,load){
  const big=skin==='SuperMutant'&&weapon
  return {name,skin,hp,side,ai:'idle',faction:'neutral',reach:5,
    profile:big?'veteran':weapon?'skirmisher':'brawler',weapon:weapon||null,load:load||0,
    opposed:side==='cutters'?'wagons':side==='wagons'?'cutters':'',
    stats:{agility:big?7:5,perception:big?9:6},skills:{[big?'bigGuns':weapon?'smallGuns':'unarmed']:big?77:58},
    xp:side==='cutters'?23:0,caps:2,scale:.96}
}
const hauler=crew('Ore hauler','SuperMutant',55,'team')
const driver=crew('Cart driver','Ghoul',32,'team')
const smith=crew('Farrier','Peasant',22,'team')
const robber=crew('Road robber','Jacket',28,'cutters','pistol',3)
const scout=crew('Lookout','Leather',29,'cutters')
// Zero weight in the general substitution table. Only the regional roll
// can select these fields. No spare belt or high-value gun in the cargo.
allow('carriers','pincer',ore,0,()=>[
  [{...hauler,examine:'He holds the hoof up while the farrier sets the nails.'},984,712],
  [smith,1105,744],[driver,891,638],[cattle,1061,668]],
  'A mutant and a ghoul have stopped to help a farrier shoe a pack brahmin.')
allow('claimers','pincer',ore,0,()=>[
  [{...crew('Toll collector','SuperMutant',48,'cutters'),ai:'hostile',opposed:''},964,645],
  [{...robber,ai:'hostile',opposed:''},1154,487]],
  'A pistol covers a rope across the track. The mutant holding it wants your whole pack.')
for(const [id,name,gun,rounds,hint] of [
  ['escort','Caravan escort','m60',3,'A machine gun opens up from the last cart. Two robbers have the driver pinned down.'],
  ['outrider','Road patrol','vindicatorMinigun',4,'A patrolman with a minigun waves the driver back. Robbers are coming up the bank.'],
  ['salvo','Powder raider','rocketLauncher',1,'A mutant has a rocket trained on a powder cart. The driver and guard are still beside it.']
]){
  allow(id,'pincer',ore,0,(_,i)=>{
    const raid=id==='salvo',y=[750,445,737][i],dy=i===1?100:-100
    const gunner=crew(name,'SuperMutant',62,raid?'cutters':'wagons',gun,rounds)
    const guard=crew('Freight guard','Leather',63,'wagons','pistol',3)
    const teamster={...driver,hp:45,side:'wagons',opposed:'cutters',bag:{meatJerky:1}}
    return [[gunner,689,y],[raid?guard:robber,1210,y],[raid?teamster:scout,1302,y+dy*.62],
      [raid?scout:teamster,605,y+dy*1.6]]
  },hint)
}
