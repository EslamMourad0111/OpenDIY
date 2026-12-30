// npx esbuild@0.28.0 Courses.jsx --bundle --minify --outfile=courses.js (React 19.2.6, React DOM 19.2.6, React Native Web 0.21.2)
import React,{useEffect,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {View,Text,Pressable} from 'react-native-web'
import {courses,workshops} from './courseCatalog.js'

const host = location.protocol==='file:'?'https://opendiy.net/':'./'
const photo = model=>window.courseImages?.[model]||'assets/images/'+model+'.webp'
const slug=()=>location.hash.slice(1)
function Arrow(){return <svg aria-hidden="true" className="arrow" viewBox="0 0 24 24"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>}
function Visual({c}){
 return <div className={'art '+c.id} dir="ltr">
 <span className="refnum">{c.code} &nbsp;/&nbsp; {c.label}</span>
 <div className="draft" aria-hidden="true"/>
 <img src={photo(c.model)} alt=""/>
 <svg viewBox="0 0 600 260" aria-hidden="true" preserveAspectRatio="none"><path strokeDasharray="3 5" d="M20 224H580 M62 60V242 M538 45V242"/><path d="M20 236v8h8 M580 236v8h-8 M572 17h8v8"/><path stroke="#ff394b" d="M54 224h16m-8-8v16m468-8h16m-8-8v16"/></svg>
 </div>
}
function App(){
 const [lang,language]=useState(document.documentElement.lang)
 const [path,route]=useState(slug)
 const t=(a,b)=>lang==='ar'?a:b
 const all=[...courses,...workshops]
 const [id,num]=path.split('/')
 const current=all.find(c=>c.id===id)
 const lesson=current?.lessons?.[Number(num)-1]
 const back=t('كل الكورسات والورش','All courses & workshops')
 const lab=t('استكشف المجسّم التفاعلي','Explore the interactive model')
 useEffect(()=>{
   const go=()=>route(slug())
   const mo=new MutationObserver(()=>language(document.documentElement.lang))
   mo.observe(document.documentElement,{attributes:true,attributeFilter:['lang']})
   window.addEventListener('hashchange',go)
   return ()=>{mo.disconnect();window.removeEventListener('hashchange',go)}
 },[])
 useEffect(()=>{
   const block=document.getElementById(path==='diy'?'diy':'main')
   if(path==='diy')block.scrollIntoView({behavior:'instant'})
   else window.scrollTo({top:0,behavior:'instant'})
   block.focus({preventScroll:true})
 },[path])
 useEffect(()=>{document.title=(lesson||current)?.title?.[lang]||t('الكورسات المتقدمة والورش','Advanced courses & workshops')
 document.title+=' · OpenDIY'},[path,lang])
 const heading=t('الكورسات المتقدمة','Advanced courses')
 if(!current)return <>
 <div className="lead">
  <div><div className="eyebrow">{t('مجتمع OpenDIY  /  التعلّم','OpenDIY Community  /  Learning')}</div>
  <h1>{heading}</h1>
  <p>{t('اختار كورس بمشروع كامل، أو جرّب ورشة قصيرة بخامات بسيطة.','Follow a course from brief to project, or try a short hands-on workshop.')}</p></div>
  <a className="jump" href="#diy">{t('ورش اصنع بنفسك','DIY workshops')} <svg viewBox="0 0 24 24"><path d="M12 4v16m-7-7 7 7 7-7"/></svg></a>
 </div>
 <div className="pair">{courses.map(c=><a key={c.id} className="course" href={'#'+c.id}>
 <Visual c={c}/><div className="summary">
 <div className="line"><h2>{c.title[lang]}</h2><span className="count">{t('٤ دروس','4 lessons')}</span></div>
 <p>{c.intro[lang]}</p>
 <div className="line cta"><b>{t('استعرض المنهج','View syllabus')}</b><Arrow/></div>
 </div></a>)}</div>
 <section id="diy" tabIndex="-1"><div className="eyebrow">DIY</div><h2>{t('ورش اصنع بنفسك','DIY workshops')}</h2>
 <div className="trio">{workshops.map(w=><a key={w.id} href={'#'+w.id} className="mini"><img src={photo(w.model)} alt=""/><div><h3>{w.title[lang]}</h3><span>{t('ابدأ الورشة','Start workshop')} <Arrow/></span></div></a>)}</div>
 </section>
 </>
 const c=current, i=Number(num)
 return <>
 <a className="back" href={c.steps?'#diy':'#courses'}><Arrow/>{back}</a>
 <div className="detail">
 <aside><Visual c={{...c,code:c.code||'DIY',label:c.label||'WORKSHOP'}}/>
 <div className="summary"><h3>{t('هتحتاج إيه؟','What you need')}</h3><p>{c.tools[lang]}</p>
 {c.result&&<><h3>{t('مشروعك النهائي','Your deliverable')}</h3><p>{c.result[lang]}</p></>}
 {c.model!=='desktop-cnc'&&<a className="modelLink" href={host+'?model='+c.model+'&split=48&lang='+lang} target="_blank" rel="noopener">{lab} ↗</a>}</div></aside>
 <article><div className="eyebrow">{c.lessons?heading:t('ورشة عملية','DIY workshop')}</div>
 <h1>{c.title[lang]}</h1>
 {c.steps?<ol className="steps">{c.steps.map((s,n)=><li key={n}><b>0{n+1}</b><span>{s[lang]}</span></li>)}</ol>:<>
 {!lesson?<><p>{c.intro[lang]}</p><a className="btn primary" href={'#'+id+'/1'}>{t('ابدأ الدرس الأول','Start first lesson')} <Arrow/></a></>:
 <View style={{gap:16}}>
 <Text style={{fontFamily:'inherit',fontWeight:'bold',fontSize:16,color:'var(--r)',textAlign:'start'}}>{t('الدرس ','Lesson ')+i+t(' من ',' of ')+c.lessons.length}</Text>
 <h2>{lesson.title[lang]}</h2>
 <p>{lesson.text[lang]}</p>
 <div className="task"><b>{t('طبّق بنفسك','Your task')}</b><p>{lesson.task[lang]}</p></div>
 <div className="line">
 <a href={'#'+id+(i>1?'/'+(i-1):'')}>{i>1?t('السابق','Previous'):t('المنهج','Syllabus')}</a>
 <Pressable accessibilityRole="link" href={i<c.lessons.length?'#'+id+'/'+(i+1):'#diy'} style={{backgroundColor:'#ce1129',padding:14,borderRadius:8}}>
 <Text style={{fontFamily:'inherit',fontSize:16,color:'#fff',fontWeight:'bold'}}>{i<c.lessons.length?t('الدرس التالي','Next lesson'):t('استكشف الورش','Explore workshops')}</Text>
 </Pressable></div></View>}
 <h3 className="outline">{t('منهج الكورس','Course outline')}</h3>
 <ol className="lessons">{c.lessons.map((l,n)=><li key={n}><a href={'#'+id+'/'+(n+1)} aria-current={n+1===i?'step':undefined}><b>0{n+1}</b>{l.title[lang]}<Arrow/></a></li>)}</ol>
 </>}</article>
 </div></>
}
createRoot(document.getElementById('main')).render(<App/>)
