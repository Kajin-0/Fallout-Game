'use strict';
function styleView(back,d){
  const fighting=d.locked;
  show('Character   /   Style','Power armor','',[
    ['View outfits.',()=>wardrobe(()=>styleView(back,d))],['Return to character.',back,'gold']],
    `<div class="spec">
      <div class="spec-left">
        <div class="suits">
          <canvas width="448" height="336" aria-label="Armor animation"></canvas>
          <button class="prev" aria-label="Turn left" title="Turn left (←)" aria-keyshortcuts="ArrowLeft"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4l-8 8 8 8"/></svg></button>
          <button class="next" aria-label="Turn right" title="Turn right (→)" aria-keyshortcuts="ArrowRight"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4l8 8-8 8"/></svg></button>
          <b id="bearing" aria-live="polite"></b>
          <button class="playback" hidden>Pause</button>
        </div>
        <div class="sizes" id="motion" role="group" aria-label="Preview animation"></div>
      </div>
      <div class="spec-right">
        <div class="tube" id="attributes" aria-live="polite"></div>
        <label for="training">Character preset</label>
        <select id="training" ${fighting?'disabled':''}>
        ${CharacterStats.presets.map(([l,u])=>'<option value="'+l+'" '+(l===d.level?'selected':'')+'>Level '+l+' · Unarmed '+u+'%</option>').join('')}
        </select>
        <small>${fighting?'Preset locked during combat.':'A new preset resets pending Unarmed training. Select Done on the record to apply.'}</small>
        <div class="scale-title" id="scale-title">Yard scale</div>
        <div class="sizes" id="scale" role="group" aria-labelledby="scale-title"></div>
      </div>
    </div>`,'compare',back);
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
  const clips={
    idle:['Idle',0],walk:['Walk',640],punch:['Punch',10*1000/15],
    kick:['Kick',1000],dodge:['Dodge',8*1000/16],hit1:['Front hit',6*1000/15],hit2:['Rear hit',6*1000/15]
  };
  const playback=$('.suits .playback');
  const headings=['NE','E','SE','SW','W','NW'];
  let row=2,action='idle',begin=0,frame=-1,pausedAt=null,sheet;
  function draw(ms){
    if(!modal.open||!display.isConnected)return;
    // Walk loops continuously. Separate each combat move with a neutral stance.
    const span=clips[action][1],hold=action==='walk'?0:320;
    const t=span?Math.max(0,(pausedAt??ms)-begin)%(span+hold):0;
    const i=span && t>=span?clipFrame('idle',0):clipFrame(action,span?t/span:0);
    // A direction may finish loading while its first frame is held.
    if(i!==frame||sheet!==art.sheets[row]){
      frame=i;sheet=art.sheets[row];
      g.clearRect(0,0,448,336);
      drawSuit(g,row,i,224,307,244);
    }
    requestAnimationFrame(draw);
  }
  function turn(n){
    row=(row+n+headings.length)%headings.length;frame=-1;
    $('#bearing').textContent=headings[row];
    if(n)audio.play('tick');
  }
  $('.suits .prev').onclick=()=>turn(-1);
  $('.suits .next').onclick=()=>turn(1);
  $('.spec-left').onkeydown=e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||!['ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();
    if(!e.repeat)turn(e.key==='ArrowLeft'?-1:1);
  };
  playback.onclick=()=>{
    const now=performance.now();
    if(pausedAt===null)pausedAt=now;
    else {begin+=now-pausedAt;pausedAt=null}
    playback.textContent=pausedAt===null?'Pause':'Play';
    audio.play('tick');
  };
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
  buttons('#motion',Object.keys(clips).map(id=>[id,clips[id][0]]),action,id=>{
    action=id;begin=performance.now();pausedAt=null;frame=-1;
    playback.hidden=!clips[id][1];playback.textContent='Pause';
    display.setAttribute('aria-label','Armor preview · '+clips[id][0]);
  });
  buttons('#scale',[[96,'Small'],[148,'Standard'],[214,'Large']],armorSize,setSize);
}
