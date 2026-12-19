'use strict';
// === Servants of the Gate — Act I Cast Definitions (Placeholder 3D Sprites) ===
// Swap `skin` anytime when custom character models are rendered!

window.SERVANTS_NPCS = {
  keeper: {
    id: 'keeper',
    name: 'Gate Guard Vance',
    role: 'Vault City Patrol',
    skin: 'Combat', // Existing 3D Combat Armor placeholder
    x: 1125,
    y: 595,
    examine: 'Vault City checkpoint guard in spotless Combat Armor. He watches your collar plate like a hawk. He is uninjured.'
  },
  stations: [
    {
      id: 'cook',
      skin: 'Skirt', // Existing 3D placeholder -> Marta Voss (The Ledger)
      name: 'Marta Voss',
      role: 'The Ledger',
      examine: 'A sharp-eyed Stacks organizer with ink-stained fingers and folded petitions tucked in her pocket. She is uninjured.',
      lo: 485, hi: 595, feet: 492,
      anchor: [555, 535],
      delay: 3.8, scale: 0.87
    },
    {
      id: 'fitter',
      skin: 'Vest', // Existing 3D placeholder -> Old Pell (The Gate)
      name: 'Old Pell',
      role: 'The Gate',
      examine: 'Weathered tunnel runner with chalk dust on his sleeves and calm, watchful eyes. He is uninjured.',
      lo: 695, hi: 815, feet: 498,
      anchor: [745, 545],
      delay: 2.6, scale: 0.90
    },
    {
      id: 'clerk',
      skin: 'Vault', // Existing 3D Vault City jumpsuit placeholder -> Clerk Halvorsen
      name: 'Clerk Halvorsen',
      role: 'Acquisition Office',
      examine: 'A crisp Vault City bureaucrat in a pressed jumpsuit clutching an UNVERIFIED bond dossier. He is uninjured.',
      lo: 1125, hi: 1205, feet: 718,
      anchor: [1155, 740],
      delay: 4.5, scale: 0.92
    }
  ],
  walker: {
    id: 'walker21',
    skin: 'Jacket', // Existing 3D Leather Jacket placeholder -> Kess (The Bell)
    name: 'Kess',
    role: 'The Bell',
    examine: 'Hard-jawed servant in a scuffed leather jacket, pacing the shadow of the Stacks shacks. She is uninjured.',
    lo: 495, hi: 645, feet: 778,
    scale: 0.91
  }
};
