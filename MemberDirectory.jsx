import React,{useEffect,useState} from 'react';
import {View} from 'react-native-web';
export const ar=(new URLSearchParams(location.search).get('lang')||localStorage.diyLanguage||'ar').includes('ar');
export const t=(a,b)=>ar?a:b;
const key=(value)=>String(value||'').trim().replace(/^@/,'').toLowerCase();
const valid=(value)=>/^[a-z0-9][a-z0-9_]{2,29}$/.test(value);
const reserved=new Set('index profile profiles settings members search chat content community about courses help privacy assets js src licenses api admin 404 login signup account marketplace projects following waitlist robots sitemap'.split(' '));
export const routeHandle=()=>{const path=location.pathname.match(/^\/([a-zA-Z0-9][a-zA-Z0-9_]{2,29})\/?$/);return path&&valid(key(path[1]))&&!reserved.has(key(path[1]))?key(path[1]):''};
export const memberLink=(handle='')=>valid(key(handle))?(reserved.has(key(handle))?'/members.html?u=@'+key(handle):'/'+key(handle)):'/search.html?type=members&lang='+t('ar','en');
export const followingLink=()=> '/members.html?following=1&lang='+t('ar','en');
localStorage.setItem('diyLanguage',JSON.stringify(t('ar','en')));localStorage.opendiyLang=t('ar','en');
const failure=t('تعذّر الاتصال بدليل الأعضاء. حاول مرة تانية.','Could not connect to the member directory. Try again.');
const chatFailure=t('المراسلة غير متاحة. حاول مرة تانية.','Messaging unavailable. Please try again.');
function ownURL(handle){
 if(valid(handle)&&new URLSearchParams(location.search).get('settings')!=='1')history.replaceState(null,'',memberLink(handle));
}
const imageData=value=>typeof value==='string'&&value.startsWith('data:image/jpeg;base64,/9j/')?value:'';
export function useMedia(sb,rows,cover=false){
 const handles=(rows||[]).map(row=>row.username).filter(valid).slice(0,30).join(',');
 const [media,update]=useState(new Map());
 useEffect(()=>{
   let live=true;update(new Map());
   if(!handles||!sb)return;
   (async()=>{
    const {data,error}=await sb.rpc('member_media',{handles:handles.split(','),include_cover:cover});
    if(!live||error)return;
    update(new Map((data||[]).map(item=>[item.username,{avatar:imageData(item.avatar),cover:imageData(item.cover)}])));
   })().catch(()=>{});
   return()=>{live=false};
 },[sb,handles,cover]);
 return media;
}
export function Portrait({member,photo}){
 const [failed,fail]=useState('');
 return <span className="memberInitial" aria-hidden="true">{photo&&photo!==failed?<img alt="" src={photo} onError={()=>fail(photo)}/>:Array.from(member.display_name||member.username)[0]?.toUpperCase()}</span>
}
function PhotoLink({sb}){
 const [msg,setMsg]=useState(''),[busy,setBusy]=useState(false);
 async function share(enabled){
 if(!confirm(enabled?t('أي حد معاه الرابط هيشوف صورتك واسم المستخدم. تنسخ الرابط بالصورة؟','Anyone with the link can see your photo and username. Copy photo link?'):t('توقف رابط الصورة الحالي؟','Disable your current photo link?')))return;
 setBusy(true);setMsg('');
 try{
 const {data,error}=await sb.rpc('share_opendiy_photo',{enabled});if(error)throw error;
 if(!enabled){setMsg(t('تم إيقاف الرابط.','Link disabled.'));return}
 if(!data)throw Error();
 const link='https://opendiy-share.mo-heikal.chatgpt.site/p/'+data;
 try{await navigator.clipboard.writeText(link);setMsg(t('تم نسخ الرابط بالصورة','Photo link copied'))}catch{setMsg(link)}
 }catch(e){setMsg(e.message?.includes('NO_PHOTO')?t('ارفع صورة للملف الأول.','Upload a profile photo first.'):failure)}finally{setBusy(false)}
 }
 return <><button className="memberPrimary" disabled={busy} onClick={()=>share(true)}>{t('مشاركة بالصورة','Share with photo')}</button><button className="memberOutline" disabled={busy} onClick={()=>share(false)}>{t('إيقاف رابط الصورة','Disable photo link')}</button><span style={{overflowWrap:'anywhere'}} role="status">{msg}</span></>
}
function OwnerIdentity({sb,directory}){
 const [followers,setFollowers]=useState(null),[copy,setCopy]=useState('');
 const handle=directory.username;
 useEffect(()=>{let live=true;sb.rpc('member_follow_state',{handle}).then(({data})=>{if(live)setFollowers(data?.[0]?.followers??null)});return()=>{live=false}},[handle,sb]);
 return <section className="profileIdentity"><div className="handle"><bdi dir="ltr">@{handle}</bdi>{followers!=null&&<> · {followers} {t('متابع',followers===1?'follower':'followers')}</>}</div>
 <div className="memberActions"><a className="memberOutline" href={'/profile.html?settings=1&lang='+t('ar','en')}>{t('تعديل الملف','Edit profile')}</a><button className="memberOutline" onClick={async()=>{const url=location.origin+memberLink(handle);try{await navigator.clipboard.writeText(url);setCopy(t('تم النسخ','Copied'))}catch{setCopy(url)}}}>{t('نسخ رابط الملف','Copy profile link')}</button><a className="memberOutline" href={followingLink()}>{t('المتابَعون','Following')}</a><PhotoLink sb={sb}/><span role="status">{copy}</span></div>
 <p>{t('كل الأعضاء يقدروا يلاقوك بالاسم أو اسم المستخدم ويراسلوك، إلا في حالة الحظر.','Members can find you by name or username and message you unless blocked.')}</p></section>
}
function PasswordSettings({sb,user}){
 const [busy,setBusy]=useState(false),[status,setStatus]=useState('');
 const emailProvider=user.app_metadata?.providers?.includes('email')||user.app_metadata?.provider==='email';
 async function change(e){
  e.preventDefault();if(busy)return;const form=e.currentTarget,f=new FormData(form),current=String(f.get('current')),password=String(f.get('password')),confirm=String(f.get('confirm'));
  if(password.length<8||password!==confirm){setStatus(t('كلمة السر الجديدة لازم تكون ٨ حروف على الأقل ومتطابقة مع التأكيد.','Use at least 8 characters and make sure both new passwords match.'));return}
  if(password===current){setStatus(t('اختار كلمة سر مختلفة.','Choose a different password.'));return}
  setBusy(true);setStatus('');
  try{
   const reauth=await sb.auth.signInWithPassword({email:user.email,password:current});
   if(reauth.error||reauth.data.user?.id!==user.id){setStatus(t('كلمة السر الحالية غير صحيحة، أو الحساب يحتاج استعادة كلمة السر.','Current password is incorrect, or the account requires password recovery.'));return}
   const {error}=await sb.auth.updateUser({password});if(error)throw error;
   form.reset();setStatus(t('تم تغيير كلمة السر بنجاح.','Password changed successfully.'));
  }catch{setStatus(t('لم يتم تغيير كلمة السر. جرّب رابط الاستعادة.','Password was not changed. Try the recovery link.'))}finally{setBusy(false)}
 }
 async function reset(){
  if(busy||!user.email)return;setBusy(true);setStatus('');
  try{const {error}=await sb.auth.resetPasswordForEmail(user.email,{redirectTo:location.origin+'/?auth=recovery'});if(error)throw error;setStatus(t('تم طلب رابط استعادة كلمة السر على بريد حسابك.','Password recovery link requested for your account email.'))}
  catch{setStatus(t('تعذّر إرسال رابط الاستعادة. حاول تاني.','Could not request a recovery link. Try again.'))}finally{setBusy(false)}
 }
 return <section className="settingsCard"><h2>{t('كلمة السر والأمان','Password & security')}</h2>
 {emailProvider?<form className="memberForm" onSubmit={change}><label>{t('كلمة السر الحالية','Current password')}<input type="password" name="current" required autoComplete="current-password"/></label><label>{t('كلمة السر الجديدة','New password')}<input type="password" name="password" required minLength={8} autoComplete="new-password"/></label><label>{t('تأكيد كلمة السر الجديدة','Confirm new password')}<input type="password" name="confirm" required minLength={8} autoComplete="new-password"/></label><button className="memberPrimary" disabled={busy}>{t('تغيير كلمة السر','Change password')}</button></form>:<p>{t('لو بتسجّل الدخول عن طريق Google، استخدم رابط الاستعادة لتعيين كلمة سر للحساب.','If you sign in with Google, use the recovery link to set an account password.')}</p>}
 <button className="memberOutline" disabled={busy||!user.email} onClick={reset}>{t('نسيت كلمة السر / إرسال رابط استعادة','Forgot password / Send recovery link')}</button><p role="status">{busy?t('لحظات…','Working…'):status}</p></section>
}
export function MemberSettings({sb,user,name,settings=false,profileBio='',onSaveBio}){
 const [directory,setDirectory]=useState(null),[status,setStatus]=useState(''),[busy,setBusy]=useState(false),[section,setSection]=useState(new URLSearchParams(location.search).get('section')==='privacy'?'privacy':'identity');
 async function load(){
  setStatus('');setBusy(true);
  try{const {data,error}=await sb.from('member_directory').select('*').eq('owner',user.id).single();if(error)throw error;setDirectory(data);ownURL(data.username)}
  catch{setStatus(failure)}finally{setBusy(false)}
 }
 useEffect(()=>{load()},[user.id,name]);
 async function saveFields(fields){
  if(busy)return;setBusy(true);setStatus('');
  try{
   const {data,error}=await sb.from('member_directory').update(fields).eq('owner',user.id).select('*').single();
   if(error){if(error.code==='23505'){setStatus(t('الاسم ده مستخدم بالفعل. جرّب اسم تاني.','That username is taken. Try another.'));return}if(error.message?.includes('RESERVED_USERNAME')){setStatus(t('اسم المستخدم محجوز.','Username is reserved.'));return}throw error}
   setDirectory(data);ownURL(data.username);setStatus(t('تم حفظ إعدادات حسابك.','Account settings saved.'));
  }catch{setStatus(failure)}finally{setBusy(false)}
 }
 async function saveName(e){
  e.preventDefault();const value=String(new FormData(e.currentTarget).get('name')).trim();if(!value||busy)return;
  setBusy(true);setStatus('');
  try{const {error}=await sb.rpc('set_opendiy_display_name',{new_name:value});if(error)throw error;location.reload()}catch{setStatus(t('تعذّر حفظ الاسم. حاول مرة تانية.','Could not save name. Try again.'))}finally{setBusy(false)}
 }
 function saveUsername(e){
  e.preventDefault();const username=key(new FormData(e.currentTarget).get('username'));
  if(!valid(username)||reserved.has(username)){setStatus(t('اختار ٣–٣٠ حرف إنجليزي أو رقم أو _ واسم غير محجوز.','Use 3–30 English letters, numbers or _, and a non-reserved name.'));return}saveFields({username})
 }
 if(!directory)return <p role="status">{busy?t('جاري تحميل إعدادات الحساب…','Loading account settings…'):status}</p>;
 if(!settings)return <OwnerIdentity sb={sb} directory={directory}/>;
 return <section className="settingsPage"><h1>{t('الإعدادات','Settings')}</h1><a href={'/profile.html?lang='+t('ar','en')}>{t('الرجوع للملف الشخصي','Back to profile')}</a>
 <nav className="settingsTabs" aria-label={t('أقسام الإعدادات','Settings sections')}>{[['identity',t('الحساب','Account')],['password',t('كلمة السر','Password')],['privacy',t('الخصوصية','Privacy')]].map(([id,label])=><button key={id} type="button" className={section===id?'active':''} aria-pressed={section===id} disabled={busy} onClick={()=>{setSection(id);setStatus('')}}>{label}</button>)}</nav>
 {section==='identity'&&<><section className="settingsCard"><h2>{t('تعديل الاسم','Edit name')}</h2><form className="memberForm" onSubmit={saveName}><label>{t('الاسم الكامل','Full name')}<input name="name" maxLength={80} required defaultValue={directory.display_name||name}/></label><small>{t('بعد الحفظ، الأعضاء هيقدروا يلاقوك بالاسم واسم المستخدم.','Saving this name makes it searchable by signed-in members.')}</small><button className="memberPrimary" disabled={busy}>{t('حفظ الاسم','Save name')}</button></form></section>
 <section className="settingsCard"><h2>{t('تعديل اسم المستخدم','Edit username')}</h2><form className="memberForm" onSubmit={saveUsername}><label>{t('اسم المستخدم','Username')}<input name="username" dir="ltr" autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={30} required defaultValue={directory.username}/></label><small dir="ltr">{location.origin+memberLink(directory.username)}</small><button className="memberPrimary" disabled={busy}>{t('حفظ اسم المستخدم','Save username')}</button></form></section>
 <section className="settingsCard"><h2>{t('تعديل النبذة','Edit bio')}</h2><form className="memberForm" onSubmit={async e=>{e.preventDefault();const f=new FormData(e.currentTarget);const bio=String(f.get('bio')).trim();if(onSaveBio&&await onSaveBio(bio))setStatus(t('تم حفظ النبذة.','Bio saved.'));else setStatus(failure)}}><textarea name="bio" maxLength={2000} defaultValue={profileBio}/><button className="memberPrimary" disabled={busy}>{t('حفظ النبذة الخاصة','Save private bio')}</button></form></section></>}
 {section==='password'&&<PasswordSettings sb={sb} user={user}/>}
 {section==='privacy'&&<section className="settingsCard"><h2>{t('الخصوصية','Privacy')}</h2><form className="memberForm" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);saveFields({share_avatar:f.has('share_avatar'),share_cover:f.has('share_cover'),...directory.discoverable&&{bio:String(f.get('bio')).trim()}})}}>
 {['share_avatar','share_cover'].map((id,i)=><label key={id} className="memberCheck"><input type="checkbox" name={id} defaultChecked={directory[id]}/>{i?t('عرض الغلاف لأعضاء المجتمع','Show my cover to members'):t('عرض صورتي للأعضاء في البحث والملف','Show my uploaded photo in member search and on my profile')}</label>)}
 <p>{t('البحث والمراسلة متاحين لكل الأعضاء. تقدر تحظر عضو من المحادثة.','All members can search and message each other. You can block someone in chat.')}</p>{directory.discoverable&&<>
 <label>{t('النبذة العامة','Public bio')}<textarea name="bio" maxLength={500} defaultValue={directory.bio}/></label></>}
 <small>{t('البريد والموبايل والعمر والمشاريع الخاصة مش بيظهروا للأعضاء.','Email, phone, age and private projects stay private.')}</small><button className="memberPrimary" disabled={busy}>{t('حفظ الخصوصية','Save privacy')}</button></form></section>}
 <div role="status">{busy?t('جاري الحفظ…','Saving…'):status}</div></section>
}
function MemberCard({member,photo}){
 return <article className="memberCard"><Portrait member={member} photo={photo}/><div>
 <h2>{member.display_name}</h2><div className="handle" dir="ltr">@{member.username}</div><a className="memberOutline" href={memberLink(member.username)}>{t('عرض الملف','View profile')}</a>
 </div></article>
}
function Projects({projects,feed=false}){
 return <div className="memberProjectGrid">{projects.map(p=><article key={(p.username||'')+':'+p.project_id} className="memberProject">
 {p.image?.startsWith('data:image/jpeg;base64,')&&<img alt="" src={p.image} loading="lazy"/>}
 {feed&&<a href={memberLink(p.username)}><b>{p.display_name}</b> <span dir="ltr">@{p.username}</span></a>}
 <h3>{p.title}</h3><p dir="auto">{p.body}</p>
 </article>)}</div>
}
function InlineMessage({sb,member}){
 const [open,setOpen]=useState(false),[draft,setDraft]=useState(''),[busy,setBusy]=useState(false),[status,setStatus]=useState('');
 async function send(e){
  e.preventDefault();if(busy||!draft.trim())return;setBusy(true);setStatus('');
  try{
   const thread=await sb.rpc('open_member_chat',{handle:member.username});if(thread.error)throw thread.error;
   const result=await sb.rpc('send_member_message',{thread:thread.data,message:draft.trim()});if(result.error)throw result.error;
   setDraft('');setStatus(t('تم إرسال رسالتك.','Message sent.'));
  }catch(err){setStatus(err.message?.includes('RATE_LIMIT')?t('استنى دقيقة قبل الإرسال مرة تانية.','Wait a minute before sending again.'):chatFailure)}finally{setBusy(false)}
 }
 return <><button className="memberPrimary" type="button" aria-expanded={open} onClick={()=>setOpen(v=>!v)}>{t('مراسلة','Message')}</button>{open&&<section className="profileMessage"><form onSubmit={send}>
 <label htmlFor="profileMessage">{t('رسالة خاصة إلى','Private message to')} {member.display_name}</label>
 <textarea autoFocus id="profileMessage" dir="auto" maxLength={2000} required value={draft} onChange={e=>setDraft(e.target.value)} placeholder={t('اكتب رسالتك هنا…','Write your message here…')}/>
 <div className="memberActions"><button className="memberPrimary" disabled={busy||!draft.trim()}>{busy?t('جاري الإرسال…','Sending…'):t('إرسال','Send')}</button><a className="memberOutline" href={'chat.html?'+new URLSearchParams({u:member.username,lang:t('ar','en')})}>{t('فتح المحادثة','Open conversation')}</a><button type="button" onClick={()=>setOpen(false)}>{t('إغلاق','Close')}</button></div><div role="status">{status}</div>
 </form></section>}</>
}
function Profile({sb,member}){
 const media=useMedia(sb,[member],true).get(member.username);
 const [state,setState]=useState(null),[projects,setProjects]=useState(null),[busy,setBusy]=useState(false),[status,setStatus]=useState(''),[copied,setCopied]=useState(false);
 useEffect(()=>{let live=true;(async()=>{try{
 const [f,p]=await Promise.all([sb.rpc('member_follow_state',{handle:member.username}),sb.rpc('member_public_projects',{handle:member.username})]);if(!live)return;
 if(f.error||p.error)throw Error();setState(f.data?.[0]||null);setProjects(p.data||[]);
 }catch{if(live)setStatus(failure)}})();return()=>{live=false}},[member.username]);
 async function follow(){
 if(!state||busy||state.is_own)return;setBusy(true);setStatus('');
 try{const result=await sb.rpc('set_member_follow',{handle:member.username,follow_state:!state.following});if(result.error)throw result.error;
 const next=await sb.rpc('member_follow_state',{handle:member.username});if(next.error)throw next.error;setState(next.data?.[0]||null)}catch{setStatus(failure)}finally{setBusy(false)}
 }
 return <><article className="memberProfile"><div className="makerCover">{media?.cover&&<img src={media.cover} alt=""/>}</div><div className="memberProfileHeading"><Portrait member={member} photo={media?.avatar}/><div><h1>{member.display_name}</h1><div className="handle" dir="ltr">@{member.username}</div>{state&&<p>{state.followers} {t('متابع','followers')}</p>}</div></div>
 {member.bio&&<p>{member.bio}</p>}
 <div className="memberActions">
 {state&&!state.is_own&&<button className={state.following?'memberOutline':'memberPrimary'} disabled={busy} aria-pressed={state.following} onClick={follow}>{state.following?t('إلغاء المتابعة','Unfollow'):t('متابعة','Follow')}</button>}
 {member.allow_messages&&<InlineMessage sb={sb} member={member}/>}
 {state?.is_own&&<PhotoLink sb={sb}/>}{state?.is_own&&<a className="memberPrimary" href={'profile.html?lang='+t('ar','en')}>{t('تعديل ملفي','Edit my profile')}</a>}
 <button className="memberOutline" onClick={async()=>{try{await navigator.clipboard.writeText(new URL(memberLink(member.username),location.href).href);setCopied(true)}catch{setStatus(t('انسخ الرابط من شريط العنوان.','Copy the address from your browser.'))}}}>{copied?t('تم النسخ','Copied'):t('نسخ رابط الملف','Copy profile link')}</button>
 </div><div role="status">{status}</div></article>
 <section><h2>{t('المشاريع المنشورة','Published projects')}</h2>{projects===null?<p>{t('جاري التحميل…','Loading…')}</p>:projects.length?<Projects projects={projects}/>:<p>{t('لسه مفيش مشاريع منشورة.','No published projects yet.')}</p>}</section></>
}
function Following({sb}){
 const [data,setData]=useState(null),[status,setStatus]=useState('');
 useEffect(()=>{let live=true;Promise.all([sb.rpc('followed_members'),sb.rpc('followed_member_projects')]).then(([m,p])=>{if(!live)return;if(m.error||p.error)throw Error();setData({members:m.data||[],projects:p.data||[]})}).catch(()=>{if(live)setStatus(failure)});return()=>{live=false}},[]);
 const media=useMedia(sb,data?.members);
 return <><h1>{t('المتابَعون','Following')}</h1><p>{t('آخر المشاريع المنشورة من الأعضاء اللي بتتابعهم.','Latest published projects from members you follow.')}</p><div role="status">{status}</div>{data?<><h2>{t('المشاريع','Projects')}</h2>{data.projects.length?<Projects projects={data.projects} feed/>:<p>{t('مفيش مشاريع منشورة من متابَعين لسه.','No published projects from your following yet.')}</p>}<h2>{t('الأعضاء اللي بتتابعهم','People you follow')}</h2><div className="memberGrid">{data.members.map(m=><MemberCard key={m.username} member={m} photo={media.get(m.username)?.avatar}/>)}</div>{!data.members.length&&<a className="memberPrimary" href={memberLink()}>{t('ابحث عن أعضاء','Find people')}</a>}</>:!status&&<p>{t('جاري التحميل…','Loading…')}</p>}</>
}
export function Directory({sb,user}){
 const params=new URLSearchParams(location.search),handle=key(params.get('u')||routeHandle()),following=params.get('following')==='1';
 const [results,setResults]=useState(null),[status,setStatus]=useState('');
 useEffect(()=>{if(!user||!handle)return;let live=true;
 sb.rpc('get_opendiy_member',{handle}).then(({data,error})=>{if(!live)return;if(error)throw error;setResults(data||[]);if(data?.length){history.replaceState(null,'',memberLink(data[0].username));document.title=data[0].display_name+' (@'+data[0].username+') · OpenDIY'}}).catch(()=>{if(live)setStatus(failure)});return()=>{live=false}
 },[user,handle]);
 return <View style={{gap:20}}>
 <header className="memberNav"><a href="./"><b>OPEN<span style={{color:'#d71934'}}>DIY</span></b></a><a href={'search.html?lang='+t('ar','en')}>{t('البحث','Search')}</a><a href={followingLink()}>{t('المتابَعون','Following')}</a><a href={'profile.html?lang='+t('ar','en')}>{t('ملفي الشخصي','My profile')}</a><a href={handle?memberLink(handle)+(memberLink(handle).includes('?')?'&':'?')+'lang='+t('en','ar'):'/members.html?following=1&lang='+t('en','ar')}>{t('EN','AR')}</a><button type="button" data-drawer aria-label={t("القائمة","Menu")}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M2 5h20M2 12h20M2 19h20"/></svg></button></header>
 <main>{!user?<article><h1>{t('مجتمع OpenDIY','OpenDIY community')}</h1><p>{t('سجّل دخولك عشان تشوف ملفات الأعضاء وتتابعهم.','Sign in to view and follow member profiles.')}</p><a className="memberPrimary" href="/vision.html?signin=1">{t('العودة للورشة وتسجيل الدخول','Go to workshop and sign in')}</a></article>:following?<Following sb={sb}/>:<>
 <a href={memberLink()}>{t('الرجوع للبحث','Back to member search')}</a>
 <div role="status">{status||(!results?t('جاري التحميل…','Loading…'):'')}</div>{results?.length===0&&<article>{t('الملف غير متاح.','This profile is unavailable.')}</article>}{results?.[0]&&<Profile sb={sb} member={results[0]}/>}</>}</main></View>
}
