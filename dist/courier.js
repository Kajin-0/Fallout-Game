'use strict';
function styleView(back,d){
  const fighting=d.locked;
  show('Character   /   Power armor','Courier','',[
    ['Return to character.',back,'gold']],
    `<div class="spec">
      <div class="spec-left">
        <div class="suits">
          <canvas width="448" height="336" aria-label="Armor animation"></canvas>
          <button class="prev" aria-label="Turn left">‹</button>
          <button class="next" aria-label="Turn right">›</button>
          <b id="bearing"></b>
        </div>
        <div class="sizes" id="motion" aria-label="Preview animation"></div>
      </div>
      <div class="spec-right">
        <div class="tube" id="attributes" aria-live="polite"></div>
        <label for="training">Character preset</label>
        <select id="training" ${fighting?'disabled':''}>
        ${CharacterStats.presets.map(([l,u])=>'<option value="'+l+'" '+(l===d.level?'selected':'')+'>Level '+l+' · Unarmed '+u+'%</option>').join('')}
        </select>
        <small>${fighting?'Preset locked during combat.':'A new preset resets pending Unarmed training. Select Done on the record to apply.'}</small>
      </div>
    </div><div class="sizes" id="scale" aria-label="Character scale"></div>`,'compare',back);
  function stats(){
    const p=d.profile;
    const names=id=>Unarmed.modes(id,p).filter(m=>!m.aimed).map(m=>m.name).join(' / ');
    $('#attributes').innerHTML=`<div>HP ${state.hp}/${state.maxHP} &nbsp; AC ${state.ac}</div>
      <div>ST ${p.strength} &nbsp; AG ${p.agility} &nbsp; LV ${p.level}</div>
      <div>Unarmed &nbsp; ${p.unarmed}%</div>
      <small>Item 1 · Empty hand</small>${names('punch')}
      <small>Item 2 · Empty hand</small>${names('kick')}`;
  }
  stats();
  $('#training').onchange=e=>{
    if(!d.preset(Number(e.target.value)))return;
    stats();audio.play('select');
  };
  const display=$('.suits canvas'),g=display.getContext('2d');
  g.imageSmoothingQuality='high';
  let row=2,action='Idle',begin=0,frame=-1;
  function draw(ms){
    if(!modal.open||!display.isConnected)return;
    const walk=(row===1||row===4 ? .48 : .425)*1000/.86;
    const loop={Idle:1,Guard:1,Walk:walk,Punch:1000,Kick:1300}[action];
    const span={Idle:1,Guard:1,Walk:walk,Punch:10000/15,Kick:1000}[action];
    const i=clipFrame(action.toLowerCase(),((ms-begin)%loop)/span);
    if(i!==frame){
      frame=i;
      g.clearRect(0,0,448,336);
      drawSuit(g,row,i,224,284,244);
    }
    requestAnimationFrame(draw);
  }
  function turn(n){
    row=(row+n+6)%6;frame=-1;
    $('#bearing').textContent=['NE','E','SE','SW','W','NW'][row];
    if(n)audio.play('tick');
  }
  $('.suits .prev').onclick=()=>turn(-1);
  $('.suits .next').onclick=()=>turn(1);
  turn(0);requestAnimationFrame(draw);
  function buttons(id,opts,active,select){
    const area=$(id);
    for(const [value,label] of opts){
      const b=document.createElement('button');b.textContent=label;b.setAttribute('aria-pressed',active===value);
      b.onclick=()=>{
        select(value);audio.play('tick');
        for(const v of area.children)v.setAttribute('aria-pressed',v===b);
      };
      area.append(b);
    }
  }
  buttons('#motion',['Idle','Walk','Guard','Punch','Kick'].map(a=>[a,a]),action,v=>{action=v;begin=performance.now();frame=-1});
  buttons('#scale',[[96,'Small'],[148,'Standard'],[214,'Large']],armorSize,setSize);
}
