// No private kit needed. Exercise the actual district script and its
// reader adapter together, including pre-P11C records without a paper.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {notice,councilOptions} from './frontier/districts/council-services.mjs'

test('Act I · citizenship inquiries, attendance, holds and the pencil route',()=>{
  const answers=[]
  runInNewContext(readFileSync(new URL('../data/life.js',import.meta.url),'utf8'),{window:globalThis})
  // Public information is read-only. A late applicant can still consult
  // the wall reader. The posted shift belongs to the assistant, not Mercer.
  const examiner={id:'proconsulExam',hp:32}
  const office={actors:()=>[examiner]}
  const desk={story:{},bag:{downtownPass:1},clockMin:450}
  const consult=(id='cnExam')=>councilOptions(office,{id,s:desk,say:l=>answers.push(l)},null)
  const index=()=>notice(desk,()=>!examiner.dead)
  for(const t of [449,777,823,1031,1439]){
    desk.clockMin=t
    assert.equal(consult().length,0)
    assert.match(index().exam,/One attempt/)
  }
  for(const t of [450,776,824,1030]){
    desk.clockMin=t
    assert(consult().length)
  }
  assert.match(index().pass,/Visitor pass only/)
  desk.clockMin=540
  for(const [story,pattern] of [
    [{},/One attempt/],[{citizenshipPaper:2},/Resume part 2/],
    [{citizenshipAttempted:true},/No second/],[{citizenshipPassed:true},/west lectern/],
    [{citizenshipPassed:true,act1Outcome:'citizenExam'},/concluded/]
  ]){
    desk.story=story
    const copy=structuredClone(desk)
    consult()[0][1]()
    assert.equal(answers.at(-1),index().exam)
    assert.match(index().exam,pattern)
    assert.deepEqual(desk,copy)
  }
  assert.doesNotMatch(index().caseFile,/admissible/)
  desk.story={citizenshipPassed:true}
  assert.match(index().caseFile,/hash admissible/)
  consult('cnLegal').at(-1)[1]()
  assert.match(answers.at(-1),/Swanson/)
  desk.story={citizenshipAttempted:true}
  consult('cnLegal').at(-1)[1]()
  assert.match(answers.at(-1),/Marsh/)
  desk.story={}
  examiner.dead=true
  consult()[0][1]()
  assert.match(answers.at(-1),/unavailable/)
  examiner.dead=false
  desk.story.vcLockdown=true
  assert.equal(consult().length,0)
  assert.match(index().exam,/unavailable/)
  desk.story={}
  desk.rads=66
  consult()[0][1]()
  assert.match(answers.at(-1),/radiation sickness/)
  assert.equal(index().exam,answers.at(-1))
  desk.rads=65
  desk.chems={addicted:{jet:true}}
  assert.match(index().exam,/dependency/)
  delete desk.chems.addicted.jet
  assert.match(index().exam,/One attempt/)

  // The low-IN pencil scene can also spend an attempt. It has to respect
  // both the current scan and the paper already sitting on Mercer's desk.
  runInNewContext(readFileSync(new URL('../data/squares.js',import.meta.url),'utf8'),{window:globalThis})
  const {eligible,rows}=globalThis.DistrictLife
  const pencil=()=>eligible({s:desk.story,p:desk,low:true,d:{},book:{threads:{smartPaper:'foldPaper'}}},rows.get('cheatPaper'))
  assert(pencil())
  desk.rads=66
  assert(!pencil())
  desk.rads=0
  desk.chems.addicted.jet=true
  assert(!pencil())
  delete desk.chems.addicted.jet
  for(const key of ['citizenshipPaper','citizenshipAttempted','citizenshipPassed']){
    desk.story={[key]:1}
    assert(!pencil())
  }
})
