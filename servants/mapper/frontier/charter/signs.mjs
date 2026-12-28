// A small change in the same room on the same ledger. Existing F05
// traces, collision and the drop system remain independent. Nothing here
// is carryable or a source of information outside the room.
import {aftermath} from '../districts/traces.mjs'
export const signs=[
  // Deliveries. The tray at the saloon, empty crate at the yard and
  // wash-stuffs on the tannery floor all wait for payment at that end.
  ['supper','shop-feed','unload-cart-toast','bottles',-58,18,.88],
  ['meter','freight-line','unload-cart-bell','rope-end',32,17,1.06,[0,-46]],
  ['tables','side-bar','unload-cart-peel','fruit-and-jars',0,7,.46,[24,-49]],
  ['pens','sheds-rack','unload-cart-shade','hose',-34,37,.93],
  ['slice','sell-trade','unload-cart-salt','tray',10,10,.91,[-20,-52]],
  ['flats','shed-tub','unload-cart-proof','bottles',12,38,.68],
  ['scrip','van','unload-cart-wick','hanging-warning-triangle',-47,29,.68],
  ['dropper','mix','unload-cart-paste','empty-satchel',-46,39,.98],
  ['beds','house-rent','unload-cart-bunk','bottles',36,15,.82],
  ['return','stores-store','unload-cart-lunch','tray',12,4,.81,[2,-45]],
  ['dowry','table','unload-cart-table','amber-flask',24,26,1.25],
  ['soak','stitch-tub','unload-cart-stretch','hose',-56,52,1],
  // Exposed brake, witness mark at the turbine, water under the blowoff
  // and an empty kit beside the open line to the shift.
  ['return','brake-stand','g-saw','iron-coupling',44,33,.91],
  ['hall','trip-board','g-traced','relay-cube',-17,39,1.12],
  ['sector','wheel-base','g-pressure-off','spill',-17,34,1.06],
  ['sector','call','g-crew','empty-slatted-box',30,33,.89],
  // Wet tread after the raid, the dispatch scale, cups of the tellers,
  // reserve rigging for a second wagon.
  ['barn','ramp','m-lamp-out','rust-splash',63,39,1.17],
  ['scales-m','dispatch','m-terms','empty-slatted-box',24,33,.92],
  ['supper','tidy','m-voted','pewter-cup',-4,8,1.34,[0,-25]],
  ['scales-m','wagon','m-mark','boxes-on-skid',51,47,1.1],
  // Redding. Washing up, broken seals, a discarded hammer, the brake scrap.
  ['platform','handout','help-line','black-pot',-48,24,.66],
  ['platform','weight','weighed','empty-slatted-box',85,25,1],
  ['jack','fold','bess-free','foreman-mallet',49,18,1.36],
  ['siding','bell','wheel-jam','shavings',-47,28,.68],
  // Klamath. The screw throws a belt, a guard leaves a lantern, two wet
  // slings come off the drum, the crossing sheds an old coupling.
  ['auger','screw','k-screw','foreman-mallet',69,46,1.35],
  ['auger','watch','k-safe','oil-light',-20,31,1.06],
  ['fume','rope','k-home','hose',49,34,.82],
  ['slough','bridge','k-enter','iron-coupling',27,35,.86],
  // The Den. Cutting board, warehouse freight, insulator and shackles.
  ['slice','mill-board','slice','tray',4,0,.84,[8,-55]],
  ['wharf','roll','den-ring','empty-satchel',36,15,1],
  ['docket','screen','den-cut','broken-instrument-pair',-36,32,.79],
  ['cages','rope','den-free','hose',-49,30,.84],
  // Hills. Moving air, broken shot leads, the pressed cart, new bracing.
  ['airline','bars','bh-vent','iron-grate',55,47,.7],
  ['tailings','signal','bh-clear','iron-coupling',28,16,.95],
  ['cisterns','cup','bh-split','drum',39,22,.77],
  ['rest','frame','bh-braced','foreman-mallet',28,33,1.28],
  // Reno. A traveler’s bundle, the dinner service, used die, and cartons
  // after the transfer. No list of names on the street.
  ['reno','freight-sack','carried-coat','bedroll',53,4,.55],
  ['bonds','marble-bench','met-supper','tray',-8,4,.9,[3,-52]],
  ['drum','spindle','case-die','spill',72,39,.83],
  ['escrow','cart','bank-exit','empty-slatted-box',28,49,1.2]
]
export function weather(root){
  aftermath(root,signs)
}
