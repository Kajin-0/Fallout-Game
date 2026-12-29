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
      chance:row.chance,hint:row.hint||card.hint,cast:row.cast(card.cast,card.variant)}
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
    a.skin==='Dog'?a:!a.weapon?{...a,skin:'MutantLeather'}:a,x,y]))
const centaur=wildlife('Centaur','Centaur',39,5,30,'predator',57)
const floater=wildlife('Floater','Floater',31,5,25,'pack',55)
allow('strays','brood',late,.3,cast=>cast.slice(0,2).map(([,x,y],i)=>[i?floater:centaur,x,y]),
  'A dragging trail doubles back over a line of handprints. Two shapes are moving up the wash.')
allow('pods','ford',[...both('wells','modoc'),...both('modoc','den')],.3,
  replace(wildlife('MutantPlant','Mutant plant',14,1,9,'predator',53)),
  'The weeds at the ford grow teeth. There is room on the bank to skirt the roots.')
allow('shaft','claim',mines,.26,replace(wildlife('Wanamingo','Wanamingo',44,5,34,'predator',60),1),
  'A long black feeler slides out of an old prospect hole. The tools are still outside.')
