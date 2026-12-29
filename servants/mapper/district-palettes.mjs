// Authoring hints only. The first available ID in a slot is the preferred
// placement. A survey-only print can name a compatible native substitute.
// No art registration, scaling, automatic placement or saved map state.
export const palettes=[
  {
    district:'Processing', room:'Intake and issue',
    reference:'Courtyard field desk and the civilian side of the gate',
    tip:'Return the wire at the issue window. Keep a through lane beside the queue.',
    shell:'link-u link-v stonework cast-end mint-portal shutter safety-u safety-v',
    surface:'sv-f2274|mortar sv-f2263 sv-f2264 sv-f2265 sv-f2268 loam worn-pack-road',
    kit:'l-shaped-tile-counter metal-manager-desk green-locker files tray book upright-ctl ground-light blue-light hall-bench dusty-corkboard'
  },{
    district:'Processing', room:'Records and examination',
    reference:'Courtyard clinic, Downtown lockers, Council waiting rooms',
    tip:'Window on a solid panel. Leave one long side of the cot and the chair side of the desk free.',
    shell:'stonework cast-end inside-door sv-s1459-1445 sv-s1461-1447 curtain screen',
    surface:'sv-f275|green sv-f277|green sv-f661|boards-floor ash-white-corrugation zinc',
    kit:'partition-bed iron-examination-lamp ceramic-sinks ceramic-sinks-v steri-bin green-locker sv-i66-145|shelf-u office-correspondence-desk office-executive-chair files book glass-light'
  },{
    district:'Processing', room:'Annex and drain',
    reference:'Vault service aisles and the fenced service side of the Courtyard',
    tip:'Keep the hatch approach outside the files. Return a rail at the sump, not across an exit.',
    shell:'rivets plating rivet-v plating-v grey-braced-door safety-u safety-v',
    surface:'cement green steel-line diamond-cast plates mat runner',
    kit:'long-drain round-grate feed-pipe three-tap-pipe stop-valve square-hatch hazard-board relay-front green-treatment-pump workshop-sidelights clean-steel-desk files steel-chair'
  },{
    district:'Stacks', room:'Sleeping lanes',
    reference:'Timber rooms at the Gecko settlement and Courtyard sleeping bays',
    tip:'Join the return with an end panel. Pair the bunks, keep the aisle, leave one private corner.',
    shell:'boards boards-end blind lattice board-door timber-joint tin rust braced frame',
    surface:'boards-floor patchwork sv-f76|terracotta sv-f79|oxide corrugation rib oxidised-roof-spar',
    kit:'twin-beds-u narrow-bed-and-pillow age-worn-locker trunk back-cabinet stool pot-stove chimney oil-light canteen-chair-back'
  },{
    district:'Stacks', room:'Water and mess',
    reference:'Courtyard clinic service floor and Gecko table groups',
    tip:'Keep dirty water downhill from the hearth. Reserve the ends of the common table for passage.',
    shell:'scrap tin rust braced boards lattice metal-roof',
    surface:'sv-f77|terracotta sv-f78|oxide sv-f79|oxide sv-f80|terracotta tread worn-pack-road',
    kit:'ceramic-sinks ceramic-sinks-v bathtub half-washstand bound-storage-tank feed-pipe iron-grate plank-table hall-bench black-pot camp-coals old-icebox communal-stove split-wood wall-light'
  },{
    district:'Stacks', room:'Linen and repairs',
    reference:'Gecko work bays, with domestic storage instead of yard scrap',
    tip:'Put the seat on the working side and the delivery bench at the door. Keep damp and folded stock separate.',
    shell:'boards boards-end board-door lattice blind tin frame',
    surface:'rib metal-roof tiled dark-wood boards-floor porch-mat',
    kit:'stores-of-linens shirt-pole curtain empty-slatted-box worktop-u prep-table riveter-chair-rear case bedroll blanket oil-light large-square-lantern'
  },{
    district:'Gecko', room:'Salvage bay',
    reference:'Junkyard fence returns and settlement workshop',
    tip:'Tin return behind the bench, wire at the gate. Avoid civic brick and polished trim.',
    shell:'tin scrap patch cross rust braced frame link-u link-v',
    surface:'metal-roof rib sv-f76|terracotta tread gravel-lip',
    kit:'tool-bench toolchest rotary-pump pipes handcart drum acetylene can-stack ground-crack bent-lantern'
  }
]
export function options(palette,reg){
  const result=new Set()
  for(const section of ['shell','surface','kit']){
    for(const slot of palette[section].split(/\s+/)){
      const id=slot.split('|').find(k=>reg.has(k))
      if(id)result.add(id)
    }
  }
  return result
}
