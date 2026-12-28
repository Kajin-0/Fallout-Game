'use strict';
const assert=require('node:assert/strict');
// In the actual encounter the two short handoff sounds were under the score.
// EffectBank overrides return before this connection.
function trim(src){
 const gate='source.connect(this.mix);';
 assert.equal(src.split(gate).length,2,'Soundscape connection changed');
 return src.replace(gate,`if(id==='turn'||id==='ready'){
      const trim=this.ctx.createGain();
      trim.gain.value=1.5;
      source.connect(trim).connect(this.mix);
    }else source.connect(this.mix);`);
}
// Avoid routing the multi-megabyte data URI through fetch on the first click.
// Leave the original Web Audio decoder, loop, gain and gesture gate intact.
function score(src){
 const part=`      const response = await fetch(url);
      if (!response.ok) throw new Error('Soundtrack unavailable');
      const buffer = await c.decodeAudioData(await response.arrayBuffer());
`;
 assert.equal(src.split(part).length,2,'Soundscape decoder changed');
 return src.replace(part,`      let data;
      if (url.startsWith('data:audio/mpeg;base64,') && Uint8Array.fromBase64) {
        data=Uint8Array.fromBase64(url.slice(url.indexOf(',')+1)).buffer;
      } else {
        const response=await fetch(url);
        if(!response.ok)throw Error('Soundtrack unavailable');
        data=await response.arrayBuffer();
      }
      const buffer=await c.decodeAudioData(data);
`);
}
module.exports=src=>score(trim(src));
module.exports.trim=trim;
module.exports.score=score;
