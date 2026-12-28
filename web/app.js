const $=id=>document.getElementById(id),a=new Audio(),tracks=[], icons={play:'M6 4L20 12 6 20Z',pause:'M7 5V19M17 5V19',next:'M5 5L16 12 5 19ZM19 5V19',prev:'M19 5L8 12 19 19ZM5 5V19',heart:'M12 21L3 12C-2 5 7 0 12 7C17 0 26 5 21 12Z',save:'M12 3V15M6 9L12 15 18 9M4 16V21H20V16',done:'M4 12L10 18 21 6',remove:'M6 6L18 18M18 6L6 18'}
let current=tracks[0],mode=-1,db,timer,visible=[],objectURL
function icon(k,fill=false){return '<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" fill="'+(fill?'currentColor':'none')+'"><path d="'+icons[k]+'"/></svg>'}
function msg(s){$('note').textContent=s;clearTimeout(timer);timer=setTimeout(()=>$('note').textContent='',4500)}
const req=indexedDB.open('may',1)
req.onupgradeneeded=()=>req.result.createObjectStore('songs',{keyPath:'id'})
req.onerror=()=>msg('Không thể mở bộ nhớ trình duyệt')
req.onsuccess=()=>{db=req.result;let q=db.transaction('songs').objectStore('songs').getAll();q.onsuccess=()=>{for(let t of q.result)if(typeof t.id==='number')Object.assign(tracks[t.id],t);else if(t.free){let song=tracks.find(x=>x.id===t.id);if(song)song.blob=t.blob;else tracks.push(t)}else tracks.push(t);render()}}
function persist(t,remove=false){return new Promise((ok,no)=>{let tx=db.transaction('songs','readwrite'),s=tx.objectStore('songs');remove?s.delete(t.id):s.put(t);tx.oncomplete=ok;tx.onabort=no})}
window.onunhandledrejection=()=>msg('Không thể lưu. Hãy kiểm tra dung lượng trình duyệt.')
const fmt=s=>isFinite(s)?Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0'):'–:––'
function info(el,t){el.textContent=t.name;let e=document.createElement('em');e.textContent=t.artist;el.append(e)}
function btn(parent,title,k,fn,fill=false){let b=document.createElement('button');b.title=title;b.setAttribute('aria-label',title);b.innerHTML=icon(k,fill);b.onclick=fn;parent.append(b);return b}
function render(){
current=current||tracks.find(t=>!t.free)
document.querySelector('footer').hidden=!current||!$('player').hidden
let nav=document.querySelector('nav');nav.replaceChildren()
;[[-1,'Khám phá'],[-2,'Thư viện'],[0,'Trên máy'],[2,'Ngoại tuyến']].forEach(([i,label])=>{let b=document.createElement('button');b.textContent=label;if(i===mode){b.className='on';$('heading').textContent=label}b.onclick=()=>switchView(i);nav.append(b)})
visible=tracks.filter(t=>(mode===0?!t.free:mode===2&&t.blob)&&(t.name+' '+t.artist).toLowerCase().includes($('query').value.trim().toLowerCase()))
let list=$('list');list.textContent=visible.length?'':!tracks.length&&!mode?'Chọn tệp nhạc từ máy hoặc dán liên kết âm thanh để bắt đầu.':$('query').value?'Không tìm thấy bài hát.':mode===1?'Nhấn trái tim để lưu bài yêu thích.':'Nhấn nút tải bên cạnh bài hát để nghe ngoại tuyến.'
if(mode<0){list.replaceChildren();showSongs()}
for(let t of visible){
let row=document.createElement('div');row.className='row';list.append(row)
let playing=t===current&&!a.paused
let cover='cover c'+tracks.indexOf(t)%3
row.innerHTML='<div class="'+cover+'"></div><button class="info"></button><time>'+fmt(t.duration)+'</time>'
let b=row.querySelector('button');info(b,t);b.onclick=()=>play(t);if(t===current){b.classList.add('active');$('art').className=cover}
if(t.free)heart(row,t);else btn(row,t.like?'Bỏ yêu thích':'Yêu thích','heart',async()=>{let u={...t,like:!t.like};await persist(u);Object.assign(t,u);render()},t.like)
btn(row,t.blob?'Đã lưu trên máy':'Lưu ngoại tuyến',t.blob?'done':'save',()=>save(t))
btn(row,playing?'Tạm dừng':'Phát',playing?'pause':'play',b.onclick,true)
if(!t.free&&typeof t.id==='string')btn(row,'Xóa khỏi thư viện','remove',async()=>{if(confirm('Xóa '+t.name+' khỏi thư viện trên máy?')){await persist(t,true);tracks.splice(tracks.indexOf(t),1);if(current===t){a.pause();a.removeAttribute('src');a.load();current=tracks[0]}render()}})
}
if(!current)return;info($('now'),current);$('art').className='cover c'+tracks.indexOf(current)%3
$('toggle').innerHTML=icon(a.paused?'play':'pause',true);$('toggle').title=a.paused?'Phát':'Tạm dừng'
}
async function save(t){
if(t.blob){
if(!t.url)return msg('Tệp này đã lưu trên thiết bị.')
if(!confirm('Gỡ bản ngoại tuyến của bài này?'))return
let u={...t,blob:null};await persist(u);t.blob=null;render();return}
try{msg('Đang tải…');let r=await fetch(t.url);if(!r.ok||r.headers.get('content-type')?.includes('text/'))throw Error()
let blob=await r.blob();if(!blob.size||(t.free&&blob.size!==t.size))throw Error();await persist({...t,blob});t.blob=blob;render();msg('Đã lưu vào mục Ngoại tuyến')}catch{msg('Không tải được. Kiểm tra mạng, quyền tải của nguồn và bộ nhớ.')}
}
function play(t,force=false){closeMusic();
if(!force&&current===t&&!a.paused)return a.pause()
if(current!==t||!a.src||a.error||force||(t.blob&&!a.src.startsWith('blob:'))){current=t;if(objectURL)URL.revokeObjectURL(objectURL);a.src=t.blob?(objectURL=URL.createObjectURL(t.blob)):t.url}
a.play().catch(e=>{if(e.name!=='AbortError')msg('Không phát được. Kiểm tra nguồn nhạc hoặc kết nối mạng.')});render()}
function step(d){let arr=mode<0?queue:visible;if(!arr.length)arr=[current];let i=arr.indexOf(current);play(arr[i<0?0:(i+d+arr.length)%arr.length],true)}
a.onplay=a.onpause=render;a.onended=()=>step(1)
a.onloadedmetadata=()=>{if(!current)return;current.duration=a.duration;render()}
a.ontimeupdate=()=>{$('elapsed').textContent=fmt(a.currentTime);$('end').textContent=fmt(a.duration);$('seek').value=a.currentTime/a.duration*1000||0}
$('seek').oninput=e=>{if(isFinite(a.duration))a.currentTime=e.target.value*a.duration/1000}
$('volume').oninput=e=>a.volume=e.target.value/100
for(let k of ['prev','next']){$(k).innerHTML=icon(k,true);$(k).onclick=()=>step(k==='prev'?-1:1)}
$('toggle').onclick=()=>play(current)
$('query').oninput=render;$('add').onclick=()=>$('box').showModal()
async function addSong(t){t.id=crypto.randomUUID();await persist(t);tracks.push(t);switchView(0)}
$('files').onchange=async e=>{let files=[...e.target.files];$('box').close();for(let blob of files)await addSong({blob,name:blob.name,artist:'Trên thiết bị'});e.target.value=''}
document.querySelector('dialog form').onsubmit=async e=>{e.preventDefault();let url=$('url').value;if(videoId(url)){$('box').close();switchView(-1);find.value=url;find.oninput();return}await addSong({url,name:$('nameField').value,artist:new URL(url).hostname});$('box').close();e.target.reset()}
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>msg('Trình duyệt chưa hỗ trợ mở lại trang ngoại tuyến.'))