'use strict';
// The eight anchors are in a 400-unit square. The first creature frame is
// centered at native resolution, so the scan and callouts scale together.
const aimLocations = [
  ['tail',     154,  76],
  ['carapace', 153, 216],
  ['hindlegs',  82, 226],
  ['forelegs', 151, 291],
  ['brain',    208, 235],
  ['eyes',     230, 246],
  ['head',     247, 262],
  ['claw',     228, 309]
];

// Derive a phosphor contour scan from the same pose used in the yard.
// Work on a copy, leaving the shared game sprite and its alpha untouched.
function drawAimScan(canvas,frame){
  const g=canvas.getContext('2d'),n=canvas.width;
  g.drawImage(frame,Math.round((n-frame.width)/2),Math.round((n-frame.height)/2));
  const scan=g.getImageData(0,0,n,n),d=scan.data,v=new Uint8Array(n*n);
  for(let i=0;i<v.length;i++)v[i]=(d[4*i]+2*d[4*i+1]+d[4*i+2])>>2;
  for(let i=n;i<v.length-n;i++){
    const j=4*i;
    if(!d[j+3])continue;
    const rim=!(d[j-1]&&d[j+7]&&d[j-4*n+3]&&d[j+4*n+3]);
    const edge=Math.abs(v[i-1]-v[i+1])+Math.abs(v[i-n]-v[i+n]);
    const light=rim?213:Math.min(233,.59*v[i]+edge*1.52);
    d[j]=10+light*.67;d[j+1]=36+light;d[j+2]=19+light*.51;
  }
  g.putImageData(scan,0,0);
}

function showAim(mode,moveAP,select){
  const {foe,ap}=state.combat,total=moveAP+mode.ap,short=total>ap;
  const options=aimLocations.map(([id],i)=>{
    const chance=aimChance(id),label=id[0].toUpperCase()+id.slice(1);
    const rate=chance>0?chance+'%':'--';
    return `<button type="button" data-part="${id}" aria-label="${label} ${rate}"
      aria-keyshortcuts="${i+1}" ${chance>0&&!short?'':'disabled'}>
      <kbd>${i+1}</kbd><span>${label}</span><b>${rate}</b>
    </button>`;
  });
  const panel=`
    <div class="aim-screen" role="group" aria-label="Select a location">
      <div class="aim-bank">${options.slice(0,4).join('')}</div>
      <div class="aim-scan" aria-hidden="true">
        <canvas width="400" height="400"></canvas>
        <svg viewBox="0 0 400 400">
          <path class="aim-wire"/>
          <g class="aim-focus">
            <path d="M-8-17h-9v9M8-17h9v9M-8 17h-9v-9M8 17h9v-9"/>
            <circle r="3"/>
          </g>
        </svg>
      </div>
      <div class="aim-bank">${options.slice(4).join('')}</div>
    </div>
    <div class="aim-cost${short?' short':''}">
      <span>${moveAP?'Move '+moveAP+' + ':''}${mode.name} ${mode.ap}</span>
      <strong>${total} / ${ap} AP</strong>
    </div>`;
  show('Targeted attack · '+foe.hp+' HP','Radscorpion','',[],panel,'targeting');
  const cancel=$('.targeting .close'),scan=$('.aim-scan'),screen=$('.aim-screen');
  cancel.innerHTML='<i></i>Cancel';
  cancel.setAttribute('aria-label','Cancel');
  const buttons=[...screen.querySelectorAll('[data-part]')];
  const wire=$('.aim-wire'),focus=$('.aim-focus');
  drawAimScan(scan.querySelector('canvas'),art.creature[0]);

  let active=-1,committed=false;
  function highlight(i){
    if(i===active||i<0)return;
    buttons[active]?.classList.remove('lit');
    buttons[i].classList.add('lit');
    active=i;
    const [,x,y]=aimLocations[i],left=i<4,sign=left?1:-1;
    const start=left?0:400,level=(i%4)*100+50;
    wire.setAttribute('d',`M${start} ${level}h${sign*25}L${x-sign*35} ${y}h${sign*18}`);
    focus.setAttribute('transform',`translate(${x} ${y})`);
  }
  buttons.forEach((b,i)=>{
    b.onpointerenter=b.onpointerdown=b.onfocus=()=>highlight(i);
    b.onclick=()=>{
      if(committed||b.disabled||!modal.open||!screen.isConnected)return;
      committed=true;
      hide();
      select(b.dataset.part);
    };
  });
  highlight(1);
  // The picture is a safe preview surface on touch screens. Only a named
  // control or its shortcut commits an action and returns to the combat clock.
  scan.onpointermove=scan.onpointerdown=e=>{
    if(e.type==='pointerdown')e.preventDefault(); // Keep shortcut focus inside the controls.
    const r=scan.getBoundingClientRect();
    const x=400*(e.clientX-r.left)/r.width,y=400*(e.clientY-r.top)/r.height;
    let best=Infinity,nearest=0;
    for(const [i,[,px,py]] of aimLocations.entries()){
      const dist=(px-x)**2+(py-y)**2;
      if(dist<best){best=dist;nearest=i}
    }
    highlight(nearest);
  };
  // These nodes are replaced by show() on each new dialog. Keep bindings off
  // window so the number keys revert to ordinary dialog choices on dismissal.
  $('.targeting .cap').onkeydown=$('.targeting .body').onkeydown=e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    const digit=/^[1-8]$/.test(e.key),step={ArrowUp:-1,ArrowDown:1,ArrowLeft:4,ArrowRight:4}[e.key];
    if(!digit&&!step)return;
    e.preventDefault();e.stopPropagation();
    if(digit){if(!e.repeat)buttons[Number(e.key)-1].click();return}
    const next=step===4?(active+4)%8:(active+8+step)%8;
    for(let i=0;i<8;i++){
      const b=buttons[(next+8+i*Math.sign(step))%8];
      if(!b.disabled){b.focus();break}
    }
  };
}
