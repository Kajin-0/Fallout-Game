'use strict';
// === Servants of the Gate — Act I Items & Papers Data Module ===
// Add new weapons, armor, documents, and quest items here without touching engine code.

window.SERVANTS_ITEMS = {
  bondReceipt: {
    name: 'Bond Receipt (UNVERIFIED)',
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
    description: 'Vault City Emergency Labor Statute, Section 9. Subject: Vault 13-born. Manner of Acquisition: UNVERIFIED. Re-auction pending in 3 days.'
  },
  workPass: {
    name: 'Day-Labor Work Pass',
    kind: 'Papers',
    verb: 'READ',
    weight: 0,
    value: 15,
    equippable: false,
    iconSvg: `<svg viewBox="0 0 64 64" aria-hidden="true">
      <rect x="10" y="16" width="44" height="32" rx="3" fill="#c7d0b8" stroke="#1e2418" stroke-width="3"/>
      <rect x="15" y="21" width="12" height="14" fill="#3a4c32" stroke="#1e2418" stroke-width="2"/>
      <path d="M31 24h18M31 30h15M15 41h34" stroke="#2a3524" stroke-width="2.4" stroke-linecap="round"/>
    </svg>`,
    description: 'Stamped Vault City Courtyard permit. Grants daylight access between the Stacks and Servant Processing — never Inner City.'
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
    description: 'Leather-bound notebook from Connar’s collapsed rebellion: guard schedules, Stacks debts, a conduit map, and three cell names — Marta Voss, Old Pell, and Kess.'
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
    description: 'Copied Vault City Acquisition Office schedules proving systematic raids on outside villages to replenish bonded labor.'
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
  rounds: 8,
  ammoType: 'ammo',
  gunMode: 0,
  caps: 35,
  crippled: null,
  clockMin: 510, // 08:30 — Morning Processing Roll Call
  xpEarned: 0,
  levelUps: 0,
  foeXP: false,
  traits: [],
  drops: [],
  cacheBag: { connarLedger: 1, jacket: 1, pistol: 1, ammo: 12, wrench: 1, caps: 40 },
  merchants: null,
  bag: { bondReceipt: 1, workPass: 1, shot: 1 },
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
  // Servants of the Gate story flags (zero HUD additions — drives dialogue, Pip-Boy & world state)
  story: {
    day: 1,
    origin: 'unverified', // 'voluntary' | 'raided' | 'slaver' | 'outsideBorn' | 'expelled' | 'dontRemember'
    audited: false,
    metToma: false,
    lockerUnlocked: false,
    annexAccess: false,
    raidLedgerCopied: false,
    conduitChecked: false,
    conduitOpened: false,
    heat: 1, // Starts at 1 because exposed Vault 13 blue draws attention in Vault City
    solidarity: { stacks: 0, ledger: 0, gate: 0, bell: 0 },
    cellChosen: null,
    foeProvoked: false
  }
};
