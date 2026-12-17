// Build 25 assumed every image stayed identical. Build 31 changes just one entry.
const fs=require('fs'),assert=require('assert/strict');
const file='tmp-b25.cjs',s=fs.readFileSync(file,'utf8');
const line="for (const k of Object.keys(b24)) assert.equal(b25[k], b24[k], 'frame bank ' + k);";
assert(s.includes(line));
fs.writeFileSync(file,s.replace(line,`for (const k of Object.keys(b24)) {
 const expected=k==='rad-adult.webp'?'data:image/webp;base64,'+fs.readFileSync('art/adult.webp','base64'):b24[k];
 assert.equal(hash(b25[k]),hash(expected),'frame bank '+k);
}`).replace("all Build 24 art preserved byte-for-byte","all earlier banks preserved except the verified adult atlas"));
