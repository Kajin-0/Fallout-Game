'use strict';
// === Servants of the Gate — Multi-Zone Map, Building Roof Cutaway, Exit Grid & Wall LOS Registry ===
// Supports arbitrary large scrolling Fallout 2 maps (e.g. 2600x1480+) with walk-in roof cutaways and wall LOS!

window.SERVANTS_ZONES = {
  processingGate: {
    id: 'processingGate',
    title: 'Vault City — Servant Processing & The Stacks Gate',
    plate: 'art/vc_processing_gate.webp',
    width: 1672,
    height: 941,
    start: [690, 665],
    portraitStart: [760, 630],
    walkPoly: [
      [355, 445], [565, 405], [965, 525], [1085, 585],
      [1135, 650], [1285, 710], [1485, 815], [1495, 895],
      [1180, 915], [760, 915], [540, 815], [465, 715],
      [255, 625], [275, 515]
    ],
    // Solid LOS-blocking walls (Concrete Guard Booth blocks shooting straight through it!)
    walls: [
      { x1: 1150, y1: 455, x2: 1320, y2: 530, name: 'Concrete Guard Booth' },
      { x1: 1150, y1: 455, x2: 1150, y2: 615, name: 'Concrete Guard Booth' },
      { x1: 1150, y1: 615, x2: 1320, y2: 655, name: 'Concrete Guard Booth' }
    ],
    // Classic Fallout 2 glowing red-brown Exit Grid to the large scrolling Outer Courtyard!
    exits: [
      {
        id: 'toCourtyard',
        label: 'COURTYARD',
        x: 865, y: 885, radius: 56,
        hexes: [[823, 885], [865, 865], [907, 885]],
        to: 'outerCourtyard',
        spawn: [1280, 1220]
      }
    ],
    foePos: [1435, 845],
    targets: {
      dose: {
        name: 'Toma (Dying Servant)',
        label: 'Check dying servant in alcove',
        examine: 'A battered servant slumps against the corrugated wall near the lockers, clutching something brass.',
        x: 345, y: 465,
        box: [285, 395, 395, 515],
        anchor: [385, 495]
      },
      cache: {
        name: "Connar's Locker",
        label: "Open Connar's Locker",
        examine: 'A dented grey double-door locker tucked behind the Stacks tarps. A fresh scratch marks the brass keyhole.',
        x: 422, y: 342,
        box: [378, 272, 468, 412],
        anchor: [465, 455]
      },
      pump: {
        name: 'Stacks Storm Grate',
        label: 'Inspect storm grate',
        examine: 'A rusted iron drainage grate sunk into the courtyard concrete. Cold air drifts up from the Vault 8 maintenance tunnels below.',
        x: 585, y: 525,
        box: [540, 492, 632, 562],
        anchor: [615, 565]
      },
      keeper: {
        name: 'Gate Guard Vance',
        label: 'Talk to Gate Guard Vance',
        examine: 'A Vault City guard in brushed Combat Armor. His hand rests near his scanner and baton.',
        x: 1125, y: 585,
        box: [1065, 390, 1185, 600],
        anchor: [1035, 610]
      },
      hatch: {
        name: 'Servant Processing Gate',
        label: 'Enter Servant Processing Annex',
        examine: 'Heavy riveted iron gate leading to the Vault 08 Servant Processing doors. Requires clearance or a convincing pretext.',
        x: 1035, y: 450,
        box: [935, 345, 1145, 520],
        anchor: [975, 548]
      },
      console: {
        name: 'Checkpoint ID Terminal',
        label: 'Inspect Checkpoint Terminal',
        examine: 'A green-phosphor Vault City registry terminal beside a collar-plate ID scanner.',
        x: 1335, y: 635,
        box: [1285, 565, 1435, 720],
        anchor: [1255, 718]
      }
    }
  },

  processingAnnex: {
    id: 'processingAnnex',
    title: 'Vault City — Servant Processing Annex & Maintenance Corridor',
    plate: 'art/vc_processing_annex.webp',
    width: 1672,
    height: 941,
    start: [675, 610],
    walkPoly: [
      [530, 455], [755, 345], [1045, 435], [1165, 385],
      [1365, 475], [1235, 585], [1345, 650], [955, 815],
      [455, 595]
    ],
    fittings: {
      hatch: {
        name: 'Armored Exit Door',
        label: 'Return to Courtyard & Stacks Gate',
        examine: 'Heavy hazard-striped armored door opening back onto the Servant Processing yard.',
        x: 435, y: 695,
        box: [305, 560, 565, 845],
        anchor: [545, 595]
      },
      console: {
        name: 'Acquisition Intake Terminal',
        label: 'Access Acquisition Intake Terminal',
        examine: 'Green CRT terminal beside olive-drab bond filing cabinets. Active raid schedules and bond ledgers sit open on the counter.',
        x: 475, y: 350,
        box: [300, 215, 685, 485],
        anchor: [625, 485]
      },
      pump: {
        name: 'Sealed Gecko Conduit Grate',
        label: 'Inspect Sealed Conduit Hatch',
        examine: 'Recessed heavy floor grate bordered in yellow-and-black hazard paint. Connects directly to the old Gecko power & water service tunnels.',
        x: 1190, y: 420,
        box: [1045, 295, 1345, 515],
        anchor: [1065, 495]
      }
    }
  },

  // Large 2600x1480 multi-screen scrolling Fallout 2 zone with 2 walk-in roof-cutaway buildings & wall LOS!
  outerCourtyard: {
    id: 'outerCourtyard',
    title: 'Vault City — Outer Courtyard (Scrolling Multi-Building Zone)',
    plate: 'art/vc_outer_courtyard.webp',
    width: 2600,
    height: 1480,
    start: [1280, 1140],
    walkPoly: [
      [180, 240], [2420, 240], [2420, 1350], [180, 1350]
    ],
    // Solid walls around both walk-in buildings (leaving south doorways open at x=608..736 and x=1828..1962!)
    walls: [
      // Servant Barracks walls
      { x1: 318, y1: 306, x2: 972, y2: 306, name: 'Servant Barracks North Wall' },
      { x1: 326, y1: 306, x2: 326, y2: 676, name: 'Servant Barracks West Wall' },
      { x1: 964, y1: 306, x2: 964, y2: 676, name: 'Servant Barracks East Wall' },
      { x1: 318, y1: 674, x2: 608, y2: 674, name: 'Servant Barracks South Wall' },
      { x1: 736, y1: 674, x2: 972, y2: 674, name: 'Servant Barracks South Wall' },
      // Acquisition Field Post walls
      { x1: 1548, y1: 336, x2: 2272, y2: 336, name: 'Field Post North Wall' },
      { x1: 1556, y1: 336, x2: 1556, y2: 706, name: 'Field Post West Wall' },
      { x1: 2264, y1: 336, x2: 2264, y2: 706, name: 'Field Post East Wall' },
      { x1: 1548, y1: 704, x2: 1828, y2: 704, name: 'Field Post South Wall' },
      { x1: 1962, y1: 704, x2: 2272, y2: 704, name: 'Field Post South Wall' }
    ],
    // Keep walkable hexes off top of solid walls & furniture rows
    wallBoxes: [
      [300, 285, 985, 425],   // Barracks north wall + bunks
      [1530, 315, 2285, 455]  // Field Post north wall + desk/cabinets
    ],
    // Seamless Fallout 2 building roof cutaways (walk through doorway -> roof smoothly fades away!)
    buildings: [
      {
        id: 'barracks',
        name: 'Servant Barracks',
        style: 'stacks',
        roofLabel: 'STACKS BARRACKS',
        roofRect: [314, 292, 976, 686],
        interiorPoly: [[332, 312], [958, 312], [958, 676], [332, 676]]
      },
      {
        id: 'fieldPost',
        name: 'Acquisition Field Post',
        style: 'vault',
        roofLabel: 'VC ACQUISITION POST',
        roofRect: [1544, 322, 2276, 716],
        interiorPoly: [[1562, 342], [2258, 342], [2258, 706], [1562, 706]]
      }
    ],
    // Classic Exit Grid back to Servant Processing & The Stacks Gate
    exits: [
      {
        id: 'toProcessingGate',
        label: 'STACKS GATE',
        x: 1280, y: 1315, radius: 64,
        hexes: [[1238, 1315], [1280, 1295], [1322, 1315]],
        to: 'processingGate',
        spawn: [865, 805]
      }
    ]
  }
};
