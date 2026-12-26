import {talk} from '../author.mjs'
import {opt,yes,no,node,all,any,none,open,claim,end,flag,leave,stage} from '../lines.mjs'

export function freight(root){
  const offer=opt('What could replace half a load?',flag('m-terms'),'split')
  const split=node('“Cassidy can buy twenty tonnes from the valley and carry them back for fifteen hundred. Or empty the trappers’ spring row. Eighteen good tonnes either way. Those families eat too.”',leave('Remember both prices.'))
  talk(root,'m-artie','“You like bridges? Mine’s between the rear axle and the bottom of the creek. I’ve got sterile filters going up to Vault City. I’d like to get them there sterile.”',[
    opt('Wade out. Unhook the team. Lose 4 HP.',claim('artie',{xp:42,harm:4,set:{artie:true,'m-team':true}}),'pass'),
    opt('Lend him the sound bridge timber.',claim('artie',{xp:41,set:{artie:true,'m-team':true,'m-timber':true}}),'pass',any(yes('m-bridge','hand'),yes('m-bridge','crew'))),
    offer,leave()],{
    split,pass:node('“I told Hattie I’d bring her back the sacks. You know what she said? In April. With seed in it, Artie.” He marks a string of shortcuts on your map. They’ll help on the next leg.',offer,leave()),
    gone:node('“Sterile means you can take a drink through it and you don’t get to see it a second time.” He waves a clean filter at the crossing.',offer,leave())},
    [open({claimed:'artie'},'gone')])
  talk(root,'m-brake','A brake cable runs under the balance. Three nails hold a debt for flour to the underside of the scale.',[
    opt('Pull the release from underneath. Roll the bins home. Lose 6 HP.',claim('m-brake',{xp:40,harm:6,set:{'m-barn':'brake'}}),'drag',yes('m-barn','scales')),
    opt('Forgive their flour debt in front of the driver.',claim('m-brake',{xp:34,set:{'m-barn':'terms'},standing:{modoc:-2}}),'terms',yes('m-barn','scales')),
    opt('Let them go. Only the pocket seed stays.',flag('m-barn','taken'),'sell',yes('m-barn','scales')),
    leave()],{
    drag:end('The tire lifts. The wagon rolls three feet before the man on the seat wakes up. By then it’s pointed the other way.'),
    terms:end('“You tell the miller,” says the driver. The old man with the flour on his cuffs looks up. “I heard.”'),
    sell:end('One family turns out its coat pockets. You could put it all in a teacup.'),
    done:end('There’s a worn notch in the needle at the forty-tonne mark.')},
    [open(yes('m-voted'),'done')])
  const clerk=claim('m-cass',{caps:-1500,set:{'m-mark':true,'m-load':'cass'}})
  talk(root,'m-tariff','There’s a route book here, open to a picture of the same truck loaded in both directions. The driver has drawn a bed between the two seats.',[
    offer,
    opt('Pay $1,500. Bond the separate Cassidy backhaul.',clerk,'cass',all(yes('m-corn','split'),no('m-mark'),no('m-unwelcome'))),
    opt('Reserve all of Klamath’s spring surplus instead.',flag('m-reserve'),'camp',all(yes('m-corn','split'),no('m-mark'))),
    opt('See what the first truck has delivered.',null,'trial',yes('m-proof')),
    leave()],{
    split,cass:end('The dispatcher marks twenty tonnes against the exporters’ store and strikes the trappers off the bill. The first Modoc truck counts toward the load.'),
    camp:node('“The four tonnes promised to the north kitchens are in the twenty-two already. You’re talking about the other eighteen. There won’t be a first catch.”',
      opt('Leave an order on the trappers. They still need to agree.',{set:{'m-mark':true,'m-load':'trappers'}},'later'),
      leave('Go back to the table.')),
    later:end('The dispatcher won’t enter a receipt against grain he hasn’t seen. The trappers’ load is still short.'),
    trial:end('Two gross tonnes from the first rotation. The receiving kitchen marks the weight and keeps the original in bond.'),
    locked:node('A load has been named. The dispatcher has struck the other line off the bill.',offer,
      opt('Show the first receipt.',null,'trial',yes('m-proof')),leave())},
    [open(yes('m-mark'),'locked')])
  talk(root,'m-planks','A short plank under the bridge works loose at one end. It would catch a truck hard if you got the wheel just right.',[
    opt('Save it for a wheel trap.',flag('m-planks'),'knock',all(no('m-planks'),no('m-timber'),no('m-dark'),no('m-dawn'))),leave()],{
    knock:end('Two nails in the end. A short cord back to the post. Pull it from the slate when the lights come on.')})

  const unique=(k,vname,xp=28)=>claim('m-personal',{xp,tokens:{purple:1},set:{'m-paper':k,'m-private':true},note:vname})
  const choose=node('A man at the cattle turn changes from one cart to another. Della puts the hook under his belt. “I’m hearing all the things you’d let me do to him. You hear that word?”',
    opt('It’s your choice.',unique('teach','The clerk shows the runaways where to change a registry number.'),'teach',yes('m-oren-safe')),
    opt('It’s your choice.',unique('house','The houses hear the clerk give his account.'),'house',no('m-oren-safe')),
    opt('Tell him what you told the road crew.',unique('shot','The clerk goes down in the wheel ruts.'),'shot'),
    opt('Obey me or go back to the cells.',unique('leave','Della has left the party.',0),'leave'),
    leave('Back off.'))
  talk(root,'m-bend','The bride has strung beans from a length of signal wire. One pod has stayed purple on the hook.',[
    opt('Wait for Della at the bend. One day.',{minutes:1440,set:{'m-bend':true}},'choice',
      all(no('m-private'),yes('m-della-here'),yes('m-dawn'),yes('m-closed'),no('m-unwelcome'))),leave()],{
    choice:choose,teach:end('“Show him the back of the page. It’s where the hunters write the price.” Della sets a handful of beans in your pocket.'),
    house:end('She strips him to his socks and walks him back to the farm. “My mother gets first say. She’s been waiting longest.”'),
    shot:end('He grabs the hook. She draws the little gun out of his waistband and fires. When you go to get her coat, you find the beans.'),
    leave:end('“Then you can take me yourself.” She turns her back on you. The beans are still in your coat.'),
    done:end('A purple pod in a coat pocket. She wants to get the color to hold when you boil them.')},
    [open(yes('m-private'),'done'),open(all(yes('m-bend'),yes('m-della-here')),'choice')])
}
