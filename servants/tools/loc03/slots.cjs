'use strict'
// The driver must reserve before starting a fresh browser. No release on failure.
const { DatabaseSync } = require('node:sqlite')
const sites = Object.keys(require('./register.json'))
const order = ['day','night'].flatMap((time,t)=>sites.flatMap((site,s)=>
  ((t+s)%2 ? ['LOC03','LOC02'] : ['LOC02','LOC03']).map(build=>({site,time,build}))))
function reserve(file,slot) {
  const key = ({site,time,build})=>[site,time,build].join('/')
  if (order.length!==12 || !order.some(row=>key(row)===key(slot))) throw Error('Unknown benchmark')
  const db = new DatabaseSync(file)
  try {
    db.exec(`PRAGMA busy_timeout=5000; PRAGMA synchronous=FULL; BEGIN IMMEDIATE;
      CREATE TABLE IF NOT EXISTS launches (slot TEXT PRIMARY KEY, stamp TEXT DEFAULT CURRENT_TIMESTAMP);`)
    if(db.prepare('SELECT count(*) n FROM launches').get().n>=12) throw Error('Benchmark cap')
    db.prepare('INSERT INTO launches(slot) VALUES (?)').run(key(slot))
    db.exec('COMMIT')
  } finally { db.close() }
}
module.exports={order,reserve}
