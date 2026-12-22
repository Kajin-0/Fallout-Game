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
    iconSvg: `<svg viewBox="0 0 64 64" aria-hidden="true">
      <rect x="13" y="8" width="38" height="48" rx="2" fill="#d9cca8" stroke="#241b0e" stroke-width="3"/>
      <path d="M20 18h24M20 25h18M20 32h22M20 39h14" stroke="#45361e" stroke-width="2.4" stroke-linecap="round"/>
      <rect x="19" y="42" width="26" height="9" rx="1" fill="none" stroke="#9b2218" stroke-width="2.2" transform="rotate(-7 32 46)"/>
      <path d="M23 46.5h18" stroke="#9b2218" stroke-width="2.2" transform="rotate(-7 32 46)"/>
    </svg>`,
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
    iconSvg: `<svg viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="22" cy="32" r="10" fill="#c89e46" stroke="#241907" stroke-width="3"/>
      <circle cx="22" cy="32" r="3.5" fill="#241907"/>
      <path d="M32 32h22v7h-5v-4h-5v6h-5v-6h-7" fill="#c89e46" stroke="#241907" stroke-width="2.8" stroke-linejoin="round"/>
    </svg>`,
    description: 'A worn brass locker key pressed into your palm by a dying servant. Opens Connar’s locker in the Stacks alcove.'
  },
  connarLedger: {
    name: "Connar's Ledger",
    kind: 'Papers',
    verb: 'READ',
    weight: 1,
    value: 0,
    equippable: false,
    iconSvg: `<svg viewBox="0 0 64 64" aria-hidden="true">
      <rect x="13" y="9" width="38" height="46" rx="3" fill="#6b3e22" stroke="#1d1108" stroke-width="3"/>
      <rect x="18" y="9" width="4" height="46" fill="#462511"/>
      <rect x="26" y="18" width="18" height="10" rx="1" fill="#d9cca8" stroke="#2b190b" stroke-width="1.8"/>
      <path d="M29 22h12M29 25h9" stroke="#3a2815" stroke-width="1.8"/>
    </svg>`,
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
    iconSvg: `<svg viewBox="0 0 64 64" aria-hidden="true">
      <rect x="12" y="10" width="40" height="44" rx="2" fill="#bfc8b4" stroke="#1d2217" stroke-width="3"/>
      <path d="M18 20h28M18 27h24M18 34h28M18 41h20" stroke="#2c3525" stroke-width="2.3" stroke-linecap="round"/>
      <circle cx="42" cy="40" r="8" fill="#8f1e15" fill-opacity=".85" stroke="#2c0906" stroke-width="2"/>
    </svg>`,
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
    iconSvg: `<svg viewBox="0 0 64 64" aria-hidden="true">
      <rect x="12" y="16" width="40" height="32" rx="3" fill="#2e5234" stroke="#0d1a0f" stroke-width="3"/>
      <rect x="12" y="23" width="40" height="6" fill="#d8b658"/>
      <path d="M18 38h16M39 38h7" stroke="#9dff70" stroke-width="2.6" stroke-linecap="round"/>
    </svg>`,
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
    iconSvg: '<svg viewBox="0 0 64 64"><circle cx="32" cy="30" r="18" fill="#c79e4a" stroke="#3a280a" stroke-width="3"/><circle cx="32" cy="30" r="12" fill="none" stroke="#5b3f10" stroke-width="2" stroke-dasharray="3 2"/><text x="32" y="34" text-anchor="middle" font-size="11" font-weight="bold" fill="#2d1d06">VC</text><rect x="26" y="46" width="12" height="10" rx="2" fill="#5b4322" stroke="#241808" stroke-width="2"/></svg>'
  },
  tunnelMap: {
    name: "Connar's Tunnel Chalk Map",
    kind: 'Papers',
    weight: 0,
    value: 45,
    equippable: false,
    description: 'Folded canvas blueprint sketched in white tunnel chalk. Traces the Vault 8 service risers from the Stacks cellar to the Gecko power conduit and North Wall culvert.',
    iconSvg: '<svg viewBox="0 0 64 64"><rect x="10" y="12" width="44" height="40" rx="2" fill="#4e5952" stroke="#18201b" stroke-width="2.5"/><path d="M16 26h28M30 26v18M44 26l4 6" stroke="#d9e8cf" stroke-width="2.5" fill="none" stroke-linecap="round"/><circle cx="44" cy="26" r="3" fill="#e6c44c"/><circle cx="30" cy="44" r="3" fill="#e6c44c"/></svg>'
  },
  downtownPass: {
    name: 'Vault City Inner Day Pass',
    kind: 'Papers',
    weight: 0,
    value: 80,
    equippable: false,
    description: 'Stiff ivory Vault City pass stamped with a blue Day-Pass seal. Authorizes escorted entry past the Inner Gate into Downtown and the Central Council Plaza.',
    iconSvg: '<svg viewBox="0 0 64 64"><rect x="11" y="10" width="42" height="44" rx="3" fill="#e6dfd0" stroke="#302a22" stroke-width="2.5"/><rect x="11" y="10" width="42" height="11" rx="2" fill="#2c5a8a"/><text x="32" y="19" text-anchor="middle" font-size="7.5" font-weight="bold" fill="#f4e7a1">VC DAY PASS</text><path d="M18 30h28M18 37h20" stroke="#454038" stroke-width="2.2"/><circle cx="43" cy="43" r="6" fill="none" stroke="#2c5a8a" stroke-width="2.2"/></svg>'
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
    iconSvg: '<svg viewBox="0 0 64 64"><rect x="12" y="8" width="40" height="48" rx="2" fill="#ded3b5" stroke="#2a2010" stroke-width="3"/><path d="M19 18h26M19 25h22M19 32h26M19 39h16" stroke="#3d3019" stroke-width="2.2" stroke-linecap="round"/><circle cx="42" cy="43" r="7" fill="#9c2920" stroke="#2a0a07" stroke-width="2"/><path d="M39 49l-2 7 5-3 5 3-2-7" fill="#b3342a" stroke="#2a0a07" stroke-width="1.5"/></svg>'
  },
  autoDocMeds: {
    name: 'Diverted Auto-Doc Medpack',
    kind: 'Medical',
    verb: 'INSPECT',
    weight: 3,
    value: 160,
    equippable: false,
    description: 'A sealed Vault City clinical cooler stamped VAULT 8 — INTERNAL USE ONLY, packed with antibiotics and antivenom vials skimmed by Dr. Hollis.',
    iconSvg: '<svg viewBox="0 0 64 64"><rect x="10" y="16" width="44" height="34" rx="4" fill="#d8dfd5" stroke="#1c2720" stroke-width="3"/><path d="M24 16v-4a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v4" fill="none" stroke="#1c2720" stroke-width="3"/><rect x="28" y="23" width="8" height="20" rx="1" fill="#b3241c"/><rect x="22" y="29" width="20" height="8" rx="1" fill="#b3241c"/></svg>'
  },
  cellKey: {
    name: 'Corrections Emitter Keycard',
    kind: 'Access',
    verb: 'USE',
    weight: 0,
    value: 45,
    equippable: false,
    description: 'Officer Barkus’s yellow-striped Vault City detention keycard. Drops the Corrections Center cell force-fields cleanly without triggering an alarm.',
    iconSvg: '<svg viewBox="0 0 64 64"><rect x="12" y="16" width="40" height="32" rx="3" fill="#474128" stroke="#16140c" stroke-width="3"/><rect x="12" y="23" width="40" height="7" fill="#e6c440"/><path d="M18 39h14M38 39h8" stroke="#ffe57f" stroke-width="2.6" stroke-linecap="round"/></svg>'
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
    iconSvg: '<svg viewBox="0 0 64 64"><rect x="14" y="14" width="36" height="36" rx="4" fill="#2d3136" stroke="#0c0e10" stroke-width="3"/><rect x="20" y="20" width="24" height="14" rx="2" fill="#181c20" stroke="#5a636d" stroke-width="2"/><circle cx="27" cy="27" r="3" fill="#e89a2c"/><path d="M34 25h7M34 29h5M20 42h24" stroke="#7d8a96" stroke-width="2.4" stroke-linecap="round"/><path d="M40 14l6-6" stroke="#9aa4ad" stroke-width="2.5" stroke-linecap="round"/></svg>'
  },
  vault8Pass: {
    name: 'Vault 8 Medical Escort Badge',
    kind: 'Access',
    verb: 'USE',
    weight: 0,
    value: 90,
    equippable: false,
    description: 'A blue-and-gold Vault 8 biometric badge granting escorted entry past the Vault 8 Gate Guard into Level 1 Medical & Central Computer.',
    iconSvg: '<svg viewBox="0 0 64 64"><rect x="12" y="14" width="40" height="36" rx="4" fill="#1f4270" stroke="#0c1a2e" stroke-width="3"/><circle cx="32" cy="30" r="10" fill="none" stroke="#e5c158" stroke-width="3"/><text x="32" y="34" text-anchor="middle" font-size="11" font-weight="bold" fill="#e5c158">8</text><path d="M20 44h24" stroke="#9ac4f8" stroke-width="2.2" stroke-linecap="round"/></svg>'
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
    iconSvg: '<svg viewBox="0 0 64 64"><rect x="11" y="10" width="42" height="44" rx="3" fill="#dfd5be" stroke="#302a22" stroke-width="2.5"/><rect x="11" y="10" width="42" height="11" rx="2" fill="#4f6c8a"/><path d="M18 30h28M18 37h20" stroke="#454038" stroke-width="2.2"/><circle cx="42" cy="42" r="7" fill="#4f6c8a" fill-opacity=".45" stroke="#2c445c" stroke-width="2" stroke-dasharray="3 2"/></svg>'
  },
  opticKit: {
    name: 'Pre-War Rifle Optics & Bore Kit',
    kind: 'Tool',
    verb: 'INSPECT',
    weight: 2,
    value: 180,
    equippable: false,
    description: 'Precision brass scope lenses, machined bore choke, and hardened recoil springs. Valerie at Vault City’s Maintenance Center can use these to permanently upgrade firearms.',
    iconSvg: '<svg viewBox="0 0 64 64"><rect x="10" y="24" width="44" height="16" rx="4" fill="#3a423e" stroke="#111614" stroke-width="3"/><circle cx="20" cy="32" r="6" fill="#5da68a" stroke="#111614" stroke-width="2.2"/><circle cx="44" cy="32" r="6" fill="#5da68a" stroke="#111614" stroke-width="2.2"/><path d="M26 32h12" stroke="#c8b068" stroke-width="3"/></svg>'
  },
  whiskey: {
    name: "Cassidy's Brahmin Whiskey",
    kind: 'Chem',
    verb: 'DRINK',
    weight: 1,
    value: 25,
    equippable: false,
    description: 'Smooth amber wasteland whiskey poured at The Spittoon. Restores 8 HP and takes the edge off Vault City’s sterile corridors.',
    iconSvg: '<svg viewBox="0 0 64 64"><rect x="20" y="24" width="24" height="30" rx="4" fill="#9e5a1d" stroke="#241406" stroke-width="3"/><rect x="26" y="10" width="12" height="14" rx="2" fill="#7a4414" stroke="#241406" stroke-width="3"/><rect x="24" y="33" width="16" height="12" rx="1" fill="#e5d7b0" stroke="#3b2610" stroke-width="1.8"/><path d="M27 38h10M28 42h8" stroke="#523314" stroke-width="1.8"/></svg>'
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
    iconSvg: '<svg viewBox="0 0 64 64"><rect x="12" y="9" width="40" height="46" rx="3" fill="#2b4f6e" stroke="#0d1b26" stroke-width="3"/><rect x="17" y="9" width="4" height="46" fill="#1a344a"/><circle cx="36" cy="28" r="9" fill="none" stroke="#9ad7ff" stroke-width="2.2"/><ellipse cx="36" cy="28" rx="13" ry="5" fill="none" stroke="#9ad7ff" stroke-width="1.8" transform="rotate(35 36 28)"/><circle cx="36" cy="28" r="2.2" fill="#f3d46b"/><path d="M25 45h22" stroke="#dce9f2" stroke-width="2.2" stroke-linecap="round"/></svg>'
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
    iconSvg: '<svg viewBox="0 0 64 64"><rect x="12" y="9" width="40" height="46" rx="3" fill="#7c2b21" stroke="#240b08" stroke-width="3"/><rect x="17" y="9" width="4" height="46" fill="#521912"/><circle cx="36" cy="29" r="10" fill="none" stroke="#f0d38c" stroke-width="2.2"/><path d="M36 16v26M23 29h26" stroke="#f0d38c" stroke-width="2"/><path d="M25 46h22" stroke="#f0d38c" stroke-width="2.2" stroke-linecap="round"/></svg>'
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
    iconSvg: '<svg viewBox="0 0 64 64"><rect x="12" y="9" width="40" height="46" rx="3" fill="#d9dfd4" stroke="#1e2720" stroke-width="3"/><rect x="17" y="9" width="4" height="46" fill="#aeb8a8"/><rect x="33" y="21" width="6" height="18" rx="1" fill="#b3241c"/><rect x="27" y="27" width="18" height="6" rx="1" fill="#b3241c"/><path d="M25 46h22" stroke="#364238" stroke-width="2.2" stroke-linecap="round"/></svg>'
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
    iconSvg: '<svg viewBox="0 0 64 64"><rect x="12" y="12" width="40" height="40" rx="4" fill="#2c445c" stroke="#0d161f" stroke-width="3"/><rect x="20" y="12" width="24" height="14" fill="#a8b5bf" stroke="#0d161f" stroke-width="2"/><rect x="26" y="15" width="6" height="8" fill="#2c445c"/><rect x="19" y="32" width="26" height="16" rx="1" fill="#d9cca8" stroke="#1d1810" stroke-width="2"/><path d="M23 38h18M23 43h12" stroke="#45361e" stroke-width="2"/></svg>'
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
    iconSvg: '<svg viewBox="0 0 64 64"><rect x="12" y="12" width="40" height="40" rx="4" fill="#23272c" stroke="#090b0d" stroke-width="3"/><rect x="20" y="12" width="24" height="14" fill="#5b646e" stroke="#090b0d" stroke-width="2"/><circle cx="32" cy="40" r="7" fill="none" stroke="#e5a232" stroke-width="2.2"/><text x="32" y="43" text-anchor="middle" font-size="9" font-weight="bold" fill="#e5a232">E</text></svg>'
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
    iconSvg: '<svg viewBox="0 0 64 64"><rect x="13" y="16" width="38" height="32" rx="3" fill="#cfc7b4" stroke="#221e17" stroke-width="3"/><rect x="13" y="22" width="38" height="6" fill="#2c5a8a"/><circle cx="43" cy="39" r="7" fill="#8f1812" fill-opacity=".85"/><path d="M19 37h14M19 42h10" stroke="#36322b" stroke-width="2.2" stroke-linecap="round"/></svg>'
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
    iconSvg: '<svg viewBox="0 0 64 64"><path d="M26 22h12l4 10v20a4 4 0 0 1-4 4H26a4 4 0 0 1-4-4V32z" fill="#7a4e26" stroke="#1e1207" stroke-width="3"/><rect x="27" y="14" width="10" height="8" rx="1" fill="#5e3a1b" stroke="#1e1207" stroke-width="2.5"/><path d="M32 14c0-5 5-8 8-7-1 4 1 6 1 9" fill="none" stroke="#e8dfd0" stroke-width="3.2" stroke-linecap="round"/><path d="M40 6c3 0 6 3 4 7-2 2-5 1-6-1 0-3 1-5 2-6z" fill="#ff7a18"/><circle cx="40" cy="10" r="2.2" fill="#ffe45c"/></svg>'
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
    iconSvg: '<svg viewBox="0 0 64 64"><ellipse cx="32" cy="38" rx="14" ry="17" fill="#46573b" stroke="#141a10" stroke-width="3"/><path d="M22 31h20M20 38h24M22 45h20M28 22v32M36 22v32" stroke="#263020" stroke-width="2"/><rect x="27" y="14" width="10" height="8" rx="2" fill="#7f857a" stroke="#141a10" stroke-width="2.5"/><path d="M37 16h8l4 10" fill="none" stroke="#9aa096" stroke-width="3" stroke-linecap="round"/><circle cx="23" cy="18" r="4" fill="none" stroke="#d8b959" stroke-width="2.5"/></svg>'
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
    iconSvg: '<svg viewBox="0 0 64 64"><path d="M22 14h16v24l10 8v8H22z" fill="#b83227" stroke="#220806" stroke-width="3" stroke-linejoin="round"/><rect x="24" y="10" width="12" height="8" rx="2" fill="#d9d4c7" stroke="#220806" stroke-width="2.5"/><rect x="25" y="22" width="10" height="10" rx="1" fill="#f0e4c8"/><path d="M27 27h6" stroke="#b83227" stroke-width="2.2"/></svg>'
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
    iconSvg: '<svg viewBox="0 0 64 64"><rect x="19" y="18" width="26" height="36" rx="5" fill="#d6d0c0" stroke="#1e1b14" stroke-width="3"/><rect x="22" y="10" width="20" height="10" rx="2" fill="#8f2920" stroke="#1e1b14" stroke-width="2.8"/><rect x="23" y="27" width="18" height="16" rx="1" fill="#2d4c73"/><text x="32" y="38" text-anchor="middle" font-size="9" font-weight="bold" fill="#f2e6b6">BF</text></svg>'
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
    iconSvg: '<svg viewBox="0 0 64 64"><rect x="12" y="18" width="40" height="28" rx="4" fill="#9c2920" stroke="#240806" stroke-width="3"/><rect x="17" y="23" width="30" height="18" rx="2" fill="#e8dcc0" stroke="#240806" stroke-width="2"/><text x="32" y="35" text-anchor="middle" font-size="8.5" font-weight="bold" fill="#9c2920">MENTATS</text></svg>'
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
    iconSvg: '<svg viewBox="0 0 64 64"><path d="M26 14h12v10l8 12v14a4 4 0 0 1-4 4H22a4 4 0 0 1-4-4V36l8-12z" fill="#3a8f4c" stroke="#0d2412" stroke-width="3" stroke-linejoin="round"/><rect x="25" y="10" width="14" height="6" rx="2" fill="#c7b999" stroke="#0d2412" stroke-width="2.5"/><path d="M23 39h18" stroke="#9dff70" stroke-width="2.5"/></svg>'
  },
  mine: {
    name: 'Improvised Trip-Mine',
    kind: 'Trap',
    verb: 'SET',
    weight: 2,
    value: 95,
    equippable: false,
    description: 'Pressure-wired scrap charge. Arm via Inventory or Skilldex (Traps) to plant a live 16–28 damage mine on your current hex that blasts & cripples any hostile who steps near it.',
    iconSvg: '<svg viewBox="0 0 64 64"><ellipse cx="32" cy="38" rx="20" ry="13" fill="#52594a" stroke="#141812" stroke-width="3"/><ellipse cx="32" cy="34" rx="13" ry="8" fill="#6b7361" stroke="#141812" stroke-width="2.2"/><circle cx="32" cy="32" r="4.5" fill="#e89a2c" stroke="#141812" stroke-width="2"/><path d="M16 44l-6 6M48 44l6 6" stroke="#b89448" stroke-width="2.6" stroke-linecap="round"/></svg>'
  },
  dynamite: {
    name: 'Timed Dynamite',
    kind: 'Explosive',
    verb: 'ARM',
    weight: 2,
    value: 160,
    equippable: false,
    description: 'Bundled blasting sticks with a mechanical timer. Plant live into an unsuspecting target’s pocket via Skilldex (Steal — Shady Sands Shuffle) or drop armed on your hex for 35–55 blast damage.',
    iconSvg: '<svg viewBox="0 0 64 64"><rect x="18" y="16" width="8" height="36" rx="2" fill="#b32a1d" stroke="#240806" stroke-width="2.5"/><rect x="28" y="14" width="8" height="38" rx="2" fill="#c93424" stroke="#240806" stroke-width="2.5"/><rect x="38" y="16" width="8" height="36" rx="2" fill="#b32a1d" stroke="#240806" stroke-width="2.5"/><rect x="16" y="28" width="32" height="10" rx="2" fill="#3a3d3b" stroke="#101211" stroke-width="2.2"/><circle cx="32" cy="33" r="3" fill="#ffd447"/><path d="M32 14c0-5 7-7 10-4" fill="none" stroke="#e6d3a1" stroke-width="2.5" stroke-linecap="round"/></svg>'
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
    iconSvg: '<svg viewBox="0 0 64 64"><rect x="14" y="16" width="36" height="32" rx="3" fill="#2c633b" stroke="#0d1f12" stroke-width="3"/><rect x="22" y="24" width="20" height="16" rx="1" fill="#1b261e" stroke="#d4af37" stroke-width="2"/><path d="M10 24h4M10 32h4M10 40h4M50 24h4M50 32h4M50 40h4" stroke="#d4af37" stroke-width="2.8" stroke-linecap="round"/><text x="32" y="35" text-anchor="middle" font-size="8.5" font-weight="bold" fill="#8fff95">V13</text></svg>'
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
    iconSvg: '<svg viewBox="0 0 64 64"><rect x="13" y="9" width="38" height="46" rx="2" fill="#d8c8a0" stroke="#241a0d" stroke-width="3"/><path d="M20 19h24M20 26h20M20 33h24M20 40h16" stroke="#4a3820" stroke-width="2.2" stroke-linecap="round"/><circle cx="41" cy="43" r="6" fill="none" stroke="#992b1e" stroke-width="2.2"/></svg>'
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
    iconSvg: '<svg viewBox="0 0 64 64"><rect x="12" y="12" width="40" height="40" rx="3" fill="#244a6b" stroke="#0c1b29" stroke-width="3"/><rect x="17" y="17" width="30" height="30" rx="1" fill="#d9e4ec" stroke="#244a6b" stroke-width="2"/><path d="M22 26h20M22 33h16" stroke="#1e3c57" stroke-width="2.4" stroke-linecap="round"/><circle cx="39" cy="39" r="5" fill="#d4af37" stroke="#5c4608" stroke-width="1.8"/></svg>'
  }
});
