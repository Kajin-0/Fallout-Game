'use strict';
// Attach listeners first. The normal load event also works in browsers where
// decode() rejects during navigation or while the graphics cache is under pressure.
async function loadImage(name,src,timeout=15000){
  if(!src)throw new Error(name+' is missing');
  const embedded=src.startsWith('data:');
  function attempt(url){
    return new Promise((resolve,reject)=>{
      const img=new Image();
      let timer;
      function finish(reason){
        img.onload=img.onerror=null;
        clearTimeout(timer);
        if(reason){
          img.removeAttribute?.('src');
          reject(new Error(name+' '+reason));
        }else resolve(img);
      }
      img.onload=()=>finish(img.naturalWidth&&img.naturalHeight?'':'has no pixels');
      img.onerror=()=>finish('could not be read');
      timer=setTimeout(()=>finish('timed out'),timeout);
      img.src=url;
    });
  }
  try{return await attempt(src)}
  catch(error){
    if(embedded || /^(blob:|file:)/i.test(src))throw error;
    return attempt(src+(src.includes('?')?'&':'?')+'retry='+Date.now());
  }
}
function startupProblem(e){
  const stage=document.querySelector('#loading');
  if(!stage||stage.hidden)return;
  stage.classList.add('problem');
  stage.querySelector('[role=status]').textContent='Could not open the yard. '+(e?.message||'Check your connection.');
  console.error(e);
}
function startupProgress(n,total){
  const stage=document.querySelector('#loading');
  stage.querySelector('[role=status]').textContent='Opening the yard  ·  '+n+' / '+total;
  stage.querySelector('progress').value=n/total;
}
