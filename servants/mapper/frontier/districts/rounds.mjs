// Local clock appointments. A stop without a duration is the job until
// relief. A timed visit hands the worker on to the next stop, then home.
const stop=(x,y,face,seconds=0,reach=false)=>({x,y,face,seconds,reach})
const cook=stop(109,175,[106,173]),pitch=stop(123,151,[125,150],7)
const basin=stop(125,146,[124,144]),forms=stop(121,165,[120,165],7)
const linen=stop(125,159,'barracksServant',6),hitch=stop(118,171,[118,172])
const cups=stop(140,142,'curtisBar',5),notice=stop(107,180,[104,177])
const beds=stop(102,172,'tessaStacks',5)
export const rounds={
  washHand:[[0,stop(108,176,[107,174])],[355,linen,pitch],[419,null],
    [720,linen,stop(121,164,'keeper',6),cook],[800,pitch,linen],[966,null],[1084,linen,stop(108,176,[107,174])]],
  lineMender:[[0,stop(110,176,[106,173])],[393,stop(127,158,'barracksServant',6)],[553,stop(127,149,[129,152])],
    [733,stop(124,148,[124,144],8),stop(127,158,'barracksServant')],[967],[1096,stop(110,176,[106,173])]],
  stackPorter:[[0],[378,forms,stop(121,166,[120,165],7)],[487,null],
    [727,stop(121,166,[120,165],6),stop(105,176,[104,177])],[810,forms],[963,stop(105,176,[104,177])],[1110]],
  stServant1:[[0],[398,stop(101,173,[101,174],8),stop(122,165,'keeper')],[725,stop(108,175,[104,177])],
    [804,stop(124,159,'barracksServant')],[1001,beds],[1117]],
  stServant2:[[0],[430,stop(105,171,[106,170],8)],[741,stop(103,173,'tessaStacks',8)],[981],[1090]],
  stServant3:[[0],[415,stop(123,164,'keeper')],[724,stop(107,179,[104,177])],
    [812,stop(125,161,'barracksServant')],[980,stop(109,175,[106,173],8)],[1130]],
  stServant4:[[0],[455,notice],[737,stop(118,172,[119,172],7),stop(110,174,[106,173])],[987,notice],[1140]],
  yardServ1:[[0,stop(108,178,[107,174])],[408,null],[740,forms],[995,stop(126,160,'barracksServant')],[1112,stop(108,178,[107,174])]],
  yardRes1:[[0],[463,null],[790,stop(109,144,'courtyardTrader',7)],[1009]],
  yardRes2:[[0],[411,basin],[566],[742,stop(135,153,[133,155])],[971,null],[1190]],
  yardCaravan1:[[0],[396,hitch],[700,stop(117,170,'caravanMira',9)],[928,stop(110,148,'courtyardTrader')],[1105]],
  yardCaravan2:[[0],[436,stop(118,158,'caravanMira',8)],[741,stop(120,161,'keeper',7)],[984,stop(117,170,[118,172])],[1153]],
  // Morning manifests go from the lashings to the shop awning. Leave
  // the dawn restock appointment intact. No loop while the clock is still.
  caravanMira:[[0],[384,null],[505,stop(118,170,[118,172],16),stop(109,146,[105,144],22)],
    [730,stop(109,146,[105,144],18),stop(117,170,[118,172])],
    [946,stop(118,171,[118,172])],[1088]],
  freightRunner:[[0],[375,null],[721,stop(119,172,[118,172],9,true),stop(122,166,'keeper')],[950,stop(133,184,[137,184],6)],[1147]],
  gatePetitioner:[[0],[470,null],[710,stop(107,140,[105,146],8)],[829,stop(100,119,'innerGateGuard')],[1077]],
  barCaravan1:[[0,stop(135,155,[133,160])],[135,stop(116,171,[118,172])],[350],[745,stop(139,142,'curtisBar',9)],[967],[1200,null]],
  barPatron1:[[0,stop(138,143,'cassVisitor')],[116,stop(136,154,[133,155])],[511],[732,cups],[1040],[1204,null],[1372,stop(142,143,'barPatron2')]],
  barPatron2:[[0,stop(146,147,'pitPromoter')],[128,stop(138,156,[137,160])],[537],[751,stop(144,147,'redGambler',10)],[1085],[1213,null],[1388,stop(144,147,'redGambler')]]
}
// null inherits the original encounter-sensitive watch (including the
// next shipment). Overnight watches span midnight without replaying.
export function appointment(id,minute){
  const list=rounds[id]
  if(!list)return
  return list.findLast(row=>row[0]<=minute%1440)
}
