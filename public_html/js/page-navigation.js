(() => {
  'use strict';
  const path=location.pathname;
  // Keep existing shared links and old bookmarks useful after moving sections.
  if(path==='/'||path==='/index.html') {
    const destinations={work:'/projects.html',about:'/about/',contact:'/contact/',software:'/services/',writing:'/writing/#library',delivery:'/process/#delivery',capabilities:'/process/#capabilities','release-preview':'/process/#delivery'};
    const projectHashes=new Set(["resilienceops-control-plane", "lw-erp", "titan-ai-control-plane", "fieldops-form-platform", "queuecare-clinic-queue", "educenter-management-platform", "calmspace-focus-studio", "cloudpos-retail-platform", "retailops-delivery-lab", "cloudmart-order-pipeline", "aimforge-3d-trainer", "gtsc-gemstone-suite", "khayalgali-publishing-studio", "jmd-gold-office", "homelab-operations-platform", "gitops-cluster-lab", "astracloud-developer-platform", "ubuntu-homelab-bootstrap", "secure-server-bootstrap", "devops-automation-toolkit", "research-workbench"]);
    let hash='';try{hash=decodeURIComponent(location.hash.slice(1));}catch{}
    const intent=new URLSearchParams(location.search).get('intent');
    const buying=['buy-project','buy-software','custom-software','infrastructure','source-access'].includes(intent);
    let destination=destinations[hash] || (buying?'/contact/':null);
    if(!destination && projectHashes.has(hash) && !document.getElementById(hash)) destination='/projects.html#'+encodeURIComponent(hash);
    if(destination) {const target=new URL(destination,location.origin);target.search=location.search;location.replace(target.pathname+target.search+target.hash);return;}
  }
  const loginIcon='<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><rect x="4" y="8" width="12" height="9" rx="2" stroke="currentColor" stroke-width="1.5"/><path d="M7 8V6a3 3 0 0 1 6 0v2" stroke="currentColor" stroke-width="1.5"/></svg>';
  const setupChrome=()=>{
    const navigation=document.querySelector('[data-site-nav]');
    const header=document.querySelector('.site-header');
    if(navigation && header) {
      navigation.querySelectorAll('a').forEach(link=>{
      const url=new URL(link.href,location.origin);
      if(url.origin!==location.origin)return;
      const active=url.pathname==='/projects.html'?/projects|case-studies|gallery/.test(path):url.pathname==='/services/'?/services|solutions|brief|process/.test(path):url.pathname==='/writing/'?path.startsWith('/writing/'):url.pathname==='/about/'?path.startsWith('/about/')||path==='/resume.html':url.pathname==='/contact/'?path.startsWith('/contact/'):false;
      if(active)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
      });
      let wrap=navigation.closest('.nav-wrap');
      if(!wrap){wrap=document.createElement('div');wrap.className='nav-wrap';navigation.parentElement.append(wrap);wrap.append(navigation);}
      let controls=wrap.querySelector('.nav-actions');
      if(!controls){controls=document.createElement('div');controls.className='nav-actions';wrap.append(controls);}
      const menu=header.querySelector('[data-menu-toggle]');
      const search=header.querySelector('.header-search');
      const theme=header.querySelector('[data-theme-toggle]');
      let lock=header.querySelector('a[href="/admin/"]');
      if(!lock){lock=document.createElement('a');lock.href='/admin/';}
      lock.className='dashboard-link';lock.innerHTML=loginIcon;lock.setAttribute('aria-label','Dashboard login');lock.title='Dashboard login';lock.removeAttribute('aria-current');
      const mobileTools=document.createElement('div');mobileTools.className='mobile-nav-tools';navigation.append(mobileTools);
      const mobile=matchMedia('(max-width:960px)');
      const alignControls=()=>{
        const destination=mobile.matches?mobileTools:controls;
        if(search)destination.append(search);if(theme)destination.append(theme);
        if(menu)controls.append(menu);controls.append(lock);
        mobileTools.hidden=!mobile.matches;
        if(!mobile.matches && navigation.classList.contains('is-open') && menu)menu.click();
      };
      mobile.addEventListener('change',alignControls);alignControls();
      const atmosphere=document.createElement('div');atmosphere.className='header-atmosphere';atmosphere.setAttribute('aria-hidden','true');
      const light=document.createElement('i');light.className='header-light';atmosphere.append(light);header.prepend(atmosphere);
    } else if(!path.startsWith('/admin/') && !path.startsWith('/demos/')) {
      const otherNav=document.querySelector('.navbar,.top-nav,body>nav');
      if(otherNav&&!otherNav.querySelector('a[href="/admin/"]')) {const link=document.createElement('a');link.href='/admin/';link.className='dashboard-link';link.innerHTML=loginIcon;link.setAttribute('aria-label','Dashboard login');link.title='Dashboard login';otherNav.append(link);}
    }
  };
  if(document.readyState==='complete')setupChrome();else document.addEventListener('DOMContentLoaded',setupChrome,{once:true});
})();
