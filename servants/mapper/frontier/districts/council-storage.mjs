// VCTYCOCL / 0. Use the original object address, including when the
// survey has reassigned a decoration's editor ID. No second end stocks.
export const councilFixtures=new Map()
export const councilKeys=new Set()
const books=[[-42,32],[0,64],[-84,64]]
const right=[[42,32],[84,0],[0,64]]
const left=[[-84,0],[-42,32],[-84,64]]
const tail=(at,pid)=>['survey-'+at,'sv-i'+pid]
function unit(n,proto,name,sides,owner,stock,extra={}){
  const key='plaza/0/survey-'+n
  const official=n<130000||n>=228488
  const custody=owner&&{owner,official,guards:official,side:'vaultCity',rep:official?-1:0,
    bark:official?'That belongs to the Council. Put it down!':'I know what was in there!'}
  councilFixtures.set(extra.alias||'survey-'+n,{key,proto:'sv-i'+proto,name,sides,stock,custody,...extra})
  councilKeys.add(key)
}
unit(77248,'67-146','Archive index',books,'cnArchive')
unit(77600,'10-63','Applicant exchange',books,null,'boxOfNoodles')
unit(77952,'66-145','Staff shelves',books,'cnRunner','lighter')
unit(78304,'10-63','Councilor’s bookcase',books,'councilorMarsh')
unit(81688,'68-147','Closed files',left,'cnArchive',null,{end:tail(86284,'69-148')})
unit(104432,'7-60','Public forms',right)
unit(107652,'70-149','Labor returns',left,'cnJunior','soda',{end:tail(113424,'71-150')})
unit(121048,'66-145','Office references',books,'cnAccounts')
unit(123288,'70-149','Accounts shelves',left,'cnAccounts','deckOfCards',{
  alias:'see-wash-tub',detail:'washTub',end:['see-skirt','sv-i71-150']})
unit(170228,'85-170','Kitchen parcels',[[42,-32],[84,-64]],'cnDomestic','boxOfNoodles',{
  support:'survey-170140',hit:[.5,.5,.84,.52]})
unit(194064,'81-166','Supper table',[[0,-64],[-42,-32],[84,0]],'cnCook','mutatedFruit')
unit(194856,'66-145','Family shelves',books,'cnParent','dice')
unit(200780,'7-60','Engineer’s bookcase',right,'cnEngineer','flare')
unit(203348,'10-63','Household bookcase',books,'cnSon')
unit(216600,'7-60','Parlor stock',right,'cnHost','beer')
unit(216960,'58-132','Bottle locker',right,'cnHost','whiskey',{lid:true,locked:true})
unit(223840,'102-187','Accounts desk',[[-84,0],[-42,32]],'cnHost')
unit(228488,'7-60','Watch bookcase',right,'cnSergeant')
unit(237096,'60-134','First watch locker',left,'cnSergeant','rubberBoots',{locked:true,lid:true})
unit(238348,'60-134','Relief locker',left,'cnRelief','meatJerky',{locked:true,lid:true})

// Original COMP3 terminals. The machine is on the wall. Its screen,
// not the neighboring shelf, owns the action. No inventory or loot key.
for(const [n,reader,name] of [
  [77688,'hall','Public appointments'],[78392,'office','Council correspondence'],
  [150508,'parlor','Parlor noticeboard'],[178916,'house','Household messages'],
  [201148,'engineer','Engineer’s home terminal'],[229016,'watch','Watch register']
]){
  const alias=n===77688?'see-shroud':undefined
  councilFixtures.set(alias||'survey-'+n,{proto:'sv-s92-13',name,reader,sides:right,
    alias,detail:alias?'shroud':undefined,source:'survey-'+n})
}
