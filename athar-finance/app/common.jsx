'use client'
import React,{useState,useEffect} from 'react'
import {QRCodeSVG} from 'qrcode.react'
import {X,Copy,Download,Check,Flower2,FileDown,ShieldCheck,Clock3} from 'lucide-react'
import {api,ar,clock,questions} from './course'
import {pdf,download} from './files'
export function Btn({i:Icon,kind='',children,...p}){return <button className={'btn '+kind} type="button" {...p}>{Icon&&<Icon size={18}/>}{children}</button>}
export function Modal({title,close,children,wide=false}){useEffect(()=>{const key=e=>{if(e.key==='Escape')close()};window.addEventListener('keydown',key);return ()=>window.removeEventListener('keydown',key)},[close]);return <div className="veil"><section role="dialog" aria-label={title} aria-modal="true" className={'modal '+(wide?'wide':'')}><div className="line"><h2>{title}</h2><Btn kind="icon" aria-label="إغلاق" i={X} onClick={close}/></div>{children}</section></div>}
export function Share({link,label='نسخ الرابط'}){
 const [copied,copy]=useState(false)
 function save(){let svg=document.getElementById('code');let u='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(svg)),im=new Image();im.onload=()=>{let c=document.createElement('canvas');c.width=c.height=900;c.getContext('2d').drawImage(im,0,0,900,900);c.toBlob(f=>download(f,'Athar-QR.png'))};im.src=u}
 return <div className="center stack"><QRCodeSVG id="code" value={link} size={208} marginSize={4} level="M" fgColor="#352035"/><input dir="ltr" readOnly value={link} onFocus={e=>e.target.select()}/><div className="actions"><Btn i={copied?Check:Copy} onClick={async()=>{try{await navigator.clipboard.writeText(link);copy(true)}catch{alert('حددي النص لنسخه يدويًا.')}}}>{copied?'تم النسخ':label}</Btn><Btn i={Download} kind="alt" onClick={save}>حفظ الرمز</Btn></div><small>يتطلب فتح الرابط صلاحية زيارة الموقع. امنحي المستفيدات حق المشاهدة من إعدادات المشاركة قبل الإرسال.</small></div>
}
export function Readout({doc}){return <div className="report stack"><div className="line"><h2>{doc.title}</h2><Btn onClick={()=>pdf(doc)} i={FileDown}>تحميل PDF</Btn></div><div className="soft">{doc.school} · {doc.group} · {doc.teacher}</div>{doc.parts.map((p,i)=><article key={i}><h3>{p.heading}</h3>{p.lines.map((t,j)=><p key={j}>{t}</p>)}</article>)}</div>}
export function Guest({id,view}){
 const [info,I]=useState(),[err,E]=useState(''),[code,C]=useState(''),[r,R]=useState(),[choice,A]=useState(null),[wait,W]=useState(false),[tick,T]=useState(0),[received,U]=useState(0),[doc,D]=useState(),[login,L]=useState(false)
 const dev=()=>{let k='athar-'+id,d=localStorage.getItem(k);if(!d){d=crypto.randomUUID();localStorage.setItem(k,d)}return d}
 const props=()=>({id,code,device:dev()})
 useEffect(()=>{api(view?'view':'info',{id}).then(x=>view?D(x):I(x)).catch(x=>E(x.message))},[])
 async function go(action){
  if(wait)return
  W(true);E('')
  try{
   if(action==='start'&&document.documentElement.requestFullscreen&&!document.fullscreenElement)document.documentElement.requestFullscreen().catch(()=>{})
   const x=await api(action,{...props(),choice,at:r?.at})
   U(Date.now());T(Date.now());R(x);A(null)
   if(x.done&&document.fullscreenElement)document.exitFullscreen().catch(()=>{})
  }catch(e){E(e.message||'تحققي من اتصالك ثم أعيدي المحاولة.')}finally{W(false)}
 }
 const active=r&&!r.done
 const left=active?Math.max(0,Math.ceil((r.until-r.now-(tick-received))/1000)):0
 useEffect(()=>{if(!active)return
  const flag=reason=>api('flag',{...props(),reason}).catch(()=>{}),vis=()=>{if(document.hidden)flag('مغادرة الصفحة')},full=()=>{if(!document.fullscreenElement)flag('خروج من ملء الشاشة')},block=e=>{e.preventDefault();flag('محاولة نسخ')}
  const timer=setInterval(()=>T(Date.now()),1000)
  const handlers={visibilitychange:vis,fullscreenchange:full,copy:block,cut:block,contextmenu:block}
  for(const k in handlers)document.addEventListener(k,handlers[k])
  return ()=>{clearInterval(timer);for(const k in handlers)document.removeEventListener(k,handlers[k])}
 },[active])
 useEffect(()=>{if(active&&left===0&&!wait&&!err)go('start')},[left,active,wait,err])
 return <main className="guest"><div className="brand"><img src="/favicon.svg" width="40" alt=""/> أثَر</div><section className="card stack">{err&&<div role="alert" className="warn">{err}</div>}{doc?<Readout doc={doc}/>:!info?!err&&'جارٍ التحميل…':<><div className="line"><h2>{info.title}</h2>{active&&<span className="tag"><Clock3 size={16}/><b dir="ltr">{ar(Math.floor(left/60))}:{ar(String(left%60).padStart(2,'0'))}</b></span>}</div>
 {!r?<><p>الإدارة المالية · {questions(info.count)} · {ar(info.mins)} دقيقة · الدرجة من {ar(info.max)}</p><p>من {clock(info.begin)} إلى {clock(info.end)} بتوقيت الرياض.</p>{info.closed?<div className="soft">أُغلق الاختبار.</div>:<><div className="soft"><ShieldCheck size={21}/> محاولة واحدة على هذا المتصفح. يُحفظ كل جواب عند اعتماده ولا يمكنك الرجوع إليه. تُسجّل مغادرة الصفحة ومحاولات النسخ والخروج من ملء الشاشة للمراجعة. عند انقطاع الاتصال افتحي الرابط من المتصفح نفسه بالرمز نفسه. يستمر الوقت حتى نهاية المدة أو إغلاق الاختبار، أيهما أقرب.</div><label>رمزك الخاص<input autoComplete="off" dir="ltr" value={code} onChange={e=>C(e.target.value.trim().toUpperCase())}/></label><label className="check"><input type="checkbox" checked={login} onChange={e=>L(e.target.checked)}/>اطلعت على التعليمات وسأجيب بمفردي.</label><Btn disabled={wait||!login||!code} onClick={()=>go('start')}>بدء المحاولة أو استئنافها</Btn></>}</>:r.done?<div className="soft center"><h2>انتهت المحاولة</h2><p>الدرجة {ar(r.score)} من {ar(r.max)}</p><p>الإجابات المحفوظة {ar(r.answered)} من {ar(info.count)}</p></div>:<div className="stack quiz"><small>السؤال {ar(r.at+1)} من {ar(r.count)}</small><progress max={r.count} value={r.at+1}/><h2>{r.q}</h2>{r.opts.map((o,j)=><button key={j} disabled={wait||!left} className={choice===j?'selected':''} onClick={()=>A(j)}>{ar(j+1)}. {o}</button>)}{left?<Btn disabled={choice==null||wait} onClick={()=>go('answer')}>{wait?'جارٍ الحفظ…':r.at+1===r.count?'اعتماد الإجابة وتسليم الاختبار':'اعتماد الإجابة والمتابعة'}</Btn>:<Btn disabled={wait} onClick={()=>go('start')}>استلام النتيجة</Btn>}</div>}</>}</section></main>
}
