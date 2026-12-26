import {works} from './fittings.mjs'
import {school} from './theatre.mjs'
import {link} from '../author.mjs'
import {meter} from './meter.mjs'
import {harp} from './harp.mjs'
import {yard} from './return.mjs'
import {hall} from './spar.mjs'
import {pact,fringe} from './spares.mjs'
import {crossing,sector} from './crossing.mjs'
import {pressure} from './pressure.mjs'

export function gecko(root,reg){
  const m=meter(root,reg),h=harp(root,reg),y=yard(root,reg)
  const t=hall(root,reg),w=crossing(root,reg),s=sector(root,reg),f=fringe(root,reg)
  const q=school(root,reg)
  if(reg.has('tied-track'))works(m,h,y,t,w,s,f,q)
  link(root,h.pin('theatre','School · teaching theatre',14.39,11.68,-.75),q.pin('stairs','Clinic · The Harp',-8.14,11.54,2.73),2)
  pressure(root)
  pact(root)
  link(root,m.pin('wash-steps','The Harp and the wash steps',17.75,13.43,-.24),
    h.pin('bath-way','Meter Row · road',-9.82,13.55,2.89))
  link(root,h.pin('shift-gate','Return yard · plant',18.42,13.16,-.24),
    y.pin('bunks','The Harp',-9.17,12.55,2.89))
  link(root,y.pin('turbine','Turbine hall',17.71,12.39,-.24),
    t.pin('stores','Return yard',-9.2,11.88,2.89))
  link(root,t.pin('rail','White crossing · return lock',17.66,10.78,-.24),
    w.pin('plant','Turbine hall',-7.33,11.71,2.89))
  link(root,w.pin('down','Sector B · handwheel',17.02,11.35,-.24),
    s.pin('up','White crossing',14.01,10.01,-2.39))
  link(root,y.pin('drain','Wet drain · Sector B',4.03,18.91,.57),
    s.pin('wet','Drain · return yard',-3.15,12.67,-2.53),7)
  link(root,y.pin('railroad','Sierra Fringe · service rail',9.86,22.51,.61),
    f.pin('up-line','Return yard',-7.3,11.74,2.89),6)
}
