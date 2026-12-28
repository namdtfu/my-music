import fs from 'node:fs'
let files=Object.fromEntries(fs.readdirSync('web').map(n=>['/'+n,fs.readFileSync('web/'+n,'utf8')]))
fs.mkdirSync('dist/server',{recursive:true})
fs.writeFileSync('dist/server/index.js','const files='+JSON.stringify(files)+';\n'+fs.readFileSync('worker.mjs'))
