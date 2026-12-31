// Resolve resource paths first. A path replaced by a different PID shadows
// the old PID too. Never materialize or execute any private game content.
import assert from 'node:assert/strict'
import {openSync,closeSync,fstatSync,readSync,readFileSync,readdirSync,statSync} from 'node:fs'
import {join} from 'node:path'
import {inflateSync} from 'node:zlib'

const prototype=key=>/^proto\/items\/[^/]+\.pro$/i.test(key)
const relevant=key=>prototype(key)||/^scripts\/.*\.(?:int|lst)$/i.test(key)
function archiveEntries(file) {
  const fd=openSync(file,'r'),size=fstatSync(fd).size,records=new Map()
  function at(offset,length){
    assert(offset>=0&&length>=0&&length<=16*1024*1024&&offset+length<=size)
    const b=Buffer.alloc(length)
    assert.equal(readSync(fd,b,0,length,offset),length)
    return b
  }
  try {
    const footer=at(size-8,8),length=footer.readUInt32LE(0)
    assert.equal(footer.readUInt32LE(4),size,'Invalid DAT archive length')
    const index=at(size-8-length,length)
    let cursor=4
    for(let i=0;i<index.readUInt32LE(0);i++){
      const n=index.readUInt32LE(cursor)
      cursor+=4
      const key=index.toString('latin1',cursor,cursor+n).replaceAll('\\','/')
      cursor+=n
      const z=index[cursor],bytes=index.readUInt32LE(cursor+1),packed=index.readUInt32LE(cursor+5),offset=index.readUInt32LE(cursor+9)
      cursor+=13
      if(!relevant(key))continue
      if(!prototype(key)){records.set(key,null);continue}
      const data=at(offset,packed),b=z?inflateSync(data,{maxOutputLength:65536}):data
      assert.equal(b.length,bytes)
      records.set(key,b)
    }
    assert.equal(cursor,length)
  } finally {closeSync(fd)}
  return records
}

function looseEntries(root,dir='',out=new Map()){
  for(const file of readdirSync(join(root,dir),{withFileTypes:true})){
    const key=dir?dir+'/'+file.name:file.name
    if(file.isDirectory()&&/^(proto|scripts)(\/|$)/i.test(key))looseEntries(root,key,out)
    else if(file.isFile()&&relevant(key)){
      const path=join(root,key)
      if(prototype(key))assert(statSync(path).size<=65536,'Oversized item')
      out.set(key,prototype(key)?readFileSync(path):null)
    }
  }
  return out
}

export function effectiveItems(layers){
  const paths=new Map(),records=new Map(),origins=new Map(),changes=[]
  for(const [index,layer] of layers.entries()){
    const entries=layer instanceof Map?layer:statSync(layer).isDirectory()?looseEntries(layer):archiveEntries(layer)
    for(const [raw,data] of entries){
      const key=raw.replaceAll('\\','/').toLowerCase()
      if(!relevant(key))continue
      const old=paths.get(key)
      if(!prototype(key)){
        if(index)changes.push({index,key,kind:'script',overrides:old?.index})
        paths.set(key,{index});continue
      }
      assert(data?.length>=4,'Truncated '+key)
      const pid=data.readInt32BE(0)
      if(old||index)changes.push({index,key,pid,was:old?.pid,kind:!old?'added':old.pid===pid?'replaced':'renumbered'})
      paths.set(key,{index,pid,data})
    }
  }
  // Duplicate PIDs on different surviving paths are ambiguous. Don't
  // silently select one by archive enumeration order.
  const collisions=new Set()
  for(const [key,{data,pid,index}] of paths){
    if(!data)continue
    if(origins.has(pid)){
      collisions.add(pid)
      changes.push({kind:'collision',pid,index,key,other:origins.get(pid).key})
      records.delete(pid)
    }else{
      origins.set(pid,{key,index})
      records.set(pid,data)
    }
  }
  return {records,origins,changes,collisions}
}
