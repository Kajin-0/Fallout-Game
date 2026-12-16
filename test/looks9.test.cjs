const test = require('node:test')
const assert = require('node:assert/strict')
const {readFileSync} = require('node:fs')
const {join} = require('node:path')
const {createHash} = require('node:crypto')
const looks = require('../rig/looks-v9.json')
const read = file => readFileSync(join(__dirname,'..',file))
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex')

test('Still portraits retain the supplied front/back coverage and common baseline', () => {
  assert.deepEqual(looks.entries.map(e => e.id), ['combat','vault','jacket','metal','leather'])
  assert.deepEqual(looks.cell,[288,512])
  assert.deepEqual(looks.rows,['front','back'])
  for (const [i,e] of looks.entries.entries()) {
    assert.equal(e.column,i)
    assert.deepEqual(Object.keys(e.views),i < 3 ? looks.rows : ['front'])
    assert.equal(sha256(read(e.source)),e.sha256)
    for (const [row,view] of Object.values(e.views).entries()) {
      assert.equal(view.height,480)
      assert.equal(view.top,512*row+16)
      assert.equal(view.left,288*i+Math.round((288-view.width)/2))
      assert.ok(view.width<=224 && view.width>=185)
    }
  }
})

test('Static atlas has alpha and matches its recorded hash and dimensions', () => {
  const bytes = read('dist/'+looks.image)
  assert.equal(sha256(bytes),looks.sha256)
  assert.equal(bytes.toString('ascii',8,16),'WEBPVP8X')
  assert.ok(bytes[20] & 16)
  assert.equal(bytes.readUIntLE(24,3)+1,1440)
  assert.equal(bytes.readUIntLE(27,3)+1,1024)
})
