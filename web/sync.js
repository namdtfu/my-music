const MaySync=(()=>{
const enc=new TextEncoder(),dec=new TextDecoder()
const b64=bytes=>btoa(Array.from(bytes,x=>String.fromCharCode(x)).join(''))
const unpack=str=>Uint8Array.from(atob(str),x=>x.charCodeAt(0))
const generate=()=>b64(crypto.getRandomValues(new Uint8Array(32))).replaceAll('+','-').replaceAll('/','_').slice(0,43)
async function open(code){
 if(!/^[\w-]{43}$/.test(code))throw Error('Mã cần đủ 43 ký tự.')
 const raw=unpack(code.replaceAll('-','+').replaceAll('_','/')+'=')
 const token=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',raw)),b=>b.toString(16).padStart(2,'0')).join('')
 const key=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt'])
 async function rpc(known,replacement=null){
  const r=await fetch(MAY_URL+'/rest/v1/rpc/may_music_sync',{method:'POST',headers:{apikey:MAY_PUBLIC,'Content-Type':'application/json'},body:JSON.stringify({token,known,replacement}),cache:'no-store',signal:AbortSignal.timeout(12000)})
  if(!r.ok)throw Error('Không thể đồng bộ. Thử lại sau.')
  return r.json()
 }
 async function load(known=0){
  const d=await rpc(known)
  if(!d.revision)throw Error('Không tìm thấy thư viện. Kiểm tra mã ghép nối.')
  if(!d.payload)return null
  const buf=unpack(d.payload)
  const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:buf.slice(0,12)},key,buf.slice(12))
  return {revision:d.revision,data:JSON.parse(dec.decode(plain))}
 }
 async function write(data,revision){
  const iv=crypto.getRandomValues(new Uint8Array(12))
  const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,enc.encode(JSON.stringify(data)))
  return rpc(revision,b64(new Uint8Array([...iv,...new Uint8Array(cipher)])))
 }
 async function invite(operation,code){
  let envelope=null
  if(operation==='issue'){
   const iv=crypto.getRandomValues(new Uint8Array(12))
   const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode('may-qr-v1')},key,enc.encode(code))
   envelope=b64(new Uint8Array([...iv,...new Uint8Array(cipher)]))
  }
  const r=await fetch(MAY_URL+'/rest/v1/rpc/may_music_invite',{method:'POST',headers:{apikey:MAY_PUBLIC,'Content-Type':'application/json'},body:JSON.stringify({ticket:token,operation,envelope}),cache:'no-store',signal:AbortSignal.timeout(12000)})
  if(!r.ok)throw Error('Không kết nối được máy chủ. Thử lại sau.')
  const data=await r.json()
  if(operation!=='claim')return data.ok
  if(!data.ok)throw Error('Mã QR hết hạn hoặc đã dùng. Hãy tạo mã mới trên máy tính.')
  const buf=unpack(data.payload)
  const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:buf.slice(0,12),additionalData:enc.encode('may-qr-v1')},key,buf.slice(12))
  return dec.decode(plain)
 }
 return {load,write,invite}

}
return {open,generate}
})()
