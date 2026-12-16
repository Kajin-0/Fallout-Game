'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {bundleReview}=require('../tools/pose-review.cjs');
test('portable v7 pose review carries the seven original images, byte for byte',()=>{
  const html=bundleReview();
  assert.match(html,/<header>[\s\S]*?v7 archive[\s\S]*?<\/header>/i);
  assert.doesNotMatch(html,/<(?:link|script)\b[^>]*\b(?:src|href)=/i);
  const files=new Map([['raw','raw-idle.png'],...['ne','e','se','sw','w','nw'].map(h=>[h,'v7/courier-'+h+'.webp'])]);
  for(const [,id,encoded] of html.matchAll(/<img id="(\w+)" src="data:image\/\w+;base64,([^"]+)"/gi)){
    const file=files.get(id);
    assert.ok(file);
    assert.ok(Buffer.from(encoded,'base64').equals(fs.readFileSync(path.resolve(__dirname,'../rig',file))));
    files.delete(id);
  }
  assert.equal(files.size,0);
});
