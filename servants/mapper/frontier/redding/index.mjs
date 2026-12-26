import {shifts} from './yards.mjs'
import {link} from '../author.mjs'
import {shift} from './shift.mjs'
import {depot,siding} from './rail.mjs'
import {camp,ranch} from './hill.mjs'

export function redding(root,reg){
  shift(root)
  const d=depot(root,reg),s=siding(root,reg),c=camp(root,reg),h=ranch(root,reg)
  if(reg.has('tied-track'))shifts(d,s,c,h)
  link(root,d.pin('spur','No. 3 siding',17.6,13.2,-.24),s.pin('south','South depot · road',-10,12.8,2.9))
  link(root,d.pin('beds','Hot sheets · boarding camp',4.78,22.4,.68),c.pin('south','South depot · road',4.36,3.81,-2.49))
  link(root,s.pin('hoof','Split Hoof · ranch',5.15,21.37,.68),h.pin('spur','No. 3 siding',4.74,4.1,-2.49))
  link(root,c.pin('pens','Split Hoof · ranch',16.91,13.46,-.24),h.pin('beds','Hot sheets · boarding camp',-9.97,13.49,2.9))
}
