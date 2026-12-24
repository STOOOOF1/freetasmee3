import {DatabaseSync} from 'node:sqlite'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {serve} from '../app/api/service.js'
import {plan,lessons,weeks,blank,holiday,slides} from '../app/course.js'
import {metrics,report} from '../app/metrics.js'
import {bank} from '../app/api/bank.js'
const db=new DatabaseSync(':memory:')
db.exec(fs.readFileSync('drizzle/0000_aspiring_makkari.sql','utf8'))
const client={prepare:s=>({bind:(...args)=>({first:()=>db.prepare(s).get(...args),all:()=>({results:db.prepare(s).all(...args)}),run:()=>({meta:db.prepare(s).run(...args)})})})}
const teacher=(action,params={})=>serve({action,...params},client,'teacher')
const guest=(action,params={})=>serve({action,...params},client,null)
const book={...blank,students:[{id:'a',code:'LTEST012345678',name:'طالبة تجريبية'}],notes:'ملاحظة خاصة'}
assert.equal(plan(book).length,57);assert.equal(weeks.length,19)
assert.equal(new Set(plan(book).map(x=>x.date)).size,57)
assert(plan(book).every(x=>!holiday(x.date)&&x.title&&x.goal))
assert.equal(lessons.length,27);assert(lessons.every(l=>slides(l,book).length===8&&slides(l,book).flat().every(Boolean)))
assert.equal(bank.length,54);assert(bank.every(q=>q.opts.length===4&&new Set(q.opts).size===4))
await assert.rejects(guest('load'));await assert.rejects(guest('save',{book,v:0}));await teacher('save',{book,v:0});await assert.rejects(teacher('save',{book,v:0}))
const cfg={title:'اختبار',count:3,max:20,begin:Date.now()-100,end:Date.now()+360000,mins:2,kind:'قبلي',unit:-1,ids:[0,1,2,3],extra:[]}
for(const kind of ['قبلي','بعدي']){
 const {id}=await teacher('create',{cfg:{...cfg,kind}})
 const key={id,device:crypto.randomUUID(),code:book.students[0].code}
 await assert.rejects(guest('start',{...key,code:'incorrect123456'}))
 let response=await guest('start',key)
 assert.equal(response.at,0);assert(!response.sheet&&!response.picks&&!response.answer&&!response.pool)
 await assert.rejects(guest('start',{...key,device:crypto.randomUUID()}))
 await guest('flag',{...key,reason:'مغادرة الصفحة'})
 for(let i=0;i<3;i++){
 let correct=bank.find(q=>q.q===response.q).opts[0],choice=response.opts.indexOf(correct)
 if(kind==='قبلي')choice=(choice+1)%4
 response=await guest('answer',{...key,at:i,choice})
 if(i===0)assert.equal((await guest('answer',{...key,at:i,choice})).at,1)
 }
 assert(response.done);assert.equal(response.score,kind==='قبلي'?0:20);assert((await guest('start',key)).done)
}
const result=await teacher('load')
assert(result.runs.every(x=>x.flags.length===1))
const m=metrics(book,result.runs,result.tests);assert.equal(m.students[0].delta,100)
assert.equal(m.students[0].score,50)
const {id}=await teacher('share',{payload:report(book,m,'public')})
let text=JSON.stringify(await guest('view',{id}));assert(!text.includes(book.students[0].name)&&!text.includes(book.notes)&&!text.includes(book.students[0].code));await teacher('revoke',{id});await assert.rejects(guest('view',{id}))
const late=await teacher('create',{cfg}),k={id:late.id,code:book.students[0].code,device:crypto.randomUUID()}
await guest('start',k);const time=Date.now;Date.now=()=>time()+121000;assert.equal((await guest('answer',{...k,at:0,choice:0})).answered,0);Date.now=time
console.log('Calendar, content, permissions, concurrent edits, device limits, duplicate answers, timing, grade calculation, private fields and revocation passed')
import {bookOwner} from '../app/api/identity.js'
const h=new Headers({'oai-authenticated-user-id':'teacher'})
assert.equal(bookOwner(h,null),'teacher')
assert.equal(bookOwner(new Headers(),{userId:'teacher',email:'changed@example.invalid'}),'teacher')
assert.equal(bookOwner(new Headers(),null),null)
assert.equal(bookOwner(new Headers({'oai-authenticated-user-email':'teacher@example.invalid'}),null),null)
const another=await serve({action:'load'},client,'another')
assert.equal(another.book,null); assert.equal(another.tests.length,0); assert.equal(another.runs.length,0)
const original=await serve({action:'load'},client,bookOwner(h,null))
assert.equal(original.book.students.length,1)
console.log('Identity without matching email and separation of authenticated records passed')
