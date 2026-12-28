import {roads} from './street.mjs'
import {apronProject,districts} from '../apron.mjs'
import {gecko} from './gecko.mjs'
import {modoc} from './modoc.mjs'
import {redding} from './redding.mjs'

export function settlements(root,reg){
  if(root.edition===5||!reg.has('tied-track'))throw Error('Start with the complete original Frontier.')
  Object.assign(root,{edition:5,title:'The Northern Frontier · F05'})
  for(const [i,m] of apronProject(reg).maps.entries()){
    m.district=districts[i]
    root.maps.push(m)
  }
  const path=roads(root,reg)
  gecko(root,reg,path)
  modoc(root,reg,path)
  redding(root,reg,path)
  return root
}
