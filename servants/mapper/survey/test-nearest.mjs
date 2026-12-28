// Compare the active-grid fast path to the exact engine reduction.
// Includes off-floor clicks, stationary use, footfalls and ties. Restore
// the same callable on a filtered list, as the municipal adapter does.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {performance} from 'node:perf_hooks'
import * as W from '../world.mjs'
import {nearestSurvey} from './grid.mjs'
const get=k=>JSON.parse(readFileSync(join(process.argv[2],k+'.json')))
const c=get('catalog'),fixtures=get('survey/bound')
const reg=W.prototypes({...c,pieces:c.pieces.concat(get('survey/pieces'))})
const metric=(x,y)=>Math.hypot(x,y*2.31)
let seed=2274
const next=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
const host={nearest:nearestSurvey()}
const results=[]
for(const m of fixtures.pages.filter(m=>m.district||m.exits.length>=7).slice(0,10)){
  const scene=W.compile(m,reg)
  for(const grid of [scene.allCells,scene.cells.filter((_,i)=>i%11)]){
    host.cells=grid
    const active=grid.slice()
    const points=[]
    for(let j=0;j<60;j++){
      const a=grid[Math.floor(next()*grid.length)]
      const b=a.near[0]||a
      points.push([a.x,a.y],[(a.x+b.x)/2,(a.y+b.y)/2],
        [a.x-100+200*next(),a.y-70+140*next()],[-50+next()*m.width,-200+next()*m.height])
    }
    const match=([x,y])=>active.reduce((a,b)=>metric(b.x-x,b.y-y)<metric(a.x-x,a.y-y)?b:a)
    const t=performance.now()
    const flat=points.map(match)
    const offset=performance.now()
    let falls=0
    const fast=points.map(point=>{
      const n=host.nearest(active,...point,metric)
      if(n)return n
      falls++
      return match(point)
    })
    const end=performance.now()
    for(let i=0;i<points.length;i++)assert.equal(fast[i],flat[i],m.id+' '+points[i])
    assert.equal(host.nearest(active.slice(1),0,0,metric),undefined)
    results.push({id:m.id,size:grid.length,n:points.length,falls,
      base:Math.round(offset-t),indexed:Math.round(end-offset)})
  }
}
assert(results.length)
console.log(JSON.stringify(results))
