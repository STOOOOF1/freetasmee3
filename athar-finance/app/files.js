import {ar,slides,units,lessons,fmt} from './course.js'
export function download(file,name){
 const a=document.createElement('a'),url=URL.createObjectURL(file);a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)
}
export const csv=(rows,name)=>download(new Blob(['\ufeff'+rows.map(row=>row.map(a=>'"'+String(a??'').replace(/^([\s]*[=+@-])/,"'$1").replaceAll('"','""')+'"').join(',')).join('\r\n')],{type:'text/csv;charset=utf-8;'}),name+'.csv')
export async function ppt(l,b,art){
 const P=(await import('pptxgenjs')).default,p=new P()
 p.layout='LAYOUT_WIDE';p.author=b.teacher;p.title=l.title;p.subject='الإدارة المالية';p.theme={headFontFace:'Arial',bodyFontFace:'Arial',lang:'ar-SA'}
 const picture=art||await hero()
 slides(l,b).forEach(([title,content],i)=>{
  const s=p.addSlide(),cover=!i
  s.background={color:cover?'FCE2E0':(i===4||i===7?'EDF7F3':i%2?'FFF8F8':'F7F4FD')}
  const txt=(t,x,y,w,h,size,color='4B334D',bold=false,n='Text')=>s.addText(t,{objectName:n,x,y,w,h,fontFace:'Arial',fontSize:size,align:'right',rtlMode:true,lang:'ar-SA',color,bold,margin:0,fit:'shrink',valign:'middle',breakLine:false})
  if(cover)s.addImage({data:picture,x:0,y:0,w:13.333,h:7.5})
  txt(cover?'الإدارة المالية    '+ar(l.num):l.title,cover?6.65:.75,.63,cover?5.94:11.83,.64,18,'924867',true)
  txt(title,cover?6.95:.75,cover?1.52:1.66,cover?5.64:11.83,cover?3.4:1.02,cover?41:35,'492D48',true,'Title')
  txt(content,cover?6.8:.75,cover?5.23:2.96,cover?5.79:11.83,cover?1.1:3,cover?21:28,'523E56',false,cover?'Subtitle':'Text')
  if(i)txt('الإدارة المالية    '+ar(l.num)+'     '+ar(i+1)+' / ٨',.75,6.46,11.83,.55,14,'905375')
  s.addNotes([['ابدئي بموقف من واقع الطالبات.','اطلبي من طالبة إعادة صياغة الهدف.','اطلبي مثالًا يوضح المصطلح.','اتركي دقيقة للتفكير قبل عرض الحل.','راجعي الافتراضات ثم اطلبي التحقق من النتيجة.','تتبادل كل طالبتين دور الشرح والمراجعة.','اجمعي إجابات فردية قبل الانتقال.','سجلي من تحتاج إلى نشاط إضافي.'][i],'المرجع التعليمي لموضوع الدرس هو الإدارة المالية، مسار إدارة الأعمال، '+units[l.u]+'، '+l.num+'. الحالات والأرقام افتراضية للتدريب.','https://openstax.org/details/books/principles-finance'])
 })
 return p.write({outputType:'blob',compression:true})
}
async function hero(){let im=new Image();im.src='/bloom.jpg';await im.decode();let c=document.createElement('canvas');c.width=1600;c.height=900;let g=c.getContext('2d');g.fillStyle='#FCE2E0';g.fillRect(0,0,1600,900);g.drawImage(im,0,0,im.width,im.height,0,0,1600,900);let gr=g.createLinearGradient(535,0,925,0);gr.addColorStop(0,'#fce2e000');gr.addColorStop(1,'#fce2e0');g.fillStyle=gr;g.fillRect(520,0,1080,900);return c.toDataURL('image/jpeg',.9)}
export async function decks(b){
 const Z=(await import('jszip')).default,z=new Z(),art=await hero()
 for(const l of lessons)z.file(l.num+' '+l.title+'.pptx',await ppt(l,b,art))
 download(await z.generateAsync({type:'blob'}),'عروض_الإدارة_المالية.zip')
}
async function pdfKit(){
 await Promise.all([document.fonts.load('500 30px Tajawal'),document.fonts.load('700 35px Tajawal'),document.fonts.load('700 66px Amiri')])
 const {PDFDocument}=await import('pdf-lib'),doc=await PDFDocument.create()
 let c=document.createElement('canvas'),g=c.getContext('2d')
 const fresh=(land=false)=>{c.width=land?1754:1240;c.height=land?1240:1754;g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.direction='rtl'}
 function label(t,x,y,size=31,color='#453047',align='right',bold=false,w=1060,amiri=false){
  g.fillStyle=color;g.textAlign=align;g.font=(bold?'700 ':'500 ')+size+'px '+(amiri?'Amiri':'Tajawal');g.fillText(String(t),x,y,w)
 }
 const add=async()=>{let p=doc.addPage(c.width>c.height?[841.89,595.28]:[595.28,841.89]),image=await doc.embedJpg(c.toDataURL('image/jpeg',.95));p.drawImage(image,{x:0,y:0,width:p.getWidth(),height:p.getHeight()})}
 const save=async name=>download(new Blob([await doc.save()],{type:'application/pdf'}),name+'.pdf')
 return {g,label,fresh,save,add}
}
export async function pdf(d){
 const {g,label,fresh,save,add}=await pdfKit();let page=0,y=0
 function header(){
  page++;fresh();g.fillStyle='#fbeef2';g.fillRect(0,0,1240,252);label(d.school,1150,66,28,'#834969');label('أثَر',90,74,48,'#a34c70','left',true,180,true);label(d.title,1150,151,56,'#542a4a','right',true);label('الإدارة المالية    /    '+d.group+'    /    الفصل الثاني ١٤٤٨ هـ',1150,214,29)
  label('المعلمة '+d.teacher,1140,1680,28,'#84435d');label('مديرة المدرسة '+d.principal,620,1680,28,'#84435d','center');label(ar(page),94,1680,26,'#84435d','left');g.fillStyle='#ecd7e1';g.fillRect(90,1610,1060,2);y=314
 }
 header()
 for(const p of d.parts){
  if(y>1450){await add();header()}
  label(p.heading,1140,y,36,'#974765','right',true);y+=55
  for(const line of p.lines.filter(Boolean)){
   g.font='500 31px Tajawal';let s='',lines=[]
   for(let w of String(line).split(/\s+/)){if(g.measureText(s+' '+w).width>1030&&s){lines.push(s);s=''}s+=(s?' ':'')+w}lines.push(s)
   for(let str of lines){if(y>1560){await add();header();label(p.heading,1140,y,34,'#974765','right',true);y+=55}label(str,1140,y);y+=46}y+=15
  }y+=33
 }
 await add();await save(d.title)
}
export async function cert(b,ss){
 const {g,label,fresh,save,add}=await pdfKit()
 for(const s of ss){
  fresh(true);g.fillStyle='#fff9f9';g.fillRect(0,0,1754,1240)
  for(let [w,r,col] of [[7,42,'#ab5875'],[2,63,'#c89558']]){g.lineWidth=w;g.strokeStyle=col;g.strokeRect(r,r,1754-2*r,1240-2*r)}
  const center=(t,y,z,color='#532f49',art=false)=>label(t,877,y,z,color,'center',true,1490,art)
  center(b.school,169,42);center('شهادة تميّز',380,124,'#9b4365',true)
  center('تقدّم المعلمة '+b.teacher+' هذه الشهادة للطالبة',488,43)
  center(s.name,661,92,'#8c4764',true)
  center('تقديرًا لتميّزها في اختبارات الإدارة المالية بمتوسط '+pct2(s.score),794,44)
  center(b.group+'     /     الفصل الدراسي الثاني ١٤٤٨ هـ',887,37)
  label('المعلمة '+b.teacher,1500,1060,36,'#8d4361','right',true,615);label('مديرة المدرسة '+b.principal,250,1060,36,'#8d4361','left',true,615)
  await add()
 }
 await save(ss.length>1?'شهادات التميز':'شهادة '+ss[0].name)
}
function pct2(n){return ar(n)+'٪'}
