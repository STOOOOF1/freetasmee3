import {bank} from './bank.js'
const uid=()=>crypto.randomUUID()
function shuffle(items){let a=items.slice();for(let i=a.length-1;i>0;i--){let j=crypto.getRandomValues(new Uint32Array(1))[0]%(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
const ok=(cond,msg='تعذّر التحقق من البيانات')=>{if(!cond)throw new Error(msg)}
function grade(run,test,now){
 const r=JSON.parse(run.data),c=JSON.parse(test.cfg)
 const final=!!(r.sent||test.closed||now>=r.until)
 let marks=r.sheet.map(([i,index],k)=>({l:c.pool[i].l,u:c.pool[i].u,right:index[r.picks[k]]===0,question:c.pool[i].q,reply:c.pool[i].opts[index[r.picks[k]]]||'دون إجابة',answer:c.pool[i].opts[0]}))
 let n=marks.filter(x=>x.right).length
 return {id:run.id,exam:run.exam,sid:run.sid,started:r.started,until:r.until,final,flags:r.flags,answered:r.picks.length,total:marks.length,n,marks,score:Math.round(100*n/marks.length),points:Math.round(c.max*n/marks.length*100)/100}
}
export async function serve(b,db,who,bucket){
 const now=Date.now(),cmd=b.action
 const sql=(s,...a)=>db.prepare(s).bind(...a),one=(...a)=>sql(...a).first(),all=async(...a)=>(await sql(...a).all()).results,write=async(...a)=>(await sql(...a).run()).meta.changes
 if(cmd==='view'){
  const p=await one('SELECT payload FROM shares WHERE id=? AND expiry>?',b.id,now);ok(p,'انتهت صلاحية هذا الرابط أو ألغته المعلمة.');return JSON.parse(p.payload)
 }
 if(['info','start','answer','flag','finish'].includes(cmd)){
  const t=await one('SELECT * FROM tests WHERE id=?',b.id);ok(t,'الرابط غير صالح.')
  const c=JSON.parse(t.cfg)
  const closed=t.closed||now>=c.end
  if(cmd==='info')return {title:c.title,begin:c.begin,end:c.end,mins:c.mins,count:c.count,max:c.max,closed:!!closed,now}
  ok(typeof b.device==='string'&&b.device.length===36,'تعذّر تحديد جلسة الاختبار.')
  const a=await one('SELECT data FROM books WHERE owner=?',t.owner)
  const s=a&&JSON.parse(a.data).students.find(x=>x.code===b.code&&x.code.length>=10)
  ok(s,'تحققي من رمز الطالبة المخصص لكِ.')
  const id=t.id+'_'+s.id
  if(cmd==='start'&&now>=c.begin&&!closed){
   const sheet=shuffle(c.pool.map((_,i)=>i)).slice(0,c.count).map(i=>[i,shuffle([0,1,2,3])])
   const d={sheet,started:now,until:Math.min(now+c.mins*60000,c.end),picks:[],flags:[]}
   await write('INSERT OR IGNORE INTO runs (id,exam,sid,device,data) VALUES(?,?,?,?,?)',id,t.id,s.id,b.device,JSON.stringify(d))
  }
  for(let k=0;k<4;k++){
   const r=await one('SELECT * FROM runs WHERE id=?',id)
   ok(r,closed?'أُغلق الاختبار.':'لم يبدأ الاختبار بعد.')
   ok(r.device===b.device,'بدأت المحاولة على جهاز أو متصفح آخر. راجعي المعلمة.')
   let d=JSON.parse(r.data),at=d.picks.length
   const result=()=>({done:true,now,score:grade(r,t,now).points,max:c.max,answered:d.picks.length})
   if(d.sent||closed||d.until<=now)return result()
   if(cmd==='answer'&&b.at===at){ok([0,1,2,3].includes(b.choice));d.picks.push(b.choice);if(d.picks.length===d.sheet.length)d.sent=now}
   if(cmd==='finish')d.sent=now
   if(cmd==='flag'&&d.flags.length<80&&['مغادرة الصفحة','محاولة نسخ','خروج من ملء الشاشة'].includes(b.reason))d.flags.push({time:now,reason:b.reason})
   if(cmd!=='start'){
    r.data=JSON.stringify(d)
    if(!await write('UPDATE runs SET data=?,v=v+1 WHERE id=? AND v=? AND device=?',r.data,id,r.v,b.device)) continue
   }
   if(d.sent)return result()
   const [i,keys]=d.sheet[d.picks.length],item=c.pool[i]
   return {now,until:d.until,at:d.picks.length,count:c.count,q:item.q,opts:keys.map(j=>item.opts[j])}
  }
  throw Error('يرجى إعادة المحاولة.')
 }
 ok(who,'دخول المعلمة يتطلب تسجيل الدخول بحساب مالكة الموقع.')
 // Keep the supplied question set on the original instructor's book. Invited
 // accounts never get that bank when they open the root instead of an exam.
 if(cmd==='load'||cmd==='create'){
  const principal=await one('SELECT owner FROM books ORDER BY rowid ASC LIMIT 1')
  if(principal&&principal.owner!==who){
   if(cmd==='create')throw Error('افتحي رابط الاختبار الذي أرسلته المعلمة.')
   return {book:null,v:0,tests:[],runs:[],shares:[],bank:[],visitor:true}
  }
 }else{
  const principal=await one('SELECT owner FROM books ORDER BY rowid ASC LIMIT 1')
  ok(!principal||principal.owner===who,'هذا الدفتر خاص بالمعلمة.')
 }
 if(cmd==='load'){
  const book=await one('SELECT * FROM books WHERE owner=?',who)
  const tests=await all('SELECT * FROM tests WHERE owner=? ORDER BY rowid DESC',who)
  const runs=await all('SELECT r.* FROM runs r JOIN tests t ON t.id=r.exam WHERE t.owner=?',who)
  const shares=await all('SELECT id,expiry FROM shares WHERE owner=? AND expiry>? ORDER BY rowid DESC',who,now)
  return {book:book?JSON.parse(book.data):null,v:book?.v||0,tests:tests.map(t=>{let {pool,...c}=JSON.parse(t.cfg);return {...c,id:t.id,closed:!!t.closed}}),runs:runs.map(r=>grade(r,tests.find(t=>t.id===r.exam),now)),shares,bank}
 }
 if(cmd==='save'){
  const data=JSON.stringify(b.book)
  ok(new TextEncoder().encode(data).length<1550000&&Array.isArray(b.book.students),'تجاوز السجل السعة المسموحة.')
  const changed=b.v===0?await write('INSERT OR IGNORE INTO books(owner,data,v) VALUES(?,?,1)',who,data):await write('UPDATE books SET v=v+1,data=? WHERE owner=? AND v=?',data,who,b.v)
  ok(changed,'تغيرت البيانات في نافذة أخرى. حدّثي الصفحة ثم أعيدي المحاولة.')
  return {v:b.v+1}
 }
 if(cmd==='create'){
  const {title,begin,end,count,mins,max,kind,unit,ids,extra}=b.cfg
  ok(title.trim().length&&title.length<130&&Number.isSafeInteger(begin)&&Number.isSafeInteger(end)&&end>now&&end>begin&&Number.isInteger(mins)&&mins>=1&&mins<=240&&max>0&&max<=500,'راجعي مدة الاختبار ووقت الإغلاق والدرجة.')
  const pool=[...new Set(ids)].map(i=>bank[i]).concat(extra)
  ok(pool.length<=160&&pool.every(x=>x&&x.q?.trim()&&x.opts?.length===4&&new Set(x.opts).size===4&&x.opts.every(y=>y.trim()))&&Number.isInteger(count)&&count<=pool.length&&count>0,'راجعي عدد الأسئلة والخيارات. يجب أن تكون الخيارات مختلفة.')
  const id=uid()
  await write('INSERT INTO tests(id,owner,cfg) VALUES(?,?,?)',id,who,JSON.stringify({title,begin,end,count,mins,max,kind,unit,pool}))
  return {id}
 }
 if(cmd==='close'){await write('UPDATE tests SET closed=1 WHERE id=? AND owner=?',b.id,who);return {}}
 if(cmd==='reset'){await write('DELETE FROM runs WHERE id=? AND exam IN (SELECT id FROM tests WHERE owner=?)',b.id,who);return {}}
 if(cmd==='share'){
  const id=uid(),expiry=now+30*86400000
  ok(JSON.stringify(b.payload).length<170000)
  await write('INSERT INTO shares(id,owner,expiry,payload) VALUES(?,?,?,?)',id,who,expiry,JSON.stringify(b.payload))
  return {id,expiry}
 }
 if(cmd==='revoke'){await write('DELETE FROM shares WHERE id=? AND owner=?',b.id,who);return {}}
 if(cmd==='upload'){
  ok(['application/pdf','image/png','image/jpeg','image/webp'].includes(b.type)&&b.file.length<5600000,'الملف يتجاوز ٤ ميغابايت أو صيغته غير مدعومة.')
  const id=uid(),bytes=Uint8Array.from(atob(b.file),x=>x.charCodeAt(0))
  await bucket.put(who+'/'+id,bytes,{httpMetadata:{contentType:b.type}});return {id}
 }
 if(cmd==='file'){
  ok(/^[a-f0-9-]{36}$/.test(b.id));const obj=await bucket.get(who+'/'+b.id);ok(obj,'تعذر العثور على الملف.')
  return new Response(obj.body,{headers:{'Content-Type':obj.httpMetadata.contentType,'Content-Disposition':'attachment','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}})
 }
 if(cmd==='removeFile'){ok(/^[a-f0-9-]{36}$/.test(b.id));await bucket.delete(who+'/'+b.id);return {}}
 throw Error('طلب غير صالح.')
}
