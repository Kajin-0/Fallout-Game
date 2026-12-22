'use strict';
// === Servants of the Gate — Act I Items & Papers Data Module ===
// Add new weapons, armor, documents, and quest items here without touching engine code.

window.SERVANTS_ITEMS = {
  bondReceipt: {
    name: 'Bond Plate & File (UNVERIFIED)',
    kind: 'Papers',
    verb: 'READ',
    weight: 0,
    value: 0,
    equippable: false,
    art: 'art/items/bondReceipt.webp',
    description: 'Vault City Emergency Labor Statute, Section 9. Subject: Vault 13-born. Manner of Acquisition: UNVERIFIED. Lot #09. Yard detail until re-auction. Read the signed shift order.',
    transcript: 'VAULT CITY ACQUISITION FILE — LOT #09\nSubject: Vault 13-born. No Vault 8 citizenship. No NCR registry.\nFormer Patron: Citizen Arden (deceased — estate liquidated).\nSHIFT ORDER / Clerk Halvorsen • Lot #09\nCarry laundry tallies between the Stacks, Processing yard and Courtyard barracks. Report back to the gate for count. Missing tags go to Corrections. Allocation holds unassigned lots behind the grille pending sale.\nNo authority for the Annex, service shafts or Inner City.\nManner of Acquisition: UNVERIFIED.\nNote: Garment classified as Vault-Precedence Salvage; alteration prohibited.'
  },
  connarKey: {
    name: "Connar's Locker Key",
    kind: 'Access',
    verb: 'USE',
    weight: 0,
    value: 10,
    equippable: false,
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
    description: 'Leather-bound notebook from Connar’s 2268 rebellion: guard shift change at 20:00, Stacks tunnel chalk marks, and three cells — Marta Voss, Old Pell, and Kess.',
    transcript: 'CONNAR’S LEDGER (2268 — SCORCHED PAGES)\n• Two white ticks on the binding match the yard grate.\n• Shift Note: Field Post clerks knock off at 20:00. Night guard runs thin.\n• Tunnel Code: Two chalk ticks on the pipe — Rico watches the Stacks cellar trapdoor. Old Pell knows the Gecko bypass valve. Watch out for scavengers squatting near the north cache.\n• Last Entry: We broke before the Guard ever hit us. Marta wants signatures, Pell wants tunnels, Kess wants fire. Pick one — try to serve all three and you burn alone.'
  },
  raidLedger: {
    name: 'Acquisition Raid Ledger',
    kind: 'Papers',
    verb: 'READ',
    weight: 1,
    value: 0,
    equippable: false,
    art: 'art/items/raidLedger.webp',
    description: 'Stolen Vault City Acquisition schedules proving patrols raid outside villages and stamp captives “voluntary.”',
    transcript: 'ACQUISITION OFFICE — OFF-BOOK INTAKE LOG\n• Modoc Outskirts Sweep: 3 laborers seized before dawn (incl. Jora — stamped VOLUNTARY, held Corrections Cell B).\n• Klamath Trail Patrol: 2 drifters detained, collar-tagged Section 9.\n• Directive (C. Corvus): Maintain labor headcount prior to NCR Annexation Census.'
  },
  annexCard: {
    name: 'Annex Clearance Card',
    kind: 'Access',
    verb: 'USE',
    weight: 0,
    value: 60,
    equippable: false,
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
  doctorUses: 2,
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
    rep: { vaultCity: 0, stacks: 0, ncr: 0, followers: 0, bos: 0 },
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

// Fallout 2 item prototypes, cross-checked against the Fallout 2 Guide object database.
// Inventory and reloads count individual rounds. Mass and price are specified per box.
function ammunition(name, art, box, weight, price, acMod, drMod, description) {
  return {name, art, kind:'Ammo', equippable:false, box, weight, value:price/box,
    modifiers:{short:name, acMod, drMod, dmgMult:1, dtDelta:0}, description};
}
function weapon(name, art, weight, value, minST, min, max, range, capacity, ammo, options={}) {
  const energy = !!options.energy;
  const kind = !capacity ? 'Melee Weapons' : energy ? 'Energy Weapons' : 'Small Guns';
  const skill = !capacity ? 'meleeWeapons' : energy ? 'energyWeapons' : 'smallGuns';
  const spec = {min, max, range, capacity, ammo, skill, ...options};
  const action = options.burst ? ' Burst '+options.burst+' / '+options.burstRange+' hex / 6 AP.' :
    !capacity ? ' Throw 8 hex / 6 AP.' : '';
  return {name, art, weight, value, minST, kind, weapon:spec, verb:capacity?'SHOOT':'THRUST',
    description:'Dmg '+min+'–'+max+' '+(options.energy||'normal')+'. Rng '+range+' / '+(capacity?5:4)+' AP.'+action+
      (options.perk?' '+options.perk+'.':'')};
}
Object.assign(window.SERVANTS_ITEMS, {
  spear: weapon('Spear','art/items/Spear.webp',4,80,4,3,10,2,0,[]),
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
    description: 'Heavy brass Acquisition Office embosser lifted from the Outer Courtyard Field Post. Stamps official Vault City pass and manumission seals.',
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
    name: "Citizen Arden's Estate Charter",
    kind: 'Papers',
    verb: 'READ',
    weight: 0,
    value: 0,
    equippable: false,
    description: 'Your late patron’s sealed legal brief invoking Charter Art. IV to void Lot #09.',
    transcript: 'ESTATE OF CITIZEN ARDEN — ARTICLE IV BRIEF\n“Vault City Charter Article IV bars re-auctioning any Vault-born subject whose Acquisition Intake lacks a notarized Vault 8 witness. Should my estate be liquidated prior to appeal, Lot #09 is legally entitled to immediate Constitutional Manumission.”',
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
    equippable: false,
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
    equippable: false,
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
    kind: 'Chem',
    verb: 'DRINK',
    weight: 1,
    value: 25,
    equippable: false,
    description: 'Smooth amber wasteland whiskey poured at The Spittoon. Restores 8 HP and takes the edge off Vault City’s sterile corridors.',
    art: 'art/items/whiskey.webp'
  },
  bookScience: {
    name: 'Big Book of Science',
    kind: 'Book',
    verb: 'READ',
    skillBook: { skill: 'science', label: 'Science', bonus: 8 },
    weight: 2,
    value: 110,
    equippable: false,
    description: 'Dog-eared pre-war engineering compendium issued to Brotherhood scribes. Permanently raises Science by +8% when read.',
    art: 'art/items/bookScience.webp'
  },
  bookGuns: {
    name: 'Guns and Bullets',
    kind: 'Book',
    verb: 'READ',
    skillBook: { skill: 'smallGuns', label: 'Small Guns', bonus: 8 },
    weight: 1,
    value: 110,
    equippable: false,
    description: 'Pre-war marksmanship & ballistics manual tucked inside Connar’s 2268 footlocker. Permanently raises Small Guns by +8% when read.',
    art: 'art/items/bookGuns.webp'
  },
  bookFirstAid: {
    name: 'First Aid Book',
    kind: 'Book',
    verb: 'READ',
    skillBook: { skill: 'firstAid', label: 'First Aid', bonus: 8 },
    weight: 1,
    value: 95,
    equippable: false,
    description: 'Clean Vault-Tec field triage handbook stamped with Citizen Arden’s probate clerk initials. Permanently raises First Aid by +8% when read.',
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
    transcript: 'AUDIO TRANSCRIPT — CONNAR (NORTH OVERFLOW CISTERN, 2268)\n“Water’s up to the grates and Security welded the intake hatch behind us. Listen — whoever finds my locker: Vault City didn’t guess our tunnel timetable. Someone inside the Stacks traded our shift schedule for a Courtyard pass.\nMarta, Pell, Kess — stop blaming each other for 2268. The informant wasn’t one of you three. Finish what we started before the NCR buys the whole town out from under your feet.”',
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
    transcript: 'ENCLAVE RELAY 04 — AUTOMATED DISPERSAL LOG (2242–2274)\n• 2242.10: Oil Rig carrier lost. Navarro garrison dispersing north & east.\n• 2269.04: Squad Echo splintered — 4 APA units hired out as unmarked mercenaries along New Reno / Den roads.\n• 2273.11: Coded high-band ping received from Capital Wasteland (“Raven Rock”). Corporal Hale ordered to maintain Relay 04 beacon until recall. Recall never arrived.',
    art: 'art/items/enclaveHolodisk.webp'
  },
  probateBadge: {
    name: 'Bloodstained Council Door Key',
    kind: 'Papers',
    verb: 'READ',
    weight: 0,
    value: 0,
    equippable: false,
    description: 'A numbered Vault City Inner Park gate badge found clutched beneath the dead probate clerk Milo’s collar.',
    transcript: 'PROBATE EVIDENCE TAG — MILO (CITIZEN ARDEN’S CLERK)\n• Brass keycard stamped: COUNCIL AIDE PASS #04 — ACCESS 02:15.\n• A rusted Stacks utility knife was left beside the body, yet the fatal wound is clean and barely bled — check Vault 8 Medical (Dr. Troy), the Maintenance Center logs, and Courtyard gossip at The Spittoon.',
    art: 'art/items/probateBadge.webp'
  },
  molotov: {
    name: 'Molotov Cocktail',
    kind: 'Throwing',
    verb: 'THROW',
    weight: 1,
    value: 45,
    minST: 3,
    weapon: { min: 8, max: 16, range: 10, capacity: 0, ammo: [], skill: 'throwing', throwOnly: true, aoe: 2, energy: 'fire' },
    description: 'Dmg 8–16 fire (2-hex splash). Rng 10 / 5 AP. Crude wasteland incendiary bottle; shreds clustered Radscorpions.',
    art: 'art/items/molotov.webp'
  },
  fragGrenade: {
    name: 'Frag Grenade',
    kind: 'Throwing',
    verb: 'THROW',
    weight: 1,
    value: 140,
    minST: 3,
    weapon: { min: 18, max: 32, range: 12, capacity: 0, ammo: [], skill: 'throwing', throwOnly: true, aoe: 2, energy: 'explode' },
    description: 'Dmg 18–32 explosive (2-hex splash). Rng 12 / 5 AP. Pre-war fragmentation grenade with lethal shrapnel radius.',
    art: 'art/items/fragGrenade.webp'
  },
  jet: {
    name: 'Jet',
    kind: 'Chem',
    verb: 'USE',
    weight: 0,
    value: 55,
    equippable: false,
    chem: { id: 'jet', label: 'Jet', duration: 180, ap: 2, st: 1, crit: 10, addictChance: 0.35, withdraw: { ap: -1, st: -1 } },
    description: 'New Reno meta-amphetamine inhaler. +2 Max AP, +1 ST, +10% Crit for 3 hours. Strictly contraband in Vault City; high addiction risk.',
    art: 'art/items/jet.webp'
  },
  buffout: {
    name: 'Buffout',
    kind: 'Chem',
    verb: 'USE',
    weight: 0,
    value: 80,
    equippable: false,
    chem: { id: 'buffout', label: 'Buffout', duration: 360, st: 2, en: 2, tempHP: 15, addictChance: 0.20, withdraw: { st: -1, en: -1 } },
    description: 'Pre-war combat steroids. +2 ST, +2 EN, +15 HP for 6 hours. Moderate addiction risk.',
    art: 'art/items/buffout.webp'
  },
  mentats: {
    name: 'Mentats',
    kind: 'Chem',
    verb: 'USE',
    weight: 0,
    value: 75,
    equippable: false,
    chem: { id: 'mentats', label: 'Mentats', duration: 360, in: 2, pe: 2, ch: 1, addictChance: 0.15, withdraw: { in: -1, pe: -1 } },
    description: 'Chalky pre-war cognitive enhancers. +2 IN, +2 PE, +1 CH for 6 hours — ideal for tough Vault City deductions, hacking, and Speech checks.',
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
    description: 'Distilled wasteland antivenom brewed from Radscorpion venom sacs. Instantly purges active poison and restores 5 HP.',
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
    weight: 2,
    value: 160,
    equippable: false,
    description: 'Bundled blasting sticks with a mechanical timer. Plant live into an unsuspecting target’s pocket via Skilldex (Steal — Shady Sands Shuffle) or drop armed on your hex for 35–55 blast damage.',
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
    transcript: 'OFFICE OF THE PROCONSUL — CITIZENSHIP APTITUDE EXAM\nEXAMINEE: LOT #09 (VAULT 13-BORN)\nSCORE: 100.0% — ZERO LOGICAL OR PERCEPTUAL DEFECTS\nNOTE (PROCONSUL MERCER): “First clean pass since 2241. Vault 8 Level 1 security recognition granted. Full Citizen status stayed pending Councilor Corvus’s Section 9 floor objection at Lot #09.”',
    art: 'art/items/citizenshipHash.webp'
  }
});
