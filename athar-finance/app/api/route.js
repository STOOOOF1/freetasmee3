import {env} from 'cloudflare:workers'
import {getChatGPTUser} from '../chatgpt-auth'
import {serve} from './service'
import {bookOwner,pupilActions} from './identity'
export const dynamic='force-dynamic'
export async function POST(req){
 const response=(o,status=200)=>Response.json(o,{status,headers:{'Cache-Control':'private, no-store, max-age=0','Vary':'Cookie'}})
 let step='request'
 try{
  if(!req.headers.get('content-type')?.startsWith('application/json')||req.headers.get('x-athar')!=='1'||req.headers.get('sec-fetch-site')==='cross-site')return response({error:'طلب غير صالح.'},403)
  const payload=await req.json()
  const guest=pupilActions.has(payload.action)
  let who=null
  if(!guest){
   step='identity'
   who=bookOwner(req.headers,null)
   if(!who)who=bookOwner(req.headers,await getChatGPTUser())
   if(import.meta.env.DEV)who=who||'local-teacher'
   if(!who){
    console.warn('athar: signed-in subject unavailable')
    return response({error:'لم تصل بيانات حسابكِ من الموقع. افتحي الرابط من حسابكِ في ChatGPT ثم أعيدي الاتصال.',code:'session'},401)
   }
  }
  step='database'
  const result=await serve(payload,env.DB,who,env.BUCKET)
  return result instanceof Response?result:response(result)
 }catch(e){
  if(/^[\u0600-\u06FF]/.test(e?.message))return response({error:e.message},400)
  console.error('athar: '+step+' '+(String(e?.message).includes('D1_ERROR')?'storage':e?.name==='TypeError'?'type':'unavailable'))
  return response({error:'تعذّر الاتصال بالدفتر الآن. أعيدي المحاولة أو استخدمي نسخة الجهاز.',code:step},503)
 }
}
