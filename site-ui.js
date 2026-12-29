/* ModelMotion shared responsive navigation + accessibility polish.
   Progressive enhancement: if this file fails to load, the existing page still works. */
(() => {
  const setMotionPreference = preference => {
    const value = ['system', 'reduced'].includes(preference) ? preference : 'system';
    try { localStorage.setItem('mm_motion_preference', value); } catch {}
    if (value === 'reduced') document.documentElement.dataset.mmMotion = 'reduced';
    else delete document.documentElement.dataset.mmMotion;
  };
  window.mmSetMotionPreference = setMotionPreference;
  try { setMotionPreference(localStorage.getItem('mm_motion_preference') || 'system'); } catch { setMotionPreference('system'); }

  const theme = (() => { try { return localStorage.getItem('mm_global_theme') || ''; } catch { return ''; } })();
  if (theme) {
    document.documentElement.style.setProperty('--accent', theme);
    document.documentElement.style.setProperty('--red', theme);
  }
  window.addEventListener('storage', event => {
    if (event.key !== 'mm_global_theme') return;
    const next = event.newValue || '#e10600';
    document.documentElement.style.setProperty('--accent', next);
    document.documentElement.style.setProperty('--red', next);
  });

  const style = document.createElement('style');
  style.textContent = `
    .mm-skip-link{position:fixed;top:10px;left:10px;z-index:100000;transform:translateY(-160%);padding:11px 15px;border-radius:8px;background:#f4f5f7;color:#08090c;font:700 13px/1.2 system-ui,sans-serif;box-shadow:0 6px 24px #0008}
    .mm-skip-link:focus{transform:translateY(0)}
    a:focus-visible,button:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible{outline:2px solid var(--accent,#e10600);outline-offset:3px}
    .mm-mobile-menu-trigger{display:none;align-items:center;justify-content:center;gap:8px;min-width:42px;height:40px;padding:0 12px;border:1px solid rgba(255,255,255,.16);border-radius:10px;background:rgba(255,255,255,.045);color:#f4f5f7;font-family:inherit;font-size:12px;font-weight:600;line-height:1;cursor:pointer}
    .mm-mobile-menu-trigger .mm-menu-glyph{display:grid;gap:4px;width:15px}
    .mm-mobile-menu-trigger .mm-menu-glyph i{display:block;height:1.5px;width:15px;background:currentColor;border-radius:2px;transition:transform .18s,opacity .18s}
    .mm-mobile-menu-trigger[aria-expanded="true"] .mm-menu-glyph i:first-child{transform:translateY(5.5px) rotate(45deg)}
    .mm-mobile-menu-trigger[aria-expanded="true"] .mm-menu-glyph i:nth-child(2){opacity:0}
    .mm-mobile-menu-trigger[aria-expanded="true"] .mm-menu-glyph i:last-child{transform:translateY(-5.5px) rotate(-45deg)}
    #mmMobileNav{position:absolute;top:calc(100% + 8px);right:max(16px,calc((100vw - 1440px)/2 + 24px));z-index:1000;width:min(290px,calc(100vw - 28px));padding:8px;background:#101218;border:1px solid rgba(255,255,255,.14);border-radius:14px;box-shadow:0 22px 60px rgba(0,0,0,.62)}
    #mmMobileNav[hidden]{display:none!important}
    #mmMobileNav a{display:flex;align-items:center;justify-content:space-between;min-height:45px;padding:11px 13px;border-radius:9px;color:#c5cad3;font-family:inherit;font-size:13px;font-weight:600;line-height:1.35;text-decoration:none;transition:background .16s ease,color .16s ease}
    #mmMobileNav a:hover,#mmMobileNav a:focus-visible{background:rgba(255,255,255,.065);color:#fff}
    #mmMobileNav a[aria-current="page"]{color:#fff;background:color-mix(in srgb,var(--accent,#e10600) 13%,transparent);box-shadow:inset 2px 0 var(--accent,#e10600)}
    .mm-mobile-menu-trigger:hover{background:rgba(255,255,255,.075);border-color:rgba(255,255,255,.26)}
    .mm-mobile-menu-trigger:active{transform:translateY(1px)}
    :root{--mm-theme-color:var(--red,var(--accent,#e10600));--accent-hover:color-mix(in srgb,var(--mm-theme-color) 82%,white 18%);--red2:color-mix(in srgb,var(--mm-theme-color) 82%,white 18%)}
    html{scroll-behavior:smooth;text-rendering:optimizeLegibility;-webkit-font-smoothing:antialiased}
    a,button{-webkit-tap-highlight-color:transparent}
    ::selection{background:color-mix(in srgb,var(--accent,#e10600) 34%,#101218);color:#fff}
    main [id]{scroll-margin-top:108px}
    @media(min-width:901px){
      header .nav-container,header .header-inner{display:grid!important;grid-template-columns:minmax(0,1fr) max-content minmax(0,1fr)!important;align-items:center!important}
      header .brand{justify-self:start!important}
      header nav.nav-links,header nav.nav{justify-self:center!important;margin-inline:auto!important}
      header .nav-actions{justify-self:end!important}
    }
    @media(min-width:901px){
      header .nav-actions{width:327px!important;min-width:327px!important;flex:0 0 327px!important;justify-content:flex-end!important;gap:12px!important}
      #headerSearchForm{box-sizing:border-box!important;width:48px!important;min-width:48px!important;height:48px!important;min-height:48px!important;flex:0 0 48px!important;aspect-ratio:1/1!important;gap:0!important;padding:0 14px!important;overflow:hidden!important;border-radius:999px!important;transform-origin:right center!important;transition:width .62s cubic-bezier(.16,1,.3,1),min-width .62s cubic-bezier(.16,1,.3,1),flex-basis .62s cubic-bezier(.16,1,.3,1),border-radius .42s ease,background-color .28s ease,border-color .28s ease,box-shadow .3s ease!important}
      #headerSearchForm .search-icon{flex:0 0 18px!important;width:18px!important;height:18px!important;transition:transform .42s cubic-bezier(.16,1,.3,1),color .22s ease!important}
      #headerSearchForm input{box-sizing:border-box!important;min-width:0!important;width:0!important;flex:0 0 0!important;opacity:0!important;padding:0!important;transform:translateX(-5px)!important;transition:opacity .2s ease,transform .42s cubic-bezier(.16,1,.3,1)!important}
      #headerSearchForm:hover,#headerSearchForm:focus-within,#headerSearchForm:has(input:not(:placeholder-shown)){width:275px!important;min-width:275px!important;flex-basis:275px!important;aspect-ratio:auto!important;gap:11px!important;padding:0 15px!important;border-radius:24px!important}
      #headerSearchForm:hover input,#headerSearchForm:focus-within input,#headerSearchForm:has(input:not(:placeholder-shown)) input{width:auto!important;flex:1 1 auto!important;opacity:1!important;transform:translateX(0)!important}
    }
    @media(max-width:900px){
      header .nav-container{position:relative!important}
      #headerSearchForm{box-sizing:border-box!important;display:flex!important;position:fixed!important;z-index:102!important;top:12px!important;right:64px!important;left:auto!important;width:44px!important;min-width:44px!important;height:44px!important;min-height:44px!important;flex:0 0 44px!important;aspect-ratio:1/1!important;gap:0!important;padding:0 12px!important;overflow:hidden!important;border-radius:999px!important;transition:width .56s cubic-bezier(.16,1,.3,1),min-width .56s cubic-bezier(.16,1,.3,1),flex-basis .56s cubic-bezier(.16,1,.3,1),border-radius .4s ease!important}
      header .nav-container>.mm-mobile-menu-trigger,header .header-inner>.mm-mobile-menu-trigger{position:fixed!important;top:12px!important;right:12px!important;z-index:103!important;box-sizing:border-box!important;width:44px!important;min-width:44px!important;height:44px!important;padding:0!important;gap:0!important;border-radius:50%!important}
      .mm-mobile-menu-trigger>span:last-child{display:none!important}
      #headerSearchForm input{box-sizing:border-box!important;min-width:0!important;width:0!important;flex:0 0 0!important;opacity:0!important;padding:0!important;transform:translateX(-5px)!important;transition:opacity .2s ease,transform .4s cubic-bezier(.16,1,.3,1)!important}
      #headerSearchForm:hover,#headerSearchForm:focus-within,#headerSearchForm:has(input:not(:placeholder-shown)){width:min(275px,calc(100vw - 122px))!important;min-width:min(275px,calc(100vw - 122px))!important;flex-basis:min(275px,calc(100vw - 122px))!important;aspect-ratio:auto!important;gap:10px!important;padding:0 13px!important;border-radius:22px!important}
      #headerSearchForm:hover input,#headerSearchForm:focus-within input,#headerSearchForm:has(input:not(:placeholder-shown)) input{width:auto!important;flex:1 1 auto!important;opacity:1!important;transform:translateX(0)!important}
    }
    #mmMobileNav .mm-menu-divider{height:1px;margin:6px 4px;background:rgba(255,255,255,.09)}
    @media(max-width:900px){header .nav-links,header nav.nav,header .search-pill{display:none!important}header .nav-actions #accountTriggerBtn{display:none!important}.mm-mobile-menu-trigger{display:inline-flex}.nav-container,.header-inner{position:relative}header{z-index:100}}
    @media(prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important;scroll-behavior:auto!important}.mm-mobile-menu-trigger .mm-menu-glyph i{transition:none}}
  `;
  document.head.appendChild(style);

  const main = document.querySelector('main');
  if (main) {
    if (!main.id) main.id = 'main-content';
    const skip = document.createElement('a');
    skip.className = 'mm-skip-link';
    skip.href = '#main-content';
    skip.textContent = 'Skip to main content';
    document.body.insertBefore(skip, document.body.firstChild);
  }

  const header = document.querySelector('header');
  const nav = header?.querySelector('nav.nav-links, nav.nav');
  const container = header?.querySelector('.nav-container, .header-inner');
  if (header && nav && container && nav.querySelector('a[href]')) {
  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'mm-mobile-menu-trigger';
  trigger.setAttribute('aria-controls', 'mmMobileNav');
  trigger.setAttribute('aria-expanded', 'false');
  trigger.setAttribute('aria-label', 'Open site navigation');
  trigger.innerHTML = '<span class="mm-menu-glyph" aria-hidden="true"><i></i><i></i><i></i></span><span>Menu</span>';

  const panel = document.createElement('nav');
  panel.id = 'mmMobileNav';
  panel.setAttribute('aria-label', 'Mobile navigation');
  panel.hidden = true;

  [...nav.querySelectorAll('a[href]')].forEach(original => {
    const link = document.createElement('a');
    link.href = original.href;
    link.textContent = original.textContent.trim();
    const isCurrent = original.classList.contains('active')
      || original.getAttribute('aria-current') === 'page'
      || new URL(original.href, location.href).pathname === location.pathname;
    if (isCurrent) link.setAttribute('aria-current', 'page');
    panel.appendChild(link);
  });

  const account = header.querySelector('a[href="account.html"]');
  const accountAlreadyInMenu = [...panel.querySelectorAll('a')].some(a => new URL(a.href, location.href).pathname.endsWith('/account.html'));
  if (!accountAlreadyInMenu) {
    const divider = document.createElement('div');
    divider.className = 'mm-menu-divider';
    divider.setAttribute('aria-hidden', 'true');
    panel.appendChild(divider);
    const accountLink = document.createElement('a');
    accountLink.href = account?.href || './account.html';
    accountLink.textContent = 'Account';
    panel.appendChild(accountLink);
  }

  container.appendChild(trigger);
  header.appendChild(panel);

  const close = (returnFocus = false) => {
    panel.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
    trigger.setAttribute('aria-label', 'Open site navigation');
    if (returnFocus) trigger.focus();
  };
  trigger.addEventListener('click', () => {
    const opening = panel.hidden;
    panel.hidden = !opening;
    trigger.setAttribute('aria-expanded', String(opening));
    trigger.setAttribute('aria-label', opening ? 'Close site navigation' : 'Open site navigation');
    if (opening) panel.querySelector('a')?.focus();
  });
  panel.addEventListener('click', event => {
    if (event.target.closest('a')) close();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !panel.hidden) close(true);
  });
  document.addEventListener('click', event => {
    if (!panel.hidden && !panel.contains(event.target) && !trigger.contains(event.target)) close();
  });

  }

  /* Shared motion timing keeps controls consistent without overriding page-specific states. */
  const motionStyle=document.createElement('style');
  motionStyle.textContent=`
    button,a[href],input,select,textarea,[role=button]{-webkit-tap-highlight-color:transparent;transition-property:color,background-color,border-color,box-shadow,transform;transition-duration:.22s;transition-timing-function:cubic-bezier(.2,.7,.2,1)}
    :where(button:disabled,[aria-disabled=true]){cursor:not-allowed}
    html[data-mm-motion="reduced"] *,html[data-mm-motion="reduced"] *::before,html[data-mm-motion="reduced"] *::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important;scroll-behavior:auto!important}
    @media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}}
  `;
  document.head.appendChild(motionStyle);

})();

