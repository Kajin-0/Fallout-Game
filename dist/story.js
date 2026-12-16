'use strict';
// The checkpoint contains decisions and evidence only. Rebuild the scene from
// canonical story data so a saved string is never interpolated as dialogue.
const ProofOfLife=(()=>{
  const key='lastdraw.proof.v1';
  const routes={
    town:['Dry Lake','The Mercy truck has twelve patients on it. The driver will wait for the filters.'],
    clinic:['Mercy Clinic','The ward has water. Across the ridge, the cook at Dry Lake is crossing your name off the meal book.'],
    both:['Both lines','Dry Lake is serving supper. The ward has water too. Neither pipe will keep grit out of a wound.']
  };
  const filings={
    sign:{label:'Sign as a witness. Let the death stand.',title:'A dead man’s wages',badge:'Dead',filters:30,
      next:'Ride with the clinic driver to the boot shop.',
      result:'The driver takes the filters. Kit punches a neat round hole through your brass number. At the pay window a girl in a green visor counts out your last wages, seals them in an envelope and asks where to send the flowers.'},
    contest:{label:'Give him a thumbprint. Cancel the claim.',title:'In good standing',badge:'Live',filters:0,
      next:'Take the body receipt to the county morgue.',
      result:'The pay window slides open. The driver shuts the empty medicine box with his foot. Kit gives you a receipt for one unidentified man. You are now the only person allowed to collect him.'},
    bond:{label:'Put up my wages. Open an inquiry.',title:'Seven days on credit',badge:'Bonded',filters:7,
      next:'Find the night foreman before the bond expires.',
      result:'Kit peels seven filters off the roll. You put a month’s wages in his hand. He makes you count them twice. “Bring me a name in seven days or I pay a stranger’s funeral with this.”'}
  };
  function valid(v){
    return v?.version===1 && typeof v.route==='string' && Object.hasOwn(routes,v.route) &&
      typeof v.tag==='boolean' && typeof v.read==='boolean' && Number.isInteger(v.speech) && v.speech>=0 && v.speech<=300 &&
      (v.filing===null || (typeof v.filing==='string' && Object.hasOwn(filings,v.filing) && (v.filing!=='bond'||bond(v))));
  }
  function bond(v){return v.tag||v.speech>=55}
  function begin(s){
    const speech=s.profile?.skills?.speech??45;
    const v={version:1,route:s.ending,tag:!!s.tag,read:!!s.readNotice,speech,filing:null};
    if(!valid(v))throw Error('Invalid dispatch');
    return Object.freeze(v);
  }
  function decide(v,id){
    if(!valid(v)||v.filing!==null||!Object.hasOwn(filings,id))return null;
    const next={...v,filing:id};
    return valid(next)?Object.freeze(next):null;
  }
  let cached=null, persistent=true;
  function save(v){
    if(!valid(v))return false;
    cached=Object.freeze({...v});
    try{localStorage.setItem(key,JSON.stringify(v));persistent=true}
    catch{persistent=false}
    return persistent;
  }
  function read(){
    if(cached&&!persistent)return cached;
    try{
      const v=JSON.parse(localStorage.getItem(key)||'null');
      return valid(v)?Object.freeze(v):null;
    }catch{return cached}
  }
  return {routes,filings,valid,bond,begin,decide,read,save,get persistent(){return persistent}};
})();

function wardrobe(back,style=0,side=0){
  const names=['Combat armor','Vault 13 suit','Leather jacket','Metal armor','Leather armor'];
  const reverse=style<3;
  const caption=side?'Rear view':reverse?'Front view':'Front view only';
  show('Character   /   Outfit studies',names[style],'',[
    ...(reverse?[[side?'Show front.':'Show back.',()=>wardrobe(back,style,1-side)]]:[]),
    ['Return to Style.',back,'gold']],
    '<div class="fitting"><div class="lookPlate"><div role="img" class="look" aria-label="'+names[style]+' · '+caption+'" style="background-position:'+25*style+'% '+100*side+'%"></div><small>'+caption+'</small></div>'+
    '<div class="rack" role="group" aria-label="Outfits">'+names.map((name,i)=>'<button aria-pressed="'+(i===style)+'">'+name+'</button>').join('')+'</div></div>',
    'wardrobe',back);
  [...$('.rack').children].forEach((button,i)=>button.onclick=()=>{
    audio.play('tick');wardrobe(back,i,i<3?side:0);$('.rack').children[i].focus({preventScroll:true});
  });
}

const claimSlip='<div class="claimSlip"><b>PALISADE MUTUAL &nbsp; / &nbsp; FORM 6</b><em>DECEASED</em>Route 07 &nbsp; Badge 413<br>Time of death &nbsp; 05:40<br>Pay to &nbsp; Mercy Clinic<br>30 sterile filters &nbsp; / &nbsp; one per day</div>';
function readNotice(back){
  if(!state.readNotice){state.readNotice=true;update('Badge 413 · A claim on your life.')}
  show('Claims wire   /   06:10','Proof of Life','',[
    ['Read the carbon copy.',()=>show('Form 6   /   Retain for your records','Instructions to the deceased',
      'In case of error, appear in person. Bring your badge and one living witness. Your own testimony is inadmissible.',[
        ['Back to the notice.',()=>readNotice(back)],['Fold it up.',back,'gold']
      ],'','case',()=>readNotice(back))],
    ['Fold it up.',back,'gold']],claimSlip+
    '<p>That’s your number. The office issued it to you at six this morning. The wire says you died twenty minutes before that.</p>','case',back);
}

function claimScene(v,back){
  const P=ProofOfLife;
  if(v.filing)return caseReceipt(v,back);
  function file(id){
    const next=P.decide(v,id);
    if(!next)return;
    P.save(next);audio.play('tick');caseReceipt(next,back);
  }
  const again=()=>claimScene(v,back);
  const clue=v.tag?'The service tag bears the Mutual’s seal. That makes you a bonded operator for the shift.':
    v.speech>=55?'[Speech 55%] You get Kit to admit a route worker can post a wage bond.':
    'Only a bonded operator can ask for an inquiry. The service tag bears the seal. A good talker could try for a waiver.';
  const person=(line)=>'<div class="talkrow"><div class="caseFace" role="img" aria-label="Kit Vale, claims rider"></div><p>“'+line+'”</p></div>';
  function terms(){
    show('Palisade Mutual   /   Claims rider','Kit Vale','',[
      ['Let me see the form.',again,'gold']],
      person('He had your number stitched inside his left boot. I cut the thread myself. You want to tell me who’s in the cooler?')+
      '<div class="tube">'+clue+'</div><p class="note">The Mutual holds a month’s wages for seven days. Find his name in time or lose the bond.</p>','case',again);
  }
  function choose(id){
    const detail={
      sign:'Mercy gets thirty days of sterile filters. The Mutual strikes you from payroll. You can’t use your badge at the depot.',
      contest:'You keep your badge and wages. The clinic gets no filters. The county releases the burial record to you.',
      bond:'Mercy gets seven days of filters. You risk a month’s wages to keep the case open.'
    };
    show('Palisade Mutual   /   Final filing',P.filings[id].title,detail[id],[
      ['File the form.',()=>file(id),'gold'],['Wait. Let me think.',again]
    ],'<div class="outcome">This filing closes the shift.</div>','case',again);
  }
  const intro=v.read?'You’ve seen the wire.':'You’re looking well for a man I tagged this morning.';
  show('Proof of Life   /   Claims rider','Kit Vale','',[
    ['How did you identify the body?',terms],
    ...['sign','contest',...(P.bond(v)?['bond']:[])].map(id=>[(id==='bond'?(v.tag?'[Service tag] ':'[Speech] '):'')+P.filings[id].label,()=>choose(id)])
  ],person(intro+' Mercy gets a month of filters if you stay dead. If you want your job back, put your thumb here.')+
    claimSlip+'<p>'+P.routes[v.route][1]+'</p>','case',back);
}

function caseReceipt(v,back){
  const P=ProofOfLife,f=P.filings[v.filing];
  const status=P.persistent?'Saved in this browser.':'Storage unavailable. This session only.';
  show('Proof of Life   /   Shift filed',f.title,f.result,
    state.ending?[['Play again.',restart,'gold']]:[['Return to log.',back,'gold']],
    '<div class="tube"><strong>'+P.routes[v.route][0]+' &nbsp; / &nbsp; Badge '+f.badge+'</strong><br>Mercy supply &nbsp; '+f.filters+' days<br><br>'+f.next+'</div>'+
    '<p class="note">Stapled to the carbon is a cobbler’s ticket. Left boot, size nine. You paid for that repair three years ago.</p>'+
    '<div class="outcome">'+status+' End of the prologue.</div>','case',state.ending?()=>{}:back);
}
