'use strict';
const {chromium}=require('playwright');
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const [root,proof,kind]=process.argv.slice(2);
fs.mkdirSync(proof,{recursive:true});
async function inspect(browser){
  const page=await browser.newPage({viewport:{width:1560,height:940},offline:true});
  const errors=[],checks=[];
  const record=(ok,k)=>{assert(ok,k);checks.push(k)};
  page.on('pageerror',e=>errors.push(e.message.slice(0,140)));
  page.on('requestfailed',r=>errors.push(path.basename(r.url()).slice(0,100)));
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('network')});
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,130))});
  const base=pathToFileURL(path.resolve(root,'Inspector.html')).href;
  const loaded=async()=>{
    await page.waitForFunction(()=>document.getElementById('loading').hidden,null,{timeout:45000});
    await page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))));
  };
  async function screenshot(name){
    await loaded();await page.screenshot({path:path.join(proof,name+'.png')});
  }
  async function open(hash){
    await page.goto(base+hash,{timeout:90000});
    await loaded();
  }
  await open('#actor=Vault&clip=knife/Thrust&d=1&i=4');
  const frame=()=>page.locator('#scrub').inputValue();
  const click=async id=>page.locator(id).click();
  record(await frame()==='4','deep link');
  await screenshot('home');
  await click('#next');record(await frame()==='5','next');
  await page.keyboard.press('ArrowLeft');record(await frame()==='4','previous key');
  await click('#prev');record(await frame()==='3','previous button');
  await click('#home');record(await frame()==='0','first key');
  await page.keyboard.press('0');record(await page.locator('[data-dir="-1"]').getAttribute('aria-pressed')==='true','all headings');
  await click('#marks');await click('#shadows');await click('#grid');
  await screenshot('six');
  await click('#grid');await click('#shadows');await click('#marks');
  await click('[data-speed=".25"]');
  record(await page.locator('[data-speed=".25"]').getAttribute('aria-pressed')==='true','quarter speed');
  await page.keyboard.press('Space');
  await page.waitForFunction(()=>document.getElementById('scrub').value!=='0',null,{timeout:9000});
  await page.keyboard.press('Space');record(await page.locator('#play').textContent()==='Play','pause');
  await click('[data-speed="1"]');
  await page.selectOption('#zoom','2');record(await page.inputValue('#zoom')==='2','zoom');
  await page.keyboard.press('f');record(await page.inputValue('#zoom')==='0','fit');
  const meta=await page.evaluate(()=>({
    total:A01_BANK.actors.length,playable:A01_BANK.playable,available:Object.keys(A01_REFERENCE).length>0,
    keys:A01_BANK.actors.map(a=>[a.id,a.clips.map(c=>c.id)]),
    bad:A01_BANK.actors.flatMap(a=>a.clips.filter(c=>c.ms.length!==c.frames.length||c.ms.some(t=>!(t>0))||
      c.frames.some(row=>row.length!==6||row.some(t=>!t||t.length<8||!(t[3]>0&&t[4]>0&&t[7]>0)))).map(c=>a.id+c.id))
  }));
  record(!meta.bad.length,'all stored timings and rectangles');
  if(meta.available){
    await click('[data-view="sources"]');await loaded();
    await page.keyboard.press('2');await click('#home');
    for(let i=0;i<4;i++)await click('#next');
    await screenshot('source');
    await click('[data-view="overlay"]');await screenshot('overlay');
  }
  await click('[data-view="after"]');
  await page.selectOption('#actor','Metal');
  await page.fill('#search','equip');
  await click('button[data-key="huntingRifle/Equip"]');await loaded();
  await click('#prev');record(await frame()==='5','wrap back');
  await click('[data-view="pair"]');await loaded();await screenshot('armor');
  await click('[data-dir="-1"]');await screenshot('armor-six');
  await page.selectOption('#actor','Combat');await loaded();
  await page.selectOption('#group','Pistol');await click('button[data-key="pistol/Idle"]');await loaded();
  await click('[data-view="after"]');await click('#prev');
  for(let i=0;i<5;i++)await click('#prev');
  await screenshot('wipe');
  const hasSequence=meta.keys.some(([a,k])=>a==='Combat'&&k.includes('spear/Stow'));
  if(hasSequence){
    await page.selectOption('#group','changes');
    await click('button[data-key="spear/Thrust"]');
    await click('[data-view="pair"]');await click('#home');
    for(let i=0;i<3;i++)await click('#next');
    await loaded();await screenshot('spear');
    record(await frame()==='3','spear windup');
    const comparison=await page.evaluate(()=>{
      const a=A01_BANK.actors.find(a=>a.id==='Combat');
      const t=a.clips.find(c=>c.id==='spear/Thrust');
      const s=a.clips.find(c=>c.id==='spear/Stow');
      const e=a.clips.find(c=>c.id==='spear/Equip');
      return [t.frames[3].every((p,d)=>p[0].startsWith('corrected/')&&t.pre[3][d][0].startsWith('plates/')
        &&JSON.stringify(p.slice(1))===JSON.stringify(t.pre[3][d].slice(1))),
        s.ms.every(x=>x===80)&&JSON.stringify(s.frames)===JSON.stringify(e.frames.slice().reverse())];
    });
    record(comparison[0],'registered comparison at native origins');
    record(comparison[1],'reverse stow uses changed equip and exact timing');
    await page.selectOption('#group','routes');
    await click('button[data-key="huntingRifle/OneRound"]');await loaded();
    record(await page.inputValue('#clip')==='huntingRifle/OneRound','single shot playback');
    await page.selectOption('#group','studies');
    await click('button[data-key="free/Survey"]');await loaded();
    await click('[data-view="after"]');await click('#prev');await screenshot('lookout');
    record(await frame()==='11','unarmed lookout cycle');
  }
  await page.fill('#search','impossibleword');
  record((await page.locator('#list').textContent()).includes('No matching'),'unmatched filter');
  await page.fill('#search','');
  await page.setViewportSize({width:390,height:844});
  await page.selectOption('#actor','Vault');await page.selectOption('#clip','knife/Slash');
  await page.keyboard.press('2');await loaded();await screenshot('mobile');
  record(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'mobile width');
  await page.setViewportSize({width:1366,height:768});
  await click('#help');record(await page.locator('dialog').isVisible(),'controls dialog');
  await page.keyboard.press('Escape');
  for(const [actor,keys] of meta.keys){
    await page.selectOption('#actor',actor);
    const select=['hammer/Unequip','free/Walk','walk','Walk'].find(k=>keys.includes(k))||keys[0];
    await click('button[data-key="'+select+'"]');
    record(await page.inputValue('#clip')===select,actor+' desktop and mobile selections agree');
    await loaded();await page.keyboard.press('0');
    record(await page.locator('[data-dir="-1"]').getAttribute('aria-pressed')==='true',actor+' six headings');
    record((await page.locator('#title').textContent()).length>0,actor+' loader');
  }
  if(meta.keys.some(([a])=>a==='VaultFemale')){
    for(const [actor,clip,i,contact] of [
      ['VaultFemale','free/Punch',3,'260 ms'],['Dog','free/Run',1,null],['Rat','free/Bite',2,'250 ms'],
      ['Rat','body/Pool',0,null]
    ]){
      await page.selectOption('#actor',actor);
      await click('button[data-key="'+clip+'"]');
      await click('#home');await page.keyboard.press('2');
      for(let k=0;k<i;k++)await click('#next');
      await click(meta.available?'[data-view="sources"]':'[data-view="pair"]');
      await loaded();
      record(await frame()===String(i),actor+' '+clip+' frame '+i);
      if(contact)record((await page.textContent('#event')).includes(contact),actor+' native contact time');
      record(await page.isDisabled('#field'),actor+' isolated native review');
      await screenshot(actor+'-'+clip.split('/')[1]);
    }
  }
  if(meta.keys.some(([a])=>a==='Gecko')){
    for(const [name,key,index] of [['Gecko','free/Bite',5],['Gecko','body/Pool',0],
        ['Radscorpion','free/Strike',3],['Primitive','free/Plant',9]]){
      await page.selectOption('#actor',name);
      await click('button[data-key="'+key+'"]');await click('#home');
      await page.keyboard.press('2');
      for(let i=0;i<index;i++)await click('#next');
      if(name==='Radscorpion'){
        if(!await page.isChecked('#marks'))await click('#marks');
        await click('[data-view="pair"]');
        const markers=await page.evaluate(()=>{
          const c=A01_BANK.actors.find(a=>a.id==='Radscorpion').clips.find(v=>v.id==='free/Strike');
          return c.frames[3].every((cell,i)=>cell[9].tip[1]!==c.pre[3][i][9].tip[1]);
        });
        record(markers,'impact marker changed for every heading');
      }else await click(meta.available?'[data-view="sources"]':'[data-view="after"]');
      await loaded();
      record(await frame()===String(index),name+' '+key+' key');
      record(await page.isDisabled('#field'),name+' retained off the player');
      await screenshot(name+'-'+key.split('/')[1]);
    }
  }
  if(meta.keys.some(([a,keys])=>a==='Vault'&&keys.includes('smg10/Snap'))){
    const counts=await page.evaluate(()=>A01_BANK.actors.filter(a=>a.clips.some(c=>c.id==='smg10/Snap')).map(a=>{
      const snap=a.clips.find(v=>v.id==='smg10/Snap'), draw=a.clips.find(v=>v.id==='huntingRifle/Draw');
      return snap.study&&draw.study&&snap.frames.length===5&&draw.frames.length===9&&snap.events[1]==='contact';
    }));
    record(counts.length===5&&counts.every(Boolean),'5 fitted rifle draws and single shots');
    await page.selectOption('#actor','Vault');
    await click('button[data-key="huntingRifle/Draw"]');
    await click('#home');
    await page.keyboard.press('2');
    for(let i=0;i<4;i++)await click('#next');
    await click(meta.available?'[data-view="sources"]':'[data-view="after"]');
    await loaded();
    record(await frame()==='4','sling clearance at key four');
    if(meta.playable){
      record(await page.isEnabled('#field')&&await page.isVisible('#field'),'optional preview of the fitted draw');
      const route=await page.evaluate(()=>{
        const previous=window.open;
        let captured;
        try{
          window.open=(url,target,policy)=>{captured={url,target,policy};};
          document.getElementById('field').click();
          const path=new URL(captured.url,document.baseURI);
          const q=new URLSearchParams(path.hash.slice(1));
          return path.protocol==='file:'&&path.search==='?motionLab=1&a01=1'&&
            q.get('actor')==='Vault'&&q.get('clip')==='huntingRifle/Draw'&&q.get('d')==='1'&&
            q.get('i')==='4'&&captured.target==='_blank'&&captured.policy==='noopener';
        }finally{window.open=previous;}
      });
      record(route,'local preview requires both flags and retains the selected draw, heading and frame');
    }else{
      record(await page.isDisabled('#field')&&!await page.isVisible('#field'),'review-only copy cannot launch a game');
    }
    if(meta.available)record(await page.evaluate(()=>A01_REFERENCE.Vault['huntingRifle/Draw'].low.length===9&&
      A01_REFERENCE.Vault['smg10/Snap'].low.length===5),'matching original strip counts');
    await screenshot('draw');
  }
  // At desktop width the compact clip menu is hidden. Exercise the
  // visible list, as in the actor sweep. Keep the mobile menu check above.
  const pick=id=>click('button[data-key="'+id+'"]');
  if(meta.keys.find(a=>a[0]==='Vault')[1].includes('free/TurnLeft')){
    await page.selectOption('#actor','Vault');
    for(const [id,sign] of [['free/TurnLeft',-1],['spear/TurnRight',1]]){
      await pick(id);await loaded();
      await click('[data-view="after"]');await click('[data-dir="1"]');
      await click('#home');
      const at=async d=>await page.locator('[data-dir="'+d+'"]').getAttribute('aria-pressed')==='true';
      await click('#prev');record(await frame()==='12'&&await at(1-sign),'back one turn '+id);
      await click('#next');record(await frame()==='0'&&await at(1),'return to start '+id);
      await page.evaluate(()=>{for(let i=0;i<13;i++)document.getElementById('next').click()});
      record(await frame()==='0'&&await at(1+sign),'forward handoff '+id);
      await click('[data-dir="-1"]');
      await page.evaluate(()=>{for(let i=0;i<7;i++)document.getElementById('next').click()});
      await screenshot(id.split('/')[1]);
    }
    const ok=await page.evaluate(()=>A01_BANK.actors.filter(a=>a.clips.some(v=>v.turn))
      .map(a=>a.clips.filter(c=>c.turn&&c.frames.length===13&&c.study&&c.turn===(c.id.endsWith('Right')?1:-1)).length));
    record(ok.length===5&&ok.every(n=>n===10),'ten turns on five independently fitted actors');
    await pick('stick/Dodge');await click('#home');
    for(let j=0;j<3;j++)await click('#next');
    await click(meta.available?'[data-view="sources"]':'[data-view="after"]');await loaded();
    record(await frame()==='3','baton block on the fourth exposure');
    if(meta.available)record(await page.evaluate(()=>Object.keys(A01_REFERENCE.Vault).filter(k=>k.startsWith('stick/')).length===7),
                             'original stick references');
    await screenshot('baton');
  }
  if(meta.keys.some(([a,k])=>a==='Vault'&&k.includes('free/RunStop'))){
    await page.selectOption('#actor','Vault');
    const statuses=await page.evaluate(()=>A01_BANK.actors.filter(a=>a.clips.some(c=>c.id==='free/Prepare')).map(a=>{
      const once=['RunStart','RunStop','WalkStart','WalkStop','Prepare','LowerGuard'].map(id=>a.clips.find(c=>c.id==='free/'+id));
      const hold=a.clips.find(c=>c.id==='free/Guard');
      return once.every(c=>c.once&&c.study)&&!hold.once&&hold.frames.length===17&&
             once.reduce((n,c)=>n+c.frames.length,0)===77;
    }));
    record(statuses.length===5&&statuses.every(Boolean),'five fitted launch, brake and guard sets');
    await pick('free/RunStop');await loaded();
    await click('[data-view="after"]');await click('[data-dir="1"]');await loaded();
    record(!await page.locator('#loop').evaluate(e=>e.classList.contains('active')),'braking defaults to one shot');
    await click('#home');await click('[data-speed="1"]');await click('#play');
    await page.waitForFunction(()=>document.getElementById('play').textContent==='Play',null,{timeout:9000});
    record(await frame()==='13','braking ends on the idle pose');
    await screenshot('braking');
    await page.evaluate(()=>document.getElementById('play').click());
    await page.waitForFunction(()=>Number(document.getElementById('scrub').value)<13,null,{timeout:4000});
    await click('#home');
    await pick('free/Guard');await loaded();
    record(await page.locator('#loop').evaluate(e=>e.classList.contains('active')),'guard is a repeating hold');
    await click('[data-dir="-1"]');
    await screenshot('guard');
    for(const suffix of ['Back','Chest']){
      const name='body/Bleed'+suffix;
      await pick(name);await loaded();
      const verified=await page.evaluate(id=>{
        const c=A01_BANK.actors.find(a=>a.id==='Vault').clips.find(t=>t.id===id);
        return c.once&&c.frames.length===4&&c.frames.every((cells,i)=>cells.every((v,d)=>
          !!v[10]&&JSON.stringify(v.slice(0,10))===JSON.stringify(c.pre[i][d].slice(0,10))&&
          JSON.stringify(v[10].slice(3))===JSON.stringify(c.pre[i][d][10].slice(3))));
      },name);
      record(verified,suffix+' fixed body, shadow and ground origins');
      await click('[data-dir="5"]');await click('#home');await click('#next');
      await click(meta.available?'[data-view="sources"]':'[data-view="pair"]');await loaded();
      await screenshot('pool-'+suffix);
    }
  }
  if(meta.keys.some(([a,k])=>a==='T51b'&&k.includes('free/PlateKick'))){
    const pairs=await page.evaluate(()=>A01_BANK.actors.flatMap(a=>a.clips.filter(c=>c.compare).map(c=>{
      const parent=a.clips.find(v=>v.id===c.compare);
      const original=parent&&{frames:parent.pre||parent.frames,ms:parent.ms};
      return [a.id,c.id,original&&c.study&&c.pre.length===original.frames.length&&
        JSON.stringify(c.pre)===JSON.stringify(original.frames)&&
        (c.id==='free/Pace'||JSON.stringify(c.ms)===JSON.stringify(original.ms))];
    })));
    const main=pairs.filter(e=>!['spear/Drive','huntingRifle/Seat'].includes(e[1]));
    record(main.length===9&&main.every(e=>e[2]),'all nine comparison tracks point to their own unaltered plate rows');
    if(meta.keys.some(([a,k])=>a==='Vault'&&k.includes('spear/Drive'))){
      const proof=pairs.filter(e=>['spear/Drive','huntingRifle/Seat'].includes(e[1]));
      record(proof.length===7&&proof.every(e=>e[2]),'seven reach studies with the original plates and clock');
      for(const actor of ['Vault','Metal','Leather','Jacket']){
        await page.selectOption('#actor',actor);
        for(const [key,i] of [['spear/Drive',3],['huntingRifle/Seat',4]]){
          if(actor==='Metal'&&key==='huntingRifle/Seat'){
            record(await page.locator('button[data-key="huntingRifle/Seat"]').count()===0,
                   'unresolved Metal cuff is withheld');
            continue;
          }
          await pick(key);await loaded();await click('#home');await click('[data-dir="1"]');
          for(let n=0;n<i;n++)await click('#next');
          await click('[data-view="pair"]');await loaded();
          record(await frame()===String(i),actor+' '+key+' original comparison');
          await click('[data-view="overlay"]');await loaded();
          record(await frame()===String(i),actor+' '+key+' clearance overlay');
          if(actor==='Vault'||actor==='Jacket')await screenshot(actor+'-'+key.split('/')[1]);
        }
      }
    }
    for(const [actor,id,n] of [['Combat','pistol/Sleeve',5],['Metal','pistol/Sleeve',2],['Jacket','pistol/Sleeve',2],
                                 ['Peasant','free/Pace',6],['T51b','free/PlateKick',6],['T51b','free/Duck',2]]){
      await page.selectOption('#actor',actor);
      await pick(id);await loaded();await click('[data-dir="2"]');await click('#home');
      for(let i=0;i<n;i++)await click('#next');
      await click('[data-view="before"]');await loaded();
      record(await frame()===String(n),actor+' '+id+' same index in previous bank');
      await click('[data-view="overlay"]');await loaded();
      record(await frame()===String(n),actor+' '+id+' overlay');
      await click('[data-view="pair"]');await screenshot(actor+'-'+id.split('/')[1]);
    }
  }
  if(meta.keys.some(([a,k])=>a==='Dog'&&k.includes('free/Lunge'))){
    for(const [actor,items] of Object.entries({
        Dog:{Dodge:6,Hit:6,Hit2:6,Lunge:11},Rat:{Dodge:4},VaultFemale:{Dodge:8,Hit:5,Hit2:6}})){
      await page.selectOption('#actor',actor);
      for(const [name,n] of Object.entries(items)){
        const key='free/'+name;
        const proof=await page.evaluate(([a,k,n,refs])=>{
          const c=A01_BANK.actors.find(q=>q.id===a).clips.find(q=>q.id===k);
          const low=A01_REFERENCE[a]?.[k]?.low;
          return c.study&&c.once&&!c.live&&!c.pre&&c.frames.length===n&&c.ms.length===n&&
            c.frames.every(row=>row.length===6&&row.every(v=>v[7]===2*v[8][7]&&v[0]===v[8][0]))&&
            (!refs||(low?.length===n&&low.every(row=>row?.length===6&&row.every(Boolean))));
        },[actor,key,n,meta.available]);
        record(proof,actor+' '+name+' independent keys and shadow registration');
        await pick(key);await loaded();
        await click(meta.available?'[data-view="sources"]':'[data-view="after"]');
        await click('[data-dir="-1"]');await click('#home');await click('#next');await loaded();
        record(await frame()==='1',actor+' '+name+' first response');
        if(name==='Dodge'||name==='Lunge')await screenshot(actor+'-'+name);
      }
    }
  }
  record(errors.length===0,JSON.stringify(errors));
  fs.writeFileSync(path.join(proof,'inspector.json'),JSON.stringify({checks,errors,meta},null,1));
  console.log('inspector',checks.length,'checks',meta.total,'characters',errors.length,'errors');
  await page.close();
}

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,
      args:['--disable-dev-shm-usage','--allow-file-access-from-files']});
  try{await inspect(browser)}finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,900));process.exitCode=1});
