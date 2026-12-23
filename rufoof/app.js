const $=id=>document.getElementById(id), q=$('q'),grade=$('grade'),track=$('track'),only=$('only'),modal=$('modal'),contentBox=$('content')
const pdf='https://www.moe.gov.sa/media/uploads/dd/dd9025f42a453285c54fba38480916b20e19bb2d5da658a7fa8231100f5cabae.pdf',service='https://www.moe.gov.sa/ar/services/unified-services-guide/courses'
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'),norm=x=>x.toLowerCase().replace(/[ً-ْـ]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[^a-z0-9ء-ي٠-٩]+/g,' ').trim(),num=n=>n.toLocaleString('ar-SA'),link=(url,s)=>'<a target="_blank" rel="noopener" href="'+encodeURI(url)+'">'+s+' ↗</a>'
const stages=['الكل','الابتدائية','المتوسطة','الثانوية','الطفولة المبكرة','التأهيلية'],stage=g=>g<=6?1:g<=9?2:g<=12?3:g<=15?5:4
const icon=(path,size=23,fill='none')=>'<svg viewBox="0 0 24 24" width="'+size+'" height="'+size+'" fill="'+fill+'" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>',bookmark=on=>icon('M6 3h12v18l-6-4-6 4Z',21,on?'currentColor':'none')
$('fav').insertAdjacentHTML('afterbegin',bookmark(false))
$('home').insertAdjacentHTML('afterbegin',icon('M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',19))
let saved=[],favMode=false,st=0,limit=18,list=[],words=[]
try{saved=JSON.parse(localStorage.rafoof||'[]')}catch{}
const prioritized=['الرياضيات','العلوم','اللغة العربية','القرآن الكريم والدراسات الإسلامية','اللغة الإنجليزية','الدراسات الاجتماعية','المهارات الرقمية','المهارات الحياتية والأسرية','التربية الفنية','الإدارة المالية','صناعة القرار في الأعمال','مبادئ الإدارة','مقدمة في الأعمال','إدارة الفعاليات']
const data=rows.map(([g,t,n,p,h,ids])=>{let labels=ids.flatMap(k=>[books[k][0],...books[k][3].flat()]);return {g,t,n,p,h,ids,labels,txt:norm([n,tracks[t],grades[g],...labels].join(' '))}}).sort((x,y)=>(x.t>19)-(y.t>19)||((prioritized.indexOf(x.n)+1||100)-(prioritized.indexOf(y.n)+1||100))||x.g-y.g||x.t-y.t)
const match=x=>words.every(w=>x.includes(w)),hit=x=>words.length&&words.some(w=>norm(x).includes(w))
function filters(){
 $('tabs').innerHTML=stages.map((s,i)=>'<button class="'+(st===i?'on':'')+'" onclick="switchStage('+i+')">'+s+'</button>').join('')
 let available=data.filter(r=>!st||stage(r.g)==st)
 const populate=(el,arr,label,key)=>{let value=el.value;el.innerHTML='<option value="">'+label+'</option>'+arr.map((s,i)=>available.some(r=>r[key]==i)?'<option value="'+i+'">'+s+'</option>':'').join('');if([...el.options].some(o=>o.value===value))el.value=value}
 populate(grade,grades,'جميع الصفوف','g')
 available=available.filter(r=>!grade.value||r.g==grade.value)
 populate(track,tracks,'جميع المسارات والبرامج','t')
 render()
}
function switchStage(i){st=i;grade.value=track.value='';filters()}
function clearAll(f=false){favMode=f;q.value='';only.checked=false;switchStage(0)}
$('reset').onclick=()=>clearAll(favMode);$('home').onclick=()=>clearAll();$('fav').onclick=()=>clearAll(!favMode)
grade.onchange=filters;track.onchange=only.onchange=q.oninput=()=>render()
function tile(n,i){
 let colors=['#e6f0ff #326ac3','#d9f4e9 #087763','#fff0d8 #ae6419','#e6f3ef #13745e','#f0eaff #7750b9','#ffe9e3 #ba503e']
 let [bg,fg]=colors[i%6].split(' ')
 let symbol=['M3 6h7M6.5 2.5v7M15 6h6M4 15l5 5m0-5-5 5M15 17h6m-3-3v.2m0 5.8v.2','M9 3h6M10 3v7L4 19q-1 2 2 2h12q3 0 2-2l-6-9V3M8 14h8M10 17h.1M14 18h.1','ض','M12 7Q7 4 2 5v14q5-1 10 2 5-3 10-2V5Q17 4 12 7v14','Aa','M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20','M3 4h18v13H3zM12 17v4m-5 0h10'][prioritized.indexOf(n)]||'M4 4q0-2 3-2h12v20H7q-3 0-3-3ZM4 19q0-2 3-2h12M8 7h7M8 11h5'
 return '<span class="tile" style="background:'+bg+';color:'+fg+'">'+(symbol.length<3?symbol:icon(symbol,31))+'</span>'
}
function render(more=false){
 if(!more)limit=18
 words=norm(q.value).split(' ').filter(Boolean)
 $('fav').className=favMode?'on':'';$('home').className=favMode?'':'on'
 let groups=new Map()
 for(let r of data){
 if((favMode&&!saved.includes(r.n))||(st&&stage(r.g)!=st)||(grade.value&&r.g!=grade.value)||(track.value&&r.t!=track.value)||(only.checked&&!r.ids.length)||!match(r.txt))continue
 if(!groups.has(r.n))groups.set(r.n,[])
 groups.get(r.n).push(r)
 }
 list=[...groups.values()].sort((a,b)=>Number(match(norm(b[0].n)))-Number(match(norm(a[0].n)))||Number(b.some(r=>r.ids.length>0))-Number(a.some(r=>r.ids.length>0)))
 $('title').innerHTML=(favMode?'المحفوظات':words.length?'نتائج البحث':'المواد والبرامج')+' <span class="count">'+num(list.length)+'</span>'
 $('grid').innerHTML=list.slice(0,limit).map((rs,i)=>{
 let n=rs[0].n,gs=new Set(rs.map(r=>r.g)),has=rs.some(r=>r.ids.length),on=saved.includes(n),example=words.length&&!match(norm(n))&&rs.flatMap(r=>r.labels).find(x=>match(norm(x)))
 return '<article class="card" onclick="show('+i+')">'+tile(n,prioritized.includes(n)?prioritized.indexOf(n):i)+'<div><h3><button class="go">'+n+'</button></h3><small>'+(gs.size==1?grades[rs[0].g]:'عدد الصفوف والمستويات '+num(gs.size))+' · '+(has?'فهرس متاح':'خطة الوزارة')+'</small>'+(example?'<span class="sub">'+esc(example)+'</span>':'')+'</div><button class="save '+(on?'on':'')+'" aria-label="'+(on?'إلغاء حفظ ':'حفظ ')+n+'" onclick="event.stopPropagation();save('+i+')">'+bookmark(on)+'</button></article>'
 }).join('')||'<div class="empty">'+(favMode&&!saved.length?'اضغط على علامة الحفظ بجانب المادة لتظهر هنا.':'لا توجد نتائج مطابقة. جرّب كلمة أقصر أو امسح الفلاتر.')+'</div>'
 $('next').innerHTML=list.length>limit?'<button class="more" onclick="limit+=24;render(true)">عرض المزيد</button>':''
}
function save(i){let n=list[i][0].n;saved=saved.includes(n)?saved.filter(x=>x!==n):[...saved,n];try{localStorage.rafoof=JSON.stringify(saved)}catch{}render(true)}
function openBox(n,html){$('heading').textContent=n;contentBox.innerHTML=html;modal.showModal();modal.scrollTop=0}
function show(i){
 let rs=list[i],gs=[...new Set(rs.map(r=>r.g))]
 openBox(rs[0].n,'<div class="line"><b>الصف أو المستوى</b><span class="muted">'+(words.length?'النتائج المطابقة للبحث':'اختر لعرض التفاصيل')+'</span></div><select aria-label="اختيار الصف" id="gg">'+gs.map(g=>'<option value="'+g+'">'+grades[g]+'</option>').join('')+'</select><select aria-label="اختيار البرنامج" id="tt"></select><div id="details"></div>')
 const update=()=>{let options=rs.filter(r=>r.g==$('gg').value);$('tt').innerHTML=options.map(r=>'<option value="'+r.t+'">'+tracks[r.t]+'</option>').join('');$('tt').onchange=()=>detail(options.find(r=>r.t==$('tt').value));detail(options[0])}
 $('gg').onchange=update;update()
}
function detail(r){
 let html='<div class="line"><span class="muted">'+(r.h?num(r.h)+' حصة في الخطة السنوية':r.t==19?'مجال تعلّم':'مادة اختيارية')+'</span>'+link(pdf+'#page='+r.p,'دليل الوزارة ص '+num(r.p))+'</div>'
 if(r.t<20&&r.t!==19)html+='<p>'+link(service,'خدمة مقرراتي بوزارة التعليم')+'</p>'
 if(r.n=='المجال الاختياري')html+='<p>'+data.filter(x=>x.p===30&&!x.h).map(x=>x.n).join('، ')+'</p>'
 if(!r.ids.length){html+='<div class="hint">'+(r.t>=19?'هذا بند في خطة الوزارة. تُعرض تفاصيل البرنامج في صفحة الدليل المرتبطة.':'لم يتوفر فهرس موثّق لهذا الاختيار. يمكنك مراجعة الدليل أو خدمة مقرراتي.')+'</div>'}
 else{
 html+='<h3>فهرس الموضوعات</h3><p class="muted">العناوين من منصة سهل وقد تختلف حسب الطبعة. افتح الوحدة لعرض دروسها.</p>'
 let tags=words.filter(w=>!norm([r.n,grades[r.g],tracks[r.t]].join(' ')).includes(w)),matches=x=>tags.length&&tags.some(w=>norm(x).includes(w))
 for(let k of r.ids){
 let [name,url,term,chapters]=books[k]
 html+='<div class="book"><div class="line"><b>'+esc(name)+(term?' · الفصل '+(term==1?'الأول':'الثاني'):'')+'</b>'+link(url,'الفهرس في سهل')+'</div>'
 for(let [c,...lessons] of chapters){
 let label=matches(c)?'<mark>'+esc(c)+'</mark>':esc(c)
 html+=lessons.length?'<details '+(matches(c)||lessons.some(matches)?'open':'')+'><summary>'+label+'</summary><ol>'+lessons.map(l=>'<li dir="auto">'+(matches(l)?'<mark>'+esc(l)+'</mark>':esc(l))+'</li>').join('')+'</ol></details>':'<h3>'+label+'</h3>'
 }
 html+='</div>'
 }
 }
 $('details').innerHTML=html
 let first=$('details').querySelector('mark');if(first)first.scrollIntoView({block:'center'})
}
$('info').onclick=()=>openBox('المصادر والتغطية','<h3>الخطط الدراسية</h3><p>أسماء المواد والبرامج والصفوف والحصص من '+link(pdf,'دليل وزارة التعليم، الإصدار الخامس')+'، الصفحات ١٨–٦٥ و٧٠–٧٥ و٧٩. الأعداد تعكس جداول الخطة، وقد تختلف عند التطبيق. تشمل القائمة مجالات تعلم وأنشطة ومواد اختيارية.</p><h3>عناوين الوحدات والدروس</h3><p>طوبقت فهارس ٢٢٥ كتابًا من '+link('https://sahl.io/sa','منصة سهل التعليمية')+' مع المواد بحسب الصف والعنوان. هذه فهارس مساندة مستقلة عن الوزارة، وقد تختلف الطبعة أو تغطية الفصول. لا تشمل كل الكتب أو الأنشطة. يظهر «فهرس متاح» عند توفر فهرس لاختيار واحد على الأقل داخل المادة.</p><p>للاطلاع على النسخة المعتمدة، راجع '+link(service,'مقرراتي')+' وقد يلزم تسجيل الدخول.</p><p class="muted">المحفوظات تخص هذا المتصفح. آخر تجميع في ٢٤ ديسمبر ٢٠٢٦.</p>')
filters()
