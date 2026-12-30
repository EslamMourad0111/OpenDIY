import {catalog} from './searchCatalog.js'
// npm i react@19.2.6 react-dom@19.2.6 react-native-web@0.21.2
// npx esbuild@0.28.0 Studio.jsx --bundle --minify --outfile=studio.js
import React,{useState} from 'react'
import {createRoot} from 'react-dom/client'
import {View,Text,Pressable,Image} from 'react-native-web'
import {MemberSettings,memberLink,followingLink} from './MemberDirectory.jsx'
const ar=(new URLSearchParams(location.search).get('lang')||localStorage.diyLanguage||'ar').includes('ar')
const t=(a,b)=>ar?a:b
document.documentElement.lang=t('ar','en')
document.documentElement.dir=t('rtl','ltr')
document.body.classList.toggle('light',(localStorage.diyTheme||'').includes('light'))
const root=createRoot(document.querySelector('#root'))
const row={flexDirection:'row',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:12}
const home=<a href="./"><b>OPEN<span style={{color:'#ec243b'}}>DIY</span></b>　{t('الورشة','Workshop')}</a>
const fail=t('تعذّر الاتصال بالاستوديو. راجع إعداد قاعدة البيانات أو حاول تاني.','Studio unavailable. Check database setup or retry.')
const cfg=window.OPENDIY_SUPABASE
const sb=window.OpenDIYClient
const table=()=>sb.from('maker_studios')
async function compress(file,cover,avatar=false){
 if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>10000000)throw Error()
 const im=await createImageBitmap(file)
 const c=document.createElement('canvas')
 c.width=avatar?384:cover?1440:720;c.height=avatar?384:cover?480:450
 const s=Math.max(c.width/im.width,c.height/im.height)
 c.getContext('2d').drawImage(im,(c.width-im.width*s)/2,(c.height-im.height*s)/2,im.width*s,im.height*s)
 im.close()
 return c.toDataURL('image/jpeg',.76)
}
function Photo({src}){return typeof src==='string'&&src.startsWith('data:image/jpeg;base64,')?<img alt="" src={src}/>:null}
function Avatar({user,name,initial,persist,locked=false}){
 const [saved,setSaved]=useState(initial),[draft,setDraft]=useState(undefined)
 const [busy,setBusy]=useState(false),[status,setStatus]=useState('')
 const image=draft===undefined?saved:draft
 const label=t('تغيير الصورة الشخصية','Change profile photo')
 async function choose(e){
  const file=e.target.files[0];e.target.value=''
  if(!file)return
  setBusy(true);setStatus('')
  try{setDraft(await compress(file,false,true))}
  catch{setStatus(t('اختار صورة JPG أو PNG أو WebP حتى ١٠ ميجا','Select a JPG, PNG or WebP up to 10 MB'))}
  finally{setBusy(false)}
 }
 async function commit(){
  setBusy(true)
  try{
   if(!persist||!(await persist(draft)))throw Error()
   setSaved(draft);setDraft(undefined);setStatus(t('تم حفظ الصورة الشخصية','Profile photo saved'))
  }catch{setStatus(t('تعذّر حفظ الصورة. حاول مرة أخرى.','Could not save your photo. Try again.'))}
  finally{setBusy(false)}
 }
 return <div className="portrait">
 <input hidden type="file" id="avatar" accept="image/jpeg,image/png,image/webp" onChange={choose}/>
 <button type="button" disabled={busy||locked} className="pickFace" onClick={()=>document.getElementById('avatar').click()}>
 <span className="face">{image&&/^(data:image\/jpeg;base64,|https:\/\/)/i.test(image)?<img src={image} alt="" referrerPolicy="no-referrer"/>:Array.from(name)[0]}
 <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.8"><path d="M3 7h4l2-3h6l2 3h4v13H3Z"/><circle cx="12" cy="13" r="4"/></svg></span>
 <span>{label}</span></button>
 {draft!==undefined?<div><button type="button" className="saveFace" disabled={busy||locked} onClick={commit}>{draft?t('حفظ الصورة','Save photo'):t('تأكيد الحذف','Confirm removal')}</button> <button type="button" disabled={busy||locked} onClick={()=>{setDraft(undefined);setStatus('')}}>{t('إلغاء','Cancel')}</button></div>:saved&&<button type="button" onClick={()=>{setDraft(null);setStatus('')}}>{t('حذف الصورة','Remove photo')}</button>}
 <div role="status">{busy?t('لحظات…','Working…'):status}</div>
 </div>
}
function Studio({user,initial,name,avatar}){
 const [doc,setDoc]=useState(initial),[edit,setEdit]=useState(null),[busy,setBusy]=useState(false),[error,msg]=useState('')
 const p=doc?.portfolio||{projects:[],name,bio:''}
 async function save(next){
 if(busy)return
 setBusy(true);msg('')
 try{
 if(new Blob([JSON.stringify(next)]).size>3900000)return msg(t('المساحة ممتلئة. قلل عدد الصور.','Storage full. Remove an image.'))
 const q=doc?table().update({portfolio:next,revision:doc.revision+1}).eq('owner',user.id).eq('revision',doc.revision):table().insert({owner:user.id,portfolio:next})
 const res=await q.select().single()
 if(res.error)throw Error()
 setDoc(res.data);setEdit(null);return res.data.portfolio.avatar===next.avatar
 }catch{msg(t('لم يتم الحفظ. راجع الاتصال وحدّث الصفحة لو فتحت حسابك في جهاز تاني.','Save failed. Check connection or reload if another session made changes.'))}finally{setBusy(false)}
 }
 async function pick(e,cover){
 const file=e.target.files[0];e.target.value=''
 if(!file)return
 setBusy(true)
 try{const image=await compress(file,cover);if(cover)await save({...p,cover:image});else setEdit({...edit,image})}
 catch{msg(t('اختار صورة JPG أو PNG أو WebP لحد 10 ميجا','Choose JPG, PNG or WebP up to 10 MB'))}finally{setBusy(false)}
 }
 const locked=busy||!!edit
 const settings=new URLSearchParams(location.search).get('settings')==='1'
 const [saved,showSaved]=useState(false)
 const nav=<header className="studioNav">{home}<a href={'/search.html?lang='+t('ar','en')}>{t('البحث','Search')}</a><a href={'?'+new URLSearchParams({...settings&&{settings:'1'},lang:t('en','ar')})}>{t('EN','AR')}</a><button type="button" data-drawer aria-label={t("القائمة","Menu")}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M2 5h20M2 12h20M2 19h20"/></svg></button></header>
 if(settings)return <View style={{gap:18}}>{nav}<MemberSettings sb={sb} user={user} name={p.name} settings profileBio={p.bio||''} onSaveBio={value=>save({...p,bio:value})}/><div role="status">{busy?t('جاري الحفظ…','Saving…'):error}</div></View>
 return <View style={{gap:18}}>
 {nav}
 <div className="cover"><Photo src={p.cover}/><input hidden id="cover" type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>pick(e,true)}/><button disabled={locked} onClick={()=>document.getElementById('cover').click()}>{t('تغيير الغلاف','Change cover')}</button></div>
 <Avatar user={user} name={p.name} locked={locked} initial={Object.hasOwn(p,"avatar")?p.avatar:avatar} persist={value=>save({...p,avatar:value})}/>
 <View style={row}><Text accessibilityRole="header" style={{fontSize:32,fontWeight:'bold',color:'inherit',flexShrink:1,overflowWrap:'anywhere'}}>{p.name}</Text></View>
 <MemberSettings sb={sb} user={user} name={p.name}/>
 {p.bio&&<p style={{overflowWrap:'anywhere'}}>{p.bio}</p>}
 <nav className="myTabs">
 <button aria-pressed={!saved} onClick={()=>showSaved(false)}>{t('مشاريعي','Projects')}</button>
 <button aria-pressed={saved} onClick={()=>showSaved(true)}>{t('المحفوظات','Saved')}</button>
 <a href={'/chat.html?lang='+t('ar','en')}>{t('الرسائل','Messages')}</a></nav>
 {saved?<Bookmarks user={user}/>:<>
 <View style={row}><h2>{t('مشاريعي','My projects')} · {p.projects.length}</h2>
 <Pressable accessibilityRole="button" disabled={locked} style={{backgroundColor:'#cc102d',borderRadius:9,padding:15,opacity:locked?.55:1}} onPress={()=>setEdit({id:crypto.randomUUID()})}><Text style={{color:'white',fontWeight:'bold'}}>＋ {t('مشروع جديد','New project')}</Text></Pressable></View>
 <small>{t('مشاريعك خاصة إلا لو اخترت نشرها. المشاريع المنشورة بتظهر للأعضاء لو ملفك ظاهر في البحث.','Projects are private unless you publish them. Published projects are visible to members when your profile is discoverable.')}</small>
 <div role="status">{busy?t('لحظات…','Working…'):error}</div>
 {edit&&<form onSubmit={e=>{
 e.preventDefault();const f=new FormData(e.target),title=f.get('title').trim(),body=f.get('body').trim()
 if(!title)return msg(t('اكتب اسم','Enter a name'))
 if(edit.profile)return save({...p,name:title,bio:body,cover:f.has('remove')?'':p.cover})
 const published=f.has('published'); const item={...edit,title,body,published,publishedAt:published?(edit.published&&edit.publishedAt?edit.publishedAt:new Date().toISOString()):null}
 save({...p,projects:p.projects.some(x=>x.id===item.id)?p.projects.map(x=>x.id===item.id?item:x):[item,...p.projects]})
 }}>
 <label>{edit.profile?t('اسم العرض','Display name'):t('اسم المشروع','Project title')}<input autoFocus required name="title" maxLength={80} defaultValue={edit.profile?p.name:edit.title}/></label>
 <label>{edit.profile?t('نبذة عنك','Bio'):t('وصف المشروع','Description')}<textarea name="body" maxLength={2000} defaultValue={edit.profile?p.bio:edit.body}/></label>
 {edit.profile?p.cover&&<label><input type="checkbox" style={{width:'auto'}} name="remove"/>{t('حذف الغلاف','Remove cover')}</label>:<><Photo src={edit.image}/><label>{t('صورة المشروع','Project image')}<input type="file" disabled={busy} accept="image/jpeg,image/png,image/webp" onChange={e=>pick(e,false)}/></label></>}
 {edit.profile?<small>{t('لو ملفك ظاهر، تغيير اسمك هيحدّث اسمك في البحث.','If your profile is discoverable, changing your name updates it in search.')}</small>:<label className="publishCheck"><input type="checkbox" name="published" defaultChecked={!!edit.published}/>{t('نشر المشروع في ملفي وفي تحديثات المتابعين','Publish project on my profile and in followers’ updates')}</label>}<View style={row}><button disabled={busy}><b>{t('حفظ','Save')}</b></button><button disabled={busy} type="button" onClick={()=>{setEdit(null);msg('')}}>{t('إلغاء','Cancel')}</button></View></form>}
 <div style={{display:'grid',gap:16,gridTemplateColumns:'repeat(auto-fit,minmax(min(300px,100%),1fr))'}}>
 {p.projects.map(x=><article key={x.id}><Photo src={x.image}/><h3>{x.title}</h3><small>{x.published?t("منشور","Published"):t("خاص","Private")}</small><p>{x.body}</p><View style={row}><button disabled={locked} onClick={()=>save({...p,projects:p.projects.map(y=>y.id===x.id?{...y,published:!y.published,publishedAt:y.published?null:new Date().toISOString()}:y)})}>{x.published?t('إلغاء النشر','Unpublish'):t('نشر','Publish')}</button><button disabled={locked} onClick={()=>{setEdit(x);window.scrollTo(0,300)}}>{t('تعديل','Edit')}</button><button disabled={locked} onClick={()=>confirm(t('حذف المشروع؟','Delete project?'))&&save({...p,projects:p.projects.filter(y=>y.id!==x.id)})}>{t('حذف','Delete')}</button></View></article>)}
 {!p.projects.length&&!edit&&<article>{t('ابدأ بأول مشروع ليك. ضيف اسمه وصورته واحكي عملته إزاي.','Add your first build with a photo and the story behind it.')}</article>}</div></>}</View>
}
function Bookmarks({user}){
 const [data,set]=useState(null)
 React.useEffect(()=>{
  let live=true
  sb.from('user_state').select('state').eq('user_id',user.id).maybeSingle()
  .then(({data,error})=>{if(live)set(error?false:data?.state||{})},()=>{if(live)set(false)})
  return ()=>{live=false}
 },[user.id])
 if(!data)return <p role="status">{data===null?t('جارٍ التحميل…','Loading…'):t('تعذّر تحميل المحفوظات. حاول مجددًا.','Could not load saved items. Try again.')}</p>
 const entries=['saved','favorites'].flatMap(k=>catalog.filter(c=>Array.isArray(data[k])&&data[k].includes(c.id)).map(c=>({...c,market:k==='favorites'})))
 return <section><h2>{t('المحفوظات','Saved')} · {entries.length}</h2>
 {entries.map(c=><a key={c.slug+c.market} className="myItem" href={'/?lang='+t('ar','en')+'&'+(c.market?'listing=':'model=')+c.slug+(c.market?'#market':'')}><img alt="" src={'/assets/images/thumbs/'+c.slug+'.webp'}/><div>{c[t('ar','en')].name}<small>{c.market?t('السوق','Marketplace'):t('مشروع تفاعلي','Interactive project')}</small></div></a>)}
 {!entries.length&&<a className="myItem" href="/#projects">{t('احفظ مشروعًا من المكتبة ليظهر هنا.','Save a project from the library to see it here.')}</a>}</section>
}
async function boot(){
 const {data:{user}}=await sb.auth.getUser()
 if(!user)return root.render(<>{home}<p>{t('سجّل دخولك من الورشة لفتح ملفك.','Sign in from the workshop to open your profile.')}</p></>)
 sb.auth.onAuthStateChange((event,s)=>{if(!s||s.user.id!==user.id)location.replace('./')})
 const r=await table().select().eq('owner',user.id).maybeSingle()
 if(r.error){
 const result=await sb.from('profiles').select('display_name,avatar_url').eq('id',user.id).maybeSingle()
 const display=result.data?.display_name||user.user_metadata?.full_name||'Maker'
 return root.render(<><View style={row}>{home}<a href={"chat.html?lang="+t("ar","en")}>{t("الرسائل","Messages")}</a><a href={"search.html?lang="+t("ar","en")}>{t("البحث","Search")}</a><a href="courses.html">{t('الكورسات','Courses')}</a><button type="button" data-drawer aria-label={t("القائمة","Menu")}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M2 5h20M2 12h20M2 19h20"/></svg></button></View>
 <Bookmarks user={user}/><h1 style={{marginBottom:60}}>{t('ملفي الشخصي','My profile')}</h1>
 <form onSubmit={async e=>{
 e.preventDefault()
 const f=e.currentTarget, display_name=f.elements.display.value.trim()
 if(!display_name)return
 const res=await sb.from('profiles').upsert({id:user.id,display_name},{onConflict:'id'})
 f.querySelector('output').textContent=res.error?fail:t('تم الحفظ','Saved')
 }}><label>{t('اسم العرض','Display name')}<input name="display" required maxLength={80} defaultValue={display}/></label>
 <button>{t('حفظ','Save')}</button> <output role="status"/></form>
 <p>{t('الغلاف والمشاريع الشخصية غير متاحين حاليًا.','Covers and personal projects are currently unavailable.')}</p></>)
 }
 const [profile,directory]=await Promise.all([sb.from('profiles').select('display_name,avatar_url').eq('id',user.id).maybeSingle(),sb.from('member_directory').select('display_name').eq('owner',user.id).maybeSingle()])
 root.render(<Studio avatar={profile.data?.avatar_url} initial={r.data} user={user} name={directory.data?.display_name||profile.data?.display_name||user.user_metadata?.full_name||'Maker'}/>)
}
boot().catch(()=>root.render(<>{home}<p>{fail}</p></>))
