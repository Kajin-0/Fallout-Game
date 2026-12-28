import {talk} from '../author.mjs'
import {opt,yes,no,node,all,any,none,open,claim,end,flag,leave,stage} from '../lines.mjs'

export function freight(root){
  const offer=opt('What could replace half a load if Modoc splits the corn?',flag('m-terms'),'split')
  const split=node('“Cassidy can haul twenty replacement tonnes back from the valley for fifteen hundred caps — or the company can empty the Klamath trappers’ spring rows instead. Eighteen good tonnes either way, and those families have to eat too.”',leave('Remember both freight prices.'))
  talk(root,'m-artie','“Fan of bridges? Mine’s wedged somewhere between my rear axle and the creek bed. I’m hauling sterile water filters up to Vault City, and I’d kinda like to deliver ’em sterile.”',[
    opt('Wade out into the creek and unhook the bogged ox team. (Lose 4 HP)',claim('artie',{xp:42,harm:4,set:{artie:true,'m-team':true}}),'pass'),
    opt('Lend him the sound planks we pulled from the bridge.',claim('artie',{xp:41,set:{artie:true,'m-team':true,'m-timber':true}}),'pass',any(yes('m-bridge','hand'),yes('m-bridge','crew'))),
    offer,leave()],{
    split,pass:node('“I promised Hattie I’d bring back her empty sacks. Know what she told me? ‘Bring ’em back in April with seed in ’em, Artie.’” He marks a chain of mountain shortcuts on your road map — they’ll shave time off your next run.',offer,leave()),
    gone:node('“Sterile means you can drink water through one and not end up seeing it a second time.” He waves a clean filter drum over the crossing.',offer,leave())},
    [open({claimed:'artie'},'gone')])
  talk(root,'m-brake','A steel brake cable runs beneath the cattle scale platform. Three bent nails pin an unpaid flour debt slip to the underside of the beam.',[
    opt('Pull the release from under the scale and roll the seed bins home. (Lose 6 HP)',claim('m-brake',{xp:40,harm:6,set:{'m-barn':'brake'}}),'drag',yes('m-barn','scales')),
    opt('Forgive the town’s flour debt right in front of the tow driver.',claim('m-brake',{xp:34,set:{'m-barn':'terms'},standing:{modoc:-2}}),'terms',yes('m-barn','scales')),
    opt('Let them go — leave Modoc with only pocket seed.',flag('m-barn','taken'),'sell',yes('m-barn','scales')),
    leave()],{
    drag:end('The wheel chock snaps up and the wagon rolls three feet downhill before the sleeping driver wakes — by then the hitch is pointed back toward the barn.'),
    terms:end('“Go tell the miller you squared it,” the driver mutters. The old man with flour on his cuffs looks up from the fence. “Don’t bother — I heard.”'),
    sell:end('One farmer turns out his coat pockets in silence. Every grain left in town would fit inside a teacup.'),
    done:end('A deep notch is worn into the iron scale beam right at the forty-tonne mark.')},
    [open(yes('m-voted'),'done')])
  const clerk=claim('m-cass',{caps:-1500,set:{'m-mark':true,'m-load':'cass'}})
  talk(root,'m-tariff','A freight route book lies open to a sketch of one truck hauling cargo both north and south. The driver has penciled a tiny bed between the two cab seats.',[
    offer,
    opt('Pay $1,500 — Bond the separate Cassidy backhaul so the trappers keep their grain.',clerk,'cass',all(yes('m-corn','split'),no('m-mark'),no('m-unwelcome'))),
    opt('Reserve all of Klamath’s spring grain surplus instead.',flag('m-reserve'),'camp',all(yes('m-corn','split'),no('m-mark'))),
    opt('Check what the first trial corn truck delivered to Redding.',null,'trial',yes('m-proof')),
    leave()],{
    split,cass:end('The dispatcher logs twenty tonnes against Cassidy’s southern store and crosses the Klamath trappers off the requisition bill. Modoc’s first truck now counts toward the quota.'),
    camp:node('“The four tonnes already promised to the northern kitchens are baked into that twenty-two. You’re claiming the other eighteen — which means the trappers won’t have seed for a spring catch.”',
      opt('Leave an order on Klamath’s trappers anyway — they’ll still have to agree.',{set:{'m-mark':true,'m-load':'trappers'}},'later'),
      leave('Go back to the table and reconsider.')),
    later:end('The dispatcher refuses to issue a final receipt for grain he hasn’t seen weighed. The trappers’ share is still short.'),
    trial:end('Two gross tonnes logged from the first delivery run. Redding’s receiving kitchen stamped the weight and kept the original manifest in bond.'),
    locked:node('A replacement shipment is already on the books — the dispatcher has crossed the other option clean off the bill.',offer,
      opt('Review the first two-tonne delivery receipt.',null,'trial',yes('m-proof')),leave())},
    [open(yes('m-mark'),'locked')])
  talk(root,'m-planks','One short timber under the creek bridge has worked loose at the end — wedged right, it’d snag a tow truck’s axle hard.',[
    opt('Save it as a wheel trap for tonight’s raid.',flag('m-planks'),'knock',all(no('m-planks'),no('m-timber'),no('m-dark'),no('m-dawn'))),leave()],{
    knock:end('You drive two nails into the timber and tie a trip cord back to the post. Pull it from the barn watch slate once the raiders’ headlights hit the lane.')})

  const unique=(k,vname,xp=28)=>claim('m-personal',{xp,tokens:{purple:1},set:{'m-paper':k,'m-private':true},note:vname})
  const choose=node('At the cattle turn, a bounty registry clerk transfers from one cart to another. Della catches his belt with an iron hay hook. “I keep hearing all the things you’d ‘let’ me do to him — you hear yourself saying that word?”',
    opt('It’s your choice, Della — I won’t tell you what to do.',unique('teach','The captured clerk shows the runaways how to alter a company registry number.'),'teach',yes('m-oren-safe')),
    opt('It’s your choice, Della — handle him how you see fit.',unique('house','Modoc’s families hear the clerk give a full account of the bounty ledger.'),'house',no('m-oren-safe')),
    opt('Tell him what you told the road crew — put a bullet in him.',unique('shot','The bounty clerk goes down in the wheel ruts.'),'shot'),
    opt('Obey me, Della, or go straight back to the detention cells.',unique('leave','Della leaves your company for good.',0),'leave'),
    leave('Step back and stay out of it.'))
  talk(root,'m-bend','Nettie strung dried beans along a piece of salvage signal wire. One bright purple pod hangs alone from the bent hook.',[
    opt('Wait for Della at the cattle bend. (One day)',{minutes:1440,set:{'m-bend':true}},'choice',
      all(no('m-private'),yes('m-della-here'),yes('m-dawn'),yes('m-closed'),no('m-unwelcome'))),leave()],{
    choice:choose,teach:end('“Show Oren the back of the ledger page — that’s where the bounty hunters write the resale prices.” Della presses a handful of purple seed beans into your pocket.'),
    house:end('Della strips him down to his socks and marches him straight back to the farmhouse. “My mother gets first word with him — she’s waited longest.”'),
    shot:end('The clerk lunges for her hay hook; Della yanks his own pocket pistol from his waistband and drops him on the spot. When you pick up her coat afterward, you find the purple beans tucked inside.'),
    leave:end('“Then try dragging me back yourself.” Della turns her back and walks away from you for good. The purple beans are still sitting in your coat pocket.'),
    done:end('A dried purple bean pod rests in your pocket — Della swears she’ll breed them to keep their color even after boiling.')},
    [open(yes('m-private'),'done'),open(all(yes('m-bend'),yes('m-della-here')),'choice')])
}
