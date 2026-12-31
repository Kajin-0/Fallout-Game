'use strict';
// === Servants of the Gate — Authentic Fallout 2 Trimetric Multi-Zone Registry ===
// All 5 Act I plates aligned to Fallout 2's exact trimetric eigenbasis (+14.04 deg NW-SE, -36.87 deg NE-SW, 84x32 hexes).

// Scene details have a Look surface only. Rectangles are in native plate coordinates.
function sceneDetail(name,x,y,w,h,examine,extra={}) {
  return {name,label:'Look at '+name,x,y,hit:[w,h],examine,look:true,...extra};
}

// The document compiler reads the same registry in a browser or Node.
;(typeof window==='undefined'?globalThis:window).SERVANTS_ZONES = {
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
      [1555, 578], [1615, 645], [1610, 916], [58, 916],
      [58, 620], [260, 560]
    ],
    checkEdges: true,
    blockedPolys: [
      [[574,307],[661,320],[661,357],[574,345]], // Connar's steel locker
      [[249,394],[291,419],[288,484],[245,507]] // Corner of the loading shack
    ],
    // Solid LOS-blocking walls aligned strictly to trimetric guard booth & perimeter fence
    walls: [
      { x1: 1195, y1: 425, x2: 1355, y2: 465, name: 'Concrete Guard Booth' },
      { x1: 1355, y1: 605, x2: 1430, y2: 545, name: 'Concrete Guard Booth' },
      { x1: 1195, y1: 425, x2: 1195, y2: 565, name: 'Concrete Guard Booth' },
      { x1: 1195, y1: 565, x2: 1355, y2: 605, name: 'Concrete Guard Booth' },
      { x1: 1355, y1: 465, x2: 1430, y2: 545, name: 'Concrete Guard Booth' },
      { x1: 540, y1: 318, x2: 955, y2: 420, name: 'Perimeter Razor-Wire Fence' }
    ],
    // Authentic Fallout 2 continuous GREEN in-town exit grid carpets (flush to road margins & corners)
    exits: [
      {
        id: 'toCourtyard',
        kind: 'town',
        label: 'OUTER COURTYARD',
        x: 560, y: 904, radius: 74,
        poly: [[385, 862], [835, 966], [780, 1028], [330, 924]],
        to: 'outerCourtyard',
        spawn: [265, 715]
      },
      {
        id: 'toStacks',
        kind: 'town',
        label: 'THE STACKS',
        x: 90, y: 742, radius: 70,
        poly: [[-20, 646], [148, 690], [64, 822], [-104, 778]],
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
    checkEdges: true,
    blockedPolys: [[[558,245],[898,264],[909,310],[798,357],[563,301]]], // Annex intake desk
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
    // Freight lane, with a faster stretch across the open plaza.
    // Each stop gives world X, Y, seconds to look around and optional running.
    dogStops: [[873,530,2.2], [999,434,1.1], [1503,434,1.9,true],
      [1587,498,.8], [1461,594,1.4], [1293,466,1.1], [957,466,2.6]],
    walkPoly: [
      [35, 35], [2010, 35], [2010, 545], [1515, 675],
      [2015, 1065], [2015, 1118], [1565, 1118], [1225, 795],
      [35, 1045]
    ],
    // Keep walkable hexes off the trade stall, interior cots/counter, and perimeter turret pedestals
    checkEdges: true,
    solidPolys: [3, 4, 5], // Full-height obstacles in blockedPolys. Furniture stays low.
    blockedPolys: [
      [[435, 600], [925, 600], [925, 815], [435, 815]],      // Bram's caravan trade stall, crates & hitching posts
      [[145, 295], [515, 200], [665, 315], [290, 415]],      // Barracks interior metal cots & barrels
      [[1150, 170], [1565, 85], [1765, 230], [1335, 315]],   // Field Post steel counter, CRT, cabinets & rifle racks
      [[990, 665], [1125, 665], [1125, 785], [990, 785]],    // West perimeter auto-turret pedestal
      [[1505, 535], [1625, 535], [1625, 650], [1505, 650]],  // East perimeter auto-turret pedestal
      [[1840,353],[1887,413],[2048,377],[2048,128],[1840,165]], // Tavern front, including the door jamb
      [[1666,513],[1875,474],[1880,540],[1676,591]],            // Freight rail and cattle (east sandy yard, clear of turret, fence & intersection)
      [[88,337],[139,322],[167,375],[95,388]],                 // Oil drums
      [[218,435],[293,410],[350,499],[287,519]],
      [[347,485],[427,475],[444,536],[373,551]],
      // The backs and gables project above the ground wall segments.
      [[128,222],[508,137],[749,319],[749,447],[502,232],[138,335]],
      [[110,235],[138,335],[368,535],[295,512],[110,354]],
      [[1082,145],[1562,29],[1820,200],[1820,303],[1562,118],[1098,222]],
      [[1082,145],[1098,222],[1340,415],[1264,394],[1082,239]]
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
        id: 'courtyardTrader', appearance: 'D',
        name: 'Bram (Courtyard Trader)',
        skin: 'Peasant',
        x: 915, y: 695, dir: 2, scale: 0.90,
        label: 'Talk to Bram at the trade stall',
        examine: 'A weathered caravan outfitter tending a dusty canvas stall reminiscent of old Happy Harry’s yard. He is uninjured.',
        anchor: [975, 685]
      },
      {
        id: 'caravanMira',
        name: 'Mira (Caravan Hand)',
        skin: 'Vault13Female',
        x: 1045, y: 519, dir: 3, scale: 0.90,
        label: 'Talk to Mira by the freight lane',
        examine: 'A freight hand in olive coveralls. Her brass token bears the stamp of a Redding caravan.',
        anchor: [980, 536]
      },
      {
        id: 'barracksServant',
        name: 'Nadia (Barracks Servant)',
        skin: 'PrimitiveFemale',
        buildingId: 'barracks',
        x: 503, y: 364, dir: 2, scale: 0.88,
        label: 'Talk to Nadia inside the Barracks',
        examine: 'A laundress sorts numbered bundles beside the cots. A brass tag at her wrist reads “Barracks laundry • return at count.” She is uninjured.',
        anchor: [621, 402]
      },
      {
        id: 'fieldClerk',
        name: 'Clerk Taggart',
        skin: 'Peasant', appearance: 'B',
        buildingId: 'fieldPost',
        hiddenWhen: () => typeof window.isNight2274 === 'function' && window.isNight2274(),
        x: 1585, y: 310, dir: 3, scale: 0.91,
        label: 'Talk to Clerk Taggart inside the Field Post',
        examine: 'A stiff Vault City clerk tracking caravan fees behind the Field Post counter. He knocks off after 20:00. He is uninjured.',
        anchor: [1510, 340]
      },
      {
        id: 'inspectorKrell',
        name: 'Acquisition Inspector Krell',
        skin: 'Combat',
        showWhen: () => (state?.story?.heat ?? 0) >= 4 && !state?.story?.loyaltyTestDone,
        x: 1215, y: 545, dir: 3, scale: 0.93,
        label: 'Confront Acquisition Inspector Krell',
        examine: 'A Vault City security inspector waving an emergency search warrant outside the Field Post, itching for an excuse to arrest someone. He is uninjured.',
        anchor: [1135, 560]
      },
      {
        id: 'followersMedic',
        name: 'Dr. Lin (Followers Medic)',
        skin: 'Skirt',
        x: 755, y: 525, dir: 2, scale: 0.89,
        label: 'Talk to Dr. Lin (Followers of the Apocalypse)',
        examine: 'An exhausted Followers of the Apocalypse medic tending an improvised field kit outside the Servant Barracks. She looks past your blue suit straight at your face. She is uninjured.',
        anchor: [815, 540]
      },
      {
        id: 'innerGateGuard',
        name: 'Sergeant Stark (Inner Gate)',
        skin: 'Combat',
        x: 615, y: 175, dir: 2, scale: 0.93,
        label: 'Talk to Sergeant Stark at the Inner City checkpoint',
        examine: 'Vault City Inner Gate Sergeant in polished Combat Armor. He inspects Day Passes and collar plates before allowing anyone into Downtown. He is uninjured.',
        anchor: [537, 146]
      },
      // Day 2 Visiting Regional Caravan (Reno-Mojave weather & special trade stock!)
      {
        id: 'caravanScout',
        name: 'Caravan Master (Redding–Mojave Run)',
        skin: 'Leather',
        showWhen: () => (state?.story?.day || 1) >= 2,
        x: 1335, y: 608, dir: 3, scale: 0.91,
        label: 'Talk to the Visiting Regional Caravan Master',
        examine: 'A road-dusted long-haul caravan master freshly arrived on Day 2 from Redding, New Reno, and the Mojave border. He is uninjured.',
        anchor: [1315, 655]
      },
      {
        id: 'day2Guard',
        name: 'Caravan Guard',
        ambientRole: 'caravanGuard',
        skin: 'Jacket',
        showWhen: () => (state?.story?.day || 1) >= 2,
        x: 1465, y: 610, dir: 3, scale: 0.90,
        label: 'Caravan Guard',
        examine: 'A dusty hired caravan guard resting beside the newly arrived Redding freight packs. He is uninjured.',
        anchor: [1395, 650]
      },
      // Authentic Fallout 2 unnamed generic Outer Courtyard crowd (NO Vault skins here — Courtyard residents, servants, caravan guards & perimeter guards!)
      {
        id: 'yardRes1',
        name: 'Courtyard Resident',
        ambientRole: 'resident',
        skin: 'Peasant', appearance: 'A',
        x: 910, y: 340, dir: 1, scale: 0.88,
        // Keep the dog’s freight lane and the Field Post approach clear.
        patrol: [[835, 340], [1115, 340], [1015, 275]],
        label: 'Courtyard Resident',
        examine: 'A sunburned wastelander scraping by outside Vault City’s walls for the promise of turret protection. He is uninjured.',
        anchor: [910, 378]
      },
      {
        id: 'yardRes2',
        name: 'Courtyard Resident',
        ambientRole: 'resident',
        skin: 'Skirt',
        x: 560, y: 880, dir: 1, scale: 0.87,
        patrol: [[485, 880], [835, 865]],
        label: 'Courtyard Resident',
        examine: 'A dusty Courtyard settler carrying a patched water jug along the southern wall. She is uninjured.',
        anchor: [560, 845]
      },
      {
        id: 'yardServ1',
        name: 'Servant',
        ambientRole: 'servant',
        skin: 'Vest',
        x: 345, y: 615, dir: 2, scale: 0.88,
        patrol: [[315, 615], [520, 565]],
        label: 'Servant',
        examine: 'A bonded Courtyard laborer hauling ration crates between the Servant Barracks and the main lane. She is uninjured.',
        anchor: [390, 625]
      },
      {
        id: 'yardCaravan1',
        name: 'Caravan Guard',
        ambientRole: 'caravanGuard',
        skin: 'Leather',
        x: 1027, y: 580, dir: 2, scale: 0.90,
        label: 'Caravan Guard',
        examine: 'A hired brahmin-trail guard watching the Courtyard trade stalls with a hand near his belt. He is uninjured.',
        anchor: [955, 635]
      },
      {
        id: 'yardCaravan2',
        name: 'Caravan Guard',
        ambientRole: 'caravanGuard',
        skin: 'Jacket',
        x: 1320, y: 570, dir: 3, scale: 0.90,
        patrol: [[1270, 566], [1420, 532]],
        label: 'Caravan Guard',
        examine: 'A weathered caravan scout pacing the gravel road north of the southern arch gate. He is uninjured.',
        anchor: [1225, 665]
      },
      {
        id: 'yardGuard1',
        name: 'Vault City Guard',
        ambientRole: 'guard',
        skin: 'Combat',
        x: 1650, y: 392, dir: 3, scale: 0.92,
        // Patrol the paved east lane north of the freight rail & east turret.
        patrol: [[1635, 396], [1830, 348]],
        label: 'Vault City Guard',
        examine: 'A Vault City patrol guard in clean Combat Armor sweeping the eastern Courtyard perimeter. He is uninjured.',
        anchor: [1610, 420]
      },
      {
        id: 'yardGuard2',
        name: 'Vault City Guard',
        ambientRole: 'guard',
        skin: 'Combat',
        x: 785, y: 185, dir: 2, scale: 0.92,
        label: 'Vault City Guard',
        examine: 'A disciplined Vault City gate sentry backing up Sergeant Stark along the northern wall. He is uninjured.',
        anchor: [765, 245]
      },
      {
        id: 'yardLockdown1',
        name: 'Vault City Rapid-Response Guard',
        ambientRole: 'guard',
        skin: 'Combat',
        showWhen: () => !!state?.story?.vcLockdown,
        x: 1055, y: 455, dir: 2, scale: 0.93,
        label: 'Vault City Rapid-Response Guard',
        examine: 'Heavily armed Vault City Security trooper deployed under citywide murder lockdown with a combat shotgun raised. He is uninjured.',
        anchor: [1035, 500]
      },
      {
        id: 'yardLockdown2',
        name: 'Vault City Rapid-Response Guard',
        ambientRole: 'guard',
        skin: 'Combat',
        showWhen: () => !!state?.story?.vcLockdown,
        x: 1390, y: 625, dir: 3, scale: 0.93,
        label: 'Vault City Rapid-Response Guard',
        examine: 'Vault City Security reinforcement locking down the Courtyard south road with a 10mm SMG. He is uninjured.',
        anchor: [1345, 655]
      }
    ],
    zoneProps: {
      stampPress: {
        buildingId: 'fieldPost',
        name: 'Official Stamp Press & Bond Desk',
        label: 'Inspect Acquisition Stamp Press',
        examine: 'A heavy brass Vault City stamp press sitting beside blank travel passes and a humming green terminal.',
        x: 1455, y: 248,
        anchor: [1455, 345]
      },
      courtyardAutoDoc: {
        name: "Dr. Andrew's Old Auto-Doc",
        label: 'Inspect Courtyard Field Auto-Doc',
        examine: 'A scuffed, jury-rigged pre-war Auto-Doc tucked beneath the Barracks eaves — originally Dr. Andrew’s Courtyard clinic machine from decades ago.',
        x: 702, y: 448, hit: [64, 78],
        scenery: [['art/courtyard_autodoc.webp', 654, 396, 96, 102, 480]],
        anchor: [734, 512]
      },
      courtyardBountyBoard: {
        name: 'Courtyard Bounty & Odd-Jobs Post',
        label: 'Check Courtyard Bounty & Odd-Jobs Board',
        examine: 'A weathered timber notice board nailed with Vault City standing hazard bounties, caravan odd-jobs, and NCR freight notices right beside Bram’s trade stall.',
        x: 870, y: 570, hit: [84, 96],
        scenery: [['art/courtyard_bounty_board.webp', 816, 512, 114, 126, 614]],
        anchor: [936, 614]
      },
      packRail: sceneDetail('freight crates',1711,535,82,89,
        'Redding ore stamps under a newer coat of paint. The teamsters have worn the hitching rail smooth.',{
          scenery:[['art/redding_freight.webp',1638,390,298,216,523]]}),
      packBrahmin: sceneDetail('pack brahmin',1797,471,155,137,
        'One head chews while the other keeps an eye on the road. A short lead ties her to the freight rail.',{
          showWhen:()=>state.story.day>=2,
          scenery:[['art/hitch_shadow.webp',1638,390,298,216,524],['art/brahmin0.webp',1656,335,256,256,548]]}),
      canvasStall: sceneDetail('canvas awning',692,638,260,83,'The sun has eaten through two layers of canvas. You can count the patches from here.'),
      bramBarrels: sceneDetail('trading barrels',570,784,94,72,'One bung smells of lamp oil, the other of vinegar.'),
      fenceDrums: sceneDetail('rusted drums',259,449,66,82,'Cut open for trash fires. The nearest one still holds a little heat.'),
      spittoonDoor: {
        name: 'The Spittoon — Courtyard Tavern Lane',
        label: 'Enter The Spittoon (Courtyard Bar)',
        examine: 'Light spills past a swinging door. You hear dice rattling in a tin cup.',
        x: 1969, y: 308, hit:[129,173],
        scenery:[['art/spittoon_entry.webp',1826,144,222,294,394]],
        anchor: [1965, 434]
      },
      ridgeTrailProp: {
        name: 'Northern Perimeter Ridge Trail (Relay 04)',
        label: 'Follow Northern Ridge Trail toward Relay 04',
        examine: 'A rutted canyon track winding north-east past the Courtyard fence toward the high red-rock ridge where a faint pre-war military radio signal loops on the wind.',
        x: 1028, y: 82,
        anchor: [1041, 146]
      }
    },
    exits: [
      {
        id: 'toDowntown',
        kind: 'town',
        label: 'INNER DOWNTOWN',
        requireAccess: 'downtown',
        x: 345, y: 62, radius: 78,
        poly: [[115, 22], [435, -58], [525, 42], [205, 122]],
        pushBack: [535, 195],
        to: 'vcDowntown' // Use the district start, clear of the south exit carpet.
      },
      {
        id: 'toProcessingGate',
        kind: 'town',
        label: 'PROCESSING GATE',
        x: 96, y: 742, radius: 72,
        poly: [[-35, 680], [140, 636], [210, 768], [35, 812]],
        to: 'processingGate',
        spawn: [755, 775]
      },
      {
        id: 'toStacksFromYard',
        kind: 'town',
        label: 'THE STACKS',
        x: 92, y: 932, radius: 72,
        poly: [[-35, 882], [145, 838], [198, 952], [18, 996]],
        to: 'stacksTenements',
        spawn: [615, 785]
      },
      {
        id: 'toWorldMap',
        kind: 'world',
        label: 'WORLD MAP',
        x: 1815, y: 1068, radius: 85,
        poly: [[1465, 1112], [1985, 982], [2170, 1152], [1650, 1282]],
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
      [1135, 365], [1485, 515], [1615, 625], [1615, 914],
      [115, 914], [125, 595]
    ],
    blockedPolys: [
      [[555, 290], [835, 290], [835, 455], [555, 455]] // Communal picnic table & cookfire barrel
    ],
    walls: [
      { x1: 875, y1: 185, x2: 1265, y2: 395, name: 'Tenement Cinderblock Wall' }
    ],
    zoneActors: [
      {
        id: 'scrapRat', skin: 'Rat', name: 'Scrap rat',
        x: 201, y: 799, dir: 0, label: 'Attack the rat by the discarded tires',
        examine: 'The nest smells of rancid fat.'
      },
      {
        id: 'ragRat', skin: 'Rat', name: 'Nest rat',
        x: 327, y: 767, dir: 4, label: 'Attack the rat in the rags',
        examine: 'Something has shredded the old sacking.'
      },
      {
        id: 'tessaStacks',
        name: 'Tessa (Ledger Scribe)',
        skin: 'Skirt',
        x: 525, y: 425, dir: 2, scale: 0.88,
        label: 'Talk to Tessa by the cookfire table',
        examine: 'One of Marta Kowalski’s scribes, copying servant petition sheets by lantern light beside the cookfire. She is uninjured.',
        anchor: [480, 470]
      },
      {
        id: 'ricoStacks',
        name: 'Rico (Gate Lookout)',
        skin: 'PrimitiveMale',
        x: 1185, y: 565, dir: 3, scale: 0.90,
        label: 'Talk to Rico beside the cellar hatch',
        examine: 'A broad-shouldered water carrier. His shift tally is full but he still watches the street beside the rain barrel. He is uninjured.',
        anchor: [1120, 605]
      },
      {
        id: 'vexStacks',
        name: 'Vex (Bell Runner)',
        skin: 'LongHairJacket',
        x: 365, y: 555, dir: 1, scale: 0.91,
        label: 'Talk to Vex near the salvage shack',
        examine: 'One of Roxy’s loyal Bell runners checking a crate of salvaged conduit fuses outside the tool shed. He is uninjured.',
        anchor: [440, 585]
      },
      {
        id: 'joraStacks',
        name: 'Della (Modoc Farmhand)',
        skin: 'Skirt',
        showWhen: () => !!state?.story?.joraFreed && !state.story.dellaLeft &&
          !['soldJora','joraHidden'].includes(state.story.dornResolved) &&
          state.companion?.id !== 'jora' && !state.party?.some(a=>a.id==='jora') &&
          !window.frontierExit?.held?.('jora') && !isNpcDead('prisonerJora','vcDowntown'),
        x: 780, y: 485, dir: 3, scale: 0.86,
        label: 'Talk to Della warming by the cookfire',
        examine: 'Della from Modoc, breathing free air beside the Stacks cookfire after escaping the Corrections Center. She is uninjured.',
        anchor: [835, 520]
      },
      {
        id: 'tomaStacks',
        name: 'Toma (Recovered Stacks Servant)',
        skin: 'Peasant', appearance: 'B',
        showWhen: () => !!state?.story?.tomaSaved,
        x: 615, y: 505, dir: 1, scale: 0.88,
        label: 'Talk to Toma resting by the Stacks cookfire',
        examine: 'Toma — stabilized and patched up after you saved his life on Day 1 beneath the shack awning. He owes you everything. He is uninjured.',
        anchor: [665, 535]
      },
      // Bustling unnamed Stacks Servant community
      {
        id: 'stServant1',
        name: 'Servant',
        ambientRole: 'servant',
        skin: 'Peasant', appearance: 'A',
        x: 495, y: 685, dir: 1, scale: 0.88,
        patrol: [[455, 685], [825, 665]],
        label: 'Servant',
        examine: 'A tired Stacks servant carrying laundry and ration tins across the communal yard. He is uninjured.',
        anchor: [535, 725]
      },
      {
        id: 'stServant2',
        name: 'Edie Vale',
        ambientRole: 'servant',
        skin: 'Skirt',
        x: 275, y: 715, dir: 1, scale: 0.87,
        label: 'Talk to Edie Vale',
        examine: 'A woman folding a dress into a pillowcase. She tests the drawstring against her wrist.',
        anchor: [335, 725]
      },
      {
        id: 'stServant3',
        name: 'Servant',
        ambientRole: 'servant',
        skin: 'Vest',
        x: 1095, y: 705, dir: 3, scale: 0.89,
        patrol: [[1055, 705], [1345, 715]],
        label: 'Servant',
        examine: 'An off-shift servant pacing the east tenement lane, listening for patrol boots. She is uninjured.',
        anchor: [1125, 745]
      },
      {
        id: 'stServant4',
        name: 'Servant',
        ambientRole: 'servant',
        skin: 'Peasant', appearance: 'D',
        x: 945, y: 420, dir: 3, scale: 0.88,
        label: 'Servant',
        examine: 'An older bondservant reading the pinned flyers on the Stacks community board. He is uninjured.',
        anchor: [905, 455]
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
        x: 1585, y: 742, radius: 70,
        poly: [[1515, 650], [1740, 594], [1820, 815], [1595, 871]],
        to: 'processingGate',
        spawn: [315, 725]
      },
      {
        id: 'toCourtyardFromStacks',
        kind: 'town',
        label: 'OUTER COURTYARD',
        x: 415, y: 902, radius: 72,
        poly: [[215, 845], [665, 948], [610, 1020], [160, 917]],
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
        id: 'tunnelRunner', appearance: 'B',
        name: 'Trix (Gate Tunnel Runner)',
        skin: 'Jacket',
        hiddenWhen: () => state?.companion?.id === 'bex' || window.frontierExit?.held?.('bex') || isNpcDead('bexCistern','vcOverflowCistern'),
        x: 610, y: 295, dir: 2, scale: 0.89,
        label: 'Talk to Trix by the tunnel bulkhead',
        examine: 'A chalk-dusted runner. A holstered 10mm rides high on his belt. He is uninjured.',
        anchor: [665, 345]
      },
      {
        id: 'tunnelLurker',
        name: 'Griggs (Tunnel Scavenger)',
        skin: 'Leather',
        x: 745, y: 365, dir: 3, scale: 0.91,
        label: 'Confront Griggs in the tunnel corridor',
        examine: 'A scarred wasteland scavenger in patched leather armor with a 10mm pistol resting across his knee, eyeing Connar’s old crates like they belong to him. He is uninjured.',
        anchor: [690, 395]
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
        examine: 'Heavy recessed iron grate with a steel maintenance ladder rising straight into Old Sneed’s cellar trapdoor.',
        x: 545, y: 558,
        anchor: [615, 535]
      },
      annexLadder: {
        name: 'Processing Annex Conduit Shaft',
        label: 'Climb shaft into Servant Processing Annex',
        examine: 'A vertical service riser leading directly beneath the Servant Processing Annex floor grate.',
        x: 925, y: 348,
        anchor: [895, 390]
      },
      cisternDoor: {
        name: 'Vault 8 North Overflow Cistern Bulkhead',
        label: 'Enter Vault 8 North Overflow Cistern (Radscorpion Den)',
        examine: 'A scarred oval steel bulkhead scratched with Connar’s 2268 chalk tally marks. Wet clicking echoes beyond the iron grates.',
        x: 435, y: 585,
        anchor: [495, 575]
      }
    },
    exits: []
  },

  // Modern HD 2048x1152 Vault City Inner Downtown, L-Shaped Corrections Center & Vault 8 Entry (Yard Scale Standard 148)
  vcDowntown: {
    id: 'vcDowntown',
    title: 'Vault City — Inner Downtown, Corrections Center & Vault 8 Entry',
    plate: 'art/vc_downtown.webp',
    width: 2048,
    height: 1152,
    actorSize: 148,
    gridYStart: 50,
    start: [453, 914],
    walkPoly: [
      [35, 35], [820, 35], [1345, 365], [1600, 365],
      [1865, 540], [1865, 650], [2015, 760], [2015, 1115], [35, 1115]
    ],
    checkEdges: true,
    solidPolys: [2, 3], // Full-height obstacles in blockedPolys. Furniture stays low.
    blockedPolys: [
      [[0, 445], [565, 810], [320, 910], [0, 1040]],          // West hedged park lawn
      [[495, 1150], [920, 895], [1285, 1150]],                // Bottom center hedged park lawn
      [[1355, 713], [1634, 611], [1950, 775], [1950, 951], [1660, 1055], [1355, 885]], // Lower-right Vault City Maintenance Center
      [[305, 225], [596, 115], [820, 255], [540, 390]],       // Corrections holding cells behind yellow fields
      [[665, 400], [845, 370], [870, 450], [695, 490]],       // Corrections booking desk & CRT console
      [[810, 310], [995, 220], [1230, 370], [960, 485], [813,437]]       // Corrections lockers, cabinets & steel bunks
    ],
    walls: [
      // L-shaped Corrections Center solid walls (open south doorway gap at [880,610]..[985,565])
      { x1: 300, y1: 246, x2: 596, y2: 124, name: 'Corrections North Wall' },
      { x1: 596, y1: 124, x2: 838, y2: 266, name: 'Corrections Inner Notch Wall' },
      { x1: 838, y1: 266, x2: 990, y2: 200, name: 'Corrections Wing Wall' },
      { x1: 990, y1: 200, x2: 1272, y2: 372, name: 'Corrections East Wall' },
      { x1: 1272, y1: 372, x2: 1272, y2: 438, name: 'Corrections East Wall' },
      { x1: 300, y1: 246, x2: 790, y2: 596, name: 'Corrections West Wall' },
      { x1: 790, y1: 596, x2: 880, y2: 610, name: 'Corrections South Wall' },
      { x1: 985, y1: 565, x2: 1272, y2: 438, name: 'Corrections South Wall' }
    ],
    buildings: [
      {
        id: 'corrections',
        name: 'Vault City Corrections Center',
        style: 'vault',
        roofImg: 'art/roof_corrections.webp',
        roofRect: [284, 98, 1292, 652],
        doorSpan: [0.21, 0.35],
        roofPoly: [[296, 224], [596, 108], [840, 256], [990, 192], [1280, 362], [790, 628]],
        interiorPoly: [[300, 246], [596, 124], [838, 266], [990, 200], [1272, 438], [790, 636]]
      }
    ],
    zoneActors: [
      {
        id: 'deputyRook',
        name: 'Deputy Commissioner Frank Castellano (NCR)',
        skin: 'Leather',
        x: 845, y: 765, dir: 3, scale: 0.92,
        label: 'Talk to Deputy Commissioner Frank Castellano (NCR)',
        examine: 'An NCR envoy in travel-worn gear carrying a battered satchel of dispatches. He is uninjured.',
        anchor: [770, 790]
      },
      {
        id: 'correctionsGuard',
        name: 'Corrections Officer Barkus',
        skin: 'Combat',
        buildingId: 'corrections',
        x: 655, y: 405, dir: 2, scale: 0.92,
        label: 'Talk to Corrections Officer Barkus',
        examine: 'Vault City detention officer standing beside the booking desk and glowing yellow cell force-fields. He is uninjured.',
        anchor: [765, 515]
      },
      {
        id: 'prisonerJora',
        name: 'Della (Detained Modoc Servant)',
        skin: 'Skirt',
        buildingId: 'corrections',
        hiddenWhen: () => !!state?.story?.joraFreed || state?.story?.dornResolved==='soldJora',
        x: 615, y: 274, dir: 2, scale: 0.87,
        label: 'Talk to Della inside the detention wing',
        examine: 'A bruised Modoc farmhand held behind a humming yellow Vault City energy barrier — the missing woman from the Stacks Notice Board. She is uninjured.',
        anchor: [740, 492]
      },
      {
        id: 'vault8Guard',
        name: 'Vault 8 Gate Guard',
        skin: 'Combat',
        x: 1575, y: 495, dir: 3, scale: 0.93,
        label: 'Speak to the Vault 8 Gate Guard',
        examine: 'Elite Vault City Citizen Guard stationed before the monumental Art-Deco mountainside doors of Vault 8. He is uninjured.',
        anchor: [1500, 535]
      },
      {
        id: 'permitClerk',
        name: 'Dr. Hollis (Medical Supply Officer)',
        skin: 'Jacket', appearance: 'A', dialogueName: 'Dr. Hollis',
        hiddenWhen: () => state?.story?.chemDilemma === 'exposed',
        x: 1295, y: 895, dir: 3, scale: 0.90,
        label: 'Talk to Dr. Hollis beside the Maintenance Center',
        examine: 'A nervous Vault City medical supply officer glancing up and down the brick avenue while clutching a sealed Auto-Doc cooler stamped VAULT 8 ONLY. He is uninjured.',
        anchor: [1245, 935]
      },
      // Authentic Fallout 2 unnamed Inner Downtown crowd (Vault City Citizens, Servants & Patrol Guards!)
      {
        id: 'dtCitizen1',
        name: 'Vault City Citizen',
        ambientRole: 'citizen',
        skin: 'Leather', appearance: 'C',
        x: 565, y: 715, dir: 1, scale: 0.90,
        patrol: [[515, 725], [945, 655]],
        label: 'Vault City Citizen',
        examine: 'A spotless Vault City Citizen strolling the scrubbed brick boulevard with nose held high. He is uninjured.',
        anchor: [615, 745]
      },
      {
        id: 'dtCitizen2',
        name: 'Ione Bellis',
        ambientRole: 'citizen',
        skin: 'Skirt',
        x: 1185, y: 615, dir: 3, scale: 0.88,
        patrol: [[1135, 625], [1425, 545]],
        label: 'Talk to Ione Bellis',
        examine: 'A Citizen with a strip of towel wound around a brick. She shifts it between her hands.',
        anchor: [1185, 665]
      },
      {
        id: 'dtCitizen3',
        name: 'Vault City Citizen',
        ambientRole: 'citizen',
        skin: 'Jacket', appearance: 'B',
        x: 1105, y: 845, dir: 2, scale: 0.90,
        patrol: [[1045, 865], [1285, 735]],
        label: 'Vault City Citizen',
        examine: 'A Vault City Citizen murmuring about NCR annexation taxes while pacing the south avenue. He is uninjured.',
        anchor: [1085, 885]
      },
      {
        id: 'dtServant1',
        name: 'Servant',
        ambientRole: 'servant',
        skin: 'Peasant', appearance: 'B',
        x: 685, y: 695, dir: 2, scale: 0.88,
        label: 'Servant',
        examine: 'A quiet servant sweeping dust off the Downtown curb, keeping his head down. He is uninjured.',
        anchor: [735, 715]
      },
      {
        id: 'dtServant2',
        name: 'Servant',
        ambientRole: 'servant',
        skin: 'Vest',
        x: 1295, y: 695, dir: 3, scale: 0.89,
        patrol: [[1310, 695], [1165, 775]],
        label: 'Servant',
        examine: 'A Downtown maintenance servant ferrying tools along the brick sidewalk. She is uninjured.',
        anchor: [1255, 735]
      },
      {
        id: 'dtGuard1',
        name: 'Vault City Guard',
        ambientRole: 'guard',
        skin: 'Combat',
        x: 995, y: 655, dir: 2, scale: 0.92,
        patrol: [[825, 695], [1235, 615]],
        label: 'Vault City Guard',
        examine: 'A Vault City Downtown security trooper watching for drawn weapons, contraband, and curfew violations. He is uninjured.',
        anchor: [995, 695]
      },
      {
        id: 'dtGuard2',
        name: 'Vault City Guard',
        ambientRole: 'guard',
        skin: 'Combat',
        x: 420, y: 115, dir: 2, scale: 0.92,
        label: 'Vault City Guard',
        examine: 'A Vault City sentry guarding the northern brick approach to Central Council Plaza. He is uninjured.',
        anchor: [465, 145]
      },
      {
        id: 'dtLockdown1',
        name: 'Vault City Rapid-Response Guard',
        ambientRole: 'guard',
        skin: 'Combat',
        showWhen: () => !!state?.story?.vcLockdown,
        x: 790, y: 560, dir: 2, scale: 0.93,
        label: 'Vault City Rapid-Response Guard',
        examine: 'Elite Vault City Security responder patrolling Inner Downtown with a laser rifle under full city lockdown. He is uninjured.',
        anchor: [790, 610]
      },
      {
        id: 'dtLockdown2',
        name: 'Vault City Rapid-Response Guard',
        ambientRole: 'guard',
        skin: 'Combat',
        showWhen: () => !!state?.story?.vcLockdown,
        x: 1250, y: 540, dir: 3, scale: 0.93,
        label: 'Vault City Rapid-Response Guard',
        examine: 'Vault City Security responder sealing the Vault 8 boulevard with a combat shotgun. He is uninjured.',
        anchor: [1220, 585]
      }
    ],
    zoneProps: {
      forceFieldEmitter: {
        buildingId: 'corrections',
        name: 'Yellow Force-Field Relay Console',
        label: 'Access Force-Field Control Console',
        examine: 'Desk-mounted Vault City detention console powering the translucent yellow energy barriers sealing the holding cells.',
        x: 765, y: 435,
        anchor: [845, 510]
      },
      correctionsArmory: {
        buildingId: 'corrections',
        name: 'High-Security Contraband Armory Locker',
        label: 'Inspect Corrections Contraband Armory Locker',
        examine: 'A reinforced olive-drab Vault City Security locker bolted inside the detention wing, sealed with a biometric/electronic lock.',
        x: 915, y: 390,
        anchor: [895, 485]
      },
      vault8Gate: {
        name: 'Vault 8 Mountain Entrance',
        label: 'Enter Vault 8 (Medical Center & Central Computer)',
        examine: 'The monumental circular pre-war Vault 8 blast portal cut directly into the cliffside — towering three times higher than a standing guard.',
        x: 1690, y: 375,
        anchor: [1585, 535]
      },
      patronRegistry: {
        name: 'Vault 8 Estate Registry Kiosk',
        label: 'Inspect Estate Registry Kiosk (Citizen Calloway File)',
        examine: 'A brass-and-steel Estate Registry kiosk inside the Commission building. Citizen Calloway’s name is etched on Drawer 09.',
        x: 1445, y: 345,
        anchor: [1435, 435]
      },
      maintenanceDoor: {
        name: 'Vault City Maintenance Center',
        label: "Enter Maintenance Center (Valerie's Workshop)",
        examine: 'A brushed-silver ribbed Vault City doorway marked MAINTENANCE & REPAIR. Sounds of a bench vise and muffled swearing drift from inside.',
        x: 1500, y: 895,
        anchor: [1455, 950]
      },
      probateCrimeScene: {
        name: "Probate Clerk Guthrie's Body — Citizen's Walk",
        label: "Inspect Probate Clerk Guthrie's Crime Scene",
        examine: 'A chalk-marked Vault City Inner Park hedge where Citizen Calloway’s former probate clerk Guthrie was found dead at dawn — a rusted Stacks knife sits suspiciously beside his neatly folded lapel.',
        showWhen: () => {
          const s = state.story;
          return s.day >= 2 || s.metMarsh || (s.patronCharterFound && s.vault8Access) ||
            s.murderStage || s.murderOutcome || state.bag.probateBadge || Object.values(s.murderClues || {}).some(Boolean);
        },
        x: 615, y: 815,
        anchor: [685, 815]
      }
    },
    exits: [
      {
        id: 'toCourtyardFromDowntown',
        kind: 'town',
        label: 'OUTER COURTYARD',
        x: 215, y: 1068, radius: 75,
        poly: [[-20, 1048], [240, 944], [470, 1135], [210, 1239]],
        to: 'outerCourtyard',
        spawn: [485, 175]
      },
      {
        id: 'toCouncilPlaza',
        kind: 'town',
        label: 'CENTRAL COUNCIL',
        x: 515, y: 58, radius: 75,
        poly: [[265, 16], [655, -82], [735, 22], [345, 120]],
        to: 'vcCouncil',
        spawn: [790, 785]
      }
    ]
  },

  // Modern HD 1672x941 Vault City Central Council Plaza at full Yard Scale Standard (148)
  vcCouncil: {
    id: 'vcCouncil',
    title: 'Vault City — Central Council Plaza & Auction Hall (2274)',
    plate: 'art/vc_council_plaza.webp',
    width: 1672,
    height: 941,
    actorSize: 148,
    gridYStart: 280,
    start: [790, 765],
    walkPoly: [
      [35, 250], [320, 485], [685, 625], [840, 550],
      [835, 425], [1075, 405], [1165, 515], [1565, 325],
      [1635, 455], [1635, 905], [35, 905]
    ],
    blockedPolys: [
      [[0, 445], [475, 725], [165, 855], [0, 880]],      // West manicured Council park lawn
      [[1215, 655], [1670, 465], [1670, 900], [1545, 900]] // East manicured Council park lawn
    ],
    walls: [
      { x1: 685, y1: 625, x2: 845, y2: 555, name: 'Central Council Portico West' },
      { x1: 1145, y1: 495, x2: 1535, y2: 320, name: 'Central Council Facade East' }
    ],
    zoneActors: [
      {
        id: 'councilorMarsh',
        name: 'Councilor Adeline Marsh (Reformist)',
        skin: 'Skirt', fixedTargetHeight: true,
        x: 745, y: 632, dir: 2, scale: 0.90,
        label: 'Talk to Councilor Adeline Marsh',
        examine: 'A composed Vault City Councilwoman in a formal skirt, holding a copy of your UNVERIFIED bond estate file. She is uninjured.',
        anchor: [715, 690]
      },
      {
        id: 'councilGuard',
        name: 'Council Honor Guard',
        skin: 'Combat',
        x: 1180, y: 542, dir: 3, scale: 0.93,
        label: 'Speak to the Council Honor Guard',
        examine: 'Immaculately armored Vault City guard watching the brushed-silver airlock of Central Council Hall. He is uninjured.',
        anchor: [1135, 605]
      },
      // Proconsul's Citizenship Examiner (homage to Fallout 2's brutal Proconsul Gregory Citizenship Test!)
      {
        id: 'proconsulExam',
        name: 'Proconsul Mercer (Citizenship Examiner)',
        skin: 'Vault', appearance: 'B', dialogueName: 'Proconsul Mercer',
        x: 1035, y: 575, dir: 3, scale: 0.91,
        label: 'Talk to Proconsul Mercer (Vault City Citizenship Test)',
        examine: 'Vault City’s immaculate Proconsul holding an electronic Citizenship Aptitude slate — successor to old Proconsul Gregory’s notoriously impossible exam. He is uninjured.',
        anchor: [985, 625]
      },
      // Bustling Central Council Plaza unnamed Citizens, Servant & Patrol Guard
      {
        id: 'cnCitizen1',
        name: 'Vault City Citizen',
        ambientRole: 'citizen',
        skin: 'Jacket', appearance: 'A',
        x: 615, y: 675, dir: 1, scale: 0.90,
        patrol: [[595, 685], [965, 665]],
        label: 'Vault City Citizen',
        examine: 'A Vault City Citizen strolling across Central Council Plaza while discussing the NCR census. He is uninjured.',
        anchor: [665, 705]
      },
      {
        id: 'cnCitizen2',
        name: 'Vault City Citizen',
        ambientRole: 'citizen',
        skin: 'Skirt',
        x: 1095, y: 695, dir: 3, scale: 0.88,
        patrol: [[1055, 705], [1235, 615]],
        label: 'Vault City Citizen',
        examine: 'A composed Citizen watching the Council airlock steps with faint disdain for outsiders. She is uninjured.',
        anchor: [1075, 735]
      },
      {
        id: 'cnServant1',
        name: 'Servant',
        ambientRole: 'servant',
        skin: 'Peasant', appearance: 'C',
        x: 535, y: 745, dir: 1, scale: 0.88,
        label: 'Servant',
        examine: 'A municipal servant polishing the bronze Council plaza border markers. He is uninjured.',
        anchor: [585, 755]
      },
      {
        id: 'cnGuard1',
        name: 'Vault City Guard',
        ambientRole: 'guard',
        skin: 'Combat',
        x: 785, y: 785, dir: 2, scale: 0.92,
        patrol: [[595, 785], [985, 785]],
        label: 'Vault City Guard',
        examine: 'A Vault City plaza guard patrolling the southern entrance to Central Council. He is uninjured.',
        anchor: [785, 815]
      },
      {
        id: 'cnLockdown1',
        name: 'Council Lockdown Guard',
        ambientRole: 'guard',
        skin: 'Combat',
        showWhen: () => !!state?.story?.vcLockdown,
        x: 620, y: 620, dir: 2, scale: 0.93,
        label: 'Council Lockdown Guard',
        examine: 'Heavily armed Vault City Council responder holding the western plaza steps with a laser rifle. He is uninjured.',
        anchor: [620, 665]
      },
      {
        id: 'cnLockdown2',
        name: 'Council Lockdown Guard',
        ambientRole: 'guard',
        skin: 'Combat',
        showWhen: () => !!state?.story?.vcLockdown,
        x: 1040, y: 620, dir: 3, scale: 0.93,
        label: 'Council Lockdown Guard',
        examine: 'Vault City Council responder covering the eastern archway with a 10mm SMG. He is uninjured.',
        anchor: [1040, 665]
      }
    ],
    zoneProps: {
      auctionPodium: {
        name: 'Central Council Entrance — Second Auction Registry',
        label: 'Enter Central Council Chamber for the Second Auction',
        examine: 'The brushed-silver ribbed double airlock beneath the steel portico archway. Inside, Lot #09 — your Vault 13 bond — is slated for re-auction.',
        x: 945, y: 385,
        anchor: [945, 475]
      }
    },
    exits: [
      {
        id: 'toDowntownFromCouncil',
        kind: 'town',
        label: 'INNER DOWNTOWN',
        x: 815, y: 902, radius: 74,
        poly: [[460, 874], [1170, 874], [1170, 950], [460, 950]],
        to: 'vcDowntown',
        spawn: [545, 165]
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
        name: 'Senior Auction Clerk Swanson',
        skin: 'Jacket', appearance: 'A', dialogueName: 'Auction Clerk Swanson',
        x: 730, y: 405, dir: 2, scale: 0.90,
        label: 'Step before Auction Clerk Swanson (Begin Lot #09)',
        examine: 'Vault City’s senior probate auctioneer standing beside the brass gavel lectern for Lot #09 — your UNVERIFIED Vault 13 bond. He is uninjured.',
        anchor: [835, 485]
      },
      {
        id: 'chamberMarsh',
        name: 'Councilor Adeline Marsh (Reformist)',
        skin: 'Skirt', fixedTargetHeight: true,
        x: 562, y: 345, dir: 2, scale: 0.89,
        label: 'Speak with Councilor Adeline Marsh at the dais',
        examine: 'Reformist Councilwoman holding Citizen Calloway’s file beside the left council dais. She watches the gavel intently. She is uninjured.',
        anchor: [635, 455]
      },
      {
        id: 'chamberCorvus',
        name: 'Councilor Halvorsen (First-Citizen Bloc)',
        skin: 'Vault', appearance: 'B', dialogueName: 'Councilor Halvorsen',
        x: 925, y: 325, dir: 3, scale: 0.90,
        label: 'Speak with Hardliner Councilor Halvorsen',
        examine: 'A stern Lynette-school Councilor wearing pristine Vault City blue beside the council dais, ready to liquidate your bond into permanent outer-wall labor. He is uninjured.',
        anchor: [905, 415]
      },
      {
        id: 'chamberRook',
        name: 'Deputy Commissioner Frank Castellano (NCR)',
        skin: 'Leather',
        x: 1135, y: 452, dir: 4, scale: 0.90,
        label: 'Speak with NCR Observer Deputy Commissioner Castellano',
        examine: 'NCR Annexation Commissioner observing Lot #09 from behind the velvet stanchion rail with a diplomatic pouch. He is uninjured.',
        anchor: [1035, 475]
      },
      {
        id: 'chamberGuard',
        name: 'Council Chamber Honor Guard',
        ambientRole: 'guard',
        skin: 'Combat',
        x: 1055, y: 360, dir: 4, scale: 0.91,
        label: 'Council Chamber Honor Guard',
        examine: 'Armed Vault City Council honor guard standing beside the marble dais with a laser rifle slung across his chestplate. He is uninjured.',
        anchor: [985, 415]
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
  },

  // NEW Act I Location #9: The Spittoon — John Cassidy's old Courtyard Bar (2274)
  vcSpittoon: {
    id: 'vcSpittoon',
    indoor: true,
    title: 'Vault City Outer Courtyard — The Spittoon Tavern (2274)',
    plate: 'art/vc_spittoon.webp',
    width: 1672,
    height: 941,
    actorSize: 136,
    gridYStart: 350,
    start: [579, 670],
    actorClearance: 37,
    checkEdges: true,
    walkPoly: [
      [325, 580], [460, 565], [610, 520], [775, 360],
      [885, 370], [1085, 455], [1165, 515], [1310, 560],
      [1345, 610], [1005, 865], [610, 765], [325, 650]
    ],
    blockedPolys: [
      [[700, 525], [855, 525], [855, 630], [700, 630]],
      [[910, 400], [1060, 395], [1060, 487], [920, 502]],
      [[1031, 569], [1215, 588], [1215, 668], [1031, 652]],
      [[846, 703], [1037, 722], [1037, 805], [846, 781]]
    ],
    walls: [
      { x1: 1140, y1: 315, x2: 1140, y2: 530, name: 'Corner Booth Timber Partition' }
    ],
    zoneActors: [
      {
        id: 'curtisBar',
        name: 'Curtis (Spittoon Bartender)',
        skin: 'Peasant', appearance: 'C',
        x: 525, y: 388, dir: 2, scale: 0.89,
        label: 'Talk to Curtis behind the bar',
        examine: 'A weathered forty-something Courtyard native wiping glasses behind John Cassidy’s old bar. A stitched rag doll sits proudly on the top liquor shelf behind him. He is uninjured.',
        anchor: [665, 495]
      },
      {
        id: 'cassVisitor',
        name: 'Cass (Cassidy Caravans)',
        skin: 'Vest',
        x: 755, y: 465, dir: 2, scale: 0.89,
        label: 'Talk to Cass (Cassidy Caravans)',
        examine: 'A sharp-eyed thirty-year-old caravan boss nursing a glass of whiskey near the bar — Rose of Sharon Cassidy, stopping through her father’s old Courtyard haunt between Redding runs. She is uninjured.',
        anchor: [790, 505]
      },
      {
        id: 'redGambler',
        name: 'Red (Den Caravaneer)',
        skin: 'Leather',
        x: 1020, y: 568, dir: 2, scale: 0.91,
        label: 'Talk to Red at the gambling table',
        examine: 'A scarred Den caravan guard rattling bone dice over a scattering of bottle caps and worn playing cards. He is uninjured.',
        anchor: [975, 585]
      },
      {
        id: 'oldSkeev',
        name: 'Old Skeev (Ex-Customs Forger)',
        skin: 'Peasant', appearance: 'D',
        x: 1215, y: 552, dir: 3, scale: 0.88,
        label: 'Talk to Old Skeev in the corner booth',
        examine: 'A grey-haired, shifty-eyed ex-Vault City Customs clerk hunched in the dim timber booth with ink-stained fingers and a half-empty mug. He is uninjured.',
        anchor: [1175, 575]
      },
      {
        id: 'dornBounty',
        name: 'Butch (Den Bounty Hunter)',
        skin: 'Metal',
        showWhen: () => !!state?.story?.joraFreed && !state?.story?.dornResolved && !isNpcDead('prisonerJora','vcDowntown'),
        x: 765, y: 695, dir: 1, scale: 0.92,
        label: 'Confront Butch (Den Bounty Hunter)',
        examine: 'A broad-shouldered bounty hunter from The Den in riveted pre-war Metal Armor, resting one gauntleted palm on a Combat Shotgun while scanning the taproom for Della. He is uninjured.',
        anchor: [705, 695]
      },
      // Nighttime Underground Fighting Pit Promoter (20:00–06:00 inside The Spittoon!)
      {
        id: 'pitPromoter',
        name: 'Knuckles (Night Pit Promoter)',
        skin: 'Jacket',
        showWhen: () => typeof window.isNight2274 === 'function' && window.isNight2274(),
        x: 1136, y: 737, dir: 3, scale: 0.91,
        label: 'Talk to Knuckles (Courtyard Underground Fighting Pit)',
        examine: 'A cauliflower-eared ex-New Reno cornerman taking quiet bare-knuckle wagers behind The Spittoon after dark (20:00–06:00). He is uninjured.',
        anchor: [1075, 725]
      },
      // Unnamed Spittoon tavern crowd
      {
        id: 'barPatron1',
        name: 'Bar Patron',
        ambientRole: 'patron',
        skin: 'Peasant', appearance: 'B',
        x: 514, y: 564, dir: 1, scale: 0.88,
        label: 'Bar Patron',
        examine: 'A road-weary Courtyard drinker nursing a warm mug of rotgut near the bar counter. He is uninjured.',
        anchor: [635, 605]
      },
      {
        id: 'barPatron2',
        name: 'Bar Patron',
        ambientRole: 'patron',
        skin: 'Vest',
        x: 878, y: 691, dir: 3, scale: 0.89,
        label: 'Bar Patron',
        examine: 'A dust-caked wastelander watching Red’s dice table while complaining about Vault City tariffs. She is uninjured.',
        anchor: [875, 665]
      },
      {
        id: 'barCaravan1',
        name: 'Caravan Guard',
        ambientRole: 'caravanGuard',
        skin: 'Leather',
        x: 1302, y: 625, dir: 3, scale: 0.90,
        label: 'Caravan Guard',
        examine: 'An off-duty caravan guard leaning near the east planks, keeping one eye on Old Skeev’s booth. He is uninjured.',
        anchor: [1235, 685]
      }
    ],
    zoneProps: {
      tap: sceneDetail('beer taps',421,388,67,63,'There are three taps. Two have corks hammered into them.'),
      bottleCrate: sceneDetail('empty bottles',330,635,80,62,'Each bottle has a chalk mark on its neck. Somebody counts the empties.'),
      casks: sceneDetail('whiskey barrels',1084,363,105,93,'A sweet leak has darkened the boards under the bung.'),
      booth: sceneDetail('corner booth',1307,441,159,94,'Fresh boot cuts in old leather. A good seat to watch the door.'),
      spittoonExitDoor: {
        name: 'The Spittoon Front Door',
        label: 'Exit back to Vault City Outer Courtyard',
        examine: 'Weathered timber tavern door opening back into the sunlit Outer Courtyard.',
        x: 465, y: 684,
        anchor: [579, 670]
      },
      nixonDollShelf: {
        name: 'Battered Mr. Nixon Doll',
        label: 'Inspect the stitched doll on the top bar shelf',
        examine: 'A faded, lovingly stitched pre-war “Mr. Nixon” doll perched safely above the whiskey bottles — a relic from Curtis’s childhood outside the wall.',
        x: 495, y: 225,
        anchor: [645, 510]
      },
      gamblingTable: {
        name: 'Courtyard Dice & Cards Table',
        label: 'Play High-Low Dice at the gambling table',
        examine: 'A scarred timber table strewn with bone dice, worn playing cards, and bottle caps.',
        x: 1105, y: 625,
        anchor: [1125, 574]
      }
    },
    exits: []
  },

  // NEW Act I Location #10: Vault City Maintenance & Repair Center (Valerie's Workshop, 2274)
  vcMaintenance: {
    id: 'vcMaintenance',
    indoor: true,
    title: 'Vault City Downtown — Maintenance & Repair Center (Valerie)',
    plate: 'art/vc_maintenance.webp',
    width: 1672,
    height: 941,
    actorSize: 136,
    gridYStart: 350,
    start: [565, 590],
    walkPoly: [
      [490, 555], [895, 365], [1070, 480],
      [1285, 605], [860, 745], [520, 645]
    ],
    checkEdges: true,
    solidPolys: [1,2],
    blockedPolys: [
      [[305,421],[767,304],[785,381],[476,484],[570,563],[511,590]], // Benches
      [[769,302],[899,275],[910,363],[786,392]], // CRT
      [[970,235],[1104,299],[1164,452],[1093,488],[1006,431]], // Lockers and parts bins
      [[1139,460],[1335,452],[1350,582],[1255,566]], // Welder
      [[1120,620],[1306,542],[1299,665],[1154,667]],
      [[738,658],[935,647],[953,738],[764,739]]
    ],
    walls: [],
    zoneActors: [
      {
        id: 'valerieMech',
        name: 'Valerie (Master Mechanic)',
        skin: 'Vest', dialogueName: 'Valerie',
        x: 680, y: 445, dir: 2, scale: 0.90,
        label: 'Talk to Valerie at the weapon workbench',
        examine: 'A flinty, grease-stained Vault City Master Mechanic in her late fifties — Vic’s estranged daughter, still running the Maintenance Center thirty-three years on. She is uninjured.',
        anchor: [720, 485]
      }
    ],
    zoneProps: {
      spanners: sceneDetail('spanner rack',492,318,133,64,'The half-inch spanner is missing. Its outline is clean against the grease.'),
      calipers: sceneDetail('gauges',674,268,133,72,'A row of dial gauges, each set to zero before it went back on the hook.'),
      drill: sceneDetail('drill press',564,275,44,90,'Bright spirals of brass cling to the bit.'),
      solder: sceneDetail('soldering station',746,349,46,55,'The iron rests in a bent fork. A cooling bead of solder glints beside it.'),
      copper: sceneDetail('copper reels',951,301,90,86,'Valerie saves wire right down to the last turn on the spool.'),
      lockers: sceneDetail('steel lockers',1052,288,97,106,'A pair of boots under one door. A welding mask hanging inside the other.'),
      bins: sceneDetail('parts cases',1078,408,128,113,'Someone scratched PUMPS on the upper case and CANNIBALIZE on the lower one.'),
      insulators: sceneDetail('ceramic insulators',1129,340,62,63,'Brown ceramic, still ticking as the coils cool.'),
      oil: sceneDetail('oil drums',1199,442,72,78,'A clean ring around the cap. She wipes it before every pour.'),
      hose: sceneDetail('hose reel',1267,398,85,80,'Red rubber, patched twice where it drags across the floor.'),
      welder: sceneDetail('arc welder',1242,502,75,78,'The ground clamp has bitten deep into its steel stand.'),
      gas: sceneDetail('gas bottles',1315,516,55,73,'Even the empties are chained upright.'),
      fuses: sceneDetail('breaker boxes',1351,446,49,76,'Two amber lights. Something in here draws power all night.'),
      boxes: sceneDetail('shipping boxes',1204,595,131,56,'The lid reads RETURN TO GECKO. The wood has gone soft with age.'),
      toolbox: sceneDetail('toolbox',598,655,55,49,'A dented little tin box with a leather belt for a handle.'),
      drain: sceneDetail('floor drain',849,543,91,43,'Metal filings have caught in the grate like gray fur.'),
      maintExitDoor: {
        name: 'Maintenance Center Airlock',
        label: 'Exit back to Vault City Inner Downtown',
        examine: 'The brushed-silver ribbed doorway leading back out onto Inner Downtown’s brick avenue.',
        x: 430, y: 615,
        anchor: [555, 590]
      },
      weaponBench: {
        name: 'Precision Weapon Modification Bench',
        label: 'Inspect Weapon Modification Bench',
        examine: 'Heavy machined steel vises, barrel-choking dies, recoil springs, and gunsmithing gauges laid out with surgical precision.',
        x: 550, y: 390, hit:[101,66],
        anchor: [640, 465]
      },
      maintTerminal: {
        name: 'Maintenance Diagnostic Console',
        label: 'Query Maintenance Diagnostic Console',
        examine: 'A humming green-CRT Vault City engineering terminal logging Gecko power-grid draw and Downtown tool requisitions.',
        x: 825, y: 315,
        anchor: [850, 405]
      }
    },
    exits: []
  },

  // NEW Act I Location #11: Vault 8 Level 1 — Medical Center, Pristine Auto-Doc & Central Computer
  vcVault8: {
    id: 'vcVault8',
    indoor: true,
    title: 'Vault 8 — Level 1: Medical Center & Central Computer',
    plate: 'art/vc_vault8_interior.webp',
    width: 1672,
    height: 941,
    actorSize: 136,
    gridYStart: 245,
    start: [575, 705],
    walkPoly: [
      [270, 410], [600, 260], [870, 355], [1080, 330],
      [1395, 520], [1080, 710], [835, 620], [880, 670],
      [625, 815], [475, 735], [500, 600], [360, 500]
    ],
    checkEdges: true,
    solidPolys: [0,2,3],
    blockedPolys: [
      [[390, 250], [535, 250], [535, 385], [390, 385]],     // Pristine Vault-Tec Auto-Doc pod
      [[1040, 425], [1235, 425], [1235, 555], [1040, 555]], // Desk
      [[742,247],[861,301],[831,339],[723,299]], // Clinical supply cabinet
      [[1155,318],[1398,425],[1382,500],[1151,395]], // Mainframe
      [[1235,539],[1364,494],[1367,584],[1247,627]]
    ],
    walls: [
      { x1: 305, y1: 701, x2: 479, y2: 619, name: 'Medical Bay Partition Wall' },
      { x1: 594, y1: 566, x2: 811, y2: 457, name: 'Medical Bay Partition Wall' },
      { x1: 930, y1: 402, x2: 1123, y2: 310, name: 'Records Partition' },
      { x1: 672, y1: 527, x2: 766, y2: 584, name: 'Vestibule Bulkhead Wall' },
      { x1: 871, y1: 645, x2: 1060, y2: 755, name: 'Vestibule Bulkhead Wall' }
    ],
    zoneActors: [
      {
        id: 'drTroy',
        name: 'Dr. Troy (Senior Physician)',
        skin: 'Vault', appearance: 'C', dialogueName: 'Dr. Troy',
        x: 565, y: 410, dir: 2, scale: 0.90,
        label: 'Talk to Dr. Troy in the Medical Bay',
        examine: 'Vault 8’s silver-haired Senior Physician — still quietly tending the Auto-Doc thirty-three years after researching Jet cures for the Chosen One. He is uninjured.',
        anchor: [615, 445]
      },
      {
        id: 'citizenPhyllis',
        name: 'Phyllis (Vault 8 Citizen)',
        skin: 'Skirt', dialogueName: 'Phyllis',
        x: 1055, y: 585, dir: 3, scale: 0.88,
        label: 'Talk to Phyllis near the Central Computer',
        examine: 'A former clinic hand sorting old patient records. Her badge says PHYLLIS in faded block type. She is uninjured.',
        anchor: [995, 610]
      },
      {
        id: 'v8Citizen1',
        name: 'Vault City Citizen',
        ambientRole: 'citizen',
        skin: 'Peasant', appearance: 'A',
        x: 939, y: 507, dir: 1, scale: 0.89,
        patrol: [[935, 505], [1035, 455], [1120, 610]],
        label: 'Vault City Citizen',
        examine: 'A Vault 8 archive technician quietly pacing the spotless corridor between Medical and the Central Computer. He is uninjured.',
        anchor: [865, 545]
      }
    ],
    zoneProps: {
      serviceLift: sceneDetail('staff lift control',644,475,54,95,'The red call light stays on. LEVEL 1 • CLINIC AND RECORDS. Lower stops need a staff key.'),
      intake: sceneDetail('intake console',718,549,46,78,'The patient list is face down. A bell is wired to the desk in Medical.'),
      bed: sceneDetail('examination table',630,260,91,63,'A paper sheet pulled tight over cracked vinyl.'),
      files: sceneDetail('archive desk',1138,473,128,77,'Filed by household. The newest stack is hardly a finger thick.'),
      vault8ExitDoor: {
        name: 'Vault 8 Gear Blast Door',
        label: 'Exit Vault 8 back to Inner Downtown',
        examine: 'The massive interior face of Vault 8’s circular gear-toothed blast door.',
        x: 455, y: 745,
        anchor: [565, 710]
      },
      vault8AutoDoc: {
        name: 'Pristine Vault-Tec Auto-Doc Pod',
        label: 'Inspect Vault 8 Auto-Doc Surgical Pod',
        examine: 'A gleaming stainless-steel and curved-glass Vault-Tec surgical pod capable of full trauma recovery and sub-dermal medical conditioning.',
        x: 465, y: 315,
        anchor: [495, 437]
      },
      vault8MedLocker: {
        name: 'Vault 8 Clinical Supply Cabinet',
        label: 'Inspect Vault 8 Clinical Supply Cabinet',
        examine: 'Tall brushed-steel medical storage lockers holding clean surgical optics, Stimpaks, and Vault 8 diagnostic parts.',
        x: 785, y: 265,
        anchor: [735, 355]
      },
      vault8Computer: {
        name: 'Vault 8 Central Computer Mainframe',
        label: 'Access Vault 8 Central Computer Mainframe',
        examine: 'Towering banks of phosphor-green Vault-Tec mainframes housing Vault City’s entire citizen registry, G.E.C.K. historical logs, and Citizen Calloway’s sealed archives.',
        x: 1225, y: 365,
        anchor: [1155, 430]
      },
      vault8WaterChips: {
        name: 'Vault-Tec Storage Crate #409 (Misrouted Shipment)',
        label: 'Inspect Vault-Tec Storage Crate #409',
        examine: 'A dusty, steel-banded pre-war Vault-Tec shipping crate stenciled VAULT 13 [REROUTED -> VAULT 08] tucked along the east archive wall.',
        x: 1275, y: 545,
        anchor: [1185, 585]
      }
    },
    exits: []
  },

  // NEW Act I Location #12: Vault 8 North Overflow Cistern — 3-Radscorpion Brood & Connar's 2268 Last Stand!
  vcOverflowCistern: {
    id: 'vcOverflowCistern',
    indoor: true,
    title: 'Vault 8 — North Overflow Cistern (Connar’s 2268 Last Stand)',
    plate: 'art/vc_overflow_cistern.webp',
    width: 1672,
    height: 941,
    actorSize: 136,
    gridYStart: 270,
    start: [465, 755],
    walkPoly: [
      [330, 760], [475, 835], [585, 740], [575, 635],
      [985, 745], [1330, 535], [1225, 425], [1105, 330],
      [925, 295], [880, 365], [715, 290], [405, 495],
      [510, 595], [380, 695]
    ],
    checkEdges: true,
    blockedPolys: [[[935,243],[1054,213],[1073,272],[969,323]]],
    walls: [],
    zoneActors: [
      {
        id: 'cisternScorp1',
        name: 'Cistern Radscorpion',
        skin: 'Radscorpion',
        x: 735, y: 495, dir: 3, scale: 0.88,
        label: 'Attack Cistern Radscorpion',
        examine: 'A glistening black Radscorpion nested along the flooded Vault 8 iron drainage grates. Its venomous tail twitches hungrily.',
        anchor: [655, 535]
      },
      {
        id: 'cisternScorp2',
        name: 'Cistern Radscorpion',
        skin: 'Radscorpion',
        x: 945, y: 595, dir: 3, scale: 0.90,
        label: 'Attack Cistern Radscorpion',
        examine: 'A scarred adult Radscorpion prowling the cracked concrete basin beside the drainage trench.',
        anchor: [865, 615]
      },
      {
        id: 'cisternScorp3',
        name: 'Cistern Brood Bull',
        skin: 'Radscorpion',
        x: 1035, y: 455, dir: 3, scale: 0.96,
        label: 'Attack Cistern Brood Bull',
        examine: 'A massive scarred bull Radscorpion guarding the iron bridge leading up to Connar’s 2268 last-stand alcove.',
        anchor: [955, 495]
      },
      {
        id: 'bexCistern',
        name: 'Trix (Gate Tunnel Backup)',
        skin: 'Jacket', appearance: 'B',
        showWhen: () => !!state?.story?.bexCisternAlly && state?.companion?.id !== 'bex' && !window.frontierExit?.held?.('bex') && !isNpcDead('tunnelRunner','maintenanceTunnels'),
        x: 590, y: 520, dir: 1, scale: 0.89,
        label: 'Talk to Trix covering the cistern entrance',
        examine: 'Old Sneed’s tunnel runner Trix, watching the grates with a hand near his holster. He is uninjured.',
        anchor: [535, 555]
      }
    ],
    zoneProps: {
      cisternExitDoor: {
        name: 'Maintenance Tunnel Bulkhead Door',
        label: 'Return to Vault 8 Maintenance Tunnels',
        examine: 'Heavy riveted oval bulkhead leading back to the Gecko Conduit Maintenance Tunnels.',
        x: 335, y: 675,
        anchor: [435, 745]
      },
      connarFootlocker: {
        name: "Connar's 2268 Last Stand — Footlocker & Skeleton",
        label: "Search Connar's 2268 Footlocker",
        examine: 'Beneath chalk tally marks and spent brass casings rests a dented olive-drab military footlocker beside a sunless skeleton — where Connar’s 2268 uprising ended.',
        x: 1005, y: 275,
        anchor: [995, 345]
      }
    },
    exits: []
  },

  // NEW Act I Location #13: Vault City Northern Perimeter Ridge — Relay 04 (T-51b & Enclave APA Teasers!)
  vcPerimeterRidge: {
    id: 'vcPerimeterRidge',
    title: 'Vault City — Northern Perimeter Ridge & Relay 04 (2274)',
    plate: 'art/vc_perimeter_ridge.webp',
    width: 1672,
    height: 941,
    actorSize: 148,
    gridYStart: 280,
    start: [425, 795],
    walkPoly: [
      [105, 895], [545, 905], [1185, 765], [1425, 655],
      [1245, 575], [1065, 515], [865, 485], [775, 365],
      [665, 335], [545, 465], [475, 545], [395, 565],
      [445, 385], [435, 325], [210, 325], [195, 465],
      [275, 605]
    ],
    blockedPolys: [
      [[220, 295], [305, 295], [305, 355], [220, 355]] // Overlook campfire ring
    ],
    walls: [],
    zoneActors: [
      {
        id: 'haldenBos',
        name: 'Knight Torrence (Brotherhood of Steel)',
        skin: 'T51b',
        x: 345, y: 368, dir: 2, scale: 0.96,
        label: 'Speak to Knight Torrence in T-51b Power Armor',
        examine: 'A Western Brotherhood scout in weathered olive-and-steel T-51b Power Armor watching Relay 04 through the sandbagged overlook — one of the last California knights holding a northern listening post during the NCR–Brotherhood War. He is uninjured.',
        anchor: [305, 410]
      },
      {
        id: 'haleEnclave',
        name: 'Corporal McAllister (Enclave Remnant)',
        skin: 'Enclave',
        hiddenWhen: () => state?.story?.haleOutcome === 'bosDuel' || state?.story?.haleOutcome === 'corvusSold',
        x: 1095, y: 525, dir: 3, scale: 0.98,
        label: 'Approach Corporal McAllister in Enclave Advanced Power Armor',
        examine: 'A towering, battered silhouette in scarred black Enclave Advanced Power Armor standing guard before Relay 04. Static crackles through his cracked insectoid visor as “America the Beautiful” loops faintly from the bunker speaker. He is uninjured.',
        anchor: [995, 560]
      }
    ],
    zoneProps: {
      ridgeExitTrail: {
        name: 'Vault City Perimeter Trail Sign',
        label: 'Return south to Vault City Outer Courtyard',
        examine: 'A crooked rust-streaked sign stenciled RESTRICTED — RELAY 04 marking the desert track back toward Vault City’s Outer Courtyard.',
        x: 685, y: 805,
        anchor: [565, 810]
      },
      relayBeacon: {
        name: 'Relay 04 Pre-War Broadcast Beacon & Bunker Shutter',
        label: 'Inspect Relay 04 Broadcast Beacon',
        examine: 'Half-buried concrete pre-war bunker stenciled RELAY 04. An amber wall beacon pulses slowly while a dead Navarro-band transmitter loops “America the Beautiful” across the canyon.',
        x: 1275, y: 435,
        anchor: [1155, 565]
      },
      ridgeWaybill: {
        name: 'Dropped Redding Courier Satchel',
        label: 'Search Dropped Redding Courier Satchel',
        examine: 'A torn leather courier pouch dropped beside the dusty trail switchback — Redding freight stamps peek out from the flap.',
        hiddenWhen: () => !!state?.story?.waybillFound,
        x: 765, y: 695,
        anchor: [725, 725]
      }
    },
    exits: []
  }
};
