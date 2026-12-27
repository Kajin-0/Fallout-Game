import {chart,trace,distance} from './country.mjs'

// Stone stair and lumber chute. Neither changes the terrain or makes a
// blocked cell traversable. A rebuilt watershed can close the whole cut.
const cuts=[
  {bit:1,title:'Spade Gap',clue:'Shovel heads mark a stair across the scree.',
    line:[[268,148],[316,132],[348,132],[388,148]]},
  {bit:2,title:'Jackknife Grade',clue:'A cut through the rubble follows an old log chute.',
    line:[[300,292],[348,284],[372,292],[412,308]]}
]
const cache=new WeakMap()
function entry(grid){
  if(cache.has(grid))return cache.get(grid)
  const list=[]
  for(const cut of cuts){
    const ids=new Set(),line=cut.line
    if(line.slice(1).every((p,i)=>trace(grid.cells,line[i],p,j=>ids.add(j)))&&
       [...ids].some(j=>grid.cells[j].id==='scree'))list.push({...cut,ids})
  }
  const item={list,prices:[]}
  cache.set(grid,item)
  return item
}
export function markers(routes,known){
  return entry(chart(routes)).list.filter(c=>c.bit&known)
}
export function findCut(grid,p,known){
  for(const c of entry(grid).list){
    if(!(known&c.bit)&&distance(p,c.line[1])<13&&trace(grid.cells,p,c.line[1]))return c
  }
}
export function trails(grid,known){
  if(!known)return grid
  const {list,prices}=entry(grid)
  if(prices[known])return prices[known]
  const cells=grid.cells.slice()
  for(const cut of list)if(known&cut.bit){
    for(const j of cut.ids){
      const c=cells[j]
      if(!c.road||c.road.rate>7)cells[j]={...c,rate:Math.min(c.rate,7),saddle:cut.title}
    }
  }
  return prices[known]={cells}
}
