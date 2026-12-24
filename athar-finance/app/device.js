// No session tokens or cloud data are mirrored to device storage.
let currentMode=false
export function localActive(){return currentMode}
export function chooseLocal(on){currentMode=on;try{if(on)sessionStorage.setItem('athar.manual','true');else sessionStorage.removeItem('athar.manual')}catch{}}
export function preferLocal(){try{return sessionStorage.getItem('athar.manual')==='true'}catch{return false}}
function open(){
 return new Promise((yes,no)=>{
 const c=indexedDB.open('athar-private-local-v1',1)
 c.onupgradeneeded=()=>c.result.createObjectStore('files')
 c.onsuccess=()=>yes(c.result)
 c.onerror=()=>no(Error('لم يسمح المتصفح بالحفظ المحلي. استخدمي المتصفح العادي.'))
 })
}
async function storage(k,op='read',data=null,v=null){
 const db=await open()
 return new Promise((yes,no)=>{
  const tx=db.transaction('files',op==='read'?'readonly':'readwrite'),store=tx.objectStore('files')
  const fetch=store.get(k)
  let out,conflict=false
  fetch.onsuccess=()=>{
   out=fetch.result
   if(op==='write'){
    if(v!=null&&(out?.v||0)!==v){conflict=true;tx.abort();return}
    store.put(data,k);out=data
   }
   if(op==='delete')store.delete(k)
  }
  tx.oncomplete=()=>{db.close();yes(out)}
  tx.onabort=()=>{db.close();no(Error(conflict?'السجل تغيّر في نافذة أخرى. حدّثي الدفتر.':'لم يتم الحفظ على الجهاز. تحققي من المساحة المتوفرة.'))}
 })
}
export async function deviceApi(action,b){
 if(action==='load'){
  const doc=await storage('book')
  return {v:doc?.v||0,book:doc?.book||null,tests:[],runs:[],bank:[],shares:[],deviceMode:true}
 }
 if(action==='save'){
  await storage('book','write',{v:b.v+1,book:b.book},b.v)
  return {v:b.v+1}
 }
 if(action==='upload'){
  const id=crypto.randomUUID()
  await storage('f/'+id,'write',new Blob([Uint8Array.from(atob(b.file),s=>s.charCodeAt(0))],{type:b.type}))
  return {id}
 }
 if(action==='file'){const blob=await storage('f/'+b.id);if(!blob)throw Error('المرفق غير موجود على الجهاز.');return blob}
 if(action==='removeFile')return storage('f/'+b.id,'delete')
 throw Error('هذه الميزة تحتاج إلى اتصال بحساب المعلمة.')
}
