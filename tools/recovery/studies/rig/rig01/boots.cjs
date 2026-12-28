// Render just the verified boot cues with the existing offline v9 mixer.
// Keep its debounce, playback rate and synthesis. No new sound definitions.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const src=fs.readFileSync(path.join(__dirname,'../../tools/motion-demo.cjs'),'utf8');
const start=src.indexOf('const rate=48000;'),end=src.indexOf('async function main()',start);
if(start<0||end<0)throw Error('v9 mixer not found');
const script=name=>fs.readFileSync(path.join(__dirname,'../../dist',name+'.js'),'utf8');
const track=vm.runInNewContext(src.slice(start,end)+'\nsoundtrack',{vm,script,Buffer});
const story=JSON.parse(fs.readFileSync(process.argv[2]));
const pcm=track(story.events,story.seconds);
if(process.argv[3]==='-')process.stdout.write(pcm);
else fs.writeFileSync(process.argv[3],pcm);
