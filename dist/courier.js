'use strict';
// Sample character sheets for the encounter. All variants keep the same
// Agility and armor so AP and the AC baseline stay constant.
const ranks=[[1,35],[5,75],[6,80],[9,100],[12,115],[16,130]];
function character(back=null){
  const fighting=inBattle();
  show('Character   /   Power armor','Courier','',[
    ['Manage equipment'+(fighting?' · 4 AP':'')+'.',()=>{hide();openInventory()},'gold'],
    ['Return to yard.',hide]],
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
        ${ranks.map(([l,u])=>'<option value="'+l+'" '+(l===state.profile.level?'selected':'')+'>Level '+l+' · Unarmed '+u+'%</option>').join('')}
        </select>
        <small>${fighting?'Preset locked during combat.':'Right-click the attack panel to cycle moves.'}</small>
      </div>
    </div><div class="sizes" id="scale" aria-label="Character scale"></div>`,'compare',back);
  function stats(){
    const p=state.profile;
    const names=id=>Unarmed.modes(id,p).filter(m=>!m.aimed).map(m=>m.name).join(' / ');
    $('#attributes').innerHTML=`<div>HP ${state.hp}/${state.maxHP} &nbsp; AC ${state.ac}</div>
      <div>ST ${p.strength} &nbsp; AG ${p.agility} &nbsp; LV ${p.level}</div>
      <div>Unarmed &nbsp; ${p.unarmed}%</div>
      <small>Item 1 · Empty hand</small>${names('punch')}
      <small>Item 2 · Empty hand</small>${names('kick')}`;
  }
  stats();
  $('#training').onchange=e=>{
    const rank=ranks.find(([l])=>l===Number(e.target.value));
    if(!rank||inBattle())return;
    state.profile={...state.profile,level:rank[0],unarmed:rank[1]};
    state.combat.modes=[0,0];stats();renderSlot();audio.play('select');
  };
  const display=$('.suits canvas'),g=display.getContext('2d');
  g.imageSmoothingQuality='high';
  let row=2,action='Idle',begin=0,frame=-1;
  function draw(ms){
    if(!modal.open||!display.isConnected)return;
    const loop={Idle:1,Walk:560,Punch:1000,Kick:1300}[action];
    const span={Idle:1,Walk:560,Punch:10000/15,Kick:1000}[action];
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
  buttons('#motion',['Idle','Walk','Punch','Kick'].map(a=>[a,a]),action,v=>{action=v;begin=performance.now();frame=-1});
  buttons('#scale',[[96,'Small'],[148,'Standard'],[214,'Large']],armorSize,setSize);
}
