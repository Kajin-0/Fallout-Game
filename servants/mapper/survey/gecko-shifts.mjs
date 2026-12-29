// Ordinary shift stops use the same clock, collision, occupancy and visit
// records as everybody else. None of these hands is a quest witness,
// vendor, new source of goods or alternate copy of a named character.
import {hex} from '../world.mjs'

const shift=(id,name,line,work,meal,off,dir=4)=>({id,name,line,work,meal,off,dir})
const rosters={
  fork:[
    shift('cups','Mess hand','He turns each cup upside down as he counts it.',[148,156],[143,155],[149,154],0),
    shift('water','Pump tender','Three spanners on one chain. He uses the smallest.',[131,131],[128,135],[132,131],4),
    shift('porter','Shift porter','A fresh tally on his sleeve. Still wearing yesterday’s dust.',[128,188],[134,175],[117,186],1),
    shift('tenant','Night tenant','A second set of initials has been stitched over the first.',[116,180],[116,187],[118,185],5)
  ],
  heaps:[
    shift('grader','Wood grader','He sights along each board before he puts it aside.',[138,184],[133,186],[132,182],3),
    shift('receiving','Receiving hand','He checks the fence line for fallen wire.',[134,199],[132,197],[137,198],5),
    shift('tool','Tool keeper','He counts the gaps on the board before the tools.',[158,176],[153,178],[160,178],4),
    shift('wash','Tank cleaner','The cuffs of his coat are bleached white.',[152,133],[149,133],[153,132],0)
  ],
  sort:[
    shift('air','Vent fitter','He holds a thread in front of the grille.',[124,127],[126,129],[125,128],4),
    shift('sump','Return fitter','He listens with an ear against a length of scrap.',[129,164],[131,166],[129,165],1)
  ],
  gallery:[
    shift('desk','Switch operator','He checks the needle against a photograph before he writes anything down.',[141,162],[143,163],[143,162],5),
    shift('head','Pump operator','He reads the paint marks from the dry side of the flange.',[147,133],[145,134],[146,134],3),
    shift('store','Stores hand','His pockets are turned out for inspection.',[110,123],[112,128],[109,124],2)
  ],
  meter:[
    shift('towel','Bath customer','He has a towel over one arm and a fistful of useless chits.',[13,30],[10,28],[10,22],0),
    shift('seal','Drum checker','He feels each bung with his thumb. All dry.',[24,21],[23,25],[24,21],3)
  ],
  harp:[shift('diner','Late diner','He has been nursing the same drink since the whistle.',[10,22],[9,18],[10,22],5)],
  return:[shift('gasket','Bench runner','He brings the good parts up to the cart and the rest back down.',[15,23],[10,24],[14,38],4)],
  hall:[shift('dial','Gauge reader','The numbers on his sleeve get smaller toward the cuff.',[15,17],[13,21],[7,14],3)],
  minutes:[shift('stamp','Pay claimant','He waits with his cap turned up like a bowl.',[17,21],[19,20],[17,21],2)],
  breakers:[shift('sorter','Glass sorter','His leather gloves are stitched with copper wire.',[17,26],[17,18],[17,26],0)],
  apron:[shift('check','Intake checker','He lets the last of the shift pass before he starts counting again.',[16,21],[18,25],[16,21],2)]
}

// These unarmoured roles were explicitly marked as ghouls but used
// temporary Peasant art. Preserve named faces, armour and weapon sets.
const standins=new Set(['g-lenny','g-ned','g-socks','g-hedge','fork-bed',
  'minutes-clerk','heaps-drum','sort-fingers','gallery-hat'])

export function geckoShifts(map){
  const actors=map.actors.map(a=>standins.has(a.id)&&a.skin==='Peasant'&&
    !a.weapon&&a.role.includes('ghoul')?{...a,skin:'Ghoul'}:a)
  for(const {id,name,line,work,meal,off,dir} of rosters[map.id]||[]){
    const {x,y}=hex(map,...work)
    const night=id==='tenant'||id==='diner'
    const stops=night?[[300,'meal',meal],[420,'home',off],[1050,'work',work]]:
      [[360,'work',work],[705,'meal',meal],[780,'work',work],[1095,'home',off]]
    actors.push({id:'gecko-'+id,name,role:'Gecko · ghoul',skin:'Ghoul',dir,x,y,
      ai:'idle',hp:26,faction:'gecko',examine:line,
      shifts:stops.map(([at,kind,cell])=>({at,kind,cell:[...cell],dir:kind==='work'?dir:1}))})
  }
  return {...map,actors}
}
