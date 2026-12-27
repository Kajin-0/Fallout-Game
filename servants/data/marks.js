'use strict';
// Examine is a reading, not a transaction. Leave the original description
// available to beginners and leave every full document and book intact.
window.TradeMarks=(()=>{
  const marks={
    bondReceipt:['barter',36,'Lot 09, yard detail. A broker marks a risk with two holes. The punch went through UNVERIFIED.'],
    connarKey:['lockpick',24,'A locker key. Two copies cut from the same blank. Connar’s has a lip where the file skipped.'],
    connarLedger:['outdoorsman',31,'The paired chalk marks on the spine are a return blaze. Start at the yard grate. Read the rest inside.'],
    raidLedger:['speech',38,'Three Modoc hands. One thumbprint repeated under VOLUNTARY. The signed orders are on the back.'],
    annexCard:['science',38,'A single stripe for the Annex reader. The chipped end has been through a second slot, sideways.'],
    notarySeal:['repair',32,'A nick in the lower jaw leaves a dot under the eight. Even a blank sheet would carry the City mark.'],
    tunnelMap:['outdoorsman',28,'Turn the Stacks cellar to the bottom. The fishbones mark a fall toward the north wall, not a ladder.'],
    downtownPass:['steal',35,'An honest Inner Gate day pass. The blue rubs off on your fingers. A good way to catch a dip.'],
    patronCharter:['speech',40,'Article IV. Calloway crossed out the word owner above his signature. The objection survives the estate.'],
    autoDocMeds:['doctor',30,'Fever drugs and antivenom for internal use. The red strip dates the warranty. The frost line is good.'],
    cellKey:['lockpick',34,'Corrections master. Yellow for the cell emitter. A second wear track runs right across the stripe.'],
    enclaveFragment:['energyWeapons',32,'A suit receiver, still pulling current. Four long pulses and a pause. Same band as a military sight.'],
    vault8Pass:['science',36,'A hospital escort badge. One floor in memory. There’s no second bank to write a lower level into.'],
    skeevBadPass:['barter',32,'An Inner Gate pass printed on real stock. The wet crest says CTIY. Stark reads those for a living.'],
    opticKit:['smallGuns',40,'Matched scope lenses. Blue bloom on both. A recoil spring under the felt. A job for Valerie’s bench.'],
    whiskey:['outdoorsman',25,'Caravan whiskey. Eight points of comfort. The wax under the stopper has the Spittoon’s bar grit in it.'],
    bookScience:['science',28,'Scribe’s copy. Thumb marks through the chapter on feedback. Reading adds up to 8% Science.'],
    bookGuns:['smallGuns',38,'Range copy. The little black circles are powder burns. Reading adds up to 8% Small Guns.'],
    bookFirstAid:['firstAid',34,'Guthrie’s initials beside the drawing of a pressure pad. Reading adds up to 8% First Aid.'],
    connarHolotape:['repair',34,'A water line under the blue casing. The recorder kept turning under water. The last track survived.'],
    enclaveHolodisk:['science',42,'A patrol log. New carrier tone over an old dispersal order. The dates on the two tracks are years apart.'],
    probateBadge:['lockpick',36,'Council aide key 04. A double burr on the leading edge. Someone tried the door twice.'],
    waterChipRelic:['repair',40,'Original water controller. Gold pins with no rub marks. Nobody’s ever fitted this one. Crate 409.'],
    reddingWaybill:['barter',38,'Freight 884. Ore and rations ride at different rates. Someone got the levy papers through for free.'],
    citizenshipHash:['science',45,'Full marks. The thin end carries the same parity bit the Vault gate reads on an escort badge.']
  }
  function examine(id,skill){
    const entry=marks[id]
    if(entry&&skill(entry[0])>=entry[1])return entry[2]
  }
  return {marks,examine}
})();
