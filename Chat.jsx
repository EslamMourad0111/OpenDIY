import React,{useState,useEffect,useRef} from 'react';
import {createRoot} from 'react-dom/client';
import {View} from 'react-native-web';
import {t,memberLink} from './MemberDirectory.jsx';
document.documentElement.lang=t('ar','en');document.documentElement.dir=t('rtl','ltr');
document.body.classList.toggle('light',(localStorage.diyTheme||'').includes('light'));
const root=createRoot(document.querySelector('#root'));
const url=new URLSearchParams(location.search);
const fail=t('تعذّر تنفيذ الطلب. تأكد إنك مفعّل الظهور والرسائل في ملفك، وحاول تاني.','Could not complete the request. Make sure discovery and messages are enabled in your profile and try again.');
const profile='profile.html?lang='+t('ar','en');
function Chat({sb,user}){
 const [threads,setThreads]=useState([]),[selected,setSelected]=useState(''),[messages,setMessages]=useState([]),[body,setBody]=useState(''),[status,setStatus]=useState(''),[sending,setSending]=useState(false),[loading,setLoading]=useState(false),[history,setHistory]=useState([]),[older,setOlder]=useState(false);
 const latest=useRef(0), bottom=useRef(null), active=threads.find(x=>x.thread_id===selected);
 async function inbox(){
  const {data,error}=await sb.rpc('list_member_chats');
  if(error)throw error;setThreads(data||[]);return data||[];
 }
 useEffect(()=>{
 if(!user)return;
 let live=true;
 (async()=>{try{const handle=url.get('u');let id='';if(handle){
 const r=await sb.rpc('open_member_chat',{handle});if(r.error){setStatus(fail)}else id=r.data;
 }const list=await inbox();if(live)setSelected(id||list[0]?.thread_id||'')}catch{if(live)setStatus(fail)}})();
 const timer=setInterval(()=>{inbox().catch(()=>{})},8000);return()=>{live=false;clearInterval(timer)};
 },[user]);
 useEffect(()=>{setHistory([]);setMessages([]);setBody('');setOlder(false);if(!selected)return;let live=true;
 async function read(){const ticket=++latest.current;setLoading(true);try{
 const {data,error}=await sb.rpc('read_member_chat',{thread:selected});if(error)throw error;
 if(live&&ticket===latest.current){setMessages((data||[]).reverse());setOlder((data||[]).length===100)}
 }catch{if(live)setStatus(fail)}finally{if(live)setLoading(false)}}
 read();const timer=setInterval(read,5000);return()=>{live=false;clearInterval(timer)}
 },[selected]);
 useEffect(()=>{bottom.current?.scrollIntoView({block:'nearest'})},[selected,messages.at(-1)?.id]);
 async function send(e){
 e.preventDefault();const message=body.trim(),thread=selected;if(!message||sending||!active?.can_send)return;
 setSending(true);setStatus('');
 try{const {error}=await sb.rpc('send_member_message',{thread,message});if(error)throw error;setBody('');const r=await sb.rpc('read_member_chat',{thread});if(!r.error)setMessages((r.data||[]).reverse());await inbox()}
 catch(e){setStatus(e.message?.includes('RATE_LIMIT')?t('استنى دقيقة قبل ما تبعت تاني.','Wait a minute before sending again.'):fail)}finally{setSending(false)}
 }
 async function more(){
 const first=[...history,...messages][0];if(!first)return;try{const {data,error}=await sb.rpc('read_member_chat',{thread:selected,before_id:first.id});if(error)throw error;setHistory(h=>[...(data||[]).reverse(),...h]);setOlder((data||[]).length===100)}catch{setStatus(fail)}
 }
 async function block(){
 if(!active)return;if(!active.is_blocked&&!confirm(t('حظر الرسائل من العضو ده؟','Block messages from this member?')))return;
 try{const {error}=await sb.rpc('block_member_chat',{thread:selected,blocked_state:!active.is_blocked});if(error)throw error;await inbox()}catch{setStatus(fail)}
 }
 const all=Array.from(new Map([...history,...messages].map(m=>[m.id,m])).values()).sort((a,b)=>a.id-b.id);
 return <View style={{gap:20}}>
 <header className="memberNav"><a href="./"><b>OPEN<span style={{color:'#d71934'}}>DIY</span></b></a><a href={"search.html?lang="+t("ar","en")}>{t('البحث','Search')}</a><a href={profile}>{t('ملفي','My profile')}</a><a href={'chat.html?'+new URLSearchParams({...url.get('u')&&{u:url.get('u')},lang:t('en','ar')})}>{t('EN','AR')}</a><button type="button" data-drawer aria-label={t("القائمة","Menu")}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M2 5h20M2 12h20M2 19h20"/></svg></button></header>
 <h1>{t('الرسائل الخاصة','Messages')}</h1>
 {!user?<article><p>{t('سجّل دخولك عشان تستخدم الرسائل.','Sign in to use messages.')}</p><a className="memberPrimary" href="./">{t('تسجيل الدخول من الورشة','Sign in from workshop')}</a></article>:<>
 <p>{t('تقدر تبدأ محادثة من ملف عضو وافق على استقبال الرسائل.','Start a conversation from a member profile that accepts messages.')} <a className="memberOutline" href={memberLink()}>{t('ابحث عن عضو','Find a member')}</a></p>
 <div className="chatLayout">
 <aside className="chatInbox" aria-label={t('المحادثات','Conversations')}>{threads.length?threads.map(x=><button disabled={sending} key={x.thread_id} className={selected===x.thread_id?'current':''} onClick={()=>{setSelected(x.thread_id);setStatus('')}}><b>{x.display_name||x.username}</b><small dir="ltr">@{x.username}</small><span>{x.last_body||t('محادثة جديدة','New conversation')}</span></button>):<p>{t('لسه مفيش محادثات.','No conversations yet.')}</p>}</aside>
 <section className="chatThread">{active?<><div className="chatHeading"><a href={memberLink(active.username)}><b>{active.display_name||active.username}</b> <small dir="ltr">@{active.username}</small></a><button onClick={block}>{active.is_blocked?t('إلغاء الحظر','Unblock'):t('حظر','Block')}</button></div>
 <div className="chatMessages" role="log" aria-label={t('الرسائل','Messages')}>{older&&<button onClick={more}>{t('رسائل أقدم','Load older messages')}</button>}
 {!all.length&&<p>{loading?t('جاري التحميل…','Loading…'):t('ابدأ المحادثة برسالة.','Start the conversation with a message.')}</p>}
 {all.map(m=><div key={m.id} className={'chatBubble '+(m.mine?'mine':'other')}><div dir="auto">{m.body}</div><time dateTime={m.created_at}>{new Date(m.created_at).toLocaleString(t('ar-EG','en-GB'),{dateStyle:'short',timeStyle:'short'})}</time></div>)}<span ref={bottom}/></div>
 {active.can_send?<form className="chatComposer" onSubmit={send}><label htmlFor="message">{t('رسالتك','Your message')}</label><div><textarea id="message" dir="auto" value={body} onChange={e=>setBody(e.target.value)} maxLength={2000} required placeholder={t('اكتب رسالة…','Write a message…')}/><button className="memberPrimary" disabled={sending||!body.trim()}>{sending?t('جاري الإرسال','Sending'):t('إرسال','Send')}</button></div></form>:<p>{t('الإرسال غير متاح. راجع إعدادات الخصوصية أو الحظر.','Sending is unavailable. Check privacy or block settings.')}</p>}</>:<p>{t('اختار محادثة أو ابدأ واحدة جديدة.','Choose a conversation or start a new one.')}</p>}
 </section></div>
 <div role="status">{status}</div></>}
 </View>
}
async function boot(){const cfg=window.OPENDIY_SUPABASE,sb=window.OpenDIYClient;const {data:{user}}=await sb.auth.getUser();root.render(<Chat sb={sb} user={user}/>);if(user)sb.auth.onAuthStateChange((_e,s)=>{if(!s||s.user.id!==user.id)location.reload()})}
boot().catch(()=>root.render(<p>{fail}</p>))
