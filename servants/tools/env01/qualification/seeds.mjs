// Committed rule, independent of the maps. Keep P27–29 trials reproducible.
import {createHash} from 'node:crypto'
export const historical=Object.freeze([24,85,917,329,101,4321,6283])
export const closeout=Object.freeze(Array.from({length:7},(_,i)=>
  createHash('sha256').update('ENV01-P30/'+i).digest().readUInt32BE()))
