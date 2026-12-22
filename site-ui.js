/* ModelMotion shared responsive navigation + accessibility polish.
   Progressive enhancement: if this file fails to load, the existing page still works. */
(() => {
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
    html{scroll-behavior:smooth;text-rendering:optimizeLegibility;-webkit-font-smoothing:antialiased}
    a,button{-webkit-tap-highlight-color:transparent}
    ::selection{background:color-mix(in srgb,var(--accent,#e10600) 34%,#101218);color:#fff}
    main [id]{scroll-margin-top:108px}
    #mmMobileNav .mm-menu-divider{height:1px;margin:6px 4px;background:rgba(255,255,255,.09)}
    @media(max-width:900px){header .nav-links,header nav.nav,header .search-pill{display:none!important}header .nav-actions #accountTriggerBtn{display:none!important}.mm-mobile-menu-trigger{display:inline-flex}.nav-container,.header-inner{position:relative}header{z-index:100}}
    @media(prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important;scroll-behavior:auto!important}.mm-mobile-menu-trigger .mm-menu-glyph i{transition:none}}
  `;
  style.textContent += "\n    .mm-command-trigger{position:fixed;right:22px;bottom:22px;z-index:900;display:flex;align-items:center;gap:9px;padding:10px 13px;border:1px solid rgba(255,255,255,.15);border-radius:11px;background:#11141b;color:#e8eaf0;font-family:inherit;font-size:12px;font-weight:600;line-height:1.2;box-shadow:0 12px 34px #0007;cursor:pointer}\n    .mm-command-trigger:hover{border-color:var(--accent,#e10600);transform:translateY(-1px)}\n    .mm-command-trigger kbd{padding:3px 5px;border:1px solid #ffffff24;border-radius:5px;color:#aab0bc;font:11px ui-monospace,monospace}\n    .mm-command-backdrop{position:fixed;inset:0;z-index:10000;display:grid;place-items:start center;padding:12vh 18px 24px;background:rgba(3,4,7,.72);backdrop-filter:blur(8px)}\n    .mm-command-backdrop[hidden]{display:none!important}\n    .mm-command-dialog{width:min(590px,100%);overflow:hidden;border:1px solid #ffffff20;border-radius:16px;background:#11141b;box-shadow:0 30px 90px #000b;color:#f4f5f7}\n    .mm-command-search{display:flex;align-items:center;gap:12px;padding:18px 20px;border-bottom:1px solid #ffffff12}\n    .mm-command-search svg{width:19px;height:19px;color:var(--accent,#e10600);flex:none}\n    .mm-command-search input{width:100%;border:0;outline:0;background:transparent;color:#fff;font:500 15px/1.5 inherit}\n    .mm-command-search input::placeholder{color:#777e8c}\n    .mm-command-results{padding:8px;max-height:55vh;overflow:auto}\n    .mm-command-results a{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:12px 13px;border-radius:9px;color:#d9dce4;text-decoration:none;font-family:inherit;font-size:13px;font-weight:500;line-height:1.4}\n    .mm-command-results a:hover,.mm-command-results a:focus-visible{background:color-mix(in srgb,var(--accent,#e10600) 13%,#181b23);color:#fff;outline:0}\n    .mm-command-results small{color:#828a98;font-size:11px}\n    .mm-command-empty{padding:18px 14px;color:#858c99;font-size:12px}\n    .mm-command-footer{display:flex;justify-content:space-between;gap:10px;padding:11px 16px;border-top:1px solid #ffffff12;color:#7e8693;font-size:10px}\n    @media(max-width:600px){.mm-command-trigger{right:14px;bottom:14px;padding:10px}.mm-command-trigger span{display:none}.mm-command-backdrop{padding:8vh 12px 20px}}\n    @media(prefers-reduced-motion:reduce){.mm-command-trigger:hover{transform:none}}\n";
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

  /* Global command palette — intentionally independent of the mobile-nav markup. */
  const destinations = [
    {name:'Home',hint:'Explore the platform',url:'./index.html',terms:'landing start'},
    {name:'Library',hint:'Browse models and collections',url:'./library.html',terms:'catalogue models collection favourites'},
    {name:'3D Viewer',hint:'Open the engineering workspace',url:'./viewer.html',terms:'inspect assembly components'},
    {name:'McLaren MP4/4 Profile',hint:'1988 Formula 1 project',url:'./mclaren-mp4-4.html',terms:'formula one motorsport'},
    {name:'Construction Resources',hint:'Project files and documentation',url:'./resources.html',terms:'downloads templates atlas dimensions'},
    {name:'Account',hint:'Account settings',url:'./account.html',terms:'profile preferences sign in'}
  ];
  const paletteStyle=document.createElement('style');
  paletteStyle.textContent=`
    .mm-command-trigger{position:fixed;right:22px;bottom:22px;z-index:900;display:flex;align-items:center;gap:9px;padding:10px 13px;border:1px solid rgba(255,255,255,.14);border-radius:11px;background:#11141b;color:#e8eaf0;font:600 12px/1.2 var(--font-sans,inherit);box-shadow:0 12px 34px #0007;cursor:pointer;transition:border-color .2s ease,background .2s ease,transform .2s ease}
    .mm-command-trigger:hover{border-color:var(--accent,#e10600);background:#171b24;transform:translateY(-2px)}
    .mm-command-trigger kbd{padding:3px 5px;border:1px solid #ffffff24;border-radius:5px;color:#aab0bc;font:11px ui-monospace,monospace}
    .mm-command-backdrop{position:fixed;inset:0;z-index:10000;display:grid;place-items:start center;padding:12vh 18px 24px;background:rgba(3,4,7,.74);backdrop-filter:blur(9px)}
    .mm-command-backdrop[hidden]{display:none!important}
    .mm-command-dialog{width:min(590px,100%);overflow:hidden;border:1px solid #ffffff20;border-radius:16px;background:#11141b;box-shadow:0 30px 90px #000b;color:#f4f5f7}
    .mm-command-search{display:flex;align-items:center;gap:12px;padding:18px 20px;border-bottom:1px solid #ffffff12}
    .mm-command-search svg{width:19px;height:19px;color:var(--accent,#e10600);flex:none}
    .mm-command-search input{width:100%;border:0;outline:0;background:transparent;color:#fff;font:500 15px/1.5 var(--font-sans,inherit)}
    .mm-command-search input::placeholder{color:#777e8c}
    .mm-command-results{padding:8px;max-height:55vh;overflow:auto}
    .mm-command-results a{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:12px 13px;border-radius:9px;color:#d9dce4;text-decoration:none;font:500 13px/1.4 var(--font-sans,inherit)}
    .mm-command-results a:hover,.mm-command-results a:focus-visible,.mm-command-results a[aria-selected=true]{background:color-mix(in srgb,var(--accent,#e10600) 13%,#181b23);color:#fff;outline:0}
    .mm-command-results small{color:#828a98;font-size:11px}
    .mm-command-empty{padding:18px 14px;color:#858c99;font-size:12px}
    .mm-command-footer{display:flex;justify-content:space-between;gap:10px;padding:11px 16px;border-top:1px solid #ffffff12;color:#7e8693;font-size:10px}
    @media(max-width:600px){.mm-command-trigger{right:14px;bottom:14px;padding:10px}.mm-command-trigger span{display:none}.mm-command-backdrop{padding:8vh 12px 20px}}
    @media(prefers-reduced-motion:reduce){.mm-command-trigger:hover{transform:none}}
  `;
  document.head.appendChild(paletteStyle);
  const paletteButton=document.createElement('button');
  paletteButton.type='button';paletteButton.className='mm-command-trigger';
  paletteButton.setAttribute('aria-label','Open quick navigation');
  paletteButton.innerHTML='<span>Quick navigation</span><kbd>Ctrl K</kbd>';
  const palette=document.createElement('div');
  palette.className='mm-command-backdrop';palette.hidden=true;
  palette.innerHTML='<section class="mm-command-dialog" role="dialog" aria-modal="true" aria-label="Quick navigation"><div class="mm-command-search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg><input type="search" id="mmCommandInput" placeholder="Search pages or jump to a model…" autocomplete="off" aria-label="Search destinations"></div><div class="mm-command-results" id="mmCommandResults" role="listbox"></div><div class="mm-command-footer"><span>↑ ↓ Navigate · Enter Open</span><span>Esc Close</span></div></section>';
  document.body.append(paletteButton,palette);
  const paletteInput=palette.querySelector('#mmCommandInput');
  const paletteResults=palette.querySelector('#mmCommandResults');
  let matches=[],selected=0,lastFocus=null;
  function drawResults(){
    const q=paletteInput.value.trim().toLowerCase();
    matches=destinations.filter(item=>(item.name+' '+item.hint+' '+item.terms).toLowerCase().includes(q));
    if(q) matches.unshift({name:'Search Library for “'+q.replace(/[<>]/g,'')+'”',hint:'Show matching library results',url:'./library.html?q='+encodeURIComponent(q)});
    selected=Math.max(0,Math.min(selected,matches.length-1));
    paletteResults.replaceChildren();
    if(!matches.length){const empty=document.createElement('div');empty.className='mm-command-empty';empty.textContent='No matching destinations.';paletteResults.append(empty);return;}
    matches.forEach((item,index)=>{const a=document.createElement('a');a.href=item.url;a.setAttribute('role','option');a.setAttribute('aria-selected',String(index===selected));a.dataset.index=String(index);const name=document.createElement('span');name.textContent=item.name;const hint=document.createElement('small');hint.textContent=item.hint;a.append(name,hint);a.addEventListener('mouseenter',()=>{selected=index;syncSelection();});paletteResults.append(a);});
  }
  function syncSelection(){paletteResults.querySelectorAll('a').forEach((a,i)=>a.setAttribute('aria-selected',String(i===selected)));paletteResults.querySelector('a[data-index="'+selected+'"]')?.scrollIntoView({block:'nearest'});}
  function openPalette(){lastFocus=document.activeElement;palette.hidden=false;paletteInput.value='';selected=0;drawResults();paletteInput.focus();}
  function closePalette(){palette.hidden=true;if(lastFocus?.isConnected)lastFocus.focus();}
  paletteButton.addEventListener('click',openPalette);
  paletteInput.addEventListener('input',()=>{selected=0;drawResults();});
  paletteResults.addEventListener('click',event=>{if(event.target.closest('a'))palette.hidden=true;});
  palette.addEventListener('click',event=>{if(event.target===palette)closePalette();});
  document.addEventListener('keydown',event=>{
    if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'){event.preventDefault();palette.hidden?openPalette():closePalette();return;}
    if(palette.hidden)return;
    if(event.key==='Escape'){event.preventDefault();closePalette();}
    else if(event.key==='ArrowDown'){event.preventDefault();selected=Math.min(selected+1,matches.length-1);syncSelection();}
    else if(event.key==='ArrowUp'){event.preventDefault();selected=Math.max(0,selected-1);syncSelection();}
    else if(event.key==='Enter'){event.preventDefault();paletteResults.querySelector('a[data-index="'+selected+'"]')?.click();}
    else if(event.key==='Tab'){const dialog=palette.querySelector('.mm-command-dialog');const focusables=[...dialog.querySelectorAll('input,a[href]')];const first=focusables[0],last=focusables[focusables.length-1];if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}}
  });
  document.addEventListener('keydown',event=>{
    if(event.key==='/'&&!event.ctrlKey&&!event.metaKey&&!event.altKey&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)&&!document.activeElement?.isContentEditable){event.preventDefault();if(palette.hidden)openPalette();}
  });
  /* Shared motion timing keeps controls consistent without overriding page-specific states. */
  const motionStyle=document.createElement('style');
  motionStyle.textContent=`
    :where(button,a,.btn-primary,.btn-secondary,.featured-button,.filter-button,.icon-circle-btn,.resource-actions a){-webkit-tap-highlight-color:transparent;transition-duration:.2s;transition-timing-function:cubic-bezier(.2,.7,.2,1)}
    :where(button:disabled,[aria-disabled=true]){cursor:not-allowed}
    @media(prefers-reduced-motion:reduce){.mm-command-backdrop{backdrop-filter:none}}
  `;
  document.head.appendChild(motionStyle);

})();
