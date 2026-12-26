{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const store={get(k){try{return localStorage.getItem('raf5-'+k)}catch{return null}},set(k,v){try{localStorage.setItem('raf5-'+k,v)}catch{}}};
const wait=ms=>new Promise(r=>setTimeout(r,ms));

/* ---------- وصف الأفكار ---------- */
const IDEAS=[
 {n:'أضئ لافتتك',one:'شارع ليلي فيه محل مطفأ. يكتب صاحب المحل اسمه، فيرتفع الباب وتُضاء لافتته باسمه.',
  rest:['يدخل من الباب فيجد منيوه يعمل على جوال داخل المحل.','يخرج إلى الرصيف: سيارة واقفة تطلب، وهذه ميزة الاستلام في السيارة.','السعر مكتوب على باب المحل، وزر الواتساب مفتاح الإضاءة.'],
  plus:'أول ما يراه الزائر اسم محله هو، لا اسمنا. ولكل محل رابط باسمه.',minus:'نحتاج مشهدًا لكل نوع: مطعم وكافيه وبوفيه. والأسماء الطويلة تصغر على اللافتة.',fit:'أن يشعر صاحب المحل من أول ثانية أن الصفحة له.'},
 {n:'طبقة طبقة',one:'برجر يتفكك مع التمرير، وكل طبقة ميزة من المنتج، ثم يعود قطعة واحدة بسعر واحد.',
  rest:['كل طبقة تقف وحدها وتشرح ميزتها بصورة كبيرة.','في الختام تهبط الطبقات فوق بعضها، ويظهر 299 ريالًا.','للكافيه كوب يتفكك، وللبوفيه ساندوتش.'],
  plus:'تشرح كل ما يشمله السعر في صورة واحدة تُفهم بلا قراءة.',minus:'الزائر يشاهد ولا يفعل شيئًا بيده، وصورها كثيرة.',fit:'أن يفهم كل ما يشمله السعر بصورة واحدة.'},
 {n:'محلك من فوق',one:'محل كامل مصغّر. يلمس الزائر الطاولة أو الكاشير أو السيارة، فيقترب المشهد ويشرح ما يفعله رف هناك.',
  rest:['جولة تلقائية تتبع طلبًا واحدًا من الطاولة إلى المطبخ إلى الكاشير.','اسم المحل على جدار المحل المصغّر.','السعر لوحة على الرصيف، والأسئلة عند الكاشير.'],
  plus:'أوضح شرح للمنتج، لأن صاحب المحل يرى مكان كل ميزة في محله.',minus:'هادئة، فلا تخطف الانتباه في أول ثانية مثل الفكرة 1.',fit:'أن يفهم المنتج من لا يعرف التقنية أصلًا.'},
 {n:'زحمة الواتساب',one:'رسائل الزبائن تتساقط وتتراكم حتى تملأ الشاشة. يضغط زرًا واحدًا، فتصير ثلاثة طلبات مرتبة.',
  rest:['تتغير الزحمة في كل قسم: أسئلة أسعار، ثم صور منيو قديمة، ثم مكالمات.','كل ضغطة على الزر ترتّب مشكلة وتكشف ميزتها.','ينتهي الموقع بشاشة هادئة فيها السعر وحده.'],
  plus:'تلمس تعبًا يعرفه صاحب المحل كل ليلة، وتبقى في الذاكرة لأنها طريفة.',minus:'الطرافة لا تناسب كل ذوق، والنكتة تُقال مرة واحدة.',fit:'أن يبتسم ويتذكر الصفحة بعد يومين.'},
 {n:'الورقة القديمة',one:'ورقة أسعار مشطوبة بالقلم. يسحبها الزائر من زاويتها، فيظهر المنيو الجديد تحتها.',
  rest:['كل قسم ورقة قديمة تُسحب: ورقة أسعار، ثم دفتر طلبات، ثم فاتورة بخط اليد.','تحت كل ورقة بديلها الرقمي يعمل.','آخر ورقة تحتها السعر.'],
  plus:'تقول الفكرة كلها بحركة إصبع واحدة، وهي أخف الأفكار على الجوال.',minus:'تخاطب من عنده منيو ورقي أكثر من غيره.',fit:'أن يقتنع من عنده منيو ورقي مشطوب.'}];
let choice=0;
$$('.info').forEach(d=>{const i=+d.dataset.i,x=IDEAS[i-1];d.innerHTML=`<div><h2><span>${i}</span>${x.n}</h2><p class="one">${x.one}</p><div class="pc"><p><b>قوتها:</b> ${x.plus}</p><p><b>ثمنها:</b> ${x.minus}</p></div><button class="act pickb" data-p="${i}" aria-pressed="false">أختار الفكرة ${i}</button></div><div><h3>كيف تكمل بقية الصفحة</h3><ul>${x.rest.map(r=>`<li>${r}</li>`).join('')}</ul></div>`});
$('#rows').innerHTML=IDEAS.map((x,i)=>`<div><b>${i+1}. ${x.n}</b><span>${x.fit}</span><button class="act pickb" style="margin:0;padding-inline:14px" data-p="${i+1}" aria-pressed="false">أختارها</button></div>`).join('');
function pick(n){choice=n;$$('[data-p]').forEach(b=>{const on=+b.dataset.p===n;b.setAttribute('aria-pressed',on)});$('#bart').textContent=`اخترت الفكرة ${n}: ${IDEAS[n-1].n}`;$('#cpy').textContent='انسخ اختيارك';$('#barb').classList.add('on');store.set('pick',n)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(b)pick(+b.dataset.p)});
$('#cpy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(`أعتمد الفكرة ${choice}: ${IDEAS[choice-1].n}`);$('#cpy').textContent='نُسخ، الصقه في المحادثة'}catch{$('#cpy').textContent=`أرسل لي الرقم ${choice}`}});

/* ---------- التبويب النشط، وتحميل الصور عند الاقتراب ---------- */
const secs=$$('[id^=i]').filter(e=>/^i\d$/.test(e.id)),tabs=$$('.tabs a');
function tab(){let k=0;secs.forEach((s,i)=>{if(s.getBoundingClientRect().top<innerHeight*.5)k=i});tabs.forEach((t,i)=>{t.classList.toggle('on',i===k);t.toggleAttribute('aria-current',i===k)})}
addEventListener('scroll',tab,{passive:true});tab();
const near=(el,fn,m='900px')=>{const o=new IntersectionObserver(e=>{if(e[0].isIntersecting){o.disconnect();fn()}},{rootMargin:m});o.observe(el)};
$$('img[data-src]').forEach(i=>near(i.closest('section'),()=>{i.src=i.dataset.src}));

/* ---------- 1: اللافتة ---------- */
{
  const sc=$('#scene'),st=$('#i1'),ne=$('#neon'),re=$('#refl'),inp=$('#nm'),N=7,fr=[];
  for(let i=0;i<N;i++){const im=new Image();im.alt='';im.src=`img/s${i}.webp`;if(!i)im.className='on';sc.insertBefore(im,sc.firstChild);fr.push(im)}
  const show=k=>fr.forEach((f,i)=>f.classList.toggle('on',i===k));
  const fit=t=>{ne.textContent=re.textContent=t;ne.style.fontSize='8cqh';const r=ne.scrollWidth,w=ne.clientWidth;const c=document.createElement('canvas').getContext('2d');c.font='800 100px Tajawal';const tw=c.measureText(t).width/100,h=sc.clientHeight*.08,k=Math.min(1,w*.9/(tw*h));ne.style.fontSize=8*k+'cqh';re.style.fontSize=9*Math.max(k,.7)+'cqh'};
  let id=0;
  async function light(t){const me=++id;st.classList.remove('lit');fit(t);show(0);$('#h1t').textContent='لحظة، نفتح المحل';
    if(!calm){for(let i=1;i<N;i++){await wait(i===1?260:150);if(me!==id)return;show(i)}await wait(260)}else show(N-1);
    if(me!==id)return;st.classList.add('lit');$('#h1t').textContent='هكذا يراه عميلك';$('#b1').textContent='أعد الإضاءة'}
  $('#f1').addEventListener('submit',e=>{e.preventDefault();const t=inp.value.trim().replace(/\s+/g,' ')||'مطعم محلك';store.set('name',t);inp.blur();light(t)});
  inp.value=store.get('name')||'';
  const CO=[['#FF4D5E','أحمر'],['#FFB02E','كهرماني'],['#3DF2C0','نعناعي'],['#7C8BFF','أزرق']];
  $('.sw').innerHTML=CO.map((c,i)=>`<button type="button" style="--c:${c[0]}" aria-label="${c[1]}" aria-pressed="${!i}"></button>`).join('');
  $$('.sw button').forEach((b,i)=>b.addEventListener('click',()=>{st.style.setProperty('--neon',CO[i][0]);$$('.sw button').forEach(x=>x.setAttribute('aria-pressed',x===b))}));
  document.fonts.load('800 40px Tajawal','محل').then(()=>fit('اسم محلك'));addEventListener('resize',()=>fit(ne.textContent));
}

/* ---------- 2: البرجر ---------- */
{
  const N=30,box=$('#i2'),cv=$('#bc'),g=cv.getContext('2d'),F=[];let shown=-1;
  const L=[[.12,'المنيو بالصور'],[.315,'ثلاث لغات'],[.42,'السلة والكوبونات'],[.545,'الاستلام في السيارة'],[.655,'الطلب يصلك واتساب'],[.785,'إدارة الطلبات'],[.905,'لوحة تحكم لك']];
  const lb=L.map(([y,t])=>{const e=document.createElement('p');e.className='lb';e.textContent=t;$('#lbs').append(e);return e});
  let W,H,bw,bh,bx,by;
  function size(){const d=Math.min(devicePixelRatio||1,2);W=cv.clientWidth;H=cv.clientHeight;cv.width=W*d;cv.height=H*d;g.setTransform(d,0,0,d,0,0);const top=74,bot=64;bh=Math.min(H-top-bot,(W<700?W*.88:W*.5)/.6);bw=bh*.6;by=top+(H-top-bot-bh)/2;bx=W<700?-bw*.17:(W-bw)/2;
    lb.forEach((e,i)=>{const y=by+bh*L[i][0],right=W>=700&&i%2===0;e.classList.toggle('r',right);e.style.top=y+'px';const edge=bx+bw*(right?.5+.34:W<700?.5+.33:.5-.34);if(W<700){e.classList.add('r');e.style.left=edge+'px';e.style.right='10px';e.style.direction='rtl';e.style.justifyContent='flex-end';e.style.setProperty('--ln','18px')}else if(right){e.style.left=edge+'px';e.style.right='auto';e.style.setProperty('--ln','70px')}else{e.style.right=W-edge+'px';e.style.left='auto';e.style.setProperty('--ln','70px')}});shown=-1;draw()}
  function draw(){const r=box.getBoundingClientRect(),p=Math.min(Math.max((54-r.top)/(r.height-innerHeight),0),1),q=Math.min(Math.max((p-.06)/.5,0),1),k=Math.round((calm?1:q)*(N-1));
    if(F[k]?.complete&&F[k].naturalWidth&&k!==shown){shown=k;g.clearRect(0,0,W,H);const m=q,cx=W<700?bx*m+(W-bw)/2*(1-m):bx;g.drawImage(F[k],cx,by,bw,bh)}
    else if(shown>=0&&W<700&&F[shown]&&q<1&&q>0){g.clearRect(0,0,W,H);g.drawImage(F[shown],bx*q+(W-bw)/2*(1-q),by,bw,bh)}
    $('#h2t').style.opacity=q>.12&&q<1.1?0:1;$('#cue').style.opacity=p>.03?0:1;lb.forEach((e,i)=>e.classList.toggle('on',calm||p>.56+i*.035));$('#sumb').classList.toggle('on',calm||p>.84)}
  near(box,()=>{for(let i=0;i<N;i++){const im=new Image();im.onload=()=>{shown=-1;draw()};im.src=`img/b${String(i).padStart(2,'0')}.webp`;F.push(im)}size()});
  addEventListener('scroll',()=>{const r=box.getBoundingClientRect();if(F.length&&r.top<innerHeight&&r.bottom>0)requestAnimationFrame(draw)},{passive:true});addEventListener('resize',()=>F.length&&size());
}

/* ---------- 3: المحل ---------- */
{
  const HS=/*HS*/{"table": [0.518, 0.3929], "car": [0.3641, 0.5653], "cash": [0.5909, 0.3354], "kitchen": [0.6483, 0.2441], "owner": [0.6026, 0.4624], "menu": [0.3985, 0.3568]}/*HS*/,A=1/.98,st=$('#i3'),map=$('#map');
  const T=[['table','يطلب وهو جالس','بطاقة QR على كل طاولة. يطلب منها العميل، وينادي النادل، ويطلب الفاتورة.'],['kitchen','الطلبات أمامك بحالاتها','جديد، ثم قيد التحضير، ثم جاهز. لا يضيع طلب ولا يختلط.'],['cash','فاتورة لكل طلب','تُطبع على طابعتك الحرارية، ومعها كوبونات خصم تنشئها بنفسك.'],['car','يستلم في سيارته','يختار ماركة سيارته، فتعرفها وتخرج له بطلبه.'],['owner','لوحتك معك','تعدّل المنتجات والأسعار والصور في أي وقت، برقم سري تختاره.']];
  let k=-1,w,h;
  map.insertAdjacentHTML('beforeend',T.map(([id,t],i)=>`<button class="pin" data-k="${i}" aria-label="${t}" style="left:${HS[id][0]*100}%;top:${HS[id][1]*100}%"></button>`).join(''));
  function lay(){const W=st.clientWidth,H=st.clientHeight,card=$('.card3').offsetHeight+30,free=H-card-70;w=Math.min(W*1.3,free*A*(W<700?1.34:1.18),1000);h=w/A;map.style.width=w+'px';map.style.height=h+'px';
    if(k<0)map.style.transform=`translate(${(W-w)/2}px,${78+(free-h)/2}px)`;else{const z=W<700?2.7:2.1,p=HS[T[k][0]],cy=(H-card)*.5;map.style.transform=`translate(${W/2-p[0]*w*z}px,${cy-p[1]*h*z}px) scale(${z})`}}
  function go(n){k=n;st.classList.toggle('zoom',k>=0);$('#c3b').hidden=k<0;if(k<0){$('#c3h').textContent='المس أي نقطة صفراء';$('#c3p').textContent='أو خذ جولة، وشاهد ما يفعله رف في كل زاوية.';$('#c3n').textContent='ابدأ الجولة'}else{$('#c3h').textContent=T[k][1];$('#c3p').textContent=T[k][2];$('#c3n').textContent=k<T.length-1?'التالي':'أعد الجولة'}lay()}
  $('#c3n').addEventListener('click',()=>go(k<T.length-1?k+1:0));$('#c3b').addEventListener('click',()=>go(-1));
  $$('.pin').forEach(b=>b.addEventListener('click',()=>go(+b.dataset.k)));
  document.fonts.ready.then(lay);lay();addEventListener('resize',lay);
}

/* ---------- 4: الزحمة ---------- */
{
  const M=window.Matter,st=$('#i4'),pit=$('#pit'),TX=['السلام عليكم','وين المنيو؟','بكم البرجر؟','v0:47','الصورة مو واضحة','عندكم بيتزا؟','أبي مثل أمس','بدون بصل لو سمحت','وين وصل طلبي؟','أنا برا عند الباب','كم الحساب؟','v1:12','السعر تغيّر؟','ألو؟','مفتوحين الحين؟','زوّدها واحد','لا، ألغِ الأخيرة','؟؟؟','أرسل المنيو مرة ثانية','v0:33','نفس الطلب بس بدون جبن','كم باقي؟','تقبلون شبكة؟','رد علي'];
  let eng,B=[],on=false,vis=false,t=0,i=0,max,done=false,last=0,drag=null;
  const say=()=>{$('#h4p').textContent=done?'ثلاثة طلبات كاملة، مرتبة في لوحتك.':i<2?'رسالة جديدة...':`${i} رسالة تنتظر ردك. ارمها بإصبعك.`};
  function walls(){const W=st.clientWidth,H=st.clientHeight,o={isStatic:true,friction:.4};M.Composite.add(eng.world,[M.Bodies.rectangle(W/2,H-88+100,W*2,200,o),M.Bodies.rectangle(-60,H/2,120,H*4,o),M.Bodies.rectangle(W+60,H/2,120,H*4,o)])}
  function drop(){const s=TX[i%TX.length],e=document.createElement('div');e.className='bub'+(s[0]==='v'?' v':i%5===3?' g':'');if(s[0]==='v')e.innerHTML=`<i>${[8,16,11,20,9,15,7,18,10].map(h=>`<b style="height:${h}px"></b>`).join('')}</i><span>${s.slice(1)}</span>`;else e.textContent=s;pit.append(e);
    const w=e.offsetWidth,h=e.offsetHeight,W=st.clientWidth,x=w/2+8+Math.random()*(W-w-16),b=M.Bodies.rectangle(x,-60,w,h,{chamfer:{radius:14},restitution:.22,friction:.5,density:.0012,angle:(Math.random()-.5)*.5});M.Composite.add(eng.world,b);B.push({e,b,w,h});i++;say()}
  function paint(){B.forEach(({e,b,w,h})=>{e.style.transform=`translate(${b.position.x-w/2}px,${b.position.y-h/2}px) rotate(${b.angle}rad)`})}
  function loop(n){if(!on)return;requestAnimationFrame(loop);if(!vis||done){last=n;return}const d=Math.min(n-last,32);last=n;t+=d;if(i<max&&t>(i<4?620:330)){t=0;drop()}
    if(drag){const v={x:(drag.x-drag.o.b.position.x)*.22,y:(drag.y-drag.o.b.position.y)*.22};M.Body.setVelocity(drag.o.b,v)}
    M.Engine.update(eng,d/2||8);M.Engine.update(eng,d/2||8);paint()}
  function start(){eng=M.Engine.create();eng.gravity.y=1.15;pit.textContent='';B=[];i=0;t=0;done=false;st.classList.remove('calm4');$('#neat').classList.remove('x');$('#h4t').textContent='هذا واتسابك الليلة';$('#b4').textContent='شغّل رف';max=Math.min(44,Math.round(st.clientWidth*st.clientHeight/15500));walls();say();
    if(calm){let x=10,y=st.clientHeight-96;while(i<max){drop();const o=B[B.length-1];if(x+o.w>st.clientWidth-10){x=10+(i%3)*8;y-=54}o.e.style.transform=`translate(${x}px,${y-o.h}px) rotate(${((i%5)-2)*.03}rad)`;x+=o.w+8}return}
    if(!on){on=true;requestAnimationFrame(n=>{last=n;loop(n)})}}
  function fix(){done=true;st.classList.add('calm4');$('#neat').classList.add('x');const W=st.clientWidth;B.forEach(({e,w,h},q)=>{e.style.transitionDelay=q*9+'ms';e.style.transform=`translate(${W/2-w/2}px,${190+(q%3)*110}px) scale(.2)`});$('#h4t').textContent='وهذا مع رف';$('#b4').textContent='أعد الزحمة';say()}
  $('#b4').addEventListener('click',()=>done?start():fix());
  pit.addEventListener('pointerdown',e=>{const o=B.find(x=>x.e===e.target.closest('.bub'));if(!o||done)return;const r=st.getBoundingClientRect();drag={o,x:e.clientX-r.left,y:e.clientY-r.top};pit.setPointerCapture(e.pointerId)});
  pit.addEventListener('pointermove',e=>{if(!drag)return;const r=st.getBoundingClientRect();drag.x=e.clientX-r.left;drag.y=e.clientY-r.top});
  ['pointerup','pointercancel'].forEach(v=>pit.addEventListener(v,()=>{drag=null}));
  new IntersectionObserver(e=>{vis=e[0].isIntersecting;if(vis&&!eng&&M)document.fonts.ready.then(start)},{threshold:.35}).observe(st);
}

/* ---------- 5: الورقة ---------- */
{
  const st=$('#i5'),pile=$('#pile'),cv=$('#pp'),g=cv.getContext('2d'),dig=$('#dig'),P=document.createElement('canvas');
  const IT=[['burger','برجر لحم',24,'#FFE08A'],['fries','بطاطس',9,'#FFC4B8'],['pizza','بيتزا',32,'#BFE3FF'],['juice','عصير برتقال',12,'#C9EFD0']];
  dig.innerHTML='<h3>المنيو</h3>'+IT.map((x,i)=>`<button style="--c:${x[3]}" data-q="${i}" aria-label="غيّر سعر ${x[1]}"><img src="img/${x[0]}.webp" alt="" loading="lazy"><span>${x[1]}</span><b>${x[2]}</b></button>`).join('');
  dig.addEventListener('click',e=>{const b=e.target.closest('[data-q]');if(!b)return;const p=$('b',b);p.classList.remove('fl');void p.offsetWidth;p.classList.add('fl');setTimeout(()=>{p.textContent=+p.textContent+1},calm?0:200)});
  let w,h,M=70,d=1,pt,drag=false,gone=false,raf=0,hint=0;
  function paper(){P.width=w*d;P.height=h*d;const c=P.getContext('2d');c.scale(d,d);c.direction='rtl';
    c.fillStyle='#FCF8EE';c.fillRect(0,0,w,h);let s=11;const r=()=>(s=s*16807%2147483647)/2147483647;
    for(let i=0;i<900;i++){c.fillStyle=`rgba(120,95,50,${r()*.07})`;c.fillRect(r()*w,r()*h,r()*3+.5,r()*2+.5)}
    /* طيّات */
    [[0,h*.5,w,h*.5],[w*.5,0,w*.5,h]].forEach(([a,b,x,y])=>{const v=a===x,q=v?c.createLinearGradient(a-9,0,a+9,0):c.createLinearGradient(0,b-9,0,b+9);q.addColorStop(0,'rgba(120,95,50,0)');q.addColorStop(.5,'rgba(120,95,50,.2)');q.addColorStop(.52,'rgba(255,255,255,.7)');q.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=q;v?c.fillRect(a-9,0,18,h):c.fillRect(0,b-9,w,18)});
    /* أثر كوب شاي */
    c.save();c.translate(w*.2,h*.79);for(let i=0;i<3;i++){c.strokeStyle=`rgba(150,90,30,${.2-.05*i})`;c.lineWidth=5-i*1.5;c.beginPath();c.arc(i,i*.6,w*.135,.3+i*.5,5.9);c.stroke()}c.restore();
    const f=w/330;c.fillStyle='#1E3F8F';c.textAlign='center';c.font=`800 ${30*f}px Tajawal`;c.fillText('قائمة الأسعار',w/2,52*f);c.fillRect(w*.12,66*f,w*.76,2.5);
    const R=[['برجر لحم','18','24'],['بطاطس','7','9'],['بيتزا','32',''],['عصير برتقال','10','12'],['كلوب ساندوتش','15','x'],['شاي','2','3']],y0=106*f,dy=(h-y0-62*f)/(R.length-.2);
    R.forEach((q,i)=>{const y=y0+i*dy;c.textAlign='right';c.fillStyle='#23262D';c.font=`700 ${20*f}px Tajawal`;c.fillText(q[0],w-26*f,y);const tw=c.measureText(q[0]).width;c.setLineDash([2,5]);c.strokeStyle='#9A927F';c.lineWidth=1.5;c.beginPath();c.moveTo(w-36*f-tw,y-4);c.lineTo(96*f,y-4);c.stroke();c.setLineDash([]);c.textAlign='center';c.fillText(q[1],72*f,y);
      if(q[2]&&q[2]!=='x'){const col=i%2?'#1546C8':'#D3202F';c.strokeStyle=c.fillStyle=col;c.lineCap='round';c.lineWidth=3*f;for(let k=0;k<3;k++){c.beginPath();c.moveTo(52*f+r()*5,y-14*f+k*5*f);c.quadraticCurveTo(72*f,y-4*f-k*3,94*f+r()*5,y-(12-k*4)*f);c.stroke()}c.save();c.translate(34*f,y-9*f);c.rotate(-.2+r()*.22);c.font=`800 ${28*f}px Tajawal`;c.fillText(q[2],0,4*f);c.restore()}
      if(q[2]==='x'){c.save();c.strokeStyle=c.fillStyle='#D3202F';c.lineWidth=3*f;c.lineCap='round';c.beginPath();c.moveTo(w-20*f,y-5*f);c.quadraticCurveTo(w*.6,y-14*f,54*f,y-3*f);c.stroke();c.translate(w*.42,y+17*f);c.rotate(-.1);c.font=`800 ${21*f}px Tajawal`;c.fillText('خلص',0,0);c.restore()}});
    /* شريط لاصق */
    [[w*.06,5,-.5],[w*.9,9,.45]].forEach(([x,y,a])=>{c.save();c.translate(x,y);c.rotate(a);c.fillStyle='rgba(226,205,140,.75)';c.fillRect(-34,-11,68,22);c.restore()})}
  const clip=(poly,nx,ny,k)=>{const o=[];poly.forEach((a,i)=>{const b=poly[(i+1)%poly.length],da=a[0]*nx+a[1]*ny-k,db=b[0]*nx+b[1]*ny-k;if(da<=0)o.push(a);if(da*db<0){const t=da/(da-db);o.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}});return o};
  const path=p=>{g.beginPath();p.forEach((v,i)=>i?g.lineTo(v[0],v[1]):g.moveTo(v[0],v[1]));g.closePath()};
  function draw(){g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w+2*M,h+2*M);if(gone)return;g.translate(M,M);
    const C=[0,h],Q=[[0,0],[w,0],[w,h],[0,h]];let dx=pt[0]-C[0],dy=pt[1]-C[1],L=Math.hypot(dx,dy);if(L<1){g.shadowColor='rgba(80,52,0,.35)';g.shadowBlur=18;g.shadowOffsetY=8;g.drawImage(P,0,0,w,h);g.shadowColor='transparent';return}
    /* خط الطي هو المنصف العمودي بين الزاوية وموضع الإصبع */
    const nx=dx/L,ny=dy/L,mx=(pt[0]+C[0])/2,my=(pt[1]+C[1])/2,k=nx*mx+ny*my,keep=clip(Q,-nx,-ny,-k),cut=clip(Q,nx,ny,k);
    if(keep.length>2){g.save();g.shadowColor='rgba(80,52,0,.35)';g.shadowBlur=18*d;g.shadowOffsetY=8*d;path(keep);g.fillStyle='#FCF8EE';g.fill();g.restore();g.save();path(keep);g.clip();g.drawImage(P,0,0,w,h);const s=g.createLinearGradient(mx,my,mx+nx*70,my+ny*70);s.addColorStop(0,'rgba(60,40,0,.36)');s.addColorStop(1,'rgba(60,40,0,0)');g.fillStyle=s;g.fillRect(0,0,w,h);g.restore()}
    if(cut.length>2){const rf=cut.map(([x,y])=>{const e=2*(x*nx+y*ny-k);return[x-e*nx,y-e*ny]});g.save();g.shadowColor='rgba(60,40,0,.4)';g.shadowBlur=22*d;path(rf);g.fillStyle='#F1EAD7';g.fill();g.restore();g.save();path(rf);g.clip();const s=g.createLinearGradient(mx,my,mx+nx*Math.min(L*.5,130),my+ny*Math.min(L*.5,130));s.addColorStop(0,'rgba(110,85,40,.42)');s.addColorStop(.22,'rgba(255,255,255,.75)');s.addColorStop(1,'rgba(150,120,70,.12)');g.fillStyle=s;g.fillRect(-w*2,-h*2,w*5,h*5);g.restore()}}
  function size(){const W=st.clientWidth,H=st.clientHeight;h=Math.min(H-190,540);w=Math.min(h*.72,W-48);h=Math.min(h,w*1.5);d=Math.min(devicePixelRatio||1,2);pile.style.setProperty('--pw',w+'px');pile.style.setProperty('--ph',h+'px');cv.width=(w+2*M)*d;cv.height=(h+2*M)*d;cv.style.cssText=`left:${-M}px;top:${-M}px;width:${w+2*M}px;height:${h+2*M}px`;if(gone)cv.style.display='none';paper();pt=drag?pt:[0,h];draw()}
  function to(x,y,ms,then){cancelAnimationFrame(raf);const a=[...pt],t0=performance.now();if(calm)ms=0;(function f(n){const t=ms?Math.min((n-t0)/ms,1):1,e=1-(1-t)**3;pt=[a[0]+(x-a[0])*e,a[1]+(y-a[1])*e];draw();t<1?raf=requestAnimationFrame(f):then&&then()})(t0)}
  function finish(){to(w*2.3,-h*1.1,650,()=>{gone=true;cv.style.display='none';$('#h5t').textContent='الآن تغيّره من جوالك';$('#t5').textContent='المس أي سعر';$('#t5').style.bottom='52px';$('#a5').hidden=false})}
  const pos=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)*(w+2*M)/r.width-M,(e.clientY-r.top)*(h+2*M)/r.height-M]};
  cv.addEventListener('pointerdown',e=>{if(gone)return;drag=true;clearInterval(hint);cancelAnimationFrame(raf);cv.setPointerCapture(e.pointerId);const p=pos(e);to(p[0],p[1],160)});
  cv.addEventListener('pointermove',e=>{if(!drag)return;cancelAnimationFrame(raf);pt=pos(e);draw()});
  ['pointerup','pointercancel'].forEach(v=>cv.addEventListener(v,()=>{if(!drag)return;drag=false;Math.hypot(pt[0],pt[1]-h)>w*.62?finish():to(0,h,420)}));
  cv.tabIndex=0;cv.setAttribute('role','button');cv.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();finish()}});
  $('#a5').addEventListener('click',()=>{gone=false;cv.style.display='';$('#h5t').textContent='كم مرة شطبت سعرًا بالقلم؟';$('#t5').textContent='اسحب زاوية الورقة';$('#t5').style.bottom='';$('#a5').hidden=true;pt=[w*2,-h];to(0,h,700)});
  document.fonts.load('800 30px Tajawal','قائمة').then(size);document.fonts.load('700 20px Tajawal','برجر').then(()=>w&&size());size();addEventListener('resize',size);
  new IntersectionObserver(e=>{clearInterval(hint);if(e[0].isIntersecting&&!calm)hint=setInterval(()=>{if(!drag&&!gone)to(w*.24,h*.8,520,()=>setTimeout(()=>!drag&&!gone&&to(0,h,480),200))},2600)},{threshold:.6}).observe(st);
}

/* استعادة الاختيار السابق */
const old=+store.get('pick');if(old>0&&old<6)pick(old);
}
