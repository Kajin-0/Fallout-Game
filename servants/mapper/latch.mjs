// Match complete resolved responses, including silent narration and other speakers.
// The charter alone controls discovery, recruitment and the tool room outcome.
const shaft = ['cisterns-fare','cisterns-open','dry-shift']
const tools = ['rest-gear','rest-frame','cup-man']
const takes = [
  [shaft, ['start'], 'riddle', '“Latch. You’ll remember. What’s got two mouths and no gate?” You hear a big man filing something. “I been here three days and I still don’t know.”'],
  [shaft, ['berth'], 'berth', '“Dipping rooms? Never kept a key for one. I tell them my rule. The littlest one has to be able to leave with his lunch.”\n\nTwo bed spaces when he rides. One of the pack crates stays behind. He has his own harness. He can take a berth at camp.'],
  [shaft, ['start'], 'road', '“You got a job you can do with a big gun. I got a small one needs doing. Fellow with a tune down in the tool room.”'],
  [tools, ['song','start'], 'unity', 'The tool keeper whistles two notes. “You did have a key.” The answer comes from the other side of the door. “The Master promised nobody’d be alone again. You have to have been very lonely to know what a good offer that was.”']
]
export function latchTake(id,node,text){
  return takes.find(([objects,nodes,,words])=>objects.includes(id) && nodes.includes(node) && words===text)?.[2]
}
