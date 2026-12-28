import fs from 'node:fs'
import assert from 'node:assert/strict'
const read=f=>fs.readFileSync('dist/'+f,'utf8')
const html=read('index.html')
for(const f of ['app.js','sync.js','qrcode.js','pair-qr.js','catalog.js','land.svg','sw.js','chart.json','seed.json'])assert(read(f).length)
assert(!read('sw.js').includes('__BUILD__'))
assert(JSON.parse(read('seed.json')).length>0)
assert(JSON.parse(read('chart.json')).items.length>0)
for(const f of ['index.html','catalog.js','app.js','sw.js']){
 assert(!/chatgpt\.site|AIza[\w-]{35}|fetch\(['"]\//i.test(read(f)),f)
}
for(const f of ['catalog.js','app.js','pair-qr.js']){
 for(const [,id] of read(f).matchAll(/\$\('([\w-]+)'\)/g))assert(html.includes('id='+id)||html.includes('id="'+id+'"'),id)
}
import vm from 'node:vm'
const db=new Map()
const rpc=async(_,options)=>{
 const {token,known,replacement}=JSON.parse(options.body)
 const old=db.get(token)||{revision:0}
 let response=old
 if(replacement){
  assert(!replacement.includes('example-key'))
  if(known!==old.revision)response={conflict:true}
  else {response={revision:known+1,payload:replacement};db.set(token,response)}
 }
 return Response.json(response)
}
const browser=()=>vm.runInNewContext(read('sync.js')+';MaySync',{crypto,TextEncoder,TextDecoder,atob,btoa,AbortSignal,fetch:rpc,MAY_URL:'https://example.org',MAY_PUBLIC:'test'})
const first=browser(),second=browser(),code=first.generate()
const a=await first.open(code),b=await second.open(code)
await a.write({key:'example-key',songs:[]},0)
const doc=await b.load()
assert.equal(doc.data.key,'example-key')
doc.data.songs.push('test')
await b.write(doc.data,1)
assert((await a.write({songs:[]},1)).conflict)
assert.equal((await a.load()).data.songs[0],'test')
await assert.rejects((await first.open(second.generate())).load())
console.log('Pairing and edit conflict checks passed')
const url='https://namdtfu.github.io/my-music/#may-qr='+code
const qr=vm.runInNewContext(read('qrcode.js')+';qrcode(0,"M")')
qr.addData(url,'Byte');qr.make()
assert(qr.createSvgTag(5,20).includes('<svg'))
let cleanURL
const take=vm.runInNewContext(html.split('<script>')[1].split('</script>')[0]+';takeMayInvite',{location:new URL(url),history:{replaceState:(_,__,u)=>cleanURL=u}})
assert.equal(cleanURL,'/my-music/')
assert.equal(take(),code)
assert.equal(take(),null)
