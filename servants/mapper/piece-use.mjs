// Local evidence keys are art stems, not object names or numbers inferred
// from a sheet label. Multiple prototype records can share the same frame.
// These corrections are for the authoring UI, including older installed kits.
import {hints} from './asset-hints.mjs'
export const identity={
  'impeller':['Damaged suspension tank','restricted','GTANK02'],
  'foot-tap':['Urinal with flush pipe','wall','URINAL3'],
  'bare-fountain':['Urinal with upper tank','wall','URINAL4'],
  'downspout':['Wall urinal','wall','BATH05'],
  'white-urinal':['White urinal','wall','BATH08'],
  'blank-projection-screen':['Wall mirror','wall','BATH02'],
  'settee':['Medical bench with arm','medical','MEDTBL09'],
  'exam-bench':['Stained treatment table','medical','MEDTBL04'],
  'red-table':['Stained instrument table','medical','MEDTBL03'],
  'dismantling-table':['Medical table with remains','restricted','MEDTBL05'],
  'upright-casket':['Standing coffin','restricted','COFFIN01'],
  'covered-casket':['Closed coffin','restricted','COFFIN07'],
  'pub-counter':['Coffin table with cups','restricted','COFFIN05'],
  'pub-end':['Coffin table with bottles','restricted','COFFIN06'],
  'black-pot':['Clay pot','standalone','POT1'],
  'black-post':['Plain stake','standalone','STAKE07'],
  'court-lamp':['Yard stake','standalone','STAKE08'],
  'empty-slatted-box':['Open slatted crate','standalone','WEPNBOX'],
  'salvaged-bath':['Worn bathtub','standalone','TUB2'],
  'iron-spout':['Bent pipe','part','PBC2000'],
  'union-valve':['Valve body','redrawn','DEAD01','Sheet changes the original subject'],
  'crate':['Packing crates','redrawn','BONE03','Sheet changes the original subject'],
  'bundled-crates':['Crate stack','redrawn','BONE05','Sheet changes the original subject'],
  'three-cartons':['Carton stack','redrawn','BONE02','Sheet changes the original subject'],
  'pyramid':['Stacked cartons','redrawn','BONE01','Sheet changes the original subject'],
  'sugar-cases':['Box stack','redrawn','BONE04','Sheet changes the original subject'],
  'potting-bed':['Raised cart bed','redrawn','BVS13','Sheet changes the original subject'],
  'field-telephone':['Equipment in open box','redrawn','BOX2','Sheet changes the original subject'],
  'shelf-u':['Open shelf unit','redrawn','STBED01','Sheet changes the original subject'],
  'hall-bench':['Metal bench','redrawn','MEDTBL10','Sheet changes the original subject'],
  'fruit-and-jars':['Counter with bottles','redrawn','MEDTBL07','Sheet changes the original subject'],
  'farm-stand':['Stocked counter','redrawn','MEDTBL06','Sheet changes the original subject'],
  'bucket-lid':['Containers','redrawn','WEED16','Sheet changes the original subject'],

  'shirt-pole':['Impaled body on stake','restricted','STAKE02','Reno outskirts'],
  'empty-box':['Upright coffin','restricted','COFFIN03','Redding saloon'],
  'receipt':['Desk','standalone','ENCL48'],
  'book':['Science book','surface','BOOK'],
  'sacks':['Packing bundles','standalone','TBLTOP04'],
  'vent-stack':['Metal crate','standalone','BOX01'],
  'blanket':['Bed','standalone','BED4'],
  'rotary-pump':['Water pump','standalone','PUMPNEC'],
  'half-washstand':['Urinal • side','wall','URINAL2'],
  basin:['Urinal • front','wall','URINAL1'],
  'ceramic-sinks':['Broken toilet','wall','TOILET4'],
  'ceramic-sinks-v':['Toilet • return','wall','TOILET2'],
  'stop-valve':['Cracked sink','wall','SINK3'],
  'partition-bed':['Medical bed with monitor','wall','BEDMILT4','NCR ward'],
  'green-treatment-pump':['Suspension tank','restricted','GTANK01','Depot tank bank'],
  'tool-bench':['Medical table with equipment','medical','MEDTBL02'],
  'pot-stove':['Newspaper dispenser','standalone','NEWSP1'],
  'steri-bin':['Stove','standalone','SSTOVE1'],
  'pewter-cup':['Urn','surface','TROPHY'],
  'ceramic-chimney':['Vase','surface','VASE1'],
  'stores-of-linens':['Stocked shelves','standalone','WSHELV2'],
  'school-linen-shelves':['Shelving','standalone','WSHELV1'],
  'long-drain':['Vault City gate strip','part','VALTGAT2'],
  'workshop-sidelights':['Pharmacy sign','restricted','RENOS16'],
  'back-cabinet':['Podium','standalone','BSPODIUM'],
  'round-well':['Stone shaft','inset','MODHOLE1'],
  'floor-lock-lamp':['Wall light','wall','ENCL03'],
  'glass-light':['Glass wall lamp','wall','WLAMP3'],
  'oil-light':['Wall lamp','wall','WLAMP1'],
  'wall-light':['Wall lantern','wall','WLAMP6'],
  'flow-light':['Altar fitting','restricted','ALTAR2'],
  'board-table':['Council table','restricted','PRESTABL'],
  manifold:['Scrap machinery','standalone','WEED17'],
  'turn-elbow':['Pipe • left end','part','PAC1000'],
  'intake-elbow':['Pipe • right end','part','PAC2000'],
  'turn-rust':['Pipe corner','part','PBC4000'],
  'standpipe-west':['Pipe segment','part','PAP1000'],
  'feed-pipe':['Yard pipe section','part','GEKPIPE1'],
  'three-tap-pipe':['Pipe junction','part','ENCL30'],
  'signal-stack':['Striped machinery segment','part','PAF3000'],
  'stained-hide':['Brahmin remains','restricted','DEDBROM6'],
  'hazard-board':['Bulletin board','standalone','POSTS'],
  'clean-desk':['Robot receptacle','part','ROBCOMP1'],
  'tar-vent':['Rock','standalone','DROCK5'],
  'roof-drum':['Stove section','part','STOVEB1'],
  'iron-examination-lamp':['Standing lamp','standalone','FLAMP6'],
  'office-correspondence-desk':['Metal table','standalone','TBLMETL2'],
  kitchen:['Long table section','part','LTABLE3'],
  'spherical-furnace':['Round stove','standalone','SSTOVE2'],
  'tray':['Metal panel • check source','uncertain'],
  collector:['Blue duct wall • cropped return','incomplete','CARGT018–030','Sheet edge cuts into last panel'],
  'collar-bracket':['Scrap • check source','uncertain'],
  'iron-grate':['Dark floor patch • check source','uncertain'],
  'dusty-corkboard':['Door panel','part','BRNDOR02'],
  'tarnished-plaque':['Door panel','part','BRNDOR01']
}

export function identify(reg){
  for(const [id,terms] of Object.entries(hints)){
    const p=reg.get(id)
    if(p)reg.set(id,Object.freeze({...p,tags:[...p.tags,terms]}))
  }
  for(const [id,[label,role,frame,room]] of Object.entries(identity)){
    const p=reg.get(id)
    if(!p)continue
    const tags=[p.label,role,frame,room,...p.tags].filter(Boolean)
    reg.set(id,Object.freeze({...p,label,tags,family:'Fittings · '+role}))
  }
}

// Existing maps and user assemblies are never filtered. Keep individual
// parts available. Only retire unsafe suggestions from the stock shelf.
const misplaced=new Set(['ceramic-sinks','ceramic-sinks-v','basin','half-washstand','pot-stove',
  'shelf-u','steri-bin','stop-valve','tool-bench','hall-bench','back-cabinet','long-drain','tar-vent'])
export function recommended(id){
  return !misplaced.has(id)&&!['restricted','uncertain','incomplete','redrawn'].includes(identity[id]?.[1])
}
