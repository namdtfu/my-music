import fs from 'node:fs'
import assert from 'node:assert/strict'
const read=f=>fs.readFileSync('dist/'+f,'utf8')
const html=read('index.html')
for(const f of ['app.js','catalog.js','land.svg','sw.js','chart.json','seed.json'])assert(read(f).length)
assert(!read('sw.js').includes('__BUILD__'))
assert(JSON.parse(read('seed.json')).length>0)
assert(JSON.parse(read('chart.json')).items.length>0)
for(const f of ['index.html','catalog.js','app.js','sw.js']){
 assert(!/chatgpt\.site|AIza[\w-]{35}|fetch\(['"]\//i.test(read(f)),f)
}
for(const f of ['catalog.js','app.js']){
 for(const [,id] of read(f).matchAll(/\$\('([\w-]+)'\)/g))assert(html.includes('id='+id)||html.includes('id="'+id+'"'),id)
}
