import fs from 'node:fs'
import {createHash} from 'node:crypto'
fs.rmSync('dist',{recursive:true,force:true})
fs.mkdirSync('dist')
const files=['index.html','app.js','sync.js','qrcode.js','pair-qr.js','catalog.js','land.svg','seed.json','chart.json']
for(const file of files)fs.copyFileSync('web/'+file,'dist/'+file)
try{
const r=await fetch('https://kworb.net/youtube/trending/vn.html',{signal:AbortSignal.timeout(9000)})
const html=await r.text(),items=[]
for(let m of html.matchAll(/<tr style="background: #FCFCD6;">.*?youtu[.]be[/]([a-zA-Z0-9_-]{11})"[^>]*>([^<]+)<[/]a>/gi)){
items.push({id:'yt-'+m[1],name:m[2].replaceAll('&amp;','&').replaceAll('&#39;',"'").replaceAll('&quot;','"'),artist:'YouTube · Việt Nam'})
}
const date=html.match(/Vietnam [|] ([0-9-]{10})/)?.[1]
if(r.ok&&items.length&&date)fs.writeFileSync('dist/chart.json',JSON.stringify({items,date}))
else console.warn('Using bundled chart')
}catch{console.warn('Using bundled chart')}
const {MAY_URL,MAY_PUBLIC}=process.env
if(!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(MAY_URL||'')||!MAY_PUBLIC?.startsWith('sb_publishable_'))throw Error('Configure MAY_URL and MAY_PUBLIC using the Supabase publishable key')
const config='const MAY_URL='+JSON.stringify(MAY_URL)+', MAY_PUBLIC='+JSON.stringify(MAY_PUBLIC)+';\n'
fs.writeFileSync('dist/sync.js',config+fs.readFileSync('web/sync.js','utf8'))
const hash=createHash('sha256')
for(const f of files)hash.update(fs.readFileSync('dist/'+f))
const sw=fs.readFileSync('web/sw.js','utf8')
fs.writeFileSync('dist/sw.js',sw.replace('__BUILD__',hash.update(sw).digest('hex').slice(0,16)))
