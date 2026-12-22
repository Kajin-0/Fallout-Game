'use strict';
// Two printable characters hold 13 bits (91*91 >= 8192). Keep '<', '"'
// and backslash out of script literals. Preserve the original WebP bytes.
const assert = require('node:assert/strict');
const alphabet = Buffer.from(Array.from({length:94}, (_,n)=>n+33).filter(c=>c!==34 && c!==60 && c!==92));
function encode(bytes) {
  const out = Buffer.allocUnsafe(2*Math.ceil(bytes.length*8/13));
  let bits=0, acc=0, i=0;
  for (let k=0;k<bytes.length;k++) {
    acc |= bytes[k] << bits;
    bits += 8;
    if (bits>=13) {
      out[i++]=alphabet[(acc&8191)%91];
      out[i++]=alphabet[Math.floor((acc&8191)/91)];
      bits-=13;acc>>>=13;
    }
  }
  if (bits) {
    out[i++]=alphabet[acc%91];
    out[i++]=alphabet[Math.floor(acc/91)];
  }
  assert.equal(i,out.length);
  return out.toString('ascii');
}
// This function is also embedded in the standalone build.
function pageDecoder(){
  const table = new Uint16Array(16384);
  let code=0;
  for(let hi=33;hi<=126;hi++){
    if(hi===34||hi===60||hi===92)continue;
    for(let lo=33;lo<=126;lo++){
      if(lo!==34&&lo!==60&&lo!==92)table[lo|(hi<<7)]=code++;
    }
  }
  return function(bytes,n) {
    if(bytes.length!==2*Math.ceil(8*n/13))throw Error('Incomplete image data');
    const out=new Uint8Array(n);
    let bits=0,acc=0,j=0;
    for(let i=0;i<bytes.length;i+=2){
      const word=table[bytes.charCodeAt(i)|(bytes.charCodeAt(i+1)<<7)];
      acc|=word<<bits;bits+=13;
      out[j++]=acc&255;acc>>>=8;bits-=8;
      if(bits>=8){if(j<n)out[j++]=acc&255;acc>>>=8;bits-=8}
    }
    return out;
  };
}
function imageURL(unpack) {
  return function(s,n){
    const a=unpack(s,n);
    if(a.toBase64)return 'data:image/webp;base64,'+a.toBase64();
    const parts=[];
    for(let i=0;i<n;i+=8192)parts.push(String.fromCharCode(...a.subarray(i,i+8192)));
    return 'data:image/webp;base64,'+btoa(parts.join(''));
  };
}
const decode=pageDecoder();
// Only pack the two play-page declarations. Other strings (music, UI,
// data paths, etc.) keep their original representation. Browser code sees
// ordinary data URLs as soon as each declaration has been evaluated.
function encodePages(data, bootstrap=false) {
  const header=bootstrap?'const unpackGateWebP=('+imageURL+')(('+pageDecoder+')());\n':'';
  const body=data.toString('latin1').replace(/"data:image\/webp;base64,([a-zA-Z0-9+/=]+)"/g, (_,base64)=>{
    const src=Buffer.from(base64,'base64');
    const text=encode(src);
    assert(src.equals(decode(text,src.length)),'WebP transfer check failed');
    return 'unpackGateWebP("'+text+'",'+src.length+')';
  });
  return Buffer.from(header+body,'latin1');
}
module.exports={encodePages};
