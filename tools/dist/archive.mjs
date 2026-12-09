// Minimal, dependency-free archive writers: zip (with Unix modes), tar.gz (ustar) and ar (.deb).
// Every entry carries a fixed timestamp so the same inputs give the same bytes.
import {deflateRawSync,gzipSync} from 'node:zlib'

// Entry: {name, mode, data?: Buffer} — directories end with '/' and have no data.
const isDir=e=>e.name.endsWith('/')

const table=new Int32Array(256).map((_,n)=>{
 let c=n
 for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1
 return c
})
function crc32(buf){
 let c=-1
 for(const b of buf)c=table[(c^b)&0xff]^(c>>>8)
 return (c^-1)>>>0
}

function dosTime(date){
 // Classic ZIP stores local calendar fields with years from 1980 to 2107.
 if(date.getUTCFullYear()<1980)date=new Date(Date.UTC(1980,0,1))
 if(date.getUTCFullYear()>2107)date=new Date(Date.UTC(2107,11,31,23,59,58))
 const time=(date.getUTCHours()<<11)|(date.getUTCMinutes()<<5)|(date.getUTCSeconds()>>1)
 const day=((date.getUTCFullYear()-1980)<<9)|((date.getUTCMonth()+1)<<5)|date.getUTCDate()
 return [time,day]
}

export function zip(entries,mtime){
 // Checked up front: past these limits the 16/32-bit header fields would throw a bare RangeError.
 if(entries.length>0xffff||entries.reduce((n,e)=>n+30+Buffer.byteLength(e.name)+(e.data?.length??0),0)>0xffffffff)
  throw Error('Archivio zip troppo grande (serve Zip64).')
 const [time,day]=dosTime(mtime)
 const locals=[],centrals=[]
 let offset=0
 for(const e of entries){
  const name=Buffer.from(e.name,'utf8')
  const raw=isDir(e)?Buffer.alloc(0):e.data
  const packed=raw.length?deflateRawSync(raw,{level:9}):raw
  const method=raw.length?8:0
  const crc=crc32(raw)
  const local=Buffer.alloc(30)
  local.writeUInt32LE(0x04034b50,0)
  local.writeUInt16LE(20,4)
  local.writeUInt16LE(0x0800,6) // UTF-8 names
  local.writeUInt16LE(method,8)
  local.writeUInt16LE(time,10)
  local.writeUInt16LE(day,12)
  local.writeUInt32LE(crc,14)
  local.writeUInt32LE(packed.length,18)
  local.writeUInt32LE(raw.length,22)
  local.writeUInt16LE(name.length,26)
  locals.push(local,name,packed)
  const central=Buffer.alloc(46)
  central.writeUInt32LE(0x02014b50,0)
  central.writeUInt16LE(0x0314,4) // made by Unix, so the mode bits below are honoured
  central.writeUInt16LE(20,6)
  central.writeUInt16LE(0x0800,8)
  central.writeUInt16LE(method,10)
  central.writeUInt16LE(time,12)
  central.writeUInt16LE(day,14)
  central.writeUInt32LE(crc,16)
  central.writeUInt32LE(packed.length,20)
  central.writeUInt32LE(raw.length,24)
  central.writeUInt16LE(name.length,28)
  const type=isDir(e)?0o040000:0o100000
  central.writeUInt32LE((((type|e.mode)<<16)|(isDir(e)?0x10:0))>>>0,38)
  central.writeUInt32LE(offset,42)
  centrals.push(central,name)
  offset+=local.length+name.length+packed.length
 }
 const dir=Buffer.concat(centrals)
 const end=Buffer.alloc(22)
 end.writeUInt32LE(0x06054b50,0)
 end.writeUInt16LE(entries.length,8)
 end.writeUInt16LE(entries.length,10)
 end.writeUInt32LE(dir.length,12)
 end.writeUInt32LE(offset,16)
 return Buffer.concat([...locals,dir,end])
}

function octal(buf,value,at,width){
 if(!Number.isSafeInteger(value)||value<0||value.toString(8).length>=width)
  throw Error('Valore fuori intervallo per ustar: '+value)
 buf.write(value.toString(8).padStart(width-1,'0')+'\0',at,width,'ascii')
}

function tarHeader(e,mtime){
 const h=Buffer.alloc(512)
 let name=e.name,prefix=''
 if(Buffer.byteLength(name)>100){
  // ustar splits long paths at a slash: prefix (up to 155 bytes) + name (up to 100).
  const at=[...name.matchAll(/\//g)].map(m=>m.index)
   .find(i=>Buffer.byteLength(name.slice(0,i))<=155&&i<name.length-1&&Buffer.byteLength(name.slice(i+1))<=100)
  if(at===undefined)throw Error('Percorso troppo lungo per tar: '+name)
  prefix=name.slice(0,at);name=name.slice(at+1)
 }
 h.write(name,0,100,'utf8')
 octal(h,e.mode,100,8)
 octal(h,0,108,8)
 octal(h,0,116,8)
 octal(h,isDir(e)?0:e.data.length,124,12)
 octal(h,Math.floor(mtime.getTime()/1000),136,12)
 h.fill(0x20,148,156)
 h.write(isDir(e)?'5':'0',156,1,'ascii')
 h.write('ustar\0',257,6,'ascii')
 h.write('00',263,2,'ascii')
 h.write('root',265,32,'ascii')
 h.write('root',297,32,'ascii')
 h.write(prefix,345,155,'utf8')
 let sum=0
 for(const b of h)sum+=b
 h.write(sum.toString(8).padStart(6,'0')+'\0 ',148,8,'ascii')
 return h
}

export function tar(entries,mtime){
 const parts=[]
 for(const e of entries){
  parts.push(tarHeader(e,mtime))
  if(!isDir(e)){
   parts.push(e.data)
   const pad=(512-e.data.length%512)%512
   if(pad)parts.push(Buffer.alloc(pad))
  }
 }
 parts.push(Buffer.alloc(1024))
 return Buffer.concat(parts)
}

export const tarGz=(entries,mtime)=>gzipSync(tar(entries,mtime),{level:9})

// Debian packages are ar archives: debian-binary, control.tar.gz, data.tar.gz.
export function ar(members,mtime){
 const parts=[Buffer.from('!<arch>\n')]
 for(const {name,data} of members){
  const h=Buffer.alloc(60,0x20)
  h.write(name,0,16,'ascii')
  h.write(String(Math.floor(mtime.getTime()/1000)),16,12,'ascii')
  h.write('0',28,6,'ascii')
  h.write('0',34,6,'ascii')
  h.write('100644',40,8,'ascii')
  h.write(String(data.length),48,10,'ascii')
  h.write('`\n',58,2,'ascii')
  parts.push(h,data)
  if(data.length%2)parts.push(Buffer.from('\n'))
 }
 return Buffer.concat(parts)
}
