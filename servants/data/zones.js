'use strict';
// === Servants of the Gate — Authentic Fallout 2 Trimetric Multi-Zone Registry ===
// All 5 Act I plates aligned to Fallout 2's exact trimetric eigenbasis (+14.04 deg NW-SE, -36.87 deg NE-SW, 84x32 hexes).

window.SERVANTS_ZONES = {
  processingGate: {
    id: 'processingGate',
    title: 'Vault City — Servant Processing & The Stacks Gate',
    plate: 'art/vc_processing_gate.webp',
    width: 1672,
    height: 941,
    actorSize: 148,
    gridYStart: 320,
    start: [740, 625],
    portraitStart: [780, 600],
    walkPoly: [
      [255, 420], [545, 345], [935, 445], [1075, 328],
      [1235, 365], [1135, 475], [1165, 588], [1390, 650],
      [1555, 578], [1615, 645], [1610, 902], [105, 902],
      [85, 620], [260, 560]
    ],
    // Solid LOS-blocking walls aligned strictly to trimetric guard booth & perimeter fence
    walls: [
      { x1: 1195, y1: 425, x2: 1355, y2: 465, name: 'Concrete Guard Booth' },
      { x1: 1195, y1: 425, x2: 1195, y2: 565, name: 'Concrete Guard Booth' },
      { x1: 1195, y1: 565, x2: 1355, y2: 605, name: 'Concrete Guard Booth' },
      { x1: 1355, y1: 465, x2: 1430, y2: 545, name: 'Concrete Guard Booth' },
      { x1: 540, y1: 318, x2: 955, y2: 420, name: 'Perimeter Razor-Wire Fence' }
    ],
    // Classic Fallout 2 glowing red-brown Exit Grids (authentic 84x32 trimetric hexes)
    exits: [
      {
        id: 'toCourtyard',
        label: 'COURTYARD',
        x: 820, y: 865, radius: 56,
        hexes: [[778, 865], [820, 849], [862, 865]],
        to: 'outerCourtyard',
        spawn: [1520, 910]
      },
      {
        id: 'toStacks',
        label: 'THE STACKS',
        x: 185, y: 705, radius: 54,
        hexes: [[143, 689], [185, 705], [185, 673]],
        to: 'stacksTenements',
        spawn: [1420, 685]
      }
    ],
    foePos: [1480, 785],
    targets: {
      dose: {
        name: 'Toma (Dying Servant)',
        label: 'Check dying servant by the shacks',
        examine: 'A battered servant slumps beneath the corrugated shack awning, clutching a tarnished brass key.',
        x: 315, y: 445,
        box: [255, 375, 375, 505],
        anchor: [385, 495]
      },
      cache: {
        name: "Connar's Locker",
        label: "Open Connar's Locker",
        examine: 'A dented grey steel double-door locker chained beside the razor-wire fence. Fresh scratches mark the brass keyhole.',
        x: 615, y: 300,
        box: [565, 225, 665, 360],
        anchor: [615, 405]
      },
      pump: {
        name: 'Stacks Storm Grate',
        label: 'Inspect storm grate',
        examine: 'A rusted iron drainage grate sunk into the cracked checkpoint road. Cold air drifts up from the Vault 8 service tunnels below.',
        x: 938, y: 785,
        box: [890, 755, 986, 818],
        anchor: [938, 738]
      },
      keeper: {
        name: 'Gate Guard Vance',
        label: 'Talk to Gate Guard Vance',
        examine: 'A Vault City guard in brushed Combat Armor standing watch by the open iron gate. His hand rests near his scanner.',
        x: 1140, y: 510,
        box: [1085, 345, 1195, 540],
        anchor: [1055, 555]
      },
      hatch: {
        name: 'Servant Processing Gate',
        label: 'Enter Servant Processing Annex',
        examine: 'Heavy riveted green blast doors stamped VC 08. Leads straight into the Servant Processing Annex.',
        x: 1265, y: 278,
        box: [1140, 180, 1390, 355],
        anchor: [1120, 385]
      },
      console: {
        name: 'Checkpoint ID Terminal',
        label: 'Inspect Checkpoint Terminal',
        examine: 'A green-phosphor Vault City registry terminal bolted outside the concrete guard booth.',
        x: 1400, y: 545,
        box: [1360, 490, 1445, 610],
        anchor: [1375, 650]
      }
    }
  },

  processingAnnex: {
    id: 'processingAnnex',
    title: 'Vault City — Servant Processing Annex & Intake Desk',
    plate: 'art/vc_processing_annex.webp',
    width: 1672,
    height: 941,
    actorSize: 152,
    gridYStart: 270,
    start: [675, 455],
    walkPoly: [
      [420, 360], [560, 305], [885, 372], [935, 310],
      [1305, 385], [990, 588], [325, 445]
    ],
    fittings: {
      hatch: {
        name: 'Armored Exit Door',
        label: 'Return to Courtyard & Stacks Gate',
        examine: 'Heavy hazard-striped armored door opening back onto the Servant Processing yard.',
        x: 482, y: 425,
        box: [392, 340, 575, 518],
        anchor: [565, 465]
      },
      console: {
        name: 'Acquisition Intake Terminal',
        label: 'Access Acquisition Intake Terminal',
        examine: 'Green CRT terminal on the curved steel counter beside olive-drab bond filing cabinets. Active raid schedules sit open.',
        x: 660, y: 248,
        box: [545, 165, 885, 345],
        anchor: [740, 395]
      },
      pump: {
        name: 'Sealed Gecko Conduit Grate',
        label: 'Inspect Sealed Conduit Hatch',
        examine: 'Recessed heavy iron floor grate bordered in yellow-and-black hazard paint. Drops directly into the Vault 8 Maintenance Tunnels.',
        x: 1052, y: 422,
        box: [905, 345, 1195, 495],
        anchor: [925, 455]
      }
    }
  },

  // Large 2600x1480 canonical Fallout 2 Vault City Outer Courtyard (+48,-12 SW->NE / +32,+24 NW->SE trimetric!)
  outerCourtyard: {
    id: 'outerCourtyard',
    title: 'Vault City — Outer Courtyard (2274)',
    plate: 'art/vc_outer_courtyard.webp',
    width: 2600,
    height: 1480,
    actorSize: 148,
    gridYStart: 50,
    start: [1480, 840],
    walkPoly: [
      [80, 45], [2480, 45], [2480, 760], [1900, 955],
      [1895, 1150], [1695, 1175], [1685, 1020], [105, 1370], [60, 420]
    ],
    // Keep walkable hexes off the caravan trade stall, interior cots, and Field Post counter/rack
    blockedPolys: [
      [[500, 775], [1135, 705], [1165, 1045], [500, 1065]],  // Caravan trade stall, crates & hitching rail
      [[80, 395], [535, 290], [685, 405], [220, 510]],       // Barracks north metal cots & barrels
      [[1415, 295], [1880, 195], [2020, 325], [1565, 425]]   // Field Post steel counter, CRT, cabinets & rifle rack
    ],
    // Solid walls aligned strictly to canonical Fallout 2 (+48,-12 / +32,+24) building outlines & perimeter fence
    walls: [
      // Servant Barracks walls (open doorway gap along SW->SE at [700,614]..[808,586])
      { x1: 52, y1: 420, x2: 535, y2: 305, name: 'Servant Barracks North Wall' },
      { x1: 535, y1: 305, x2: 872, y2: 570, name: 'Servant Barracks East Wall' },
      { x1: 52, y1: 420, x2: 380, y2: 695, name: 'Servant Barracks West Wall' },
      { x1: 380, y1: 695, x2: 698, y2: 615, name: 'Servant Barracks South Wall' },
      { x1: 810, y1: 585, x2: 872, y2: 570, name: 'Servant Barracks South Wall' },
      // Vault City Acquisition Field Post / Customs walls (open doorway gap along SW->SE at [1705,547]..[1825,517])
      { x1: 1305, y1: 345, x2: 1875, y2: 200, name: 'Field Post North Wall' },
      { x1: 1875, y1: 200, x2: 2170, y2: 425, name: 'Field Post East Wall' },
      { x1: 1305, y1: 345, x2: 1585, y2: 578, name: 'Field Post West Wall' },
      { x1: 1585, y1: 578, x2: 1702, y2: 548, name: 'Field Post South Wall' },
      { x1: 1828, y1: 516, x2: 2170, y2: 425, name: 'Field Post South Wall' },
      // South perimeter turret fence (stone arched gate open at [1690,1025]..[1895,970])
      { x1: 20, y1: 1390, x2: 1685, y2: 1025, name: 'Courtyard Security Fence' },
      { x1: 1900, y1: 968, x2: 2580, y2: 775, name: 'Courtyard Security Fence' }
    ],
    // Photorealistic Fallout 2 roof overlays (dissolve smoothly when walking through doorway!)
    buildings: [
      {
        id: 'barracks',
        name: 'Servant Barracks',
        style: 'stacks',
        roofImg: 'art/roof_barracks.webp',
        roofRect: [32, 175, 914, 729],
        doorSpan: [0.66, 0.85],
        roofPoly: [[52, 310], [535, 195], [872, 460], [380, 585]],
        interiorPoly: [[52, 420], [535, 305], [872, 570], [380, 695]]
      },
      {
        id: 'fieldPost',
        name: 'Acquisition Field Post',
        style: 'vault',
        roofImg: 'art/roof_fieldpost.webp',
        roofRect: [1285, 72, 2212, 612],
        doorSpan: [0.21, 0.40],
        roofPoly: [[1305, 237], [1875, 92], [2170, 317], [1585, 470]],
        interiorPoly: [[1305, 345], [1875, 200], [2170, 425], [1585, 578]]
      }
    ],
    zoneActors: [
      {
        id: 'courtyardTrader', appearance: 'D',
        name: 'Bram (Courtyard Trader)',
        skin: 'Peasant',
        x: 1185, y: 945, dir: 2, scale: 0.90,
        label: 'Talk to Bram at the trade stall',
        examine: 'A weathered caravan outfitter tending a dusty canvas stall reminiscent of old Happy Harry’s yard. He is uninjured.',
        anchor: [1255, 975]
      },
      {
        id: 'barracksServant',
        name: 'Nadia (Barracks Servant)',
        skin: 'Skirt',
        buildingId: 'barracks',
        x: 525, y: 535, dir: 2, scale: 0.88,
        label: 'Talk to Nadia inside the Barracks',
        examine: 'A tired Stacks laundress sitting beside the metal cots, mending a torn work tunic. She is uninjured.',
        anchor: [615, 555]
      },
      {
        id: 'fieldClerk',
        name: 'Clerk Taggart',
        skin: 'Resident',
        buildingId: 'fieldPost',
        x: 1855, y: 415, dir: 3, scale: 0.91,
        label: 'Talk to Clerk Taggart inside the Field Post',
        examine: 'A crisp Vault City bureaucrat tallying NCR caravan levies behind the Field Post counter. He is uninjured.',
        anchor: [1780, 465]
      },
      {
        id: 'innerGateGuard',
        name: 'Sergeant Stark (Inner Gate)',
        skin: 'Combat',
        x: 515, y: 175, dir: 2, scale: 0.93,
        label: 'Talk to Sergeant Stark at the Inner City checkpoint',
        examine: 'Vault City Inner Gate Sergeant in polished Combat Armor. He inspects Day Passes and collar plates before allowing anyone into Downtown. He is uninjured.',
        anchor: [595, 225]
      }
    ],
    zoneProps: {
      stampPress: {
        buildingId: 'fieldPost',
        name: 'Official Stamp Press & Bond Desk',
        label: 'Inspect Acquisition Stamp Press',
        examine: 'A heavy brass Vault City notary press sitting beside blank travel passes and an active green CRT terminal.',
        x: 1735, y: 345,
        anchor: [1685, 455]
      }
    },
    exits: [
      {
        id: 'toProcessingGate',
        label: 'STACKS GATE',
        x: 1795, y: 1095, radius: 64,
        hexes: [[1753, 1095], [1795, 1079], [1837, 1095]],
        to: 'processingGate',
        spawn: [820, 780]
      },
      {
        id: 'toStacksFromYard',
        label: 'THE STACKS',
        x: 245, y: 1085, radius: 64,
        hexes: [[203, 1085], [245, 1069], [287, 1085]],
        to: 'stacksTenements',
        spawn: [1285, 795]
      },
      {
        id: 'toDowntown',
        label: 'INNER CITY',
        requireAccess: 'downtown',
        x: 345, y: 95, radius: 64,
        hexes: [[303, 95], [345, 79], [387, 95]],
        to: 'vcDowntown',
        spawn: [320, 1295]
      }
    ]
  },

  // Brand-new Act I location: The Stacks Servant Tenements (exact Fallout 2 trimetric!)
  stacksTenements: {
    id: 'stacksTenements',
    title: 'Vault City — The Stacks Servant Tenements',
    plate: 'art/vc_stacks_tenements.webp',
    width: 1672,
    height: 941,
    actorSize: 148,
    gridYStart: 255,
    start: [1320, 680],
    walkPoly: [
      [285, 485], [450, 260], [685, 255], [870, 320],
      [1135, 365], [1485, 515], [1595, 625], [1590, 895],
      [115, 895], [125, 595]
    ],
    blockedPolys: [
      [[555, 290], [835, 290], [835, 455], [555, 455]] // Communal picnic table & cookfire barrel
    ],
    walls: [
      { x1: 875, y1: 185, x2: 1265, y2: 395, name: 'Tenement Cinderblock Wall' }
    ],
    zoneActors: [
      {
        id: 'tessaStacks',
        name: 'Tessa (Ledger Scribe)',
        skin: 'Skirt',
        x: 525, y: 425, dir: 2, scale: 0.88,
        label: 'Talk to Tessa by the cookfire table',
        examine: 'One of Marta Voss’s scribes, copying servant petition sheets by lantern light beside the cookfire. She is uninjured.',
        anchor: [480, 470]
      },
      {
        id: 'ricoStacks',
        name: 'Rico (Gate Lookout)',
        skin: 'Vest',
        x: 1185, y: 565, dir: 3, scale: 0.90,
        label: 'Talk to Rico beside the cellar hatch',
        examine: 'One of Old Pell’s young tunnel lookouts leaning casually near the rain barrel over the hidden cellar trapdoor. He is uninjured.',
        anchor: [1120, 605]
      },
      {
        id: 'vexStacks',
        name: 'Vex (Bell Runner)',
        skin: 'Jacket',
        x: 365, y: 555, dir: 1, scale: 0.91,
        label: 'Talk to Vex near the salvage shack',
        examine: 'One of Kess’s loyal Bell runners checking a crate of salvaged conduit fuses outside the tool shed. He is uninjured.',
        anchor: [440, 585]
      },
      {
        id: 'joraStacks',
        name: 'Jora (Modoc Farmhand)',
        skin: 'Skirt',
        showWhen: () => !!state?.story?.joraFreed,
        x: 780, y: 485, dir: 3, scale: 0.86,
        label: 'Talk to Jora warming by the cookfire',
        examine: 'Jora from Modoc, breathing free air beside the Stacks cookfire after escaping the Corrections Center. She is uninjured.',
        anchor: [835, 520]
      }
    ],
    zoneProps: {
      noticeBoard: {
        name: 'Stacks Community Notice Board',
        label: 'Read Community Notice Board',
        examine: 'Sun-faded flyers nailed to cinderblock: missing servant notices, black-market rations, and an NCR annexation rumor sheet.',
        x: 1155, y: 315,
        anchor: [1110, 410]
      },
      cellarHatch: {
        name: 'Hidden Cellar Trapdoor',
        label: 'Open Cellar Trapdoor to Maintenance Tunnels',
        examine: 'A weathered timber-and-iron trapdoor tucked beside a tarp-covered rain barrel. Chalk marks rim the iron handle.',
        x: 1015, y: 495,
        anchor: [955, 555]
      }
    },
    exits: [
      {
        id: 'toGateFromStacks',
        label: 'STACKS GATE',
        x: 1515, y: 695, radius: 56,
        hexes: [[1473, 695], [1515, 679], [1557, 695]],
        to: 'processingGate',
        spawn: [295, 690]
      },
      {
        id: 'toCourtyardFromStacks',
        label: 'COURTYARD',
        x: 1295, y: 868, radius: 56,
        hexes: [[1253, 868], [1295, 852], [1337, 868]],
        to: 'outerCourtyard',
        spawn: [345, 1085]
      }
    ]
  },

  // Brand-new Act I location: Vault 8 Maintenance Tunnels & Sealed Gecko Conduit (exact Fallout 2 trimetric!)
  maintenanceTunnels: {
    id: 'maintenanceTunnels',
    title: 'Vault 8 Maintenance Tunnels — Sealed Gecko Conduit',
    plate: 'art/vc_maintenance_tunnels.webp',
    width: 1672,
    height: 941,
    actorSize: 148,
    gridYStart: 240,
    start: [640, 490],
    walkPoly: [
      [355, 315], [535, 255], [1085, 375], [1005, 480],
      [835, 445], [615, 628], [410, 578], [585, 430], [540, 355]
    ],
    walls: [
      { x1: 555, y1: 295, x2: 335, y2: 475, name: 'Tunnel Corner Bulkhead' }
    ],
    zoneActors: [
      {
        id: 'tunnelRunner', appearance: 'B',
        name: 'Bex (Gate Tunnel Runner)',
        skin: 'Jacket',
        x: 610, y: 295, dir: 2, scale: 0.89,
        label: 'Talk to Bex by the supply cache',
        examine: 'A chalk-dusted runner keeping lookout beside Connar’s old tunnel crates. He is uninjured.',
        anchor: [665, 345]
      }
    ],
    zoneProps: {
      tunnelCache: {
        name: "Connar's Tunnel Supply Cache",
        label: "Search Connar's Tunnel Cache",
        examine: 'Olive-drab military crates and a canvas tool roll tucked beneath chalk-marked concrete tally lines.',
        x: 455, y: 235,
        anchor: [537, 336] // Reachable side of the corner bulkhead
      },
      geckoManifold: {
        name: 'Gecko Power Conduit Manifold',
        label: 'Inspect Gecko Power Conduit Manifold',
        examine: 'Pressurized iron junction piping drawing power directly from Gecko’s reactor into Vault City. A hazard-striped relay box hums loudly.',
        x: 1135, y: 405,
        anchor: [995, 425]
      },
      stacksLadder: {
        name: 'Stacks Cellar Ladder Grate',
        label: 'Climb ladder up to The Stacks Tenements',
        examine: 'Heavy recessed iron grate with a steel maintenance ladder rising straight into Old Pell’s cellar trapdoor.',
        x: 545, y: 558,
        anchor: [615, 535]
      },
      annexLadder: {
        name: 'Processing Annex Conduit Shaft',
        label: 'Climb shaft into Servant Processing Annex',
        examine: 'A vertical service riser leading directly beneath the Servant Processing Annex floor grate.',
        x: 925, y: 348,
        anchor: [895, 390]
      }
    },
    exits: []
  },

  // Canonical Vault City Inner Downtown, L-Shaped Corrections Center & Vault 8 Mountain Entry (2600x1480 scrolling!)
  vcDowntown: {
    id: 'vcDowntown',
    title: 'Vault City — Inner Downtown, Corrections Center & Vault 8 Entry',
    plate: 'art/vc_downtown.webp',
    width: 2600,
    height: 1480,
    actorSize: 138,
    gridYStart: 50,
    start: [420, 1190],
    walkPoly: [
      [60, 45], [1380, 45], [2340, 800], [2520, 960],
      [2520, 1410], [60, 1410]
    ],
    blockedPolys: [
      [[0, 220], [365, 195], [605, 525], [105, 695]],          // West manicured park lawn
      [[185, 650], [685, 535], [955, 765], [445, 985]],        // West-South rounded civic building
      [[755, 1165], [1395, 1005], [1705, 1265], [1035, 1455]], // Bottom center hedged park lawn
      [[1500, 810], [2035, 680], [2255, 915], [1705, 1095]],   // South-East rounded civic building
      [[575, 290], [925, 200], [1135, 365], [885, 445]],       // Corrections west holding cells behind yellow fields
      [[1285, 315], [1405, 295], [1660, 480], [1495, 520]]     // Corrections east steel bunks
    ],
    walls: [
      // L-shaped Corrections Center solid walls (south doorway open at [1162,612]..[1255,588])
      { x1: 570, y1: 295, x2: 925, y2: 200, name: 'Corrections North Wall' },
      { x1: 925, y1: 200, x2: 1145, y2: 360, name: 'Corrections Inner Notch Wall' },
      { x1: 1145, y1: 360, x2: 1405, y2: 295, name: 'Corrections Wing Wall' },
      { x1: 1405, y1: 295, x2: 1665, y2: 485, name: 'Corrections East Wall' },
      { x1: 570, y1: 295, x2: 1030, y2: 645, name: 'Corrections West Wall' },
      { x1: 1030, y1: 645, x2: 1160, y2: 612, name: 'Corrections South Wall' },
      { x1: 1258, y1: 587, x2: 1665, y2: 485, name: 'Corrections South Wall' }
    ],
    buildings: [
      {
        id: 'corrections',
        name: 'Vault City Corrections Center',
        style: 'vault',
        roofImg: 'art/roof_corrections.webp',
        roofRect: [550, 76, 1707, 679],
        doorSpan: [0.21, 0.35],
        roofPoly: [[570, 191], [925, 96], [1145, 256], [1405, 191], [1665, 381], [1030, 541]],
        interiorPoly: [[570, 295], [925, 200], [1145, 360], [1405, 295], [1665, 485], [1030, 645]]
      }
    ],
    zoneActors: [
      {
        id: 'deputyRook',
        name: 'Deputy Commissioner Elias Rook (NCR)',
        skin: 'Leather',
        x: 1195, y: 815, dir: 3, scale: 0.92,
        label: 'Talk to Deputy Commissioner Elias Rook (NCR)',
        examine: 'An NCR annexation commissioner in travel-worn gear clutching a thick brass clipboard of census tallies. He is uninjured.',
        anchor: [1105, 845]
      },
      {
        id: 'correctionsGuard',
        name: 'Corrections Officer Barkus',
        skin: 'Combat',
        buildingId: 'corrections',
        x: 1125, y: 495, dir: 2, scale: 0.92,
        label: 'Talk to Corrections Officer Barkus',
        examine: 'Vault City detention officer standing beside the booking desk and glowing yellow cell force-fields. He is uninjured.',
        anchor: [1185, 535]
      },
      {
        id: 'prisonerJora',
        name: 'Jora (Detained Modoc Servant)',
        skin: 'Skirt',
        buildingId: 'corrections',
        hiddenWhen: () => !!state?.story?.joraFreed,
        x: 1365, y: 455, dir: 3, scale: 0.87,
        label: 'Talk to Jora inside the detention wing',
        examine: 'A bruised Modoc farmhand held behind a humming yellow Vault City energy barrier — the missing woman from the Stacks Notice Board. She is uninjured.',
        anchor: [1290, 505]
      },
      {
        id: 'vault8Guard',
        name: 'Vault 8 Gate Guard',
        skin: 'Combat',
        x: 1945, y: 595, dir: 3, scale: 0.93,
        label: 'Talk to the Vault 8 Gate Guard',
        examine: 'Elite Vault City Citizen Guard stationed before the Art-Deco mountainside doors of Vault 8. He is uninjured.',
        anchor: [1855, 625]
      }
    ],
    zoneProps: {
      forceFieldEmitter: {
        buildingId: 'corrections',
        name: 'Yellow Force-Field Relay Console',
        label: 'Access Force-Field Control Console',
        examine: 'Wall-mounted Vault City detention console powering the translucent yellow energy barriers sealing the holding cells.',
        x: 1085, y: 435,
        anchor: [1155, 495]
      },
      vault8Gate: {
        name: 'Vault 8 Mountain Entrance',
        label: 'Inspect Vault 8 Mountain Entrance',
        examine: 'The massive circular pre-war Vault 8 blast portal cut directly into the cliffside — birthplace of Vault City.',
        x: 2145, y: 465,
        anchor: [1935, 655]
      }
    },
    exits: [
      {
        id: 'toCourtyardFromDowntown',
        label: 'COURTYARD',
        x: 285, y: 1335, radius: 64,
        hexes: [[243, 1335], [285, 1319], [327, 1335]],
        to: 'outerCourtyard',
        spawn: [455, 175]
      },
      {
        id: 'toCouncilPlaza',
        label: 'CENTRAL COUNCIL',
        x: 365, y: 105, radius: 64,
        hexes: [[323, 105], [365, 89], [407, 105]],
        to: 'vcCouncil',
        spawn: [765, 795]
      }
    ]
  },

  // Canonical Vault City Central Council Plaza & Act I Second Auction Hall (1672x941!)
  vcCouncil: {
    id: 'vcCouncil',
    title: 'Vault City — Central Council Plaza & Auction Hall (2274)',
    plate: 'art/vc_council_plaza.webp',
    width: 1672,
    height: 941,
    actorSize: 114,
    gridYStart: 250,
    start: [760, 760],
    walkPoly: [
      [85, 290], [450, 445], [960, 325], [1585, 215],
      [1590, 895], [85, 895]
    ],
    blockedPolys: [
      [[0, 295], [160, 285], [630, 745], [315, 845], [0, 560]],    // West manicured Council park lawn
      [[905, 465], [1235, 385], [1405, 530], [1075, 665]],         // Lower-right rounded Council Annex building
      [[1350, 530], [1670, 430], [1670, 760], [1470, 760]]         // Far-right manicured lawn
    ],
    walls: [
      { x1: 425, y1: 445, x2: 955, y2: 325, name: 'Central Council Facade' },
      { x1: 905, y1: 525, x2: 1085, y2: 655, name: 'Council Annex West Wall' },
      { x1: 1085, y1: 655, x2: 1405, y2: 565, name: 'Council Annex South Wall' }
    ],
    zoneActors: [
      {
        id: 'councilorMarsh',
        name: 'Councilor Adeline Marsh (Reformist)',
        skin: 'Resident',
        x: 565, y: 455, dir: 2, scale: 0.90,
        label: 'Talk to Councilor Adeline Marsh',
        examine: 'A composed Vault City Councilwoman in a pressed Citizen jumpsuit, holding a copy of your UNVERIFIED bond estate file. She is uninjured.',
        anchor: [545, 520]
      },
      {
        id: 'councilGuard',
        name: 'Council Honor Guard',
        skin: 'Combat',
        x: 755, y: 415, dir: 3, scale: 0.93,
        label: 'Talk to the Council Honor Guard',
        examine: 'Immaculately armored Vault City guard watching the ribbed silver doors of the Central Council hall. He is uninjured.',
        anchor: [740, 485]
      }
    ],
    zoneProps: {
      auctionPodium: {
        name: 'Central Council Entrance — Second Auction Registry',
        label: 'Enter Central Council for the Second Auction (Act I Climax)',
        examine: 'The ribbed silver airlock beneath the CENTRAL COUNCIL girder sign. Inside, Lot #09 — your Vault 13 bond — is slated for re-auction.',
        x: 642, y: 365,
        anchor: [650, 465]
      }
    },
    exits: [
      {
        id: 'toDowntownFromCouncil',
        label: 'DOWNTOWN',
        x: 815, y: 865, radius: 58,
        hexes: [[773, 865], [815, 849], [857, 865]],
        to: 'vcDowntown',
        spawn: [445, 195]
      }
    ]
  }
};
