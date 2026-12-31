// Axial offsets in original hex steps. Turns change the *layout* only.
// Never turn a sprite, exchange the floor axes or rescale a contact.
export function random(seed){
  if(!Number.isSafeInteger(seed)||seed<0||seed>0xffffffff)throw Error('Use an unsigned 32-bit seed.')
  return n=>{
    let x=seed=(seed+0x6d2b79f5)>>>0
    x=Math.imul(x^x>>>15,x|1)
    x^=x+Math.imul(x^x>>>7,x|61)
    return ((x^x>>>14)>>>0)*n/4294967296|0
  }
}
export function layout(d,seed){
  const roll=random(seed),pick=a=>a[roll(a.length)]
  const cells=new Map()
  const turn=pick(d.axes)
  function put(q,r,art){
    for(let i=0;i<turn;i++)[q,r]=[-r,q+r]
    const key=q+','+r
    if(cells.has(key))throw Error('Coincident design pins in '+d.id)
    cells.set(key,{q,r,art:pick(art.split(' '))})
  }
  // Draw a deliberate gap before distributing the remaining members.
  function line(q,r,dq,dr,n,art,gap=-1){
    for(let i=0;i<n;i++)if(i!==gap)put(q+i*dq,r+i*dr,art)
  }
  d.draw({put,line,roll,pick})
  return [...cells.values()]
}

const grass='weed01 weed02 weed03 weed04', tips='weed24 weed25 weed26'
export const dry=[
  ['seed-pair','Grass · paired seed heads','desert1',12093,'earth',[0,1,2,3,4,5],
    ({put,roll})=>{put(0,0,tips);put(1,0,roll(2)?grass:tips)}],
  ['grass-tongue','Grass · tapering tongue','desert2',15083,'earth',[0,2,5],
    ({put,line,roll})=>{line(-1,0,1,0,2+roll(2),grass);put(-1,-1,tips)}],
  ['wind-row','Grass · broken windrow','desert1',12301,'earth',[0,1,5],
    ({put,line,roll})=>{
      const n=6+roll(3)
      line(-3,0,1,0,n,grass,2+roll(2));put(1,-1,tips)
    }],
  ['grass-islets','Grass · divided clumps','desert2',20093,'earth',[0,1,2,4],
    ({put,roll})=>{
      put(-2,0,grass);put(-2,1,tips)
      put(2,0,grass);put(3,-1,tips);if(roll(2))put(3,0,grass)
    }],
  ['dust-scuff','Soil · scuffed crossing','gecksetl',14878,'earth',[0,1,5],
    ({put,roll})=>{
      put(-1,0,'weed11');put(1,0,'weed12 weed13');put(1+roll(2),1,'weed14')
    }],
  ['washout','Soil · widening wash','desert6',20483,'earth',[0,2,5],
    ({put,roll})=>{
      put(-2,0,'weed19 weed20');put(0,0,'weed22 weed23')
      put(1,-1,'weed20');put(1+roll(2),1,'weed23');put(-3,1,tips)
    }]
]
