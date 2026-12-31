'use strict';
// Examine is a reading, not a transaction. Leave the original description
// available to beginners and leave every full document and book intact.
window.TradeMarks=(()=>{
  const marks={
    bondReceipt:['barter',36,'Lot 09, yard detail. Brokers double-punch risky bonds — both holes went straight through UNVERIFIED.'],
    connarKey:['lockpick',24,'A locker key cut from a blank that made two copies. Connar’s key has a rough burr where the file slipped.'],
    connarLedger:['outdoorsman',31,'Two white chalk ticks on the spine mark a hidden trail: start at the Courtyard grate and read the rest inside.'],
    raidLedger:['speech',38,'Three Modoc detainees listed under VOLUNTARY, all signed with the exact same thumbprint. The signed raid orders are on the back.'],
    annexCard:['science',38,'A single-stripe Processing Annex keycard. Its chipped edge has been swiped sideways through a second terminal reader.'],
    notarySeal:['repair',32,'A tiny nick in the metal stamp leaves a dot under the digit 8 — unmistakable proof of Vault City’s official seal.'],
    tunnelMap:['outdoorsman',28,'Orient the Stacks cellar at the bottom: the chevron marks show drainage sloping down toward the north wall, not a ladder.'],
    downtownPass:['steal',35,'A genuine Inner Gate Day Pass. Fresh blue ink rubs off slightly on your fingertips — an easy tell to catch a pickpocket.'],
    patronCharter:['speech',40,'Article IV: Calloway crossed out the word “owner” right above his signature — a legal objection that still binds his estate.'],
    autoDocMeds:['doctor',30,'Vault City fever meds and antivenom. The red tag only marks an expired warranty; the white cold seal is still completely intact.'],
    cellKey:['lockpick',34,'Corrections master keycard with a yellow emitter stripe. A second wear groove cuts across the strip from heavy use.'],
    enclaveFragment:['energyWeapons',32,'An Enclave power-armor transceiver still drawing trickle power — four long pulses and a pause on a military frequency.'],
    vault8Pass:['science',36,'A Vault 8 medical escort pass encoded for Level 1 only — the memory chip doesn’t even have a second bank for a lower floor.'],
    skeevBadPass:['barter',32,'A counterfeit Inner Gate pass on decent stock, except the smudged seal misspells it “CTIY.” Sergeant Stark spots fakes like this instantly.'],
    opticKit:['smallGuns',40,'Matched precision scope lenses with blue anti-glare coating and a loose recoil spring underneath — needs Valerie’s bench to align.'],
    whiskey:['outdoorsman',25,'Strong caravan whiskey. The sealing wax under the stopper has gritty Spittoon bar dust pressed into it.'],
    bookScience:['science',28,'A Brotherhood scribe’s copy with thumbprints all over the feedback-circuit chapter. Trains Science at ratings up to 90%.'],
    bookGuns:['smallGuns',38,'A range-used manual dotted with tiny black powder burns along the margins. Trains Small Guns at ratings up to 90%.'],
    bookFirstAid:['firstAid',34,'Probate Clerk Guthrie’s initials are scribbled right beside a diagram of a pressure bandage. Trains First Aid at ratings up to 90%.'],
    connarHolotape:['repair',34,'A faint waterline stains the blue casing. The recorder kept spinning underwater, preserving Connar’s final track.'],
    enclaveHolodisk:['science',42,'A patrol log with a fresh carrier ping recorded over an old dispersal order — the two timestamps are years apart.'],
    probateBadge:['lockpick',36,'Council aide keycard #04. A double scrape along the leading edge shows someone tried swiping it twice in a hurry.'],
    waterChipRelic:['repair',40,'An original Vault-Tec Water Chip with spotless gold pins — never installed. Stenciled “Crate 409.”'],
    reddingWaybill:['barter',38,'Freight manifest #884. Ore and rations pay different tariffs, yet someone slipped the tax papers through without paying a cap.'],
    citizenshipHash:['science',45,'Full passing marks. Its punched edge carries the exact same security parity code used by Vault 8 escort badges.']
  }
  function examine(id,skill){
    const entry=marks[id]
    if(entry&&skill(entry[0])>=entry[1])return entry[2]
  }
  return {marks,examine}
})();
