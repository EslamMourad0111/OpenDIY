// Single site-wide search entry; preserve existing workshop/local filter controls.
(()=> {
 const params=new URLSearchParams(location.search);
 const language=()=>document.documentElement.lang==='en'?'en':'ar';
 const label=()=>language()==='ar'?'البحث في OpenDIY':'Search OpenDIY';
 const link=()=> 'search.html?lang='+language();
 const update=()=>{
   const existing=document.querySelector('header [data-action="search"]');
   if(existing){existing.removeAttribute('data-action');existing.id='globalSearchNav';existing.addEventListener('click',()=>location.assign(link()));}
   let btn=document.getElementById('globalSearchNav');
   const tools=document.querySelector('header .tools');
   if(!btn&&tools){
    btn=document.createElement('button');btn.id='globalSearchNav';btn.type='button';
    btn.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5" stroke-linecap="round"/></svg>';
    btn.addEventListener('click',()=>location.assign(link()));tools.prepend(btn);
   }
   if(btn){btn.setAttribute('aria-label',label());btn.title=label()}
 };
 const start=()=>{
   update();new MutationObserver(update).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
   // A product result opens the exact existing Marketplace item dialog; no duplicate catalog prices.
   const id=({'rc-buggy':0,'robot-arm':1,'kinetic-sand-table':2,'fpv-drone':7,'gear-clock':4})[params.get('listing')];
   if(Number.isInteger(id)){const item=document.querySelector('#market [data-item="'+id+'"]');if(item)requestAnimationFrame(()=>item.click())}
 };
 if(document.readyState==='complete')start();else window.addEventListener('load',start,{once:true});
})();
