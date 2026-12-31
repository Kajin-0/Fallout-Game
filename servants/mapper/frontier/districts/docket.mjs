// VCTYCOCL, behind and beside the actual chairs. The central lectern,
// the eastern aisle, both door pads and the rear service grate stay free.
// No seated clip exists for these outfits. Never stand on a chair.
export const stations={
  bench:[[93,143],[95,141],[96,143]],
  floor:[[96,146],[94,147]],
  watch:[[98,146]],
  rows:[[99,151],[97,152],[101,155],[99,156],[103,159],[101,160],[105,163],[103,164]]
}
const seats=Object.values(stations).flat()
const clerks=['cnLegal','cnAccounts','cnJunior']
const morning=[...clerks,'cnEngineer','cnKeeper','cnInside',
  'cnSurveyor','cnReader','cnRetired','cnRunner','cnSon','cnPartner']
const afternoon=[...clerks,'cnDomestic','cnLinen','cnInside',
  'cnTutor','cnReader','cnRetired','cnRunner','cnAunt','cnParent']
export const hearing=['auctionClerk','chamberCorvus','councilorMarsh','chamberRook','cnLegal',
  'chamberGuard','cnAccounts','cnJunior','cnRetired','cnReader','cnTutor','cnRunner','cnAppraiser','cnSurveyor']
export const guests={auctionClerk:[113,144],chamberCorvus:[115,146],chamberRook:[114,144],chamberGuard:[113,146]}
export const workers=[...new Set([...morning,...afternoon,...hearing])]
const staff=[...clerks,null,null,'cnInside']
export function sitting(time){
  if(time>=510&&time<660)return 'water'
  if(time>=855&&time<995)return 'petition'
}
export function duty(id,minute,story){
  const t=minute%1440
  if(story.plazaCalled&&!story.act1Outcome){
    // The dawn sweep claims the witness spot. The closing sweep
    // obscures Marsh. Work the public walk while the floor is called.
    if(id==='cnDuster'&&(t>=322&&t<485||t>=1018&&t<1105))return [1499,105,169]
    const slot=hearing.indexOf(id)
    if(slot>=0&&(!story.vcLockdown||slot<6))return [1500+slot,...seats[slot]]
    return
  }
  if(story.vcLockdown)return
  for(const [list,start,end] of [[morning,510,660],[afternoon,855,995]]){
    const i=list.indexOf(id)
    if(i>=0&&t>=start-2*i&&t<end+(i*5)%17)return [start,...seats[i]]
  }
  const i=staff.indexOf(id)
  if(i>=0&&((t>=452+i*3&&t<701+i*2)||(t>=808+i*3&&t<1040+i*3)))return [t<720?452:808,...seats[i]]
}

const cases={
  water:[
    ['cnEngineer','I can give you two hours before dawn.','cnKeeper','Good. Put that on paper for the night watch.'],
    ['cnLegal','Objection to the early draw?','cnAccounts','Only if you plan to pay him for getting up.'],
    ['cnKeeper','The guard turned me back yesterday.','cnEngineer','Take my copy. Mine has the seal.']
  ],
  petition:[
    ['cnDomestic','She signed for two coats. I got the sleeves.','cnLinen','I was there. Both left sleeves.'],
    ['cnJunior','Does the house dispute the deduction?','cnLegal','The house made it. Ask the woman who paid.'],
    ['cnLinen','Put me down as a witness.','cnDomestic','They’ll stop sending us their wash.']
  ]
}
export function chatter(at){
  const s=state.story,t=state.clockMin%1440
  if(s.vcLockdown||s.imprisoned||s.plazaCalled&&!s.act1Outcome||t<420||t>=1320)return []
  const kind=sitting(t),list=kind==='water'?morning:afternoon
  const settled=id=>at(id,...seats[list.indexOf(id)])
  const lines=[]
  if(kind)for(const [i,line] of cases[kind].entries()){
    if(settled(line[0])&&settled(line[2]))lines.push([kind+'-'+i,...line])
  }
  if(at('cnHost',117,174)&&at('cnReader',112,177))
    lines.push(['parlor-paper','cnReader','You charging for the paper now?','cnHost','Only if you take it into a stall.'])
  if(at('cnApplicant',116,140))
    lines.push(['exam-pencil','cnApplicant','Do I get to keep the pencil?'])
  return lines
}

export function reply(id){
  const s=state.story,t=state.clockMin%1440
  if(s.vcLockdown||s.plazaCalled&&!s.act1Outcome)return
  // Prompted only. An empty shelf is not proof that anyone saw a theft.
  const saw=n=>s.courtyardTheft?.['plaza/0/survey-'+n]
  if(id==='cnCook'&&saw(194064))return 'I counted four pieces of fruit. I know how many mouths we have.'
  if(id==='cnParent'&&saw(194856))return 'Next time you want a game, bring your own dice.'
  if(id==='cnDomestic'&&saw(170228))return 'That was my supper. Shall I put your name on the next one?'
  if(id==='cnSergeant'&&(saw(237096)||saw(238348)))return 'Another hand in those lockers and I call the watch.'
  if(id==='cnHost'&&(t<390||t>=1410))return 'Bar’s shut. Half past six, if you’re buying.'
  if(id==='cnPartner'&&t>=1160)return 'We knock on the pipes when supper’s ready. He says it saves electricity.'
  if(id==='cnSister'&&(t>=1290||t<402))return 'We’re trying to sleep. You can read the house screen in the morning.'
  if(id==='cnExam'&&(t>=1031||t<450||t>=777&&t<824))return 'Pencils are put away. The screen stays on all night.'
  if(t>=510&&t<805){
    if(id==='cnKeeper')return 'No point giving me water at four if the gate opens at six.'
    if(id==='cnEngineer')return 'I can sign for the pump. Not the gate.'
    if(id==='cnLegal')return 'A water order takes one signature. A gate takes two.'
  }
  if(t>=855&&t<1130){
    if(id==='cnDomestic')return 'If I’d known I was buying a coat, I’d have picked the color.'
    if(id==='cnLinen')return 'We stitch the name inside the collar. No collar, no name.'
    if(id==='cnJunior')return 'I kept the pay slip. Receipts have a way of walking home.'
  }
}
