import React,{useEffect,useState} from 'react';
import {View,Text} from 'react-native-web';
export const ar=(new URLSearchParams(location.search).get('lang')||localStorage.diyLanguage||'ar').includes('ar');
export const t=(a,b)=>ar?a:b;
export const memberLink=(handle='')=>handle?'members.html?'+new URLSearchParams({u:handle,lang:t('ar','en')}):'search.html?'+new URLSearchParams({type:'members',lang:t('ar','en')});
const key=(value)=>value.trim().replace(/^@/,'').toLowerCase();
const valid=(value)=>/^[a-z0-9][a-z0-9_]{2,29}$/.test(value);
const failure=t('تعذّر الاتصال بدليل الأعضاء. حاول مرة تانية.','Could not connect to the member directory. Try again.');
export function MemberSettings({sb,user,name}){
 const [directory,setDirectory]=useState(null),[status,setStatus]=useState(''),[busy,setBusy]=useState(false);
 const [editing,setEditing]=useState(false);
 async function load(){
  setStatus('');setBusy(true);
  try{const {data,error}=await sb.from('member_directory').select('username,display_name,bio,discoverable,allow_messages').eq('owner',user.id).single();if(error)throw error;setDirectory(data)}
  catch{setStatus(failure)}finally{setBusy(false)}
 }
 useEffect(()=>{load()},[user.id]);
 async function save(e){
  e.preventDefault();const f=new FormData(e.currentTarget);
  const username=key(f.get('username')),display_name=f.get('display_name').trim(),bio=f.get('bio').trim(),discoverable=f.has('discoverable'),allow_messages=f.has('allow_messages');
  if(!valid(username)){setStatus(t('استخدم ٣–٣٠ حرف إنجليزي أو رقم أو _، والبداية حرف أو رقم.','Use 3–30 English letters, numbers or _, starting with a letter or number.'));return}
  if(!display_name){setStatus(t('اكتب اسم العرض.','Enter your display name.'));return}
  setBusy(true);setStatus('');
  try{
   const {data,error}=await sb.from('member_directory').update({username,display_name,bio,discoverable,allow_messages}).eq('owner',user.id).select('username,display_name,bio,discoverable,allow_messages').single();
   if(error){if(error.code==='23505'){setStatus(t('الاسم ده مستخدم بالفعل. جرّب اسم تاني.','That username is taken. Try another.'));return}throw error}
   setDirectory(data);setEditing(false);setStatus(t('تم حفظ إعدادات حسابك.','Member settings saved.'));
  }catch{setStatus(failure)}finally{setBusy(false)}
 }
 return <section className="memberBox" aria-label={t('حساب المجتمع','Community identity')}>
  <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:12,flexWrap:'wrap'}}>
   <div><small>{t('حساب المجتمع','Community identity')}</small>{directory&&<h2 className="handle" dir="ltr">@{directory.username}</h2>}</div>
   {directory&&<button className="memberOutline" disabled={busy} onClick={()=>{setEditing(!editing);setStatus('')}}>{editing?t('إلغاء','Cancel'):t('تعديل اسم المستخدم','Edit username')}</button>}
  </View>
  {directory&&<><p>{directory.discoverable?t('حسابك ظاهر للأعضاء في البحث.','Members can find your profile in search.'):t('حسابك مخفي من البحث حاليًا. فعّل الظهور عشان الأعضاء يلاقوك.','Your profile is hidden from search. Enable discovery so members can find you.')}</p>
  {directory.discoverable&&<a className="memberOutline" href={memberLink(directory.username)}>{t('عرض الملف القابل للمشاركة','View shareable profile')}</a>}
  {editing&&<form className="memberForm" onSubmit={save}>
   <label>{t('اسم المستخدم','Username')}<input dir="ltr" name="username" autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={31} required defaultValue={directory.username}/></label>
   <label>{t('الاسم اللي هيظهر للأعضاء','Name shown to members')}<input name="display_name" maxLength={80} required defaultValue={directory.display_name||name}/></label>
   <label>{t('نبذة للأعضاء (اختياري)','Member bio (optional)')}<textarea name="bio" maxLength={500} defaultValue={directory.bio}/></label>
   <label className="memberCheck"><input type="checkbox" name="discoverable" defaultChecked={directory.discoverable}/>{t('اظهر اسمي واسم المستخدم ونبذتي للأعضاء المسجلين','Show my name, username and bio to signed-in members')}</label>
   <label className="memberCheck"><input type="checkbox" name="allow_messages" defaultChecked={directory.allow_messages}/>{t('السماح بالرسائل الخاصة من الأعضاء (مع تفعيل الظهور)','Allow private messages from members (requires discovery)')}</label>
   <small>{t('البريد ورقم الهاتف ومشاريعك الخاصة مش بتظهر في البحث. تغيير اسم المستخدم بيغيّر الرابط.','Email, phone and private projects are not shared in search. Changing your username changes your profile link.')}</small>
   <button className="memberPrimary" disabled={busy} type="submit">{t('حفظ','Save')}</button>
  </form>}</>}
  {!directory&&!busy&&<button onClick={load}>{t('إعادة المحاولة','Retry')}</button>}
  <div role="status">{busy?t('لحظات…','Working…'):status}</div>
 </section>
}
function MemberCard({member,detail=false}){
 return <article className="memberCard"><span className="memberInitial" aria-hidden="true">{Array.from(member.display_name||member.username)[0]}</span><div>
 <h2>{member.display_name}</h2><div className="handle" dir="ltr">@{member.username}</div>{detail&&member.bio&&<p>{member.bio}</p>}{detail&&member.allow_messages&&<a className="memberPrimary" href={'chat.html?'+new URLSearchParams({u:member.username,lang:t('ar','en')})}>{t('مراسلة','Message')}</a>}
 {!detail&&<a className="memberOutline" href={memberLink(member.username)}>{t('عرض الملف','View profile')}</a>}
 </div></article>
}
export function Directory({sb,user}){
 const handle=key(new URLSearchParams(location.search).get('u')||'');
 const [query,setQuery]=useState(''),[results,setResults]=useState(null),[status,setStatus]=useState(''),[busy,setBusy]=useState(false),[copied,setCopied]=useState(false);
 async function search(value,exact=false){
  setBusy(true);setStatus('');setResults(null);
  try{const {data,error}=await sb.rpc(exact?'get_opendiy_member':'search_opendiy_members',exact?{handle:value}:{query:value});
   if(error)throw error;setResults(data||[])
  }catch{setStatus(failure)}finally{setBusy(false)}
 }
 useEffect(()=>{if(user&&handle)search(handle,true)},[user,handle]);
 return <View style={{gap:20}}>
 <header className="memberNav"><a href="./"><b>OPEN<span style={{color:'#d71934'}}>DIY</span></b></a><a href={'search.html?lang='+t('ar','en')}>{t('البحث','Search')}</a><a href={'chat.html?lang='+t('ar','en')}>{t('الرسائل','Messages')}</a><a href={'profile.html?lang='+t('ar','en')}>{t('ملفي الشخصي','My profile')}</a><a href={'members.html?'+new URLSearchParams({...handle&&{u:handle},lang:t('en','ar')})}>{t('EN','AR')}</a></header>
 <main><h1>{handle?t('ملف العضو','Member profile'):t('ابحث عن أعضاء OpenDIY','Find OpenDIY members')}</h1>
 {!user?<article><p>{t('سجّل دخولك في OpenDIY عشان تبحث عن الأعضاء وتشوف ملفاتهم.','Sign in to OpenDIY to find members and view their profiles.')}</p><a className="memberPrimary" href="./">{t('العودة للورشة وتسجيل الدخول','Go to workshop and sign in')}</a></article>:
 <>{!handle?<><form className="searchForm" onSubmit={e=>{e.preventDefault();const q=key(query);if(q.length<2){setStatus(t('اكتب حرفين على الأقل.','Enter at least two characters.'));return}search(q)}}><label htmlFor="memberQuery">{t('الاسم أو اسم المستخدم','Name or @username')}</label><div><input id="memberQuery" type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder={t('مثال: @maker','e.g. @maker')} maxLength={81}/><button className="memberPrimary" disabled={busy}>{t('بحث','Search')}</button></div></form><p>{t('تظهر هنا الحسابات اللي اختارت الظهور للأعضاء.','Only members who enable discovery appear here.')}</p></>:<a href={memberLink()}>{t('الرجوع للبحث','Back to member search')}</a>}
 <div role="status">{busy?t('جاري البحث…','Searching…'):status}</div>
 {results?.length===0&&<article>{handle?t('العضو غير متاح أو اختار إخفاء حسابه.','This member is unavailable or has hidden their profile.'):t('مفيش نتائج. جرّب اسم تاني.','No results. Try a different name.')}</article>}
 <div className="memberGrid">{results?.map(member=><MemberCard key={member.username} member={member} detail={!!handle}/>)}</div>
 {handle&&results?.length>0&&<><button className="memberOutline" onClick={async()=>{try{await navigator.clipboard.writeText(new URL(memberLink(handle),location.href).href);setCopied(true)}catch{setCopied(false);setStatus(t('انسخ الرابط من شريط العنوان.','Copy the link from your address bar.'))}}}>{t('نسخ رابط الملف','Copy profile link')}</button><span role="status">{copied?t('تم النسخ','Copied'):''}</span></>}
 </>}
 </main></View>
}
