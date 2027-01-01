(() => {
  const cfg=window.OPENDIY_SUPABASE;
  const client=window.OpenDIYClient=cfg?.url && cfg.anonKey && window.supabase?.createClient(cfg.url,cfg.anonKey);
  const root=document.documentElement;
  const t=(a,b)=>root.lang==='ar'?a:b;
  const panel=document.createElement('dialog');
  panel.id='siteDrawer';
  panel.setAttribute('aria-labelledby','drawerHeading');
  document.body.append(panel);
  let member=false, trigger;
  const light=()=>root.dataset.theme==='light'||document.body.classList.contains('light');
  function appearance(){
    panel.classList.toggle('day',light());
    panel.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(light()===(b.dataset.mode==='light'))));
  }
  function fill(){
    const link=(href,a,b,cls='')=>'<a class="'+cls+'" href="'+href+'">'+t(a,b)+'</a>';
    const lang=t('ar','en');
    panel.innerHTML='<div class="drawerTop"><b id="drawerHeading">'+t('القائمة','Menu')+'</b><button autofocus aria-label="'+t('إغلاق','Close')+'" data-dismiss>×</button></div>'+
    (member?link('/profile.html?lang='+lang,'ملفي الشخصي','My profile','drawerCTA'):link('/vision.html?signin=1&lang='+lang,'تسجيل الدخول','Sign in','drawerCTA')+link('/vision.html?signup=1&lang='+lang,'إنشاء حساب','Create account'))+
    link('/','مجتمع OpenDIY','OpenDIY Community')+link('/vision.html','الرؤية','Vision')+
    link('/vision.html#workshop','3D Workshop','3D Workshop')+link('/courses.html','الكورسات والمحتوى','Courses & content')+
    link('/vision.html#market','السوق','Marketplace')+link('/search.html?lang='+lang,'البحث','Search')+
    link('/vision.html?waitlist=1','انضم لقائمة الانتظار','Join the waitlist')+link('/help.html','مركز المساعدة','Help center')+
    '<div class="modes"><strong>'+t('المظهر','Appearance')+'</strong><div><button data-mode="light">'+t('فاتح','Light')+'</button><button data-mode="dark">'+t('داكن','Dark')+'</button></div></div>'+
    (member?link('/profile.html?settings=1&lang='+lang,'الإعدادات','Settings')+'<button class="exit">'+t('تسجيل الخروج','Log out')+'</button>':'')+'<output role="status"></output>';
    appearance();
  }
  client?.auth.onAuthStateChange((event,session)=>{
    const next=!!session?.user;
    if(member!==next){member=next;if(panel.open)fill()}
    if(event==='SIGNED_OUT') {
      try{for(const k of ['openDIYKinetic','opendiy-cart6','opendiy-guides6','diyProgressKinetic','openDIYWishlist'])localStorage.removeItem(k)}catch{}
    }
  });
  panel.addEventListener('close',()=>{trigger?.setAttribute('aria-expanded','false');trigger?.focus({preventScroll:true})});
  panel.addEventListener('keydown',e=>e.stopPropagation());
  document.addEventListener('click',e=>{
    const b=e.target.closest('#menu,[data-drawer]');
    if(!b)return;
    e.stopImmediatePropagation();e.preventDefault();trigger=b;fill();
    b.setAttribute('aria-controls',panel.id);b.setAttribute('aria-expanded','true');
    panel.showModal();panel.scrollTop=0;
  },true);
  panel.addEventListener('click',async e=>{
    e.stopPropagation();
    const b=e.target;
    const rect=panel.getBoundingClientRect();
    if(b.hasAttribute('data-dismiss')||e.clientX<rect.left||e.clientX>rect.right)return panel.close();
    if(b.dataset.mode){
      const mode=b.dataset.mode;
      if(light()!==(mode==='light')){
        const switcher=document.querySelector('#themeSwitch');
        if(switcher){switcher.click();trigger?.setAttribute("aria-expanded","true");}
        else document.body.classList.toggle('light',mode==='light');
        try{localStorage.diyTheme=JSON.stringify(mode);localStorage.opendiyTheme=mode}catch{}
      }
      appearance();b.focus();return;
    }
    if(b.matches('.exit')){
      b.disabled=true;
      try{await window.OpenDIYAuth?.syncNow();const {error}=await client.auth.signOut({scope:'local'});if(error)throw error;location.replace('/')}
      catch{b.disabled=false;panel.querySelector('output').textContent=t('تعذّر تسجيل الخروج، حاول مجددًا.','Could not sign out. Please try again.')}
    }else if(b.matches('a')&&window.OpenDIYAuth&&!e.ctrlKey&&!e.metaKey){
      e.preventDefault();const dest=b.href;panel.close();
      if(dest.includes('signin=1'))return window.OpenDIYAuth.open('signin');
      if(dest.includes('signup=1'))return window.OpenDIYAuth.open('signup');
      if(member&&dest.includes('profile.html'))await window.OpenDIYAuth.syncNow();
      if(b.hash&&location.pathname==='/vision.html'&&new URL(dest).pathname===location.pathname){
        document.querySelector('#nav [data-action="'+b.hash.slice(1)+'"]')?.click();return;
      }
      location.assign(dest);
    }
  });
  const authMode=new URLSearchParams(location.search).get('signup')==='1'?'signup':'signin';
  if(new URLSearchParams(location.search).get(authMode)==='1'){
    addEventListener('load',()=>{if(!member)window.OpenDIYAuth?.open(authMode);const url=new URL(location.href);url.searchParams.delete(authMode);history.replaceState(null,'',url)});
  }
})();
