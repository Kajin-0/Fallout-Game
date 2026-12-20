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
    // Authentic Fallout 2 continuous GREEN in-town exit grid carpets (aligned to road edges)
    exits: [
      {
        id: 'toCourtyard',
        kind: 'town',
        label: 'OUTER COURTYARD',
        x: 720, y: 874, radius: 70,
        poly: [[585, 845], [895, 845], [845, 904], [535, 904]],
        to: 'outerCourtyard',
        spawn: [265, 715]
      },
      {
        id: 'toStacks',
        kind: 'town',
        label: 'THE STACKS',
        x: 195, y: 745, radius: 70,
        poly: [[84, 715], [190, 689], [306, 775], [200, 801]],
        to: 'stacksTenements',
        spawn: [1370, 740]
      }
    ],
    foePos: [1480, 785],
    targets: {
      dose: {
        name: 'Toma (Dying Servant)',
        label: 'Check dying servant by the shacks',
        examine: 'A battered servant slumps beneath the corrugated shack awning, clutching a tarnished brass key.',
        x: 332, y: 482,
        box: [265, 415, 398, 535],
        anchor: [398, 515]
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

  // Crisp HD 2048x1152 modern remaster of canonical Fallout 2 Vault City Outer Courtyard (2274)
  outerCourtyard: {
    id: 'outerCourtyard',
    title: 'Vault City — Outer Courtyard (2274)',
    plate: 'art/vc_outer_courtyard.webp',
    width: 2048,
    height: 1152,
    actorSize: 148,
    gridYStart: 50,
    start: [960, 560],
    walkPoly: [
      [35, 35], [2010, 35], [2010, 545], [1515, 675],
      [1890, 1095], [1615, 1118], [1225, 795],
      [35, 1045]
    ],
    // Keep walkable hexes off the trade stall, interior cots/counter, and perimeter turret pedestals
    blockedPolys: [
      [[435, 600], [925, 600], [925, 815], [435, 815]],      // Bram's caravan trade stall, crates & hitching posts
      [[145, 295], [515, 200], [665, 315], [290, 415]],      // Barracks interior metal cots & barrels
      [[1150, 170], [1565, 85], [1765, 230], [1335, 315]],   // Field Post steel counter, CRT, cabinets & rifle racks
      [[990, 665], [1125, 665], [1125, 785], [990, 785]],    // West perimeter auto-turret pedestal
      [[1505, 535], [1625, 535], [1625, 650], [1505, 650]]   // East perimeter auto-turret pedestal
    ],
    // Solid walls aligned pixel-exact to the HD Courtyard buildings & perimeter fence
    walls: [
      // Servant Barracks walls (open doorway gap along SW->SE at [590,478]..[688,452])
      { x1: 138, y1: 335, x2: 502, y2: 232, name: 'Servant Barracks North Wall' },
      { x1: 502, y1: 232, x2: 734, y2: 440, name: 'Servant Barracks East Wall' },
      { x1: 138, y1: 335, x2: 368, y2: 535, name: 'Servant Barracks West Wall' },
      { x1: 368, y1: 535, x2: 590, y2: 478, name: 'Servant Barracks South Wall' },
      { x1: 688, y1: 452, x2: 734, y2: 440, name: 'Servant Barracks South Wall' },
      // Vault City Acquisition Field Post walls (open doorway gap along SW->SE at [1405,398]..[1518,370])
      { x1: 1098, y1: 222, x2: 1562, y2: 118, name: 'Field Post North Wall' },
      { x1: 1562, y1: 118, x2: 1812, y2: 295, name: 'Field Post East Wall' },
      { x1: 1098, y1: 222, x2: 1340, y2: 415, name: 'Field Post West Wall' },
      { x1: 1340, y1: 415, x2: 1405, y2: 398, name: 'Field Post South Wall' },
      { x1: 1518, y1: 370, x2: 1812, y2: 295, name: 'Field Post South Wall' },
      // South perimeter turret fence (carved concrete arched gate open at [1215,780]..[1520,680])
      { x1: 15, y1: 1055, x2: 1215, y2: 780, name: 'Courtyard Security Fence' },
      { x1: 1520, y1: 680, x2: 2035, y2: 545, name: 'Courtyard Security Fence' }
    ],
    // Pixel-exact photorealistic HD roof overlays (dissolve smoothly when walking through either doorway!)
    buildings: [
      {
        id: 'barracks',
        name: 'Servant Barracks',
        style: 'stacks',
        roofImg: 'art/roof_barracks.webp',
        roofRect: [112, 130, 764, 548],
        doorSpan: [0.62, 0.86],
        roofPoly: [[138, 232], [502, 150], [734, 326], [368, 412]],
        interiorPoly: [[138, 335], [502, 232], [734, 440], [368, 535]]
      },
      {
        id: 'fieldPost',
        name: 'Acquisition Field Post',
        style: 'vault',
        roofImg: 'art/roof_fieldpost.webp',
        roofRect: [1078, 16, 1834, 428],
        doorSpan: [0.15, 0.38],
        roofPoly: [[1098, 134], [1562, 34], [1812, 192], [1340, 305]],
        interiorPoly: [[1098, 222], [1562, 118], [1812, 295], [1340, 415]]
      }
    ],
    zoneActors: [
      {
        id: 'courtyardTrader',
        name: 'Bram (Courtyard Trader)',
        skin: 'Peasant',
        x: 915, y: 695, dir: 2, scale: 0.90,
        label: 'Talk to Bram at the trade stall',
        examine: 'A weathered caravan outfitter tending a dusty canvas stall reminiscent of old Happy Harry’s yard. He is uninjured.',
        anchor: [975, 685]
      },
      {
        id: 'barracksServant',
        name: 'Nadia (Barracks Servant)',
        skin: 'Skirt',
        buildingId: 'barracks',
        x: 495, y: 390, dir: 2, scale: 0.88,
        label: 'Talk to Nadia inside the Barracks',
        examine: 'A tired Stacks laundress sitting beside the metal cots, mending a torn work tunic. She is uninjured.',
        anchor: [565, 405]
      },
      {
        id: 'fieldClerk',
        name: 'Clerk Taggart',
        skin: 'Resident',
        buildingId: 'fieldPost',
        hiddenWhen: () => typeof window.isNight2274 === 'function' && window.isNight2274(),
        x: 1585, y: 310, dir: 3, scale: 0.91,
        label: 'Talk to Clerk Taggart inside the Field Post',
        examine: 'A crisp Vault City bureaucrat tallying NCR caravan levies behind the Field Post counter. He goes off-duty after 20:00. He is uninjured.',
        anchor: [1510, 340]
      },
      {
        id: 'inspectorKrell',
        name: 'Acquisition Inspector Krell',
        skin: 'Combat',
        showWhen: () => (state?.story?.heat ?? 0) >= 4 && !state?.story?.loyaltyTestDone,
        x: 1215, y: 545, dir: 3, scale: 0.93,
        label: 'Confront Acquisition Inspector Krell',
        examine: 'An Acquisition Security inspector waving an emergency "Enclave Salvage Search" warrant outside the Field Post. He is uninjured.',
        anchor: [1135, 560]
      },
      {
        id: 'innerGateGuard',
        name: 'Sergeant Stark (Inner Gate)',
        skin: 'Combat',
        x: 615, y: 175, dir: 2, scale: 0.93,
        label: 'Talk to Sergeant Stark at the Inner City checkpoint',
        examine: 'Vault City Inner Gate Sergeant in polished Combat Armor. He inspects Day Passes and collar plates before allowing anyone into Downtown. He is uninjured.',
        anchor: [535, 195]
      }
    ],
    zoneProps: {
      stampPress: {
        buildingId: 'fieldPost',
        name: 'Official Stamp Press & Bond Desk',
        label: 'Inspect Acquisition Stamp Press',
        examine: 'A heavy brass Vault City notary press sitting beside blank travel passes and an active green CRT terminal.',
        x: 1455, y: 248,
        anchor: [1455, 345]
      }
    },
    exits: [
      {
        id: 'toDowntown',
        kind: 'town',
        label: 'INNER DOWNTOWN',
        requireAccess: 'downtown',
        x: 355, y: 82, radius: 78,
        poly: [[206, 71], [408, 21], [504, 93], [302, 143]],
        pushBack: [535, 195],
        to: 'vcDowntown',
        spawn: [365, 1215]
      },
      {
        id: 'toProcessingGate',
        kind: 'town',
        label: 'PROCESSING GATE',
        x: 145, y: 745, radius: 72,
        poly: [[30, 726], [164, 692], [260, 764], [126, 798]],
        to: 'processingGate',
        spawn: [755, 775]
      },
      {
        id: 'toStacksFromYard',
        kind: 'town',
        label: 'THE STACKS',
        x: 165, y: 940, radius: 72,
        poly: [[50, 921], [184, 887], [280, 959], [146, 993]],
        to: 'stacksTenements',
        spawn: [615, 785]
      },
      {
        id: 'toWorldMap',
        kind: 'world',
        label: 'WORLD MAP',
        x: 1715, y: 1015, radius: 85,
        poly: [[1560, 999], [1762, 949], [1870, 1031], [1668, 1081]],
        pushBack: [1445, 845]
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
        kind: 'town',
        label: 'PROCESSING GATE',
        x: 1495, y: 745, radius: 70,
        poly: [[1379, 716], [1495, 688], [1611, 774], [1495, 802]],
        to: 'processingGate',
        spawn: [315, 725]
      },
      {
        id: 'toCourtyardFromStacks',
        kind: 'town',
        label: 'OUTER COURTYARD',
        x: 615, y: 874, radius: 68,
        poly: [[485, 845], [765, 845], [725, 902], [445, 902]],
        to: 'outerCourtyard',
        spawn: [265, 925]
      }
    ]
  },

  // Brand-new Act I location: Vault 8 Maintenance Tunnels & Sealed Gecko Conduit (exact Fallout 2 trimetric!)
  maintenanceTunnels: {
    id: 'maintenanceTunnels',
    indoor: true,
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
        id: 'tunnelRunner',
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
      },
      {
        id: 'permitClerk',
        name: 'Permit Clerk Phyllis',
        skin: 'Skirt',
        x: 1935, y: 1075, dir: 3, scale: 0.89,
        label: 'Talk to Permit Clerk Phyllis (Municipal Permits)',
        examine: 'A brisk Vault City administrative clerk clutching a stack of Form 14-A and Form 14-B permit vouchers outside the Municipal Annex. She is uninjured.',
        anchor: [1865, 1110]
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
      },
      patronRegistry: {
        name: 'Vault 8 Estate Registry Kiosk',
        label: 'Inspect Estate Registry Kiosk (Citizen Arden File)',
        examine: 'A recessed brass-and-steel Vault City probate terminal set beside the Vault 8 avenue. Your late patron Citizen Arden’s estate seal is etched on Drawer 09.',
        x: 1755, y: 575,
        anchor: [1735, 635]
      }
    },
    exits: [
      {
        id: 'toCourtyardFromDowntown',
        kind: 'town',
        label: 'OUTER COURTYARD',
        x: 320, y: 1320, radius: 75,
        poly: [[120, 1310], [430, 1235], [510, 1345], [200, 1410]],
        to: 'outerCourtyard',
        spawn: [485, 175]
      },
      {
        id: 'toCouncilPlaza',
        kind: 'town',
        label: 'CENTRAL COUNCIL',
        x: 360, y: 92, radius: 75,
        poly: [[145, 50], [485, 50], [575, 135], [235, 135]],
        to: 'vcCouncil',
        spawn: [790, 765]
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
        kind: 'town',
        label: 'INNER DOWNTOWN',
        x: 895, y: 855, radius: 72,
        poly: [[715, 828], [1025, 782], [1080, 892], [770, 902]],
        to: 'vcDowntown',
        spawn: [465, 200]
      }
    ]
  },

  // Playable Central Council Auction Chamber Interior (1672x941 cutaway — Live Lot #09 Second Auction!)
  vcCouncilChamber: {
    id: 'vcCouncilChamber',
    indoor: true,
    title: 'Vault City — Central Council Chamber & Auction Hall (2274)',
    plate: 'art/vc_council_chamber.webp',
    width: 1672,
    height: 941,
    actorSize: 136,
    gridYStart: 270,
    start: [940, 530],
    walkPoly: [
      [375, 415], [525, 375], [585, 440], [925, 365],
      [965, 290], [1055, 315], [1330, 535], [775, 685]
    ],
    blockedPolys: [
      [[758, 375], [848, 375], [848, 455], [758, 455]] // Brass auction gavel lectern
    ],
    zoneActors: [
      {
        id: 'auctionClerk',
        name: 'Senior Auction Clerk Parris',
        skin: 'Resident',
        x: 730, y: 405, dir: 2, scale: 0.90,
        label: 'Step before Auction Clerk Parris (Begin Lot #09)',
        examine: 'Vault City’s senior probate auctioneer standing beside the brass gavel lectern for Lot #09 — your UNVERIFIED Vault 13 bond. He is uninjured.',
        anchor: [835, 485]
      },
      {
        id: 'chamberMarsh',
        name: 'Councilor Adeline Marsh (Reformist)',
        skin: 'Resident',
        x: 562, y: 345, dir: 2, scale: 0.89,
        label: 'Speak with Councilor Adeline Marsh at the dais',
        examine: 'Reformist Councilwoman holding Citizen Arden’s estate docket beside the left council dais. She watches the gavel intently. She is uninjured.',
        anchor: [635, 455]
      },
      {
        id: 'chamberCorvus',
        name: 'Councilor Corvus (First-Citizen Bloc)',
        skin: 'Resident',
        x: 925, y: 325, dir: 3, scale: 0.90,
        label: 'Speak with Hardliner Councilor Corvus',
        examine: 'A stern Lynette-school Councilor wearing pristine Vault City blue beside the council dais, ready to liquidate your bond into permanent outer-wall labor. He is uninjured.',
        anchor: [905, 415]
      },
      {
        id: 'chamberRook',
        name: 'Deputy Commissioner Elias Rook (NCR)',
        skin: 'Leather',
        x: 1135, y: 452, dir: 4, scale: 0.90,
        label: 'Speak with NCR Observer Deputy Commissioner Rook',
        examine: 'NCR Annexation Commissioner observing Lot #09 from behind the velvet stanchion rail with a diplomatic pouch. He is uninjured.',
        anchor: [1035, 475]
      }
    ],
    zoneProps: {
      auctionLectern: {
        name: 'Lot #09 Auction Floor — Golden Skylight',
        label: 'Step onto the Auction Floor for Lot #09',
        examine: 'Warm sunlight streams through the golden geodesic skylight onto the central slate floor. Stepping forward convenes the Second Auction.',
        x: 805, y: 425,
        anchor: [835, 485]
      },
      chamberHatch: {
        name: 'Service Maintenance Escape Hatch',
        label: 'Inspect rear Maintenance Escape Hatch',
        examine: 'A heavy hazard-striped service floor hatch connecting directly to Vault 8’s Maintenance Tunnels beneath the Council dome.',
        x: 535, y: 475,
        anchor: [585, 485]
      },
      chamberRelay: {
        name: 'Council Floodlight & Shutter Relay Console',
        label: 'Inspect Council Floodlight Relay Console',
        examine: 'Emerald-screen Vault City power panel tied straight to Gecko’s incoming grid line and the Courtyard security floodlights.',
        x: 1015, y: 245,
        anchor: [1015, 345]
      },
      chamberExitDoor: {
        name: 'Central Council Ribbed Silver Airlock',
        label: 'Exit back to Central Council Plaza',
        examine: 'Brushed-silver double airlock leading back out onto Central Council Plaza.',
        x: 1085, y: 585,
        anchor: [990, 555]
      }
    },
    exits: []
  }
};
