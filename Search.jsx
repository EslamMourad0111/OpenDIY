import React,{useEffect,useState,useMemo,useRef} from 'react';
import {createRoot} from 'react-dom/client';
import {View} from 'react-native-web';
import {t,memberLink,followingLink,Portrait,useMedia} from './MemberDirectory.jsx';
import {searchLocal,normalize} from './searchLogic.js';
const language=t('ar','en');
document.documentElement.lang=language;
document.documentElement.dir=t('rtl','ltr');
document.body.classList.toggle('light',(localStorage.diyTheme||'').includes('light'));
const root=createRoot(document.querySelector('#root'));
const initial=new URLSearchParams(location.search);
const tabs=[['all',t('الكل','All')],['members',t('الأعضاء','People')],['products',t('المنتجات','Products')],['projects',t('المشاريع','Projects')],['courses',t('التعلّم','Learning')]];
const url=(file,params={},hash='')=>file+'?'+new URLSearchParams({...params,lang:language})+hash;
const groups=t({members:'الأعضاء',products:'المنتجات',projects:'مشاريع الورشة',courses:'الكورسات والورش'},{members:'People',products:'Products',projects:'Workshop projects',courses:'Courses & workshops'});
function SearchIcon(){return <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5" strokeLinecap="round"/></svg>}
function Result({kind,row,photo}){
 const l=row[language],member=kind==='members';
 const href=member?memberLink(row.username):kind==='products'?url('vision.html',{listing:row.model},'#market'):kind==='projects'?url('vision.html',{model:row.model,split:0}):url('courses.html',{},'#'+row.id);
 return <article className={'globalResult '+(member?'personResult':'')}>
  {member?<a href={href} className="personAvatar" aria-label={row.display_name}><Portrait member={row} photo={photo}/></a>:<a href={href} className="resultMedia" tabIndex={-1} aria-hidden="true"><img src={'assets/images/thumbs/'+row.model+'.webp'} loading="lazy" alt=""/></a>}
  <div className="resultCopy"><span className="resultKind">{member?t('عضو OpenDIY','OpenDIY member'):kind==='products'?t('منتج · قريبًا','Product · Coming soon'):kind==='projects'?t('مشروع تفاعلي','Interactive project'):l.category}</span>
  <h3><a href={href}>{member?row.display_name:l.name}</a></h3>
  {member?<><div className="handle" dir="ltr">@{row.username}</div>{row.bio&&<p>{row.bio}</p>}</>:<p>{l.summary}</p>}
  <div className="resultActions"><a className="memberOutline" href={href}>{member?t('عرض البروفايل','View profile'):kind==='products'?t('عرض المنتج','View product'):kind==='projects'?t('فتح المجسّم','Explore in 3D'):t('ابدأ التعلّم','View course')}</a>
  {member&&row.allow_messages&&!row.isOwn&&<a className="memberOutline" href={url('chat.html',{u:row.username})}>{t('مراسلة','Message')}</a>}</div>
  </div>
 </article>
}
function App(){
 const [q,setQ]=useState(initial.get('q')?.slice(0,81)||''),[tab,setTab]=useState(tabs.some(([v])=>v===initial.get('type'))?initial.get('type'):'all');
 const [auth,setAuth]=useState({state:'loading',sb:null,user:null,own:''}),[member,setMember]=useState({state:'idle',query:'',rows:[]});
 const input=useRef(null);
 const [page,setPage]=useState(0);useEffect(()=>setPage(0),[q,tab]);const query=q.trim(), searchable=tab==='members'||query.replace(/^@/,'').length>=1;
 const local=useMemo(()=>searchable&&query?searchLocal(query):{products:[],projects:[],courses:[]},[query,searchable]);
 useEffect(()=>{let live=true;let subscription;
 (async()=>{try{const cfg=window.OPENDIY_SUPABASE,sb=window.OpenDIYClient;const {data:{user},error}=await sb.auth.getUser();
 if(!live)return;
 if(!user){setAuth({state:'guest',sb,user:null,own:''});return}
 const own=await sb.from('member_directory').select('username').eq('owner',user.id).maybeSingle();if(!live)return;
 setAuth({state:'ready',sb,user,own:own.data?.username||''});
 subscription=sb.auth.onAuthStateChange((_e,session)=>{if(!session||session.user.id!==user.id)location.reload()}).data.subscription;
 }catch{if(live)setAuth({state:'unavailable',sb:null,user:null,own:''})}})();
 return()=>{live=false;subscription?.unsubscribe()};
 },[]);
 useEffect(()=>{
 const params=new URLSearchParams({lang:language});if(query)params.set('q',query);if(tab!=='all')params.set('type',tab);
 history.replaceState(null,'','?'+params);
 },[query,tab]);
 useEffect(()=>{
 if(!searchable||auth.state!=='ready'){setMember({state:'idle',query:'',rows:[]});return}
 let live=true;setMember({state:'loading',query,rows:[]});
 const timer=setTimeout(async()=>{try{const {data,error}=await auth.sb.rpc('search_opendiy_members',{query}).range(page*30,page*30+30);if(error)throw error;
 if(live)setMember({state:'done',query,more:data?.length>30,rows:(data||[]).slice(0,30).map(r=>({...r,isOwn:r.username===auth.own}))})
 }catch{if(live)setMember({state:'error',query,rows:[]})}},300);
 return()=>{live=false;clearTimeout(timer)};
 },[query,searchable,auth,page]);
 const results={...local,members:member.query===query?member.rows:[]};
 const media=useMedia(auth.sb,results.members);
 const keys=tab==='all'?['members','products','projects','courses']:[tab];
 const count=keys.reduce((n,k)=>n+results[k].length,0);
 const memberLoading=keys.includes('members')&&searchable&&auth.state==='ready'&&(member.query!==query||member.state==='loading');
 const memberWarning=keys.includes('members')&&searchable&&(auth.state!=='ready'||member.state==='error');
 return <View style={{gap:20}}>
 <header className="memberNav searchHeader"><a href="./"><b>OPEN<span style={{color:'#d71934'}}>DIY</span></b></a><a href="./#market">{t('السوق','Marketplace')}</a><a href={followingLink()}>{t('المتابَعون','Following')}</a><a href={url('profile.html')}>{t('ملفي الشخصي','My profile')}</a><a href={'search.html?'+new URLSearchParams({q,type:tab,lang:t('en','ar')})}>{t('EN','AR')}</a><button type="button" data-drawer aria-label={t("القائمة","Menu")}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M2 5h20M2 12h20M2 19h20"/></svg></button></header>
 <main className="globalMain">
 <h1>{t('ابحث في OpenDIY','Search OpenDIY')}</h1>
 <form className="globalSearchForm" onSubmit={e=>{e.preventDefault();input.current?.focus()}}>
 <label htmlFor="globalSearch">{t('ابحث باسم عضو أو @username أو منتج أو مشروع','Search for a person, @username, product or project')}</label>
 <div className="globalInput"><SearchIcon/><input ref={input} id="globalSearch" name="q" type="search" maxLength={81} value={q} onChange={e=>setQ(e.target.value)} placeholder={t('مثال: محمد أحمد، روبوت، @username','e.g. Mohamed Ahmed, robot, @username')} autoComplete="off" dir="auto"/><button className="memberPrimary">{t('بحث','Search')}</button></div>
 </form>
 <nav className="searchTabs" aria-label={t('نوع النتيجة','Result type')}>{tabs.map(([v,label])=><button key={v} aria-pressed={tab===v} onClick={()=>setTab(v)}>{label}{v!=='all'&&searchable&&v!=='members'&&<small>{results[v].length}</small>}{v==='members'&&member.state==='done'&&member.query===query&&searchable&&<small>{results.members.length}</small>}</button>)}</nav>
 {!searchable?<section className="globalEmpty"><SearchIcon/><h2>{query?t('اكتب اسم أو كلمة بحث','Enter a name or search term'):t('هتدور على إيه؟','What are you looking for?')}</h2><p>{t('جرّب اسم منتج أو اسم عضو أو اختار اقتراح من دول.','Try a product name or member name, or choose a suggestion.')}</p><div className="searchSuggestions">{['RC','CNC',t('روبوت','robot'),t('تصميم المنتجات','product design')].map(v=><button className="memberOutline" key={v} onClick={()=>{setQ(v);setTab('all')}}>{v}</button>)}</div></section>:<>
 <div className="searchStatus" role="status">{memberLoading||auth.state==='loading'?t('جاري البحث…','Searching…'):t('النتائج الظاهرة: ','Results shown: ')+count}</div>
 {keys.map(k=>{
 const rows=results[k];
 if(k==='members'&&(auth.state==='guest'||auth.state==='unavailable'||member.state==='error'))return <section key={k} className="resultSection"><h2>{groups[k]}</h2><article className="searchNotice">{auth.state==='guest'?<>{t('سجّل دخولك للبحث عن الأعضاء وعرض ملفاتهم.','Sign in to search for members and see their profiles.')} <a className="memberOutline" href="/vision.html?signin=1">{t('تسجيل الدخول','Sign in')}</a></>:t('البحث عن الأعضاء غير متاح مؤقتًا. جرّب مرة تانية.','Member search is temporarily unavailable. Try again.')}</article></section>;
 if(!rows.length)return null;
 return <section key={k} className="resultSection"><div className="resultHead"><h2>{groups[k]}</h2>{tab==='all'&&rows.length>3&&<button className="memberOutline" onClick={()=>setTab(k)}>{t('عرض الكل','View all')} ({rows.length})</button>}</div><div className="globalResults">{(tab==='all'?rows.slice(0,3):rows).map(r=><Result key={r.username||r.id} row={r} kind={k} photo={media.get(r.username)?.avatar}/>)}</div>{k==='members'&&tab==='members'&&(page>0||member.more)&&<div className="memberActions"><button className="memberOutline" disabled={!page} onClick={()=>setPage(page-1)}>{t('السابق','Previous')}</button><span>{page+1}</span><button className="memberOutline" disabled={!member.more} onClick={()=>setPage(page+1)}>{t('التالي','Next')}</button></div>}</section>
 })}
 {!count&&!memberLoading&&!memberWarning&&auth.state!=='loading'&&<section className="globalEmpty"><h2>{t('مفيش نتائج مطابقة','No matching results')}</h2><p>{t('جرّب كلمة أقصر أو غيّر نوع البحث.','Try a shorter term or another result type.')}</p></section>}
 </>}
 </main></View>
}
root.render(<App/>);
