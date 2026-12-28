// Match only resolved Vault 26 responses. The first porch quote is the
// letter, not the courier. Never infer a speaker from a quest flag alone.
const takes = [
  ['letters-sender', ['start'], 'collect', '“Collection, please.” The door with no hinges hums at the bottom. “Collection, please.”'],
  ['letters-sender', ['name'], 'name', '“T-09. Address confirmed.” A little buzz. “That was a noise. That is not my name.” The noise comes again.'],
  ['letters-sender', ['start'], 'return', '“No preferred recipient.” Metal sliding carefully against metal. “You left this. Is it a toothbrush?”'],
  ['porch-hook', ['address','start'], 'letter', 'October 2077. “Leave the light on in case I have to walk the last few miles.”\n\nAnother UNDELIVERABLE, right on top of yesterday’s. “If I put it in, that’s the end of my route.”']
]
export function courierTake(id,node,text){
  return takes.find(([object,nodes,,words])=>object===id && nodes.includes(node) && words===text)?.[2]
}
