import {household as supperTable,threshing,yards} from './fields.mjs'
import {crossing,planted,mile} from './banks.mjs'
import {link} from '../author.mjs'
import {household} from './household.mjs'
import {freight} from './freight.mjs'
import {supper,scales} from './market.mjs'
import {barn,acres} from './holdings.mjs'
import {creek,patrol} from './crossing.mjs'

export function modoc(root,reg){
  household(root)
  freight(root)
  const m=supper(root,reg),b=barn(root,reg),s=scales(root,reg),c=creek(root,reg)
  const h=acres(root,reg),p=patrol(root,reg)
  if(reg.has('tied-track')){
    supperTable(m);threshing(b);yards(s)
    crossing(c);planted(h);mile(p)
  }
  link(root,m.pin('barn','Dry barn · Gentry house',17.71,13.72,-.24),
    b.pin('supper','Wedding supper · road',-9,12.01,2.9))
  link(root,m.pin('scale','Cattle scales',-9.5,14,2.9),
    s.pin('east','Wedding supper · road',17.47,12.57,-.24))
  link(root,m.pin('creek','Creek · ford',4.52,23.59,.68),
    c.pin('supper','Wedding supper · road',-7.7,14.06,2.9))
  link(root,b.pin('creek','Creek · ford',4.02,22.97,.68),
    c.pin('seed','Dry barn',-.05,4.74,-2.48))
  link(root,b.pin('farms','Beck farm · burnt stove',17.4,11.96,-.24),
    h.pin('west','Dry barn',-8,12.42,2.9))
  link(root,c.pin('patrol','Highway Patrol',18.48,12.04,-.24),
    p.pin('ford','Creek · ford',-8.98,12.02,2.9))
  link(root,p.pin('turn','Beck farm · cattle turn',15.47,12.6,-.24),
    h.pin('ruin','Highway Patrol',15.45,13.04,-.24))
  link(root,s.pin('north','Stock trail · farms',5.87,20.83,.68),
    h.pin('scale','Cattle scales',6.3,21.24,.68),8)
}
