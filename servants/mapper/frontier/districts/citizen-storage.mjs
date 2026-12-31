// VCTYDWTN floor zero only. Share the transfer, lid and custody path with
// the Courtyard. Never feed these keys into its seeded 19-unit distribution.
const units=new Map()
const shelf=[[0,64],[-42,32],[42,32],[-84,0],[84,0],[-84,64],[84,64]]
const locker=[[42,32],[0,64],[84,64]]
function store(n,proto,name,owner,stock,options={}){
  const id='survey-'+n
  const official=['deputyRook','assignments-coat','permitClerk','arrivalClerk'].includes(owner)
  units.set(id,{key:'citizens/0/'+id,proto:'sv-i'+proto,name,sides:shelf,stock,
    custody:{owner,official,guards:official,side:'vaultCity',rep:official?-1:0,
      bark:official?'That drawer is under seal!':'Put that back where you found it.'},...options})
}
store(107524,'57-131','Office footlocker','deputyRook',null,{low:true})
store(116156,'70-149','Commission shelves','deputyRook')
store(117388,'67-146','Work assignments','assignments-coat')
store(120188,'68-147','Clerk’s bookshelf','assignments-coat','boxOfNoodles')
store(155228,'102-187','Permit desk','permitClerk',null,{sides:[[-84,0],[-126,32],[-42,32]]})
for(const n of [164556,164832,165108])
  store(n,'58-132','Tool locker','toolHand',n===164832?'lighter':null,{sides:locker,lid:true})
for(const n of [171056,179340,187024])
  store(n,'60-134','Workshop locker','toolHand',n===179340?'rubberBoots':null,{sides:[[-84,0],[-42,32],[-84,64],[0,64]]})
store(193512,'7-60','Bench shelves','shopFitter')
store(165912,'133-247','Household shelves','pumpTenant','mutatedFruit')
store(168376,'132-246','Bookcase','pumpTenant')
store(169472,'81-166','Kitchen table','familyCook','boxOfNoodles')
store(177196,'132-246','Pantry shelves','familyCook')
store(184732,'10-63','Bookcase','familyElder','deckOfCards')
store(187736,'10-63','Bedroom bookcase','familyParent')
store(219864,'10-63','Bookcase','familyCarer')
store(218628,'7-60','Store shelves','shops-clerk')
store(221540,'98-183','Cash desk','shops-clerk')
store(234496,'10-63','Store bookcase','shops-clerk')
store(260056,'132-246','Back room shelves','tapHand','soda')
store(324372,'70-149','Customs shelves','arrivalClerk')
store(329128,'61-135','Customs locker','arrivalClerk',null,{lid:true,sides:[[-84,0],[-42,-32],[-42,32]]})
for(const [n,proto,base,owner,stock]of [
  [183056,'86-171',182968,'toolHand'],[199912,'93-178',199824,'shopFitter'],
  [216160,'94-179',216072,'shopFitter'],[210084,'84-169',209996,'tailor','meatJerky'],
  [219508,'94-179',219420,'tailor'],[224816,'87-172',224728,'tailor','dice']
])store(n,proto,'Table supplies',owner,stock,{sides:n===183056?[[84,-64],[126,-32]]:n===224816?[[-42,-32],[0,-64]]:shelf,support:'survey-'+base,hit:[.5,.5,.82,.46]})

export const downtownStorage=units
export const citizenKeys=new Set([...units.values()].map(u=>u.key))
