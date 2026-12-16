'use strict';
// Publish a matching set of scripts, styles and art under an immutable path.
// Keep dist/ editable and usable by the single-file packager.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {createHash}=require('node:crypto');
const {dist}=require('./build.cjs');
const {version}=require('../package.json');
const relative=n=>path.join(dist,n);
const read=n=>fs.readFileSync(relative(n),'utf8');
function web(output=path.resolve(dist,'../out')){
  const hash=createHash('sha256').update(version).update(fs.readFileSync(__filename));
  const files=fs.readdirSync(dist,{recursive:true}).filter(n=>fs.statSync(relative(n)).isFile()).sort();
  for(const n of files)hash.update(n.split(path.sep).join('/')).update('\0').update(fs.readFileSync(relative(n)));
  const key='station-'+hash.digest('hex').slice(0,16);
  const dir=path.join(output,key);
  fs.mkdirSync(dir,{recursive:true});
  let html=read('index.html');
  const styles=[],scripts=[];
  html=html.replace(/<link rel="stylesheet" href="([^"]+)"\s*>/g,(m,file)=>{
    styles.push(read(file));
    return styles.length===1?'<link rel="stylesheet" href="'+key+'/yard.css">':'';
  });
  html=html.replace(/<script src="([^"]+)"><\/script>/g,(m,file)=>{
    scripts.push(read(file));
    return scripts.length===1?'<script src="'+key+'/yard.js"></script>':'';
  });
  if(!scripts.length||!styles.length)throw Error('Missing application files');
  const js=scripts.join('\n;\n')
    .replace("'art/'+name","'"+key+"/art/'+name")
    .replace("'audio/gold-slouch.mp3'","'"+key+"/audio/gold-slouch.mp3'");
  if(!js.includes(key+'/art/')||!js.includes(key+'/audio/'))throw Error('Runtime paths changed');
  new vm.Script(js,{filename:'yard.js'});
  fs.writeFileSync(path.join(dir,'yard.js'),js);
  fs.writeFileSync(path.join(dir,'yard.css'),styles.join('\n'));
  for(const n of files.filter(n=>/^(art|audio)[/\\]/.test(n)&&!n.endsWith('.js'))){
    const target=path.join(dir,n);
    fs.mkdirSync(path.dirname(target),{recursive:true});
    fs.copyFileSync(relative(n),target);
  }
  html=html.replaceAll('src="art/','src="'+key+'/art/').replace(/\n{3,}/g,'\n');
  const entry='play-'+version.replaceAll('.','')+'.html';
  // Preserve previous Play bookmarks while always serving a coherent bundle.
  const entries=new Set(['index.html',entry,'play-071.html','play-080.html']);
  for(const file of entries)fs.writeFileSync(path.join(output,file),html);
  // Clean only the publisher's own previously generated version directories.
  for(const n of fs.readdirSync(output)){
    if(/^station-[a-f0-9]{16}$/.test(n)&&n!==key)fs.rmSync(path.join(output,n),{recursive:true});
    if(/^play-\d+\.html$/.test(n)&&!entries.has(n))fs.unlinkSync(path.join(output,n));
  }
  return {key,entry,scripts:scripts.length,styles:styles.length};
}
module.exports={web};
if(require.main===module)console.log(web());
