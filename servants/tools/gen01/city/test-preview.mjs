// Exercise the real sound bus without loading the game, media or a profile.
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
const source=readFileSync(new URL('../../../engine/modules.js',import.meta.url),'utf8')
const start=source.indexOf('class Soundscape {')
assert(start>=0)
let created=0,released=0,decoded=0
const context={
  window:{},document:{hidden:false},setTimeout,clearTimeout,
  Audio:class {
    paused=true
    async play(){this.paused=false;this.onplaying()}
    pause(){this.paused=true}
    removeAttribute(){this.src=null}
    load(){}
  },
  Blob,URL:{
    createObjectURL(blob){assert.equal(blob.size,8);return 'blob:'+ ++created},
    revokeObjectURL(url){assert.equal(url,'blob:'+ ++released)}
  }
}
const Sound=vm.runInNewContext('('+source.slice(start,source.indexOf('\n}',start)+2)+')',context)
const sound=new Sound()
const gain={value:0,setTargetAtTime(){},cancelScheduledValues(){},setValueAtTime(v){this.value=v}}
const connections=[],node=()=>({gain,connect(dst){connections.push(dst);return dst}})
const ctx={currentTime:0,createGain:node,createMediaElementSource:node,
  async close(){},async decodeAudioData(){decoded++;throw Error('No media in tests')}}
const url='data:audio/mpeg;base64,'
async function check(map){
  context.window.mapperSession=map?{map}:null
  sound.ctx=ctx
  sound.enabled=true
  sound.scoreBytes={url,bytes:new ArrayBuffer(8)}
  sound.score=node()
  await sound._startMusic(url)
}
await check()
await check({roadGrids:1})
assert.equal(decoded,2)
await check({streetBounds:[1,1,2,2]})
assert.equal(decoded,2)
const media=sound.previewTrack
assert(media.loop&&sound.trackReady&&sound.music)
assert.deepEqual(connections,[sound._baseMusicGain,sound.score])
sound.silenceScore(true)
assert.equal(sound.score.gain.value,0)
sound.next=1
sound.out=node()
sound.enabled=false
sound._sync()
assert(media.paused)
sound.enabled=true
sound.next=1
sound._sync()
assert(!media.paused)
sound._close()
assert(media.paused&&!media.src&&!sound.trackReady)
await check({streetBounds:[1,1,2,2]})
sound.previewTrack.onerror()
assert(!sound.trackReady&&!sound.music)
assert.equal(released,2)
console.log('District stream, score bus, pause, resume, failure, release and legacy branch passed')
