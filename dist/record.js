'use strict';
// The yard and STYLE both use the same draft. The only write to the character
// happens on Done. A fresh record starts with the courier's live vitals.
function character(back=null){
  const d=CharacterStats.open(state);
  const count=n=>n.toLocaleString('en-US');
  const moves=()=>['punch','kick'].flatMap(id=>Unarmed.modes(id,d.profile).filter(m=>!m.aimed));
  const kills=Number(state.combat.foe.hp<=0);
  const journal=()=>{
    return [
      [['Traits','None'],['Perks','None'],['Techniques',...moves().map(m=>m.name+' · '+m.ap+' AP')]],
      [['Reputation','Neutral'],['Station 07',state.key?'Trusted with the station key':'New arrival',...(state.primed?['Main pump restored']:[]),...(state.reserve?['Reserve tank online']:[])]],
      [['Kills this shift','Radscorpions   '+kills]]
    ];
  };
  let tab=0,chosen=matchMedia("(max-width:660px)").matches?"courier":"traps",heading=2,training=false,lastSkill="traps";
  const digits=n=>String(n).padStart(2,'0').split('').map(x=>'<b>'+x+'</b>').join('');
  const button=(id,label,cls='',extra='')=>`<button data-entry="${id}" class="${cls}" ${extra}>${label}</button>`;
  const conditions=['Poisoned','Radiated','Eye Damage','Crippled Right Arm','Crippled Left Arm','Crippled Right Leg','Crippled Left Leg'];
  const info=[
    ['courier','Courier',27,'You carry the final water order to Pump Station 07. Two settlements are counting on you.'],
    ['age','Age',26,'25 years old. A long time to be walking the dry routes.'],
    ['male','Male',35,'The courier wears a complete suit of T-51b power armor.'],
    ['race','Human',34,'A human courier on a delivery run from Dry Lake.'],
    ['hp','Hit Points',29,'Your remaining health. Use supplies from your pack to recover hit points.'],
    ['xp','Experience',25,'The current preset sets your level and experience. Change the preset under Style.'],
    ['points','Skill Points',28,'Choose a skill, then use + or − to adjust it. Tagged skills appear in white and improve twice as fast.'],
    ['skills','Skills',28,'Select a skill to read its card. You can reverse any points spent since opening this record.'],
    ['perks','Perks',34,'The courier has no perks. Your level and Unarmed rating unlock new techniques.'],
    ['karma','Karma',30,'The station knows you by your actions. Your reputation starts at neutral.'],
    ['kills','Kills',32,'A count of the creatures you have defeated on this shift.'],
    ...conditions.map((s,i)=>['condition'+i,s,29,'No signs of this condition. The station currently tracks injuries through hit points.'])
  ];
  function describe(){
    const i=d.skills.findIndex(s=>s.id===chosen),s=d.skills[i];
    if(s){
      const price=d.locked?'Training locked in combat':s.step?'+'+s.step+'%  /  '+s.cost+(s.cost===1?' point':' points'):'Maximum rating';
      return [s.name,i,s.description,'Base  '+s.formula,price+(s.tagged?'  ·  Tagged':'')];
    }
    const a=d.special.findIndex(s=>s.id===chosen),attr=d.special[a];
    if(attr)return [attr.name,18+a,attr.description,attr.value+'  ·  '+attr.rank];
    const j=d.derived.findIndex(s=>s.id===chosen),stat=d.derived[j];
    if(stat)return [stat.name,[31,35,25,3,31,29,31,26,29,33][j],stat.description,stat.value];
    const [,name,art,desc]=info.find(s=>s[0]===chosen);
    return [name,art,desc,''];
  }
  function select(id){
    chosen=id;
    const [name,pic,desc,sub,note]=describe();
    const skills=d.skills,index=skills.findIndex(s=>s.id===chosen),skill=skills[index];
    const card=$('.cr-paper');
    card.innerHTML=`<header><strong>${name}</strong><span>${sub}</span></header>
      <div class="cr-ink" aria-hidden="true" style="background-position:${20*(pic%6)}% ${20*Math.floor(pic/6)}%"></div>
      <div>${desc}</div><small>${note||''}</small>`;
    for(const el of pane.querySelectorAll('[data-entry]'))el.classList.toggle('reading',el.dataset.entry===chosen);
    const adjust=$('.cr-rocker');
    adjust.hidden=!skill;
    if(skill){
      lastSkill=chosen;
      adjust.style.top=Math.min(91,Math.max(9,100*(index+.5)/skills.length))+'%';
      for(const btn of adjust.children){
        const more=btn.dataset.change==='1';
        btn.disabled=!(more?skill.canAdd:skill.canRemove);
        btn.title=(more?'Increase ':'Undo increase to ')+name+(more?' (+)':' (−)');
        btn.setAttribute('aria-label',btn.title);
      }
    }
  }
  function drawTab(){
    for(const b of $('.cr-tabs').children)b.setAttribute('aria-pressed',Number(b.dataset.tab)===tab);
    $('.cr-notes').innerHTML=journal()[tab].map(([title,...lines])=>
      '<div class="cr-line">'+title+'</div>'+lines.map(l=>'<div>'+l+'</div>').join('')).join('');
  }
  function adjust(delta){
    if(!d.change(chosen,delta))return;
    audio.play('tick');
    const s=d.skills.find(s=>s.id===chosen);
    pane.querySelector('[data-entry="'+chosen+'"] output').textContent=s.value+'%';
    $('.cr-points .cr-count').innerHTML=digits(d.points);
    select(chosen);
    if(chosen==='unarmed')drawTab();
  }
  function print(){
    const sheet=['LAST DRAW    /    PUMP STATION 07','Courier    Age 25    Male    Human','T-51b Power Armor',
      'Level '+d.level+'    XP '+count(d.xp)+'    Next level '+count(d.nextXP),'Hit Points    '+d.hp+'/'+d.maxHP,
      '',...d.special.map(s=>s.name.padEnd(20)+s.value+'   '+s.rank),
      '',...d.derived.map(s=>s.name.padEnd(20)+s.value),
      '','SKILLS    /    '+d.points+' unspent points',...d.skills.map(s=>s.name.padEnd(20)+s.value+'%'+(s.tagged?'    Tagged':'')),
      '',...journal().slice(0,3).flat().flatMap(([t,...rows])=>[t.toUpperCase(),...rows,''])];
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([sheet.join('\r\n')],{type:'text/plain;charset=utf-8'}));
    a.download='Courier.txt';pane.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  }
  function record(){
    const spec=d.special.map(s=>button(s.id,`<strong>${s.code}</strong><span class="cr-count">${digits(s.value)}</span><span>${s.rank}</span>`,'','title="'+s.name+'"')).join('');
    const status=button('hp','Hit Points <output>'+d.hp+'/'+d.maxHP+'</output>')+
      conditions.map((s,i)=>button('condition'+i,s,'dim')).join('');
    const derived=d.derived.map(s=>button(s.id,s.name+'<output>'+s.value+'</output>')).join('');
    const skills=d.skills.map(s=>button(s.id,s.name+'<output>'+s.value+'%</output>',s.tagged?'tagged':'')).join('');
    const data=`<div class="cr-panel" role="group" aria-label="Courier character record">
      <div class="cr-jump"><button class="ingot" data-page="0">Character</button><button class="ingot" data-page="1">Skills</button></div>
      <div class="cr-left">
        <div class="cr-name">${button('courier','Courier','ingot')}${button('age','Age 25','ingot')}${button('male','Male','ingot')}${button('race','Race','ingot','title="Human"')}</div>
        <div class="cr-spec">${spec}</div>
        <div class="cr-vitals cr-screen">${status}</div>
        <div class="cr-details cr-screen">${derived}</div>
        ${button('xp','<span>Level '+d.level+'</span><span>Exp. '+count(d.xp)+'</span><span>Next Level '+count(d.nextXP)+'</span>','cr-xp cr-screen')}
        <button class="cr-view" title="Turn courier" aria-label="Turn courier"><canvas width="170" height="274"></canvas></button>
        <button class="ingot cr-style" title="Inspect animations, scale and training presets">Style</button>
        <div class="cr-tabs">${['Perks','Karma','Kills'].map((s,i)=>`<button class="ingot" data-tab="${i}">${s}</button>`).join('')}</div>
        <div class="cr-notes cr-screen"></div>
      </div>
      <div class="cr-right">
        ${button('skills','Skills','ingot cr-heading')}
        <div class="cr-skills cr-screen"><div class="cr-list">${skills}<div class="cr-rocker"><button data-change="1">+</button><button data-change="-1">−</button></div></div></div>
        ${button('points','Skill Points <span class="cr-count" aria-live="polite">'+digits(d.points)+'</span>','cr-points ingot')}
        <article class="cr-paper" aria-live="polite"></article>
        <div class="cr-footer">${['Print','Done','Cancel'].map(t=>`<button class="ingot" data-verb="${t}">${t}</button>`).join('')}</div>
      </div>
    </div>`;
    show('Courier','Character','',[],data,'record',back);
    const panel=$('.cr-panel');
    function portrait(){
      const g=$('.cr-view canvas').getContext('2d');
      g.clearRect(0,0,170,274);g.imageSmoothingQuality='high';
      drawSuit(g,heading,0,85,248,224);
    }
    portrait();drawTab();select(chosen);
    function page(t){
      training=t;panel.classList.toggle("training",t);
      for(const b of panel.querySelectorAll("[data-page]"))b.setAttribute("aria-pressed",Number(b.dataset.page)===Number(t));
    }
    page(training);
    panel.onclick=e=>{
      const b=e.target.closest('button');if(!b||b.disabled)return;
      const a=b.dataset;
      if(a.page){audio.play("tick");page(a.page==="1");select(training?lastSkill:"courier");return}
      if(a.change)return adjust(Number(a.change));
      if(a.entry){audio.play('tick');select(a.entry);return}
      if(a.tab){audio.play('tick');tab=Number(a.tab);drawTab();select(b.textContent.toLowerCase());return}
      audio.play('ui');
      if(b.matches('.cr-view')){heading=(heading+1)%6;portrait();return}
      if(b.matches('.cr-style'))return styleView(record,d);
      if(a.verb==='Print')return print();
      if(a.verb==='Cancel')return leave();
      if(a.verb==='Done'){
        if(!d.commit()){audio.play('denied');return}
        renderVitals();renderSlot();hide();
      }
    };
    panel.onkeydown=e=>{
      if(e.ctrlKey||e.altKey||e.metaKey)return;
      if(['+','=','-'].includes(e.key)){
        e.preventDefault();adjust(e.key==='-'?-1:1);
      }else if(['ArrowUp','ArrowDown'].includes(e.key)&&e.target.closest('.cr-list')){
        e.preventDefault();
        const index=d.skills.findIndex(s=>s.id===chosen);
        const next=d.skills[(index+(e.key==='ArrowUp'?17:1))%18].id;
        panel.querySelector('[data-entry="'+next+'"]').focus();select(next);
      }
    };
    panel.querySelector('[data-entry="'+chosen+'"]')?.focus({preventScroll:true});
  }
  record();
}
