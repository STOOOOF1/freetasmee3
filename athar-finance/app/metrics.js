import {ar,lessons,units,fmt,saDate,plan} from './course.js'
export const avg=a=>a.length?Math.round(a.reduce((s,x)=>s+x,0)/a.length):null
export const pct=x=>x==null?'—':ar(x)+'٪'
export function metrics(b,runs,tests){
 const list=plan(b),done=list.filter(x=>b.log[x.id]?.done),final=runs.filter(r=>r.final&&b.students.some(s=>s.id===r.sid)).sort((a,c)=>a.started-c.started)
 function skills(rr){return units.map((title,i)=>{let a=rr.flatMap(x=>x.marks).filter(m=>m.u===i);return {title,i,n:a.length,score:avg(a.map(x=>x.right?100:0))}})}
 const students=b.students.map(s=>{
  const rr=final.filter(r=>r.sid===s.id).map(r=>({...r,title:tests.find(t=>t.id===r.exam)?.title,max:tests.find(t=>t.id===r.exam)?.max})),logs=Object.values(b.log).map(x=>x.marks?.[s.id]).filter(Boolean)
  const score=avg(rr.map(r=>r.score)),pre=rr.find(r=>tests.find(t=>t.id===r.exam)?.kind==='قبلي'),post=rr.filter(r=>tests.find(t=>t.id===r.exam)?.kind==='بعدي'&&r.started>pre?.started).at(-1)
  const sk=skills(rr),weak=sk.filter(a=>a.n&&a.score<b.pass).sort((a,c)=>a.score-c.score)
  const support=weak[0]?lessons[rr.flatMap(r=>r.marks).find(m=>m.u===weak[0].i&&!m.right&&m.l>=0)?.l]?.task||'إعادة التقويم بأسئلة متكافئة.':null
  const attendance=avg(logs.filter(x=>x.st).map(x=>['حاضرة','متأخرة'].includes(x.st)?100:0))
  return {...s,rr,score,pre:pre?.score,post:post?.score,delta:pre&&post?post.score-pre.score:null,attendance,miss:logs.filter(x=>x.st==='غائبة').length,hw:avg(logs.filter(x=>x.hw).map(x=>x.hw==='سلّمت'?100:0)),part:logs.filter(x=>x.part).length,weak,sk,support}
 })
 const active=students.filter(s=>s.score!=null)
 return {students,list,done,skills:skills(final),final,mean:avg(active.map(s=>s.score)),attendance:avg(students.map(s=>s.attendance).filter(x=>x!=null)),merit:active.filter(x=>x.score>=b.merit),support:active.filter(x=>x.score<b.pass||x.weak.length),finished:lessons.filter(l=>list.filter(x=>x.i===l.i).every(x=>b.log[x.id]?.done))}
}
export const tableRows=(m)=>m.students.map(s=>[s.name,pct(s.attendance),pct(s.hw),ar(s.part),pct(s.pre),pct(s.post),s.delta==null?'—':ar(s.delta),pct(s.score)])
export const cols=['الطالبة','حضور','واجب','مشاركة','قبلي','بعدي','الفرق','المتوسط']
export function report(b,m,mode,s=null){
 const base={teacher:b.teacher,school:b.school,group:b.group,principal:b.principal,date:saDate(),parts:[]}
 const put=(heading,lines)=>base.parts.push({heading,lines:lines.length?lines:['لم تُسجّل بيانات بعد.']})
 const summary=['الحصص المنفّذة '+ar(m.done.length)+' من ٥٧، والدروس المكتملة '+ar(m.finished.length)+' من ٢٧.','عدد الطالبات '+ar(m.students.length)+'، وعدد المحاولات المصححة '+ar(m.final.length)+'.','متوسط الاختبارات '+pct(m.mean)+'، ومتوسط الحضور '+pct(m.attendance)+'.']
 if(mode==='plan'){base.title='الخطة الفصلية المقترحة';put('تقويم المدينة المنورة',['من ١٧ يناير إلى ١ يوليو ٢٠٢٧. التوزيع المقترح قابل للتعديل وفق جدول المدرسة.']);for(let w=0;w<19;w++)put('الأسبوع '+ar(w+1),m.list.filter(x=>x.w===w).map(x=>fmt(x.date,true)+'، '+x.title+' — '+x.goal))}
 if(mode==='week'){base.title='خطة التعلّم الأسبوعية';put('الأسبوع '+ar(s+1),m.list.filter(x=>x.w===s).map(x=>fmt(x.date,true)+'، '+x.title+' — '+x.goal+' '+(b.edits[x.id]?.work||'')));put('التقويم والمتابعة',['بطاقة خروج فردية بعد الشرح، ثم تطبيق ثنائي وتصحيح عينة من الإجابات ومتابعة من تحتاج إلى دعم.'])}
 if(mode==='student'){base.title='تقرير تقدّم الطالبة';put(s.name,['الحضور '+pct(s.attendance)+'، تسليم الواجبات '+pct(s.hw)+'، المشاركات '+ar(s.part)+'.','المتوسط '+pct(s.score)+'، القياس القبلي '+pct(s.pre)+'، البعدي '+pct(s.post)+'، فرق النقاط المئوية '+(s.delta==null?'—':ar(s.delta))+'.']);put('الاختبارات',s.rr.map(r=>r.title+'، '+ar(r.points)+' من '+ar(r.max)+'، '+pct(r.score)));put('إتقان الفصول',s.sk.map(v=>v.title+'، '+pct(v.score)));put('المتابعة',[s.support||(!s.rr.length?'يلزم قياس أولي.':'نشاط إثرائي يقارن بين بديلين لتمويل مشروع.'),s.note||''])}
 if(mode==='grades'){base.title='تقرير متابعة الطالبات';put('المؤشرات',summary);put('سجل المتابعة',m.students.map(x=>x.name+'، حضور '+pct(x.attendance)+'، واجبات '+pct(x.hw)+'، مشاركات '+ar(x.part)+'، متوسط '+pct(x.score)));put('القياس القبلي والبعدي',m.students.map(x=>x.name+'، '+pct(x.pre)+' و '+pct(x.post)+'، الفرق بالنقاط المئوية '+(x.delta==null?'—':ar(x.delta))))}
 if(mode==='support'){base.title='خطة الدعم وقياس الأثر';put('معيار المتابعة',['متوسط الاختبارات أو أي فصل دون '+ar(b.pass)+'٪. يعبّر الفرق عن تغير النسبة بالنقاط المئوية بين أول قياس قبلي وآخر قياس بعده.']);for(let x of m.support)put(x.name,[x.weak.map(y=>y.title).join('، ')||'مراجعة شاملة',x.support||'مراجعة فردية وإعادة التقويم.','قبلي '+pct(x.pre)+'، بعدي '+pct(x.post)+'، الفرق '+(x.delta==null?'—':ar(x.delta)),x.note||'']);if(!m.support.length)put('الطالبات المستهدفات',['لا توجد حالات مرصودة حاليًا.'])}
 if(mode==='portfolio'||mode==='public'){base.title='ملف الإنجاز المهني';put('الإدارة المالية في الفصل الدراسي الثاني',summary);put('تنفيذ المقرر',units.map((u,i)=>u+'، '+ar(m.finished.filter(x=>x.u===i).length)+' من '+ar(lessons.filter(x=>x.u===i).length)+' دروس مكتملة.'));if(mode==='portfolio'||m.students.filter(x=>x.rr.length).length>=5)put('تحليل الإتقان',m.skills.map(v=>v.title+'، '+pct(v.score)+' من '+ar(v.n)+' إجابة.'));put('المتابعة والتقويم',['عدد المستحقات لشهادة التميز '+ar(m.merit.length)+'، وعدد الطالبات المقترح دعمهن '+ar(m.support.length)+'.','نسبة التميز المعتمدة في الدفتر '+ar(b.merit)+'٪.']);put('سجل الحصص المنفّذة',m.done.map(x=>fmt(x.date)+'، '+x.title+(mode==='portfolio'&&b.log[x.id]?.note?' — '+b.log[x.id].note:'')));put('الشواهد',mode==='portfolio'?b.evidence.map(x=>fmt(x.date)+'، '+x.title+(x.note?' — '+x.note:'')):['عدد الشواهد الموثقة '+ar(b.evidence.length)+'.']);if(mode==='portfolio'&&b.notes)put('تأمل المعلمة',[b.notes]);if(mode==='public'&&m.students.filter(x=>x.rr.length).length<5)base.parts[0].lines=summary.slice(0,2)}
 return base
}
