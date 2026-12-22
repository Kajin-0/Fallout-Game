'use strict';
const {encodePages}=require('./page_transport.cjs');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const {randomBytes}=require('node:crypto');
// Exercise every trailing bit count, the 8 KiB fallback boundary, and
// literal safety when the data would otherwise include HTML or JS syntax.
const sizes=[...Array.from({length:80},(_,i)=>i),8191,8192,8193,261729];
const direct=sizes.map(n=>'data:image/webp;base64,'+randomBytes(n).toString('base64'));
const literal=JSON.stringify(direct);
const program=encodePages(Buffer.from('const gateNativePages='+literal+';'),true).toString()+
  encodePages(Buffer.from('window.GATE_PLAY_PAGES='+literal+';')).toString();
assert(!program.includes('</script'));
for(const modern of [false,true]){
  const state=vm.createContext({window:{},btoa,base64:b=>Buffer.from(b).toString('base64')});
  // Test both APIs even on a JS engine that predates toBase64().
  vm.runInContext(modern?'Uint8Array.prototype.toBase64=function(){return base64(this)}':'Uint8Array.prototype.toBase64=undefined',state);
  vm.runInContext(program,state);
  assert.equal(vm.runInContext('JSON.stringify(gateNativePages)',state),literal);
  assert.equal(JSON.stringify(state.window.GATE_PLAY_PAGES),literal);
}
console.log('PASS',sizes.length,'lengths with native and fallback base64 conversion in both image banks');
