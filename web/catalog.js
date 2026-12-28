let saved=[],results=[],seed=[],busy=false,serial=0,delay,version=0
const cat=$('catalog'),find=$('find'),rows=$('rows'),statusText=$('sync')
function switchView(i){
mode=i;cat.hidden=i>=0;$('personal').hidden=i<0;$('hero').hidden=i!==-1
$('query').value='';render();showSongs()
}
let queue=[]
function heart(row,t){
let liked=saved.some(x=>x.id===t.id)
let h=btn(row,liked?'Bỏ khỏi thư viện':'Lưu vào thư viện','heart',()=>change(t,liked),liked)
if(liked)h.className='active'
}
const popList=[
['KIvToUOc2Tc','Supercar','Sơn Tùng M-TP'],
['8sVtL0o-v7U','Người Im Lặng Gặp Người Hay Nói','HIEUTHUHAI'],
['oq9xaVm4-rc','Em','Binz ft. SOOBIN'],
['VX_6k5Hwu2U','Anh Đã Xứng Đáng Với Em Chưa?','NEGAV'],
['0yrBnQjpEcc','Tìm Em','Quốc Thiên ft. HNGLE'],
['jXztUISndbE','Đặc Quyền','Thỏ Da LAB x Hà An Huy'],
['OLaYISTt65E','Anh Nên Đi Khỏi Đây','HIEUTHUHAI'],
['70r_9ENVIyE','Chờ chút…','CONGB ft. buitruonglinh'],
['WT6i8fmTsHU','Thêm Một Chút','WILL ft. Thỏ Da LAB']
].map(([id,name,artist])=>({id:'yt-'+id,name,artist}))
let tab='pop',trend=[],chartDate='',direct=null,activeYT=null,chartReady=false
const isYT=t=>!!t?.id?.startsWith('yt-')
const clean=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d')
function videoId(value){
try{let u=new URL(value),host=u.hostname.replace(/^(www|music|m)[.]/,'')
let id=host==='youtu.be'?u.pathname.slice(1):host==='youtube.com'?(u.searchParams.get('v')||u.pathname.match(/^\/(?:shorts|live|embed)\/([^/]+)/)?.[1]):null
return /^[a-zA-Z0-9_-]{11}$/.test(id)?id:null}catch{return null}}
function ytPlay(t,items=[t]){
a.pause();activeYT=t
let ids=items.filter(isYT).map(x=>x.id.slice(3)),id=t.id.slice(3),pos=ids.indexOf(id)
let rest=ids.slice(pos+1).concat(ids.slice(0,pos))
$('player').className='youtube';$('player').hidden=false;document.querySelector('footer').hidden=true
$('external').href='https://www.youtube.com/watch?v='+id
$('external').textContent='YouTube ↗'
$('embed').src='https://www.youtube.com/embed/'+id+'?autoplay=1&playsinline=1&rel=0'+(rest.length?'&playlist='+rest.join(','):'')
$('ytHeart').hidden=items.length>1
updateHeart()
}
function updateHeart(){
if(!activeYT)return
let liked=saved.some(x=>x.id===activeYT.id)
$('ytHeart').textContent=liked?'♥ Đã lưu':'♡ Lưu'
$('ytHeart').onclick=()=>change(activeYT,liked)
}
function showSongs(){
updateHeart()
if(mode>=0)return
rows.replaceChildren()
let q=find.value.trim(),fav=mode===-2
$('tabs').hidden=fav
for(let key of ['pop','hot','free'])$(key).className=tab===key?'on':''
$('ytSearch').href='https://www.youtube.com/results?search_query='+encodeURIComponent(q||'nhạc trẻ Việt Nam')
let data=fav?saved.map(t=>tracks.find(x=>x.id===t.id)||t):direct?[direct]:tab==='free'?tracks.filter(t=>t.free):tab==='hot'?trend:popList
if(!fav&&!direct&&q)data=[...new Map([...popList,...trend,...saved,...tracks.filter(x=>x.free)].map(t=>[t.id,t])).values()].filter(t=>clean(t.name+' '+t.artist).includes(clean(q)))
if(!fav&&remote)data=remote.items
$('more').hidden=fav||!remote?.next||remote.busy
queue=data.filter(t=>t.free)
let videos=data.filter(isYT)
$('likedPlay').hidden=!fav||!videos.length
$('likedPlay').textContent='▶ Phát '+videos.length+' bài YouTube đã tim'
$('likedPlay').onclick=()=>ytPlay(videos[0],videos)
$('catTitle').textContent=fav?'Thư viện của tôi':q?'Kết quả · '+data.length:tab==='hot'?'Thịnh hành Việt Nam':tab==='free'?'Nhạc tải miễn phí':'V-pop chọn lọc'
$('hint').textContent=fav?'Danh sách phát chỉ gồm video YouTube đã tim. Các bản MP3 phát riêng.':direct?'Nhấn phát để nghe hoặc nhấn tim để lưu.':tab==='free'&&!q?'FreePD · CC0. Nút tải lưu trong trình duyệt. Chọn MP3 để lưu tệp riêng.':'Gõ để lọc trong Mây. Nhấn Tìm để tìm trực tiếp trên YouTube hoặc dán liên kết video.'
if(!fav&&!q&&tab==='hot'){
$('hint').textContent=chartDate?'Bảng ngày '+chartDate+' · ':''
let l=document.createElement('a');l.href='https://kworb.net/youtube/trending/vn.html';l.target='_blank';l.rel='noopener';l.textContent='Nguồn Kworb';$('hint').append(l)}
if(!data.length)rows.textContent=fav?'Nhấn trái tim bên cạnh bài hát để lưu vào thư viện.':!q&&tab==='hot'?(chartReady?'Chưa tải được bảng xếp hạng. Mở nguồn Kworb để xem.':'Đang tải bảng xếp hạng…'):'Không thấy trong Mây. Nhấn Tìm để tìm trên YouTube.'
if(!fav&&remote){
$('catTitle').textContent='YouTube · '+data.length
$('hint').textContent=remote.busy?'Đang tìm trên YouTube…':remote.error||'Nhấn phát để nghe tại đây. Nhấn tim để lưu vào thư viện.'
if(!data.length)rows.textContent=remote.busy||remote.error?'':'Không tìm thấy video cho phép phát trong web. Hãy thử từ khóa khác.'
}
for(let t of data){
let row=document.createElement('div');row.className='row'
let cover=document.createElement(isYT(t)?'img':'div')
if(isYT(t)){cover.className='yt';cover.src='https://i.ytimg.com/vi/'+t.id.slice(3)+'/mqdefault.jpg';cover.alt='';cover.loading='lazy'}else cover.className='cover c'+tracks.indexOf(t)%3
row.append(cover)
let title=document.createElement('button');title.className='info';info(title,{...t,artist:t.free?'FreePD · '+fmt(t.duration)+' · '+(t.size/1e6).toFixed(1)+' MB':isYT(t)?t.artist:'Apple Music · '+t.artist})
title.onclick=()=>isYT(t)?ytPlay(t,fav?videos:[t]):t.free?play(t):listen(t)
row.append(title);heart(row,t)
if(t.free){
let dl=document.createElement('button');dl.textContent='MP3';dl.onclick=async()=>{
try{let blob=t.blob||await (await fetch(t.url)).blob();if(blob.size!==t.size)throw Error()
let link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download=t.name+'.mp3';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),60000)}catch{msg('Không tải được tệp MP3. Hãy kiểm tra mạng.')}}
row.append(dl);btn(row,t.blob?'Đã lưu ngoại tuyến':'Lưu ngoại tuyến',t.blob?'done':'save',()=>save(t))}
let playing=current===t&&!a.paused
btn(row,playing?'Tạm dừng':'Phát',playing?'pause':'play',title.onclick,true)
rows.append(row)}
}
for(let key of ['pop','hot','free'])$(key).onclick=()=>{resetSearch();tab=key;find.value='';direct=null;showSongs()}
find.oninput=async()=>{
resetSearch()
let id=videoId(find.value.trim())
direct=id?{id:'yt-'+id,name:'Video YouTube · '+id,artist:'YouTube'}:null
showSongs()
if(id)try{let v=await (await fetch('/video?id='+id)).json();if(v.id===direct?.id&&v.name){direct=v;showSongs()}}catch{}
}
let remote=null,run=0
function resetSearch(){run++;remote=null}
;(()=>{
const dialog=$('keyBox')
function state(on){
 $('connect').textContent=on?'Đổi hoặc xóa khóa':'Kết nối YouTube'
 $('forget').hidden=!on
}
async function syncKey(){
try{let r=await fetch('/key',{cache:'no-store'});if(r.ok)state((await r.json()).connected)}catch{}
}
syncKey();window.addEventListener('focus',syncKey)
$('connect').onclick=()=>{dialog.showModal();syncKey()}
$('cancelKey').onclick=()=>dialog.close()
dialog.onclose=()=>{$('googleKey').value=''}
async function modify(remove){
let field=$('googleKey'),key=field.value.trim()
if(!remove&&!/^AIza[\w-]{35}$/.test(key)){field.setCustomValidity('Hãy kiểm tra lại khóa API Google.');field.reportValidity();return}
if(remove&&!confirm('Xóa khóa đã lưu trên tất cả thiết bị của tài khoản này?'))return
$('forget').disabled=$('saveKey').disabled=true
try{
let r=await fetch('/key',{method:remove?'DELETE':'PUT',headers:{'Content-Type':'application/json'},body:remove?undefined:JSON.stringify({key})})
if(!r.ok)throw Error()
let data=await r.json()
state(data.connected);dialog.close();resetSearch();showSongs()
if(!remove&&find.value.trim()&&!direct)search()
else msg(remove?'Đã xóa khóa trong Mây.':'Đã lưu khóa cho tài khoản của bạn.')
}catch{alert('Chưa cập nhật được khóa. Hãy kiểm tra kết nối và đăng nhập lại.')}
finally{$('forget').disabled=$('saveKey').disabled=false}
}
$('googleKey').oninput=e=>e.target.setCustomValidity('')
$('forget').onclick=()=>modify(true)
$('keyForm').onsubmit=e=>{e.preventDefault();modify(false)}
async function search(more=false){
 const q=find.value.trim()
 if(!q){find.focus();return}

 if(remote?.busy)return
 let n=++run
 let page=more?remote.next:''
 remote={items:more?remote.items:[],busy:true,next:page,error:''}
 showSongs()
 try{
 let r=await fetch('/search',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({q,page}),signal:AbortSignal.timeout(18000)})
 if(r.status===409&&n===run){state(false);resetSearch();showSongs();dialog.showModal();return}
 let v=await r.json()
 if(n!==run)return
 if(!r.ok){
 let why=JSON.stringify(v.error||{})
 remote.error=/quotaExceeded|dailyLimitExceeded|rateLimitExceeded|RESOURCE_EXHAUSTED/i.test(why)?'Đã đạt hạn mức YouTube. Kiểm tra Quotas trong Google Cloud.':/SERVICE_DISABLED|accessNotConfigured/i.test(why)?'Hãy bật YouTube Data API v3 cho dự án Google Cloud.':/REFERER_BLOCKED/i.test(why)?'Tên miền chưa được phép. Kiểm tra mục Websites của khóa.':r.status>=500?'YouTube đang bận. Hãy thử lại.':'Kiểm tra khóa, quyền YouTube Data API v3 và tên miền. Chọn Đổi hoặc xóa khóa để nhập lại.'
 return
 }
 const decode=s=>s.replace(/&(?:amp|quot|#39|lt|gt|apos);/g,x=>({'&amp;':'&','&quot;':'"','&#39;':"'",'&apos;':"'",'&lt;':'<','&gt;':'>'})[x])
 for(let item of v.items||[]){
 const id=item.id?.videoId
 if(!/^[\w-]{11}$/.test(id)||remote.items.some(t=>t.id==='yt-'+id))continue
 remote.items.push({id:'yt-'+id,name:decode(item.snippet.title),artist:decode(item.snippet.channelTitle)})
 }
 remote.next=v.nextPageToken||''
 }catch{if(n===run)remote.error='Chưa kết nối được YouTube. Kiểm tra mạng và thử lại.'}
 finally{if(n===run){remote.busy=false;showSongs()}}
}
$('more').onclick=()=>search(true)
$('searchBox').onsubmit=e=>{e.preventDefault();if(direct)ytPlay(direct);else search()}
})()
fetch('/trending').then(r=>r.json()).then(v=>{if(!v.items?.length)throw Error();return v}).catch(()=>fetch('/chart.json').then(r=>r.json())).then(v=>{trend=v.items||[];chartDate=v.date}).catch(()=>{}).finally(()=>{chartReady=true;showSongs()})
function listen(t){
activeYT=null;$('player').className='';$('ytHeart').hidden=true;$('external').textContent='Apple Music' 
a.pause();$('player').hidden=false;document.querySelector('footer').hidden=true
$('embed').src=t.url.replace('https://music.apple.com/','https://embed.music.apple.com/')
$('external').href=t.url
}
function closeMusic(){activeYT=null;$('player').hidden=true;$('embed').src='about:blank';document.querySelector('footer').hidden=!current}
async function refresh(){
if(busy||document.hidden)return
let v=++version
try{let r=await fetch('/library');if(!r.ok)throw Error();let data=await r.json();if(v!==version)return
saved=data.sort((a,b)=>(b.time||0)-(a.time||0));statusText.textContent='Đã đồng bộ · '+saved.length+' bài';render()
}catch{statusText.textContent='Chưa kết nối thư viện đám mây'}}
async function change(t,liked){
if(busy)return
busy=true;version++;statusText.textContent='Đang lưu…'
try{let r=await fetch('/library',{method:liked?'DELETE':'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:t.id,name:t.name,artist:t.artist})})
if(!r.ok)throw Error()
saved=liked?saved.filter(x=>x.id!==t.id):[t,...saved];render();statusText.textContent='Đã đồng bộ · '+saved.length+' bài'
}catch{statusText.textContent='Chưa lưu được. Hãy thử lại.'}finally{busy=false}}
fetch('/seed.json').then(r=>r.json()).then(data=>{
for(let t of data)if(!tracks.some(x=>x.id===t.id))tracks.push(t)
render()
}).catch(()=>{rows.textContent='Chưa tải được kho nhạc.'})
switchView(-1);refresh();window.addEventListener('focus',refresh);setInterval(refresh,20000)
