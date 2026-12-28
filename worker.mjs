const result=(v,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'private,no-store'}})
export default {async fetch(req,env){
const u=new URL(req.url),p=u.pathname==='/'?'/index.html':u.pathname
if(Object.hasOwn(files,p))return new Response(files[p],{headers:{'content-type':({'js':'text/javascript','html':'text/html','svg':'image/svg+xml','json':'application/json'})[p.split('.').pop()]+'; charset=utf-8','cache-control':'no-cache'}})
const uid=req.headers.get('oai-authenticated-user-id')
if(!uid)return result([],401)
if(p==='/key'||p==='/search'){
const path='vault/v1/'+encodeURIComponent(uid),bucket=env.BUCKET
try{
if(p==='/key'&&req.method==='GET')return result({connected:!!await bucket.head(path)})
if(req.headers.get('origin')!==u.origin)return result({},403)
if(p==='/key'&&req.method==='DELETE'){await bucket.delete(path);return result({connected:false})}
if(req.method!==(p==='/key'?'PUT':'POST')||!req.headers.get('content-type')?.startsWith('application/json'))return result({},405)
const body=await req.json(),enc=new TextEncoder()
const master=await crypto.subtle.importKey('raw',Uint8Array.from(atob(env.MAY_VAULT_KEY),c=>c.charCodeAt(0)),'AES-GCM',false,['encrypt','decrypt'])
const algorithm=iv=>({name:'AES-GCM',iv,additionalData:enc.encode(path)})
if(p==='/key'){
if(typeof body.key!=='string'||!/^AIza[\w-]{35}$/.test(body.key))return result({},400)
const iv=crypto.getRandomValues(new Uint8Array(12))
const cipher=await crypto.subtle.encrypt(algorithm(iv),master,enc.encode(body.key))
await bucket.put(path,new Uint8Array([...iv,...new Uint8Array(cipher)]))
return result({connected:true})}
const obj=await bucket.get(path)
if(!obj)return result({error:'missing'},409)
const buf=new Uint8Array(await obj.arrayBuffer())
const key=new TextDecoder().decode(await crypto.subtle.decrypt(algorithm(buf.slice(0,12)),master,buf.slice(12)))
const params=new URLSearchParams({part:'snippet',type:'video',videoEmbeddable:'true',videoSyndicated:'true',regionCode:'VN',relevanceLanguage:'vi',q:String(body.q||'').trim().slice(0,150),maxResults:'15'})
if(!params.get('q'))return result({},400)
if(body.page)params.set('pageToken',String(body.page).slice(0,500))
const headers={'X-Goog-Api-Key':key}
if(req.headers.get('referer')?.startsWith(u.origin+'/'))headers.Referer=u.origin+'/'
const r=await fetch('https://www.googleapis.com/youtube/v3/search?'+params,{headers,redirect:'error'})
const data=await r.json()
if(!r.ok)return result({error:JSON.stringify(data.error||{}).match(/quotaExceeded|dailyLimitExceeded|rateLimitExceeded|RESOURCE_EXHAUSTED|SERVICE_DISABLED|accessNotConfigured|REFERER_BLOCKED/i)?.[0]||'invalid'},r.status)
return result({items:data.items,nextPageToken:data.nextPageToken})
}catch{return result({error:'unavailable'},503)}
}
if(p==='/trending'){
let r=await fetch('https://kworb.net/youtube/trending/vn.html',{cf:{cacheTtl:3600,cacheEverything:true}})
let html=await r.text(),items=[]
for(let m of html.matchAll(/<tr style="background: #FCFCD6;">.*?youtu[.]be[/]([a-zA-Z0-9_-]{11})"[^>]*>([^<]+)<[/]a>/gi)){
items.push({id:'yt-'+m[1],name:m[2].replaceAll('&amp;','&').replaceAll('&#39;',"'").replaceAll('&quot;','"'),artist:'YouTube · Việt Nam'})
}
return result({items,date:html.match(/Vietnam [|] ([0-9-]{10})/)?.[1]||''})}
if(p==='/video'){
let id=u.searchParams.get('id')
if(!/^[a-zA-Z0-9_-]{11}$/.test(id))return result({},400)
let r=await fetch('https://www.youtube.com/oembed?format=json&url='+encodeURIComponent('https://www.youtube.com/watch?v='+id))
if(!r.ok)return result({},404)
let v=await r.json();return result({id:'yt-'+id,name:v.title,artist:v.author_name})}
if(p!='/library')return result([],404)
const bucket=env.BUCKET,prefix=encodeURIComponent(uid)+'/'
if(req.method==='GET'){
let list=[],cursor
do{let page=await bucket.list({prefix,cursor,include:['customMetadata']});for(let o of page.objects)list.push(JSON.parse(decodeURIComponent(o.customMetadata.item)));cursor=page.truncated?page.cursor:undefined}while(cursor)
return result(list)}
if(req.headers.get('origin')!==u.origin)return result([],403)
let t=await req.json()
const song=JSON.parse(files['/seed.json']).find(x=>x.id===t.id)
if(/^yt-[a-zA-Z0-9_-]{11}$/.test(t.id))t={id:t.id,name:String(t.name||'YouTube').slice(0,120),artist:String(t.artist||'YouTube').slice(0,60),time:Date.now()}
else if(song)t=song
else if(req.method!=='DELETE'||!/^\d{1,15}$/.test(t.id))return result([],400)
let key=prefix+t.id
if(req.method==='DELETE')await bucket.delete(key)
else if(req.method==='PUT'){
let item=encodeURIComponent(JSON.stringify(t))
if(item.length>1950)return result([],413)
await bucket.put(key,'1',{customMetadata:{item}})
}else return result([],405)
return result(true)
}}
