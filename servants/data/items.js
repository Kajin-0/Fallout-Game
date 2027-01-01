'use strict';
// === Servants of the Gate — Act I Items & Papers Data Module ===
// Add new weapons, armor, documents, and quest items here without touching engine code.

// Pocket bulk in prototype size units, independent of weight and stack count.
// Local quest objects use one unit unless given a specific size.
window.SERVANTS_SIZES = Object.freeze({
  ammo:0, ammoAP:0, ammo44JHP:0, flamerFuel:0, ammo14mmAP:0, fmj223:0, ammo5mmJHP:0, ammo5mmAP:0,
  rocketAP:0, smallCell:0, fusionCell:0, shells12:0, ammo44FMJ:0, ammo9mmBall:1, ammo45:0,
  ammo2mmEC:0, ammo47mm:0, ammo9mm:0, needlerCartridge:0, ammo762:0, rocketExplosive:0, spear:4,
  pistol:2, smg10:3, huntingRifle:4, flamer:6, rocketLauncher:6, plasmaRifle:5, crowbar:3,
  pistol14mm:3, plasmaPistol:2, fragGrenade:1, plasmaGrenade:1, pulseGrenade:1, gatlingLaser:6,
  flare:1, ripper:2, laserRifle:5, sniperRifle:5, molotov:1, pistol223:4, combatShotgun:5,
  sharpenedSpear:4, tommyGun:5, hkP90c:4, bozar:6, hkG11:5, pancorJackhammer:5, lightSupportWeapon:6,
  m60:6, needlerPistol:2, gaussRifle:5, gaussPistol:2, vindicatorMinigun:6, pulsePistol:2,
  pulseRifle:5, laserRifleExt:5, megaPowerFist:2, greaseGun:3, caps:0, shot:0, super:1, soda:0, jet:1,
  jetAntidote:1, mentats:0, psycho:0, buffout:0, radX:0, radAway:0, antidote:0, healingPowder:0,
  dynamite:1, plasticExplosives:1, whiskey:1, beer:1, gammaGulpBeer:1, roentgenRum:1, rotGut:1,
  leather:10, metal:10, power:15, combat:10, jacket:7, wrench:2, radio:1, rope:1, shovel:3,
  firstAidKit:1, fieldMedicKit:1, doctorsBag:1, lockpicks:1, expandedLockpicks:1,
  electronicLockpick:1, electronicLockpickMk2:1, tool:1, superToolKit:3, motionSensor:1,
  geigerCounter:1, bookFirstAid:1, bookScience:0, bookGuns:1, bookOutdoorsman:1, bookElectronics:1,
  mutatedFruit:0, meatJerky:0, iguanaOnAStick:0, boxOfNoodles:1, cheezyPoofs:1, rubberBoots:1,
  redPassKey:1, bluePassKey:1, yellowPassKey:1, deckOfCards:1, dice:1, redCondom:1, mirroredShades:1,
  lighter:1
});

window.SERVANTS_ITEMS = {
  bondReceipt: {
    name: 'Bond Plate & File (UNVERIFIED)',
    kind: 'Papers',
    verb: 'READ',
    weight: 0,
    value: 0,
    equippable: false,
    art: 'art/items/bondReceipt.webp',
    description: 'Your brass Vault City servant collar plate and Section 9 bond file: Lot #09, UNVERIFIED. Unchained on outer-yard errands until Central Council re-auctions you in three days.',
    transcript: 'VAULT CITY ACQUISITION FILE — LOT #09 (“THIRTEEN”)\nClassification: Bonded Servant (Vault City Charter Section 9 — legally city property; never entered as “slave” on municipal records).\nOrigin: Stamped “VAULT 13” from jumpsuit (unverified — Vault 13 itself emptied in 2242); no Vault 8 citizenship. Status: UNVERIFIED.\nHistory: Bought in 2272 by Citizen Calloway, who kept you on light estate errands and died before his Article IV freedom challenge reached the floor. The NCR census lifted the two-year estate freeze — Central Council re-auctions Lot #09 in 3 days.\nWORK DETAIL (Clerk Lindner): Unchained outer-ring errand runner between Processing Yard, The Stacks shantytown, and Outer Courtyard barracks. Errand caps may be spent at Courtyard stalls.\nHARD LIMITS: Report to Clerk Lindner for morning roll call or face Security Heat and Corrections Cell B. Inner Downtown requires a stamped Day Pass (20:00 curfew). Crossing the South Highway with an active collar plate triggers automated turret lock and a 200-cap runaway bounty. Keep weapons holstered near patrols (Ordinance 4) and do not deface your Vault jumpsuit.'
  },
  connarKey: {
    name: "Connar's Locker Key",
    kind: 'Access',
    verb: 'USE',
    weight: 0,
    value: 10,
    equippable: true,
    targetUse: true,
    art: 'art/items/connarKey.webp',
    description: 'A worn brass locker key pressed into your palm by a dying servant. Opens Connar’s locker in the Stacks alcove.'
  },
  connarLedger: {
    name: "Connar's Ledger",
    kind: 'Papers',
    verb: 'READ',
    weight: 1,
    value: 0,
    equippable: false,
    art: 'art/items/connarLedger.webp',
    description: 'Leather-bound notebook from Connar’s 2268 rebellion: guard shift change at 20:00, Stacks tunnel chalk marks, and three cells — Marta Kowalski, Old Sneed, and Roxy.',
    transcript: 'CONNAR’S LEDGER (2268 — SCORCHED PAGES)\n• Two white ticks on the binding match the yard grate.\n• Shift Note: Field Post clerks knock off at 20:00. Night guard runs thin.\n• Tunnel Code: Two chalk ticks on the pipe — Rico watches the Stacks cellar trapdoor. Old Sneed knows the Gecko bypass valve. Watch out for scavengers squatting near the north cache.\n• Last Entry: We broke before the Guard ever hit us. Marta wants signatures, Sneed wants tunnels, Roxy wants fire. Pick one — try to serve all three and you burn alone.'
  },
  raidLedger: {
    name: 'Acquisition Raid Ledger',
    kind: 'Papers',
    verb: 'READ',
    weight: 1,
    value: 0,
    equippable: false,
    art: 'art/items/raidLedger.webp',
    description: 'Stolen Vault City patrol logs proving guards raid outside settlements and stamp captives “voluntary.”',
    transcript: 'VAULT CITY PATROL LOG — OFF THE BOOKS\n• Modoc Road Sweep: 3 settlers grabbed before dawn (including Della — stamped VOLUNTARY, locked in Corrections Cell B).\n• Klamath Trail Patrol: 2 drifters collared and tagged as servants.\n• Order (C. Halvorsen): Keep servant numbers up before the NCR counts heads.'
  },
  annexCard: {
    name: 'Annex Clearance Card',
    kind: 'Access',
    verb: 'USE',
    weight: 0,
    value: 60,
    equippable: true,
    targetUse: true,
    art: 'art/items/annexCard.webp',
    description: 'Magnetic Vault City security pass granting access through the Servant Processing checkpoint door.'
  }
};

window.SERVANTS_START_LOADOUT = {
  hp: 65,
  maxHP: 90,
  baseStrength: 5,
  armor: null, // Classic Vault 13 jumpsuit visible by default!
  ac: 10,
  dt: 0,
  dr: 0,
  hands: [null, null],
  reserved: [0, 0],
  poison: 0,
  sneak: false,
  tookDose: false,
  firstAidUses: 3,
  doctorUses: 3,
  treatmentHistory: {},
  picked: false,
  persuaded: false,
  active: 0,
  yardRevision: 1,
  rounds: 0,
  ammoType: 'ammo',
  gunMode: 0,
  caps: 15,
  crippled: null,
  clockMin: 510, // 08:30 — Morning Processing Roll Call
  xpEarned: 0,
  levelUps: 0,
  foeXP: false,
  traits: [],
  perks: [],
  companion: null,
  chems: { active: {}, addicted: {} },
  traps: [],
  drops: [],
  cacheBag: { connarLedger: 1 },
  merchants: null,
  bag: { bondReceipt: 1 },
  searched: false,
  key: false,
  primed: false,
  tag: false,
  reserve: false,
  fed: false,
  antidote: false,
  room: false,
  ending: null,
  history: [],
  // Servants of the Gate story flags (zero HUD additions — drives dialogue, consequences, Pip-Boy & world state)
  story: {
    day: 1,
    origin: 'unverified', // 'voluntary' | 'raided' | 'slaver' | 'outsideBorn' | 'expelled' | 'dontRemember'
    audited: false,
    metToma: false,
    tomaDead: false,
    lockerUnlocked: false,
    annexAccess: false,
    annexLoudBreak: false,
    vanceConfrontedLoud: false,
    raidLedgerCopied: false,
    conduitChecked: false,
    conduitOpened: false,
    tunnelsDiscovered: false,
    stampLifted: false,
    tunnelCacheLooted: false,
    tunnelTrapDisarmed: false,
    griggsPacified: false,
    manifoldStatus: null,
    noticeRead: false,
    downtownCleared: false,
    passRevoked: false,
    joraFreed: false,
    barkusDistracted: false,
    metRook: false,
    metMarsh: false,
    marshAlienated: false,
    patronCharterFound: false,
    chemDilemma: null, // null | 'smuggled' | 'delivered' | 'blackmailed' | 'exposed'
    tailOutcome: null, // null | 'followers' | 'bram' | 'security'
    vault8Access: false,
    vault8ComputerHacked: false,
    vault8ImplantDone: false,
    vault8MedLooted: false,
    courtyardAutoDocFixed: false,
    metCurtis: false,
    metCass: false,
    skeevDeal: null, // null | 'badPass' | 'cleanPass' | 'exposed'
    metValerie: false,
    valerieTrust: false,
    metDrTroy: false,
    metPhyllis: false,
    weaponMods: {},
    chiefServant: false,
    imprisoned: false,
    loyaltyTestDone: false,
    enclaveFragmentFound: false,
    cisternCleared: false,
    connarLastStandLooted: false,
    bexCisternAlly: false,
    metHalden: false,
    haleOutcome: null, // null | 'talked' | 'bosDuel' | 'corvusSold' | 'killed'
    bosRecognized: false,
    relaySilenced: false,
    dornResolved: null, // null | 'duel' | 'tricked' | 'joraHidden' | 'soldJora'
    murderStage: 0, // 0 = unseen, 1 = investigating, 2 = resolved
    murderClues: {}, // { autopsy: true, doorLog: true, knife: true }
    murderOutcome: null, // null | 'exposed' | 'blackmailed' | 'framedHollis'
    curfewWarned: false,
    booksRead: {},
    karma: 0,
    rep: { vaultCity: 0, stacks: 0, ncr: 0, followers: 0, bos: 0, caravan: 0 },
    tomaSaved: false,
    day3Summoned: false,
    bramRestockedDay2: false,
    citizenshipAttempted: false,
    citizenshipPassed: false,
    lowIntMercer: false,
    waterChipsFound: false,
    ardenVaultLogRead: false,
    originPayoffUsed: {},
    bountyScorp: false,
    bountyWaybill: false,
    bountyCistern: false,
    waybillFound: false,
    pitRank: 0,
    caravanMet: false,
    starkChemCleared: false,
    downtownWeaponWarned: false,
    docketRead: false,
    annexArmoryOpen: false,
    correctionsArmoryOpen: false,
    jammed: {},
    burned: {},
    act1Outcome: null,
    heat: 1, // Starts at 1 because exposed Vault 13 blue draws attention in Vault City
    solidarity: { stacks: 0, ledger: 0, gate: 0, bell: 0 },
    cellChosen: null,
    foeProvoked: false
  }
};

// Balanced Act I Fallout 2 gear progression (scrappy early survival -> earned mid-tier -> high-security Inner City armory).
window.SERVANTS_STORES = {
  annex: { pistol:1, ammo:2 },
  corrections: { pistol223:1, fmj223:5, combatShotgun:1, shells12:3 }
};

// Ammunition follows the supplied MASTER.DAT item prototypes (CE proto.cc).
// Inventory and reloads count individual rounds. Mass and price are specified per box.
function ammunition(name, art, box, weight, price, acMod, drMod, description, dmgMult=1) {
  return {name, art, kind:'Ammo', equippable:false, box, weight, value:price/box,
    modifiers:{short:name, acMod, drMod, dmgMult}, description};
}
function weapon(name, art, weight, value, minST, min, max, range, capacity, ammo, options={}) {
  const energy = !!options.energy;
  const skill = options.skill || (options.throwOnly ? 'throwing' : !capacity ? 'meleeWeapons' : energy ? 'energyWeapons' : 'smallGuns');
  const kind = options.kind || (options.throwOnly ? 'Throwing' : skill === 'unarmed' ? 'Unarmed' : skill === 'bigGuns' ? 'Big Guns' : !capacity ? 'Melee Weapons' : energy ? 'Energy Weapons' : 'Small Guns');
  const verb = options.verb || (options.throwOnly ? 'THROW' : skill === 'unarmed' ? 'PUNCH' : !capacity ? 'THRUST' : 'SHOOT');
  const spec = {min, max, range, capacity, ammo, skill, ...options};
  const ap = options.ap ?? (options.throwOnly ? 5 : capacity ? 5 : 4);
  const action = options.burst ? ' Burst '+options.burst+' / '+options.burstRange+' hex / '+(options.burstAp ?? 6)+' AP.' :
    (!capacity && !options.throwOnly && options.throwable === true) ? ' Throw '+(options.throwRange ?? 8)+' hex / '+(options.throwAp ?? 6)+' AP.' : '';
  return {name, art, weight, value, minST, kind, weapon:spec, verb,
    description:'Dmg '+min+'–'+max+' '+(options.energy||'normal')+'. Rng '+range+' / '+ap+' AP.'+action+
      (options.perk?' '+options.perk+'.':'')+(options.note?' '+options.note:'')};
}
Object.assign(window.SERVANTS_ITEMS, {
  spear: weapon('Spear','art/items/Spear.webp',4,80,4,3,10,2,0,[],{throwable:true,throwRange:8,throwAp:6,recoverable:true,spearFlight:true}),
  throwingSpear: weapon('Throwing spear','art/items/Spear.webp',3,55,4,4,12,8,0,[],{throwOnly:true,ap:6,recoverable:true,spearFlight:true,note:'Balanced weighted throwing spear built for throwing. Recoverable after impact.'}),
  smg10: weapon('10mm SMG','art/items/10mm_SMG.webp',5,1000,4,5,12,25,30,['ammo','ammoAP'],{burst:10,burstRange:20}),
  huntingRifle: weapon('Hunting rifle','art/items/Hunting_Rifle.webp',9,1000,5,8,20,40,10,['fmj223'],{twoHanded:true,perk:'Long Range'}),
  fmj223: ammunition('.223 FMJ','art/items/223_FMJ.webp',50,2,200,-20,-20,'Hunting rifle and .223 pistol. Target AC −20, DR −20%.'),
  pistol223: weapon('.223 pistol','art/items/223_Pistol.webp',5,3500,5,20,30,30,5,['fmj223'],{perk:'Penetrate'}),
  combatShotgun: weapon('Combat shotgun','art/items/Combat_Shotgun.webp',10,2750,5,15,25,22,12,['shells12'],{twoHanded:true,burst:3,burstRange:18,perk:'Accurate'}),
  shells12: ammunition('12 ga. shells','art/items/12_Gauge.webp',20,1,225,-10,0,'Combat shotgun. Target AC −10.'),
  plasmaPistol: weapon('Plasma pistol','art/items/Plasma_Pistol.webp',4,2750,4,15,35,20,16,['smallCell'],{energy:'plasma'}),
  smallCell: ammunition('Small energy cell','art/items/Small_Energy_Cell.webp',40,3,400,0,0,'Type C power for the plasma pistol.'),
  laserRifle: weapon('Laser rifle','art/items/Laser_Rifle.webp',12,5000,6,25,50,45,12,['fusionCell'],{twoHanded:true,energy:'laser',perk:'Long Range'}),
  fusionCell: ammunition('Micro fusion cell','art/items/Micro_Fusion_Cell.webp',50,5,1000,0,0,'Type D power for the laser rifle.'),
  notarySeal: {
    name: 'Vault City Notary Seal',
    kind: 'Papers',
    weight: 1,
    value: 120,
    equippable: false,
    description: 'Heavy brass Vault City stamp lifted from the Outer Courtyard Field Post. Good for forging travel passes—or signing off a servant’s freedom.',
    art: 'art/items/notarySeal.webp'
  },
  tunnelMap: {
    name: "Connar's Tunnel Chalk Map",
    kind: 'Papers',
    weight: 0,
    value: 45,
    equippable: false,
    description: 'Folded canvas blueprint sketched in white tunnel chalk. Traces the Vault 8 service risers from the Stacks cellar to the Gecko power conduit and North Wall culvert.',
    art: 'art/items/tunnelMap.webp'
  },
  downtownPass: {
    name: 'Vault City Inner Day Pass',
    kind: 'Papers',
    weight: 0,
    value: 80,
    equippable: false,
    description: 'Stiff ivory Vault City pass stamped with a blue Day-Pass seal. Authorizes escorted entry past the Inner Gate into Downtown and the Central Council Plaza.',
    art: 'art/items/downtownPass.webp'
  },
  patronCharter: {
    name: "Citizen Calloway's Estate Charter",
    kind: 'Papers',
    verb: 'READ',
    weight: 0,
    value: 0,
    equippable: false,
    description: 'Citizen Calloway’s sealed Charter paper invoking Article IV to break your bond at auction.',
    transcript: 'CITIZEN CALLOWAY’S ESTATE PAPER — ARTICLE IV\n“Under Article IV of Vault City’s own Charter, nobody born in a Vault can be resold as a servant without a Vault 8 witness on record. If I’m dead before the vote, Lot #09 walks free.”',
    art: 'art/items/patronCharter.webp'
  },
  autoDocMeds: {
    name: 'Diverted Auto-Doc Medpack',
    kind: 'Medical',
    verb: 'INSPECT',
    weight: 3,
    value: 160,
    equippable: false,
    description: 'A sealed Vault City clinical cooler stamped VAULT 8 — INTERNAL USE ONLY, packed with antibiotics and antivenom vials skimmed by Dr. Hollis.',
    art: 'art/items/autoDocMeds.webp'
  },
  cellKey: {
    name: 'Corrections Emitter Keycard',
    kind: 'Access',
    verb: 'USE',
    weight: 0,
    value: 45,
    equippable: true,
    targetUse: true,
    description: 'Officer Barkus’s yellow-striped Vault City detention keycard. Drops the Corrections Center cell force-fields cleanly without triggering an alarm.',
    art: 'art/items/cellKey.webp'
  },
  enclaveFragment: {
    name: 'Cracked Enclave Relay Fragment',
    kind: 'Papers',
    verb: 'READ',
    weight: 1,
    value: 95,
    equippable: false,
    description: 'A charred black pre-war power-armor comm module confiscated during an Acquisition sweep. Its amber diode still blinks on a dead West Coast military band.',
    transcript: 'DECODED CARRIER FRAGMENT — NAVARRO BAND\n“…[static]… Relay 04 nominal… America the Beautiful loop active… squads north of Redding hold position… awaiting recall from East…”',
    art: 'art/items/enclaveFragment.webp'
  },
  vault8Pass: {
    name: 'Vault 8 Medical Escort Badge',
    kind: 'Access',
    verb: 'USE',
    weight: 0,
    value: 90,
    equippable: true,
    targetUse: true,
    description: 'A blue-and-gold Vault 8 biometric badge granting escorted entry past the Vault 8 Gate Guard into Level 1 Medical & Central Computer.',
    art: 'art/items/vault8Pass.webp'
  },
  skeevBadPass: {
    name: 'Smudged Courtyard Day Pass',
    kind: 'Papers',
    verb: 'READ',
    weight: 0,
    value: 15,
    equippable: false,
    description: 'A cheap black-market Inner Day Pass forged by Old Skeev in The Spittoon. Look closely at the blue crest before flashing it at Sergeant Stark.',
    transcript: 'VAULT CITY PROVISIONAL DAY PASS (COUNTERFEIT)\nBearer: Unverified Courier\nNotice: The blue Vault 8 crest along the corner is slightly smeared and misspelled “VAULT CTIY” — Sergeant Stark will spot this fake in two seconds if you hand it over.',
    art: 'art/items/skeevBadPass.webp'
  },
  opticKit: {
    name: 'Pre-War Rifle Optics & Bore Kit',
    kind: 'Tool',
    verb: 'INSPECT',
    weight: 2,
    value: 180,
    equippable: false,
    description: 'Precision brass scope lenses, machined bore choke, and hardened recoil springs. Valerie at Vault City’s Maintenance Center can use these to permanently upgrade firearms.',
    art: 'art/items/opticKit.webp'
  },
  whiskey: {
    name: "Cassidy's Brahmin Whiskey",
    dose: {pid:125, group:'alcohol', duration:30, pe:-1},
    kind: 'Chem',
    verb: 'DRINK',
    weight: 1,
    value: 25,
    equippable: false,
    description: 'Smooth amber wasteland whiskey poured at The Spittoon. Restores 8 HP and reduces PE by one for 30 minutes.',
    art: 'art/items/whiskey.webp'
  },
  bookScience: {
    name: 'Big Book of Science',
    kind: 'Book',
    verb: 'READ',
    skillBook: { skill: 'science', label: 'Science' },
    weight: 5,
    value: 400,
    equippable: false,
    description: 'Dog-eared pre-war engineering compendium issued to Brotherhood scribes. Permanently raises Science at ratings up to 90%. Reading uses this copy and takes 11 minus Intelligence hours.',
    art: 'art/items/bookScience.webp'
  },
  bookGuns: {
    name: 'Guns and Bullets',
    kind: 'Book',
    verb: 'READ',
    skillBook: { skill: 'smallGuns', label: 'Small Guns' },
    weight: 2,
    value: 425,
    equippable: false,
    description: 'Pre-war marksmanship & ballistics manual tucked inside Connar’s 2268 footlocker. Permanently raises Small Guns at ratings up to 90%. Reading uses this copy and takes 11 minus Intelligence hours.',
    art: 'art/items/bookGuns.webp'
  },
  bookFirstAid: {
    name: 'First Aid Book',
    kind: 'Book',
    verb: 'READ',
    skillBook: { skill: 'firstAid', label: 'First Aid' },
    weight: 2,
    value: 175,
    equippable: false,
    description: 'Clean Vault-Tec field triage handbook stamped with Guthrie’s initials. Permanently raises First Aid at ratings up to 90%. Reading uses this copy and takes 11 minus Intelligence hours.',
    art: 'art/items/bookFirstAid.webp'
  },
  connarHolotape: {
    name: "Connar's Final Holodisk (2268)",
    kind: 'Papers',
    verb: 'READ',
    weight: 0,
    value: 0,
    equippable: false,
    description: 'A scorched blue Vault-Tec holodisk recovered beside Connar’s 2268 footlocker in the North Overflow Cistern.',
    transcript: 'AUDIO TRANSCRIPT — CONNAR (NORTH OVERFLOW CISTERN, 2268)\n“Water’s up to the grates and Security welded the intake hatch behind us. Listen — whoever finds my locker: Vault City didn’t guess our tunnel timetable. Someone inside the Stacks traded our shift schedule for a Courtyard pass.\nMarta, Sneed, Roxy — stop blaming each other for 2268. The informant wasn’t one of you three. Finish what we started before the NCR buys the whole town out from under your feet.”',
    art: 'art/items/connarHolotape.webp'
  },
  enclaveHolodisk: {
    name: 'Navarro Relay 04 Patrol Log',
    kind: 'Papers',
    verb: 'READ',
    weight: 0,
    value: 140,
    equippable: false,
    description: 'An encrypted black Enclave military holodisk pulled from Relay 04 on the northern perimeter ridge.',
    transcript: 'ENCLAVE RELAY 04 — AUTOMATED DISPERSAL LOG (2242–2274)\n• 2242.10: Oil Rig carrier lost. Camp Navarro garrison assumes mainland continuity.\n• 2253.06: Camp Navarro sacked by NCR forces. Command remnants ordered east toward pre-war continuity site (“Raven Rock”); scattered west-coast pickets left behind.\n• 2269.04: Squad Echo splintered — 4 APA units hired out as unmarked mercenaries along New Reno / Den roads.\n• 2273.11: Weak encrypted carrier ping logged on the eastern Raven Rock band. Corporal McAllister ordered to maintain Relay 04 beacon until recall. Recall never arrived.',
    art: 'art/items/enclaveHolodisk.webp'
  },
  probateBadge: {
    name: 'Bloodstained Council Door Key',
    kind: 'Papers',
    verb: 'READ',
    weight: 0,
    value: 0,
    equippable: false,
    description: 'A numbered Vault City Inner Park gate keycard pulled from beneath Guthrie’s collar.',
    transcript: 'COUNCIL DOOR KEY — GUTHRIE (CALLOWAY’S CLERK)\n• Brass keycard stamped: COUNCIL AIDE PASS #04 — ACCESS 02:15.\n• A rusted Stacks kitchen knife was planted beside the body, yet the stab wound barely bled — check Vault 8 Medical (Dr. Troy), the Maintenance Center terminal, and Courtyard gossip at The Spittoon.',
    art: 'art/items/probateBadge.webp'
  },
  molotov: {
    name: 'Molotov Cocktail',
    kind: 'Throwing',
    verb: 'THROW',
    weight: 1,
    value: 50,
    minST: 3,
    weapon: { min: 8, max: 20, range: 12, ap: 5, capacity: 0, ammo: [], skill: 'throwing', throwOnly: true, aoe: 2, energy: 'fire' },
    description: 'Dmg 8–20 fire (2-hex splash). Rng 12 / 5 AP. Crude wasteland incendiary bottle; shreds clustered Radscorpions.',
    art: 'art/items/molotov.webp'
  },
  fragGrenade: {
    name: 'Frag Grenade',
    kind: 'Throwing',
    verb: 'THROW',
    weight: 1,
    value: 150,
    minST: 3,
    weapon: { min: 20, max: 35, range: 15, ap: 4, capacity: 0, ammo: [], skill: 'throwing', throwOnly: true, aoe: 2, energy: 'explode' },
    description: 'Dmg 20–35 explosive (2-hex splash). Rng 15 / 4 AP. Pre-war fragmentation grenade with lethal shrapnel radius.',
    art: 'art/items/fragGrenade.webp'
  },
  // MASTER drug effects use two delays measured from ingestion. 'after'
  // is the cumulative modifier between change and duration. Repeated
  // doses have separate queues. Campaign food benefits are indicated.
  jet: {
    name: 'Jet',
    kind: 'Chem',
    verb: 'USE',
    weight: 0,
    value: 25,
    equippable: false,
    chem: { id: 'jet', pid:259, change:5, duration:1440, ap:2, st:1, pe:1, after:{ap:-2,st:-3,pe:-3},
      risk:50, onset:2880, withdraw:{ap:-1,st:-1,pe:-1}, limit:4 },
    description: 'New Reno inhaler. +2 AP, +1 ST and PE for 5 min. Then −2 AP, −3 ST and PE until 24 hours after use. High addiction risk.',
    art: 'art/items/jet.webp'
  },
  buffout: {
    name: 'Buffout',
    kind: 'Chem',
    verb: 'USE',
    weight: 0,
    value: 200,
    equippable: false,
    chem: { id: 'buffout', pid:87, change:360, duration:1080, st:2, ag:2, en:3, after:{st:-2,ag:-2,en:-1},
      risk:25, onset:2880, withdraw:{st:-2,en:-2,ag:-3}, limit:4 },
    description: 'Combat steroids. +2 ST and AG, +3 EN for 6 hours. Then −2 ST and AG, −1 EN through hour 18. Addiction risk 25%.',
    art: 'art/items/buffout.webp'
  },
  mentats: {
    name: 'Mentats',
    kind: 'Chem',
    verb: 'USE',
    weight: 0,
    value: 280,
    equippable: false,
    chem: { id: 'mentats', pid:53, change:1440, duration:5760, in:2, pe:2, ch:1, after:{in:-2,pe:-2,ch:-2},
      risk:15, onset:10080, withdraw:{in:-3,ag:-2}, limit:4 },
    description: 'Chalky tablets. +2 IN and PE, +1 CH for a day. Then −2 IN, PE and CH for three days. Addiction risk 15%.',
    art: 'art/items/mentats.webp'
  },
  antidote: {
    name: 'Radscorpion Antidote',
    kind: 'Medical',
    verb: 'USE',
    weight: 1,
    value: 50,
    equippable: false,
    antidoteChem: true,
    description: 'Distilled wasteland antivenom brewed from Radscorpion venom sacs. Reduces poison by 25 immediately and twice more over the next two minutes.',
    art: 'art/items/antidote.webp'
  },
  mine: {
    name: 'Improvised Trip-Mine',
    kind: 'Trap',
    verb: 'SET',
    weight: 2,
    value: 95,
    equippable: false,
    description: 'Pressure-wired scrap charge. Arm via Inventory or Skilldex (Traps) to plant a live 16–28 damage mine on your current hex that blasts & cripples any hostile who steps near it.',
    art: 'art/items/mine.webp'
  },
  dynamite: {
    name: 'Timed Dynamite',
    kind: 'Explosive',
    verb: 'ARM',
    weight: 5,
    value: 500,
    equippable: false,
    description: 'Bundled blasting sticks with a mechanical timer. Plant live into an unsuspecting target’s pocket via Skilldex (Steal — Shady Sands Shuffle) or drop armed on your hex for 30–50 blast damage.',
    art: 'art/items/dynamite.webp'
  },
  waterChipRelic: {
    name: 'Misrouted Vault 13 Water Chip',
    kind: 'Papers',
    verb: 'READ',
    weight: 1,
    value: 45,
    equippable: false,
    description: 'An unopened pre-war Vault-Tec Water Purification Control Chip pulled from Vault 8 Crate #409 — one of hundreds accidentally shipped to Vault 8 instead of Vault 13.',
    transcript: 'VAULT-TEC SHIPPING MANIFEST — CRATE #409 (OCT 2077)\nDESTINATION STAMP: VAULT 13 [CROSSED OUT -> REROUTED VAULT 08]\nCONTENTS: 420× WATER PURIFICATION CONTROL CHIPS (MODEL 13-W)\nNOTE (VAULT 8 LOGISTICS): Excess water chips stored permanently in Level 1/2 annex. Vault 13 reportedly received Vault 8’s secondary G.E.C.K. reserve in error.\n\nYou turn the cold gold-pinned circuit board in your hand. Generations of Vault 13 suffered and sent the Vault Dweller into the wasteland — while four hundred spares sat gathering dust inside Vault 8.',
    art: 'art/items/waterChipRelic.webp'
  },
  reddingWaybill: {
    name: 'Stamped Redding Caravan Waybill',
    kind: 'Papers',
    verb: 'READ',
    weight: 0,
    value: 20,
    equippable: false,
    description: 'A dust-caked Crimson/Redding freight waybill recovered off the Northern Perimeter Ridge trail — wanted on the Courtyard Bounty Board.',
    transcript: 'REDDING — VAULT CITY FREIGHT WAYBILL #884\nCARGO: Ore assay samples, NCR Mojave levy manifests, 4 crates dry ration tins.\nCOURIER NOTE (SCRAWLED IN PENCIL): “Saw lights and heard pre-war patriotic music looping up on Relay 04 bluff. Dropped the pouch and ran — somebody in black armor was watching the switchback.”',
    art: 'art/items/reddingWaybill.webp'
  },
  citizenshipHash: {
    name: 'Proconsul Citizenship Exam Hash',
    kind: 'Access',
    verb: 'READ',
    weight: 0,
    value: 0,
    equippable: false,
    description: 'An official Proconsul score slip verifying a flawless 100% pass on Vault City’s notoriously impossible Citizenship Test. Unlocks Vault 8 blast-door biometric clearance and gives rare political leverage at Central Council.',
    transcript: 'OFFICE OF THE PROCONSUL — CITIZENSHIP APTITUDE EXAM\nEXAMINEE: LOT #09 (VAULT 13 TAG — UNVERIFIED)\nSCORE: 100.0% — ZERO LOGICAL OR PERCEPTUAL DEFECTS\nNOTE (PROCONSUL MERCER): “First clean pass since 2241. Vault 8 Level 1 security recognition granted. Full Citizen status stayed pending Councilor Halvorsen’s Section 9 floor objection at Lot #09.”',
    art: 'art/items/citizenshipHash.webp'
  },

  // === Canonical Fallout 2 Item Catalog (Batch incoming_20261225 — RPU v2.4.34 reference stats) ===
  // Ammunition (15)
  ammo14mmAP: ammunition('14mm AP','art/items/14mm_AP.webp',30,1,150,0,-50,'14mm armor-piercing rounds for the 14mm pistol. Target DR −50%, Dmg ×0.5.',0.5),
  ammo2mmEC: ammunition('2mm EC','art/items/2mm_EC.webp',50,1,400,-30,-20,'2mm electromagnetic cartridges for Gauss firearms. Target AC −30, DR −20%, Dmg ×1.5.',1.5),
  ammo44FMJ: ammunition('.44 Magnum FMJ','art/items/44_Magnum_FMJ.webp',20,2,50,0,-20,'Full metal jacket .44 Magnum rounds. Target DR −20%.'),
  ammo44JHP: ammunition('.44 Magnum JHP','art/items/44_Magnum_JHP.webp',20,1,50,0,20,'Jacketed hollow-point .44 Magnum rounds. Target DR +20%, Dmg ×2.',2),
  ammo45: ammunition('.45 Caliber','art/items/45_Caliber.webp',10,1,75,0,0,'Heavy .45 ACP cartridges for the M3A1 Grease Gun and Tommy Gun.'),
  ammo47mm: ammunition('4.7mm Caseless','art/items/47mm_Caseless.webp',50,1,600,-5,-10,'4.7mm caseless ammunition for the H&K G11 and Vindicator minigun. Target AC −5, DR −10%, Dmg ×1.5.',1.5),
  ammo5mmAP: ammunition('5mm AP','art/items/5mm_AP.webp',50,1,120,0,-35,'Armor-piercing 5mm rounds for assault rifles and miniguns. Target DR −35%, Dmg ×0.5.',0.5),
  ammo5mmJHP: ammunition('5mm JHP','art/items/5mm_JHP.webp',50,1,100,0,35,'Jacketed hollow-point 5mm rounds. Target DR +35%, Dmg ×2.',2),
  ammo762: ammunition('7.62mm','art/items/762mm.webp',20,1,150,-5,-10,'Military 7.62mm cartridges for the FN FAL and M60. Target AC −5, DR −10%.'),
  ammo9mm: ammunition('9mm','art/items/9mm.webp',20,1,100,0,10,'Standard 9mm parabellum cartridges. Target DR +10%, Dmg ×0.5.',0.5),
  ammo9mmBall: ammunition('9mm ball','art/items/9mm_Ball.webp',20,2,100,0,0,'Antique 9mm ball ammunition.'),
  rocketExplosive: ammunition('Explosive Rocket','art/items/Explosive_Rocket.webp',1,3,200,0,-25,'High-explosive warhead for the Rockwell rocket launcher. Target DR −25%.'),
  rocketAP: ammunition('Rocket AP','art/items/Explosive_Rocket_AP.webp',1,3,400,-15,-50,'Armor-piercing shaped-charge rocket. Target AC −15, DR −50%.'),
  flamerFuel: ammunition('Flamethrower Fuel','art/items/Flamethrower_Fuel.webp',10,10,250,-20,25,'Pressurized incendiary cylinder for the Flambe 450 flamer. Target AC −20, DR +25%.',1),
  needlerCartridge: ammunition('HN Needler Cartridge','art/items/HN_Needler_Cartridge.webp',30,1,250,-10,0,'Hypodermic dart rounds for the Bringham needler pistol. Target AC −10.',1),

  // Weapons — Small Guns, Big Guns, Energy Weapons, Melee, Unarmed & Throwing (27)
  pistol14mm: weapon('14mm pistol','art/items/14mm_Pistol.webp',4,1100,4,12,22,24,6,['ammo14mmAP'],{perk:'Accurate'}),
  greaseGun: weapon('M3A1 "Grease Gun" SMG','art/items/Grease_Gun.webp',7,1750,4,10,20,20,30,['ammo45'],{ap:4,burst:8,burstRange:15,burstAp:5}),
  tommyGun: weapon('Tommy Gun','art/items/Tommy_Gun.webp',7,1200,6,3,20,32,50,['ammo45'],{twoHanded:true,burst:10,burstRange:16}),
  hkP90c: weapon('H&K P90c','art/items/HK_P90c.webp',8,2500,4,12,16,30,24,['ammo','ammoAP'],{ap:4,burst:12,burstRange:25,burstAp:5}),
  hkG11: weapon('H&K G11','art/items/HK_G11.webp',8,6500,5,10,20,35,50,['ammo47mm'],{twoHanded:true,burst:5,burstRange:30}),
  pancorJackhammer: weapon('Pancor Jackhammer','art/items/Pancor_Jackhammer.webp',12,5500,5,18,29,35,10,['shells12'],{twoHanded:true,burst:5,burstRange:25,perk:'Accurate'}),
  sniperRifle: weapon('Sniper rifle','art/items/Sniper_Rifle.webp',8,2200,5,14,34,50,6,['fmj223'],{twoHanded:true,ap:6,perk:'Long Range'}),
  needlerPistol: weapon('Needler pistol','art/items/Needler_Pistol.webp',4,2200,3,12,24,24,10,['needlerCartridge'],{perk:'Penetrate'}),
  gaussPistol: weapon('PPK12 Gauss pistol','art/items/PPK12_Gauss_Pistol.webp',5,5250,4,22,32,50,12,['ammo2mmEC'],{ap:4,perk:'Accurate'}),
  gaussRifle: weapon('M72 Gauss rifle','art/items/Gauss_Rifle.webp',9,8250,6,32,43,50,20,['ammo2mmEC'],{twoHanded:true,perk:'Accurate'}),
  bozar: weapon('Bozar','art/items/Bozar.webp',20,5250,6,25,35,35,30,['fmj223'],{skill:'bigGuns',twoHanded:true,ap:6,burstOnly:true,burst:15,burstRange:35}),
  lightSupportWeapon: weapon('Light support weapon','art/items/Light_Support_Weapon.webp',20,4750,6,20,30,40,30,['fmj223'],{skill:'bigGuns',twoHanded:true,ap:6,burstOnly:true,burst:10,burstRange:40}),
  m60: weapon('M60','art/items/M60.webp',23,3500,7,18,26,35,50,['ammo762'],{skill:'bigGuns',twoHanded:true,ap:6,burstOnly:true,burst:10,burstRange:35}),
  vindicatorMinigun: weapon('Vindicator minigun','art/items/Vindicator_Minigun.webp',28,15250,7,14,19,30,100,['ammo47mm'],{skill:'bigGuns',twoHanded:true,ap:6,burstOnly:true,burst:25,burstRange:30}),
  flamer: weapon('Flamer','art/items/Flamer.webp',18,2000,6,45,90,5,5,['flamerFuel'],{skill:'bigGuns',twoHanded:true,ap:6,aoe:2,cone:true,energy:'fire',note:'Projects a short cone of burning fuel that scorches targets in the flame arc.'}),
  rocketLauncher: weapon('Rocket launcher','art/items/Rocket_Launcher.webp',15,2300,6,35,100,40,1,['rocketExplosive','rocketAP'],{skill:'bigGuns',twoHanded:true,ap:6,aoe:3,energy:'explode',perk:'Long Range'}),
  laserRifleExt: weapon('Laser rifle (ext. cap.)','art/items/Laser_Rifle_Ext_Cap.webp',12,5000,6,25,50,45,24,['fusionCell'],{twoHanded:true,energy:'laser',perk:'Long Range'}),
  plasmaRifle: weapon('Plasma rifle','art/items/Plasma_Rifle.webp',12,4000,6,30,65,25,10,['fusionCell'],{twoHanded:true,energy:'plasma',perk:'Long Range'}),
  gatlingLaser: weapon('Gatling laser','art/items/Gatling_Laser.webp',24,7500,6,20,40,40,30,['fusionCell'],{twoHanded:true,ap:6,burstOnly:true,burst:10,burstRange:40,energy:'laser',perk:'Long Range'}),
  pulsePistol: weapon('YK32 pulse pistol','art/items/YK32_Pulse_Pistol.webp',5,12500,3,32,46,15,5,['smallCell'],{ap:4,energy:'electrical',perk:'Penetrate'}),
  pulseRifle: weapon('YK42B pulse rifle','art/items/YK42B_Pulse_Rifle.webp',9,17500,6,54,78,30,10,['fusionCell'],{twoHanded:true,energy:'electrical',perk:'Penetrate'}),
  sharpenedSpear: weapon('Sharpened spear','art/items/Sharpened_Spear.webp',4,100,4,4,12,2,0,[],{throwable:true,throwRange:8,throwAp:6,recoverable:true,spearFlight:true}),
  ripper: weapon('Ripper','art/items/Ripper.webp',2,900,4,15,32,1,0,['smallCell'],{chargeCapacity:30,chargeCost:1,throwable:false,perk:'Penetrate',note:'Motorized vibroblade. Holds 30 small energy cells and uses one per strike.'}),
  megaPowerFist: weapon('Mega power fist','art/items/Mega_Power_Fist.webp',7,2200,1,20,40,1,0,['smallCell'],{chargeCapacity:25,chargeCost:2,skill:'unarmed',ap:3,throwable:false,perk:'Penetrate',note:'BeatCo servo-gauntlet. Holds 25 small energy cells and uses two per punch, or the last cell if only one remains.'}),
  plasmaGrenade: weapon('Plasma grenade','art/items/Plasma_Grenade.webp',1,300,4,40,90,15,0,[],{throwOnly:true,ap:4,aoe:2,energy:'plasma'}),
  pulseGrenade: weapon('Pulse grenade','art/items/Pulse_Grenade.webp',1,250,4,100,150,15,0,[],{throwOnly:true,ap:4,aoe:2,energy:'emp',note:'An electromagnetic pulse disables electronics. Effective against robots and turrets. Power armor protects its wearer.'}),
  flare: weapon('Flare','art/items/Flare.webp',1,35,0,1,1,15,0,[],{throwOnly:true,ap:1,perk:'Accurate',note:'Chemical flare that illuminates dark areas when lit or thrown.'}),

  // Chems, Medical, Food & Drink (14 — including Beer matched to upgraded beer.webp)
  beer: {
    name: 'Beer',
    kind: 'Chem',
    verb: 'DRINK',
    weight: 0,
    value: 5,
    equippable: false,
    chem: { id: 'beer', pid:124, tag:'BEER', group:'alcohol', duration:30, pe:-1 },
    art: 'art/items/beer.webp',
    description: 'Home-brewed beer. −1 PE for 30 minutes. Banned past Vault City’s Inner Gate.'
  },
  gammaGulpBeer: {
    name: 'Gamma Gulp Beer',
    kind: 'Chem',
    verb: 'DRINK',
    weight: 0,
    value: 5,
    equippable: false,
    chem: { id: 'gammaGulpBeer', pid:310, tag:'GAMMA GULP', group:'alcohol', duration:30, pe:-1, localRads:5 },
    art: 'art/items/Gamma_Gulp_Beer.webp',
    description: 'Gecko beer. −1 PE for 30 minutes, +5 rads. Contraband in Vault City.'
  },
  roentgenRum: {
    name: 'Roentgen Rum',
    kind: 'Chem',
    verb: 'DRINK',
    weight: 0,
    value: 10,
    equippable: false,
    chem: { id: 'roentgenRum', pid:311, tag:'ROENTGEN RUM', group:'alcohol', duration:30, pe:-2, localRads:10 },
    art: 'art/items/Roentgen_Rum.webp',
    description: 'Gecko-distilled rum. −2 PE for 30 minutes, +10 rads.'
  },
  rotGut: {
    name: 'Rot Gut',
    kind: 'Chem',
    verb: 'DRINK',
    weight: 0,
    value: 5,
    equippable: false,
    chem: { id: 'rotGut', pid:469, tag:'ROT GUT', group:'alcohol', duration:30, pe:-2 },
    art: 'art/items/Rot_Gut.webp',
    description: 'Harsh moonshine. −2 PE for 30 minutes.'
  },
  psycho: {
    name: 'Psycho',
    kind: 'Chem',
    verb: 'USE',
    weight: 0,
    value: 400,
    equippable: false,
    chem: { id: 'psycho', pid:110, tag:'PSYCHO +50% DR!', change:240, duration:480, ag:3, in:-3, dr:50, after:{in:-2,dr:25},
      risk:20, onset:10080, withdraw:{in:-2}, limit:4 },
    art: 'art/items/Psycho.webp',
    description: 'Stimulant. +3 AG, −3 IN, +50 DR for 4 hours. Then −2 IN, +25 DR for 4 hours. Addiction risk 20%.'
  },
  radX: {
    name: 'Rad-X',
    kind: 'Medical',
    verb: 'USE',
    weight: 0,
    value: 300,
    equippable: false,
    chem: { id: 'radX', pid:109, tag:'RAD-X +50%', change:1440, duration:2880, radRes:50, after:{radRes:25} },
    art: 'art/items/Rad_X.webp',
    description: 'Radiation resistance +50 for a day, then +25 for another day.'
  },
  radAway: {
    name: 'RadAway',
    dose: {pid:48, risk:10, onset:14400, withdraw:{radRes:-20}},
    kind: 'Medical',
    verb: 'USE',
    weight: 0,
    value: 500,
    equippable: false,
    radCure: true,
    art: 'art/items/Rad_Away.webp',
    description: 'Intravenous chelation pack that flushes accumulated radiation from the body over time.'
  },
  jetAntidote: {
    name: 'Jet Antidote',
    kind: 'Medical',
    verb: 'USE',
    weight: 0,
    value: 25,
    equippable: false,
    jetCure: true,
    art: 'art/items/Jet_Antidote.webp',
    description: 'Dr. Troy’s endorphin-blocker cure formulated in Vault City to break Jet addiction permanently.'
  },
  healingPowder: {
    name: 'Healing Powder',
    kind: 'Medical',
    verb: 'USE',
    weight: 1,
    value: 20,
    equippable: false,
    healMin: 8, heal: 18,
    dose: {pid:273, duration:360, pe:-1},
    art: 'art/items/Healing_Powder.webp',
    description: 'Tribal poultice of broc flower and xander root. Restores 8–18 HP (avg. 13) with −1 PE for six hours.'
  },
  iguanaOnAStick: {
    name: 'Iguana-on-a-stick',
    kind: 'Food',
    verb: 'EAT',
    weight: 1,
    value: 20,
    equippable: false,
    heal: 5,
    art: 'art/items/Iguana_On_A_Stick.webp',
    description: 'Charred skewer of wasteland lizard meat. Restores 5 HP.'
  },
  mutatedFruit: {
    name: 'Fruit',
    kind: 'Food',
    verb: 'EAT',
    weight: 1,
    value: 10,
    equippable: false,
    healMin: 1, heal: 4,
    dose: {pid:71, change:120, duration:480, after:{}, delayedRads:1},
    art: 'art/items/Mutated_Fruit.webp',
    description: 'Mutated fruit. Restores 1–4 HP. Adds one rad after two hours and again after eight hours.'
  },
  meatJerky: {
    name: 'Meat Jerky',
    kind: 'Food',
    verb: 'EAT',
    weight: 1,
    value: 5,
    equippable: false,
    heal: 4,
    art: 'art/items/Meat_Jerky.webp',
    description: 'Tough strips of salted, sun-dried brahmin jerky. Keeps well on caravan trails. Restores 4 HP.'
  },
  boxOfNoodles: {
    name: 'Box Of Noodles',
    kind: 'Food',
    verb: 'EAT',
    weight: 1,
    value: 35,
    equippable: false,
    heal: 4,
    art: 'art/items/Box_Of_Noodles.webp',
    description: 'Pre-war boxed pasta. You have no idea what "Instant Spaghetti" means. Restores 4 HP.'
  },
  cheezyPoofs: {
    name: 'Cheezy Poofs',
    kind: 'Food',
    verb: 'EAT',
    weight: 1,
    value: 5,
    equippable: false,
    heal: 3,
    art: 'art/items/Cheezy_Poofs.webp',
    description: 'A box of cheese-flavored puffs. They are extremely good. Restores 3 HP.'
  },

  // Skill Books (2)
  bookElectronics: {
    name: "Dean's Electronics",
    kind: 'Book',
    verb: 'READ',
    skillBook: { skill: 'repair', label: 'Repair' },
    weight: 2,
    value: 130,
    equippable: false,
    art: 'art/items/Deans_Electronics.webp',
    description: 'A study manual on electronics and circuit maintenance. Permanently raises Repair at ratings up to 90%. Reading uses this copy and takes 11 minus Intelligence hours.'
  },
  bookOutdoorsman: {
    name: 'Scout Handbook',
    kind: 'Book',
    verb: 'READ',
    skillBook: { skill: 'outdoorsman', label: 'Outdoorsman' },
    weight: 3,
    value: 200,
    equippable: false,
    art: 'art/items/Scout_Handbook.webp',
    description: 'A practical manual on fieldcraft, wilderness navigation, and tracking. Permanently raises Outdoorsman at ratings up to 90%. Reading uses this copy and takes 11 minus Intelligence hours.'
  },

  // Tools, Medical Kits, Keys & Misc Gear (19)
  firstAidKit: {
    name: 'First Aid Kit',
    kind: 'Medical',
    verb: 'USE',
    weight: 2,
    value: 200,
    equippable: false,
    targetUse: true, treatment: 'firstAid', skillBonus: 20,
    art: 'art/items/First_Aid_Kit.webp',
    description: 'A small kit containing bandages, wraps, and antiseptic spray (+20% First Aid in Fallout 2).'
  },
  fieldMedicKit: {
    name: 'Field Medic First Aid Kit',
    kind: 'Medical',
    verb: 'USE',
    weight: 2,
    value: 400,
    equippable: false,
    targetUse: true, treatment: 'firstAid', skillBonus: 40,
    art: 'art/items/Field_Medic_First_Aid_Kit.webp',
    description: 'Upgraded military triage kit stocked with field dressings and trauma packs (+40% First Aid in Fallout 2).'
  },
  doctorsBag: {
    name: "Doctor's Bag",
    kind: 'Medical',
    verb: 'USE',
    weight: 5,
    value: 300,
    equippable: false,
    targetUse: true, treatment: 'doctor', skillBonus: 20,
    art: 'art/items/Doctors_Bag.webp',
    description: 'Brown leather satchel holding surgical instruments and splints for treating crippled limbs (+20% Doctor in Fallout 2).'
  },
  lockpicks: {
    name: 'Lockpicks',
    kind: 'Tool',
    verb: 'USE',
    weight: 1,
    value: 150,
    equippable: true,
    targetUse: true,
    lockBonus: 20,
    art: 'art/items/Lockpicks.webp',
    description: 'A standard set of mechanical tension wrenches and picks (+20% Lockpick on regular locks).'
  },
  expandedLockpicks: {
    name: 'Expanded Lockpick Set',
    kind: 'Tool',
    verb: 'USE',
    weight: 1,
    value: 400,
    equippable: true,
    targetUse: true,
    lockBonus: 40,
    art: 'art/items/Expanded_Lockpick_Set.webp',
    description: 'Precision locksmith kit with hardened rakes and picks (+40% Lockpick on regular locks).'
  },
  tool: {
    name: 'Tool',
    kind: 'Tool',
    verb: 'USE',
    weight: 1,
    value: 200,
    equippable: true,
    targetUse: true,
    repairBonus: 20,
    art: 'art/items/Tool.webp',
    description: 'A utility roll containing pliers, wrenches, and screwdrivers (+20% Repair).'
  },
  superToolKit: {
    name: 'Super Tool Kit',
    kind: 'Tool',
    verb: 'USE',
    weight: 10,
    value: 1000,
    equippable: true,
    targetUse: true,
    repairBonus: 40,
    art: 'art/items/Super_Tool_Kit.webp',
    description: 'An impressive "Snap-Off" master mechanic chest (+40% Repair).'
  },
  geigerCounter: {
    name: 'Geiger Counter',
    kind: 'Electronics',
    verb: 'USE',
    weight: 4,
    value: 650,
    equippable: true,
    deviceCharges: 200,
    art: 'art/items/Geiger_Counter.webp',
    description: 'A Wattz Electronics Model C-Radz Geiger counter for detecting ambient radiation.'
  },
  shovel: {
    name: 'Shovel',
    kind: 'Tool',
    verb: 'USE',
    weight: 10,
    value: 15,
    equippable: true,
    targetUse: true,
    art: 'art/items/Shovel.webp',
    description: 'A heavy iron spade for digging ditches, trenches, or wasteland graves.'
  },
  rope: {
    name: 'Rope',
    kind: 'Tool',
    verb: 'USE',
    weight: 10,
    value: 25,
    equippable: true,
    targetUse: true,
    art: 'art/items/Rope.webp',
    description: 'A strong, thick line about 45 feet in length for descending shafts and ruins.'
  },
  motionSensor: {
    name: 'Motion Sensor',
    kind: 'Electronics',
    verb: 'USE',
    weight: 7,
    value: 800,
    equippable: true,
    deviceCharges: 150,
    motionSensor: true,
    art: 'art/items/Geiger_Counter.webp',
    description: 'Wattz ultrasonic motion detector. Carry it for +20 Outdoorsman when spotting encounters. Hold it to scan for live contacts on the automap. Each sweep uses one charge.'
  },
  electronicLockpick: {
    name: 'Electronic Lockpick',
    kind: 'Tool',
    verb: 'USE',
    weight: 2,
    value: 375,
    equippable: true,
    targetUse: true,
    lockBonus: 20,
    elecLockBonus: 35,
    art: 'art/items/Expanded_Lockpick_Set.webp',
    description: 'Wattz Electronics Micromanipulator FingerLock bypass rig (+35% Lockpick on electronic security locks, +20% on standard locks).'
  },
  electronicLockpickMk2: {
    name: 'Electronic Lockpick MKII',
    kind: 'Tool',
    verb: 'USE',
    weight: 2,
    value: 750,
    equippable: true,
    targetUse: true,
    lockBonus: 25,
    elecLockBonus: 55,
    art: 'art/items/Expanded_Lockpick_Set.webp',
    description: 'Upgraded military-grade electronic bypass suite (+55% Lockpick on electronic security locks, +25% on standard locks).'
  },
  crowbar: Object.assign(
    weapon('Crowbar', 'art/items/Tool.webp', 5, 65, 5, 3, 10, 1, 0, [], {
      verb: 'SWING', throwable: false, crowbar: true,
      note: 'Heavy iron pry-bar (+2 effective ST for bashing or prying locked wooden doors & lockers).'
    }),
    { targetUse: true, crowbarBonus: 2 }
  ),
  plasticExplosives: {
    name: 'Plastic Explosives',
    kind: 'Explosive',
    verb: 'ARM',
    weight: 2,
    value: 650,
    equippable: true,
    targetUse: true,
    explosive: true,
    art: 'art/items/mine.webp',
    description: 'Cordex military-grade C4 explosive block with digital timer (40–80 blast damage). Can breach ordinary locks or be planted in a pocket after arming.'
  },
  lighter: {
    name: 'Lighter',
    kind: 'Misc',
    verb: 'INSPECT',
    weight: 0,
    value: 100,
    equippable: false,
    art: 'art/items/Lighter.webp',
    description: 'A classic silver-colored flip-top Zippo lighter that still sparks.'
  },
  mirroredShades: {
    name: 'Mirrored Shades',
    kind: 'Misc',
    verb: 'INSPECT',
    weight: 1,
    value: 20,
    equippable: true,
    art: 'art/items/Mirrored_Shades.webp',
    description: 'Cool mirrored sunglasses. Hold in either hand for +1 Charisma.'
  },
  rubberBoots: {
    name: 'Rubber Boots',
    kind: 'Misc',
    verb: 'INSPECT',
    weight: 2,
    value: 0,
    equippable: false,
    art: 'art/items/Rubber_Boots.webp',
    description: 'An old pair of sturdy rubber work boots suited for wading through radioactive or toxic goo.'
  },
  deckOfCards: {
    name: 'Deck of Cards',
    kind: 'Misc',
    verb: 'INSPECT',
    weight: 1,
    value: 2,
    equippable: false,
    art: 'art/items/Deck_Of_Cards.webp',
    description: 'A standard deck of pre-war playing cards.'
  },
  dice: {
    name: 'Dice',
    kind: 'Misc',
    verb: 'INSPECT',
    weight: 0,
    value: 5,
    equippable: false,
    art: 'art/items/Dice.webp',
    description: 'A standard pair of gambling dice.'
  },
  redCondom: {
    name: 'Condom (Red Package)',
    kind: 'Misc',
    verb: 'INSPECT',
    weight: 0,
    value: 2,
    equippable: false,
    art: 'art/items/Red_Condom.webp',
    description: 'A Jimmy Hats brand prophylactic in a red foil wrapper.'
  },
  bluePassKey: {
    name: 'Blue Pass Key',
    kind: 'Access',
    verb: 'USE',
    weight: 1,
    value: 10,
    equippable: true,
    targetUse: true,
    art: 'art/items/Blue_Pass_Key.webp',
    description: 'An electronic security key, color-coded blue.'
  },
  redPassKey: {
    name: 'Red Pass Key',
    kind: 'Access',
    verb: 'USE',
    weight: 1,
    value: 10,
    equippable: true,
    targetUse: true,
    art: 'art/items/Red_Pass_Key.webp',
    description: 'An electronic security key, color-coded red.'
  },
  yellowPassKey: {
    name: 'Yellow Pass Key',
    kind: 'Access',
    verb: 'USE',
    weight: 0,
    value: 40,
    equippable: true,
    targetUse: true,
    art: 'art/items/Yellow_Pass_Key.webp',
    description: 'An electronic security key, color-coded yellow.'
  }
});

// Gameplay classes from the supplied prototype fields. The held model
// remains a separate, reviewed choice. Throwing spear uses the spear class.
for (const [id, [animationCode, failureClass]] of Object.entries({
  spear:[4,1], throwingSpear:[4,1], sharpenedSpear:[4,1], crowbar:[2,1], ripper:[1,1],
  smg10:[6,2], huntingRifle:[7,2], pistol14mm:[6,2], pistol223:[6,2], sniperRifle:[7,2],
  flamer:[8,6], rocketLauncher:[10,5], plasmaRifle:[8,3], plasmaPistol:[5,3],
  fragGrenade:[0,4], plasmaGrenade:[0,4], pulseGrenade:[0,4], molotov:[0,4], flare:[0,0],
  gatlingLaser:[9,3], laserRifle:[8,3], combatShotgun:[7,2], tommyGun:[7,2], hkP90c:[6,2],
  bozar:[8,2], hkG11:[6,2], pancorJackhammer:[7,2], lightSupportWeapon:[8,2], m60:[8,2],
  needlerPistol:[5,2], gaussRifle:[7,2], gaussPistol:[5,2], vindicatorMinigun:[9,2],
  pulsePistol:[5,3], pulseRifle:[8,3], laserRifleExt:[8,3], megaPowerFist:[0,0], greaseGun:[6,2]
})) Object.assign(window.SERVANTS_ITEMS[id].weapon, {animationCode, failureClass});
