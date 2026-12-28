;(()=>{
let issued=null,generation=0,timerId
const panel=$('qrPanel'),button=$('makeQr'),box=$('pairBox')
function hideQR(message=''){
 generation++
 clearInterval(timerId)
 const old=issued
 issued=null
 if(old)old.invite('cancel').catch(()=>{})
 panel.hidden=true
 $('qrImage').replaceChildren()
 button.disabled=false
 button.textContent='Hiện mã QR'
 $('pairMsg').textContent=message
}
box.addEventListener('close',()=>hideQR())
window.addEventListener('pagehide',()=>hideQR())
$('leavePair').addEventListener('click',()=>{if(!pairing())hideQR()})
button.onclick=async()=>{
 if(issued){hideQR();return}
 const code=pairing()
 if(!code)return
 const id=++generation,start=Date.now()
 button.disabled=true
 $('pairMsg').textContent='Đang tạo mã QR…'
 try{
  const ticket=MaySync.generate(),client=await MaySync.open(ticket)
  const url=new URL('./',location.href)
  url.hash='may-qr='+ticket
  const qr=qrcode(0,'M')
  qr.addData(url.href,'Byte');qr.make()
  if(!await client.invite('issue',code))throw Error('Chưa tạo được mã.')
  if(id!==generation||!box.open||pairing()!==code){await client.invite('cancel');return}
  issued=client
  $('qrImage').innerHTML=qr.createSvgTag(5,20)
  panel.hidden=false
  button.textContent='Ẩn và hủy mã QR'
  button.disabled=false
  $('pairMsg').textContent=''
  let polling=false,last=0
  async function tick(){
   const left=Math.ceil((start+180000-Date.now())/1000)
   if(left<=0)return hideQR('Mã QR đã hết hạn. Bạn có thể tạo mã mới.')
   $('qrTime').textContent='Còn '+Math.floor(left/60)+':'+String(left%60).padStart(2,'0')
   if(!polling&&Date.now()-last>4500){
    polling=true;last=Date.now()
    try{
     const valid=await client.invite('status')
     if(!valid&&id===generation)hideQR('Mã QR đã dùng hoặc hết hạn. Kiểm tra thông báo trên điện thoại.')
    }catch{}finally{polling=false}
   }
  }
  timerId=setInterval(tick,1000);tick()
 }catch(e){if(id===generation)hideQR(e.message)}
}
let secret=takeMayInvite()
if(!secret)return
const phone=$('qrJoin'),accept=$('qrAccept')
if(pairing())$('qrInfo').textContent='Máy này đã ghép nối. Kết nối sẽ chuyển sang thư viện mới. Hãy lưu mã thư viện cũ trước nếu cần.'
phone.showModal()
phone.onclose=()=>{secret=null}
accept.onclick=async()=>{
 if(!secret)return
 accept.disabled=true
 $('qrStatus').textContent='Đang kết nối…'
 try{
  const client=await MaySync.open(secret)
  const code=await client.invite('claim')
  const doc=await (await MaySync.open(code)).load()
  if(!phone.open)return
  localStorage.setItem('may:pair',code)
  display(doc.data,doc.revision)
  phone.close()
  msg('Đã đồng bộ thư viện · '+doc.data.songs.length+' bài')
 }catch(e){
  $('qrStatus').textContent=e.message+' Nếu cần, hãy quét mã QR mới.'
  accept.disabled=false
 }
}
})()
