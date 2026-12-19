'use strict';
// === Servants of the Gate — Multi-Zone Map & Landmark Registry ===
// Every zone uses a 1672x941 isometric plate, a walkable polygon, and named interactive hotspots.
// Add new Act I / Act II zones (courtyard, stacks, tunnels, gecko, den, modoc...) right here!

window.SERVANTS_ZONES = {
  processingGate: {
    id: 'processingGate',
    title: 'Vault City — Servant Processing & The Stacks Gate',
    plate: 'art/vc_processing_gate.webp',
    start: [690, 665],
    portraitStart: [760, 630],
    // Walkable cracked concrete courtyard & Stacks forecourt polygon (1672x941)
    walkPoly: [
      [355, 445], [565, 405], [965, 525], [1085, 585],
      [1135, 650], [1285, 710], [1485, 815], [1495, 895],
      [1180, 915], [760, 915], [540, 815], [465, 715],
      [255, 625], [275, 515]
    ],
    // Optional perimeter Radscorpion at lower-right fence breach (passive unless provoked or approached closely)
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
    start: [675, 610],
    // Walkable scuffed tiled floor inside the cutaway room (1672x941)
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
  }
};
