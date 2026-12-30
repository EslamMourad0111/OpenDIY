import React from 'react';
import {createRoot} from 'react-dom/client';
import {ar,t,Directory,routeHandle} from './MemberDirectory.jsx';
document.documentElement.lang=t('ar','en');document.documentElement.dir=t('rtl','ltr');
document.body.classList.toggle('light',(localStorage.diyTheme||'').includes('light'));
const root=createRoot(document.querySelector('#root'));
async function boot(){
 const cfg=window.OPENDIY_SUPABASE;
 const sb=window.supabase.createClient(cfg.url,cfg.anonKey);
 const {data:{user}}=await sb.auth.getUser();
 root.render(<Directory sb={sb} user={user}/>);
 if(user)sb.auth.onAuthStateChange((_event,session)=>{if(!session||session.user.id!==user.id)location.reload()});
}
if(!new URLSearchParams(location.search).get('u')&&!new URLSearchParams(location.search).has('following')&&!routeHandle()){if(location.pathname!='/members.html')root.render(<><h1>{t('الصفحة غير موجودة','Page not found')}</h1><a href='/'>OpenDIY</a></>);else location.replace('/search.html?type=members&lang='+t('ar','en'));}else boot().catch(()=>root.render(<p>{t('تعذّر الاتصال. حدّث الصفحة.','Connection failed. Reload the page.')}</p>));
