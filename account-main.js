/* Extracted from account.html; original inline script preserved verbatim. */


    import {
      supabase,
      getSessionUser,
      updateAccountUI,
      getInspectionBookmarks,
      deleteInspectionBookmark,
      getRecentlyViewed
    } from './auth.js';

    // ==========================================
    // GENERAL HELPERS
    // ==========================================

    const $ = id => document.getElementById(id);

    function safeGet(key, fallback = null) {
      try {
        return localStorage.getItem(key) ?? fallback;
      } catch (error) {
        console.warn(`Could not read ${key}:`, error);
        return fallback;
      }
    }

    function safeSet(key, value) {
      try {
        localStorage.setItem(key, value);
        return true;
      } catch (error) {
        console.error(`Could not save ${key}:`, error);
        return false;
      }
    }

    function safeRemove(key) {
      try {
        localStorage.removeItem(key);
      } catch (error) {
        console.error(`Could not remove ${key}:`, error);
      }
    }

    function getAccent() {
      return safeGet('mm_global_theme', '#e10600');
    }

    function applyTheme(theme = getAccent()) {
      document.documentElement.style.setProperty('--accent', theme);
      document.documentElement.style.setProperty('--red', theme);
    }

    function applyMotionPreference(preference = 'system') {
      const value = ['system', 'reduced'].includes(preference) ? preference : 'system';
      safeSet('mm_motion_preference', value);
      if (typeof window.mmSetMotionPreference === 'function') {
        window.mmSetMotionPreference(value);
      } else if (value === 'reduced') {
        document.documentElement.dataset.mmMotion = 'reduced';
      } else {
        delete document.documentElement.dataset.mmMotion;
      }
    }

    function normalizeUser(result) {
      if (!result) return null;

      if (result.email || (result.id && result.user_metadata)) {
        return result;
      }

      if (result.user) return result.user;
      if (result.data?.user) return result.data.user;
      if (result.data?.session?.user) return result.data.session.user;
      if (result.session?.user) return result.session.user;

      return null;
    }

    function getDisplayName(user) {
      const metadata = user?.user_metadata || {};

      return (
        metadata.full_name ||
        metadata.name ||
        user?.email?.split('@')[0] ||
        'ModelMotion User'
      );
    }

    function getInitials(name) {
      const parts = String(name || '')
        .trim()
        .split(/\s+/)
        .filter(Boolean);

      if (!parts.length) return 'U';

      if (parts.length > 1) {
        return (
          parts[0][0] +
          parts[parts.length - 1][0]
        ).toUpperCase();
      }

      return parts[0].slice(0, 2).toUpperCase();
    }

    function setStatus(id, message, type = '') {
      const element = $(id);
      if (!element) return;

      element.textContent = message;
      element.className = type ? `msg ${type}` : 'msg';
    }

    // ==========================================
    // ACCOUNT ICON
    // ==========================================

    const accountButton = $('accountTriggerBtn');

    function updateAccountButton(user) {
      if (!accountButton) return;

      const normalizedUser = normalizeUser(user);

      if (!normalizedUser) {
        accountButton.classList.remove('active-account');

        accountButton.innerHTML = `
          <svg width="18" height="18" viewBox="0 0 24 24"
            fill="none" stroke="currentColor"
            stroke-width="1.8" stroke-linecap="round"
            stroke-linejoin="round">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
            <circle cx="12" cy="7" r="4"/>
          </svg>
        `;

        accountButton.setAttribute('aria-label', 'Account Settings');
        accountButton.title = 'Account Settings';
        return;
      }

      const displayName = getDisplayName(normalizedUser);
      const email = normalizedUser.email || '';

      accountButton.classList.add('active-account');
      accountButton.textContent = getInitials(displayName);

      accountButton.setAttribute(
        'aria-label',
        `Account settings. Signed in as ${email || displayName}`
      );

      accountButton.title = `Signed in as ${email || displayName}`;
    }

    const copyEmailButton = $('copyAccountEmail');
    copyEmailButton?.addEventListener('click', async () => {
      const email = $('profileEmail')?.textContent?.trim();
      if (!email) return;
      try {
        await navigator.clipboard.writeText(email);
        const defaultIcon = copyEmailButton.innerHTML;
        copyEmailButton.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>';
        copyEmailButton.setAttribute('aria-label', 'Email copied');
        copyEmailButton.title = 'Email copied';
        copyEmailButton.classList.add('is-copied');
        window.setTimeout(() => {
          copyEmailButton.innerHTML = defaultIcon;
          copyEmailButton.setAttribute('aria-label', 'Copy account email');
          copyEmailButton.title = 'Copy account email';
          copyEmailButton.classList.remove('is-copied');
        }, 1400);
      } catch (error) {
        console.warn('Could not copy account email:', error);
      }
    });

    const accountNav = document.querySelector('.account-section-nav');
    const accountSectionLinks = [...(accountNav?.querySelectorAll('a[href^="#"]') || [])];
    const accountSections = accountSectionLinks
      .map(link => document.getElementById(link.hash.slice(1)))
      .filter(Boolean);
    const accountSectionSearch = $('accountSectionSearch');
    let accountScrollQueued = false;
    let accountNavigationTarget = null;
    let accountNavigationTimer = 0;
    let accountNavigationSequence = 0;

    function filterAccountSections() {
      if (!accountSectionSearch) return;
      const query = accountSectionSearch.value.trim().toLowerCase();
      accountSectionLinks.forEach(link => {
        link.hidden = !!query && !link.textContent.toLowerCase().includes(query);
      });
      accountSectionSearch.setAttribute('aria-controls', 'account-settings-nav');
      accountNav?.setAttribute('id', 'account-settings-nav');
      if (accountSectionSearch.dataset.enterBound !== 'true') {
        accountSectionSearch.dataset.enterBound = 'true';
        accountSectionSearch.addEventListener('keydown', event => {
          if (event.key === 'Escape') {
            accountSectionSearch.value = '';
            filterAccountSections();
          } else if (event.key === 'Enter') {
            const firstVisibleLink = accountSectionLinks.find(link => !link.hidden);
            if (!firstVisibleLink) return;
            event.preventDefault();
            firstVisibleLink.click();
          }
        });
      }
    }

    accountSectionSearch?.addEventListener('input', filterAccountSections);
    window.addEventListener('keydown', event => {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target;
      if (target instanceof HTMLElement && (target.isContentEditable || /INPUT|TEXTAREA|SELECT/.test(target.tagName))) return;
      if (accountSectionSearch && !accountSectionSearch.closest('[hidden]')) {
        event.preventDefault();
        accountSectionSearch.focus();
      }
    });

    function setCurrentAccountSection(id) {
      accountSectionLinks.forEach(link => {
        const active = link.hash === '#' + id;
        link.classList.toggle('is-current', active);
        if (active) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    }

    function updateCurrentAccountSection() {
      if (!accountNav || !accountSections.length || accountNavigationTarget) return;
      const markerY = Math.max(120, Math.min(window.innerHeight * .28, 230));
      const ordered = accountSections
        .map(section => ({ section, top: section.getBoundingClientRect().top }))
        .filter(item => Number.isFinite(item.top))
        .sort((a, b) => a.top - b.top);
      const current = ordered.filter(item => item.top <= markerY).at(-1)?.section || ordered[0]?.section;
      if (current) setCurrentAccountSection(current.id);
    }

    function finishAccountNavigation(sequence = accountNavigationSequence) {
      if (!accountNavigationTarget || sequence !== accountNavigationSequence) return;

      const targetId = accountNavigationTarget;
      const targetSection = document.getElementById(targetId);
      const atDocumentBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 24;
      const landedOnTarget = targetSection
        && (Math.abs(targetSection.getBoundingClientRect().top - 88) <= 48
          || (atDocumentBottom && accountSections.at(-1)?.id === targetId));

      if (landedOnTarget) {
        window.clearTimeout(accountNavigationTimer);
        accountNavigationTarget = null;
        setCurrentAccountSection(targetId);
        return;
      }

      // Keep the requested item selected through the complete smooth scroll.
      // Only settle to the viewport-derived section after scrolling has been idle.
      window.clearTimeout(accountNavigationTimer);
      accountNavigationTimer = window.setTimeout(() => {
        if (!accountNavigationTarget || sequence !== accountNavigationSequence) return;
        const top = document.getElementById(targetId)?.getBoundingClientRect().top;
        if (Number.isFinite(top) && (Math.abs(top - 88) <= 48
          || (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 24
            && accountSections.at(-1)?.id === targetId))) {
          accountNavigationTarget = null;
          setCurrentAccountSection(targetId);
        } else {
          accountNavigationTarget = null;
          updateCurrentAccountSection();
        }
      }, 700);
    }

    function scheduleAccountSectionUpdate() {
      if (accountNavigationTarget || accountScrollQueued) return;
      accountScrollQueued = true;
      window.requestAnimationFrame(() => {
        accountScrollQueued = false;
        updateCurrentAccountSection();
      });
    }

    let accountScrollSpyTimer = 0;
    function handleAccountScroll() {
      if (!accountNavigationTarget) {
        window.clearTimeout(accountScrollSpyTimer);
        accountScrollSpyTimer = window.setTimeout(scheduleAccountSectionUpdate, 120);
        return;
      }
      window.clearTimeout(accountNavigationTimer);
      const sequence = accountNavigationSequence;
      accountNavigationTimer = window.setTimeout(
        () => finishAccountNavigation(sequence),
        700
      );
    }

    accountSectionLinks.forEach(link => {
      link.addEventListener('click', event => {
        event.preventDefault();
        const sectionId = link.hash.slice(1);
        const section = document.getElementById(sectionId);
        if (!section) return;

        accountNavigationSequence++;
        const sequence = accountNavigationSequence;
        accountNavigationTarget = sectionId;
        window.clearTimeout(accountNavigationTimer);
        setCurrentAccountSection(sectionId);
        history.replaceState(history.state, '', link.hash);

        const reduced = document.documentElement.dataset.mmMotion === 'reduced'
          || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const targetTop = Math.max(0, section.getBoundingClientRect().top + window.scrollY - 88);
        window.scrollTo({ top: targetTop, behavior: reduced ? 'auto' : 'smooth' });

        if (reduced) {
          accountNavigationTarget = null;
          setCurrentAccountSection(sectionId);
        } else {
          accountNavigationTimer = window.setTimeout(
            () => finishAccountNavigation(sequence),
            1200
          );
        }
      });
    });

    window.addEventListener('scroll', handleAccountScroll, { passive: true });
    window.addEventListener('scrollend', () => {
      finishAccountNavigation(accountNavigationSequence);
    }, { passive: true });
    window.addEventListener('resize', scheduleAccountSectionUpdate, { passive: true });
    window.addEventListener('hashchange', () => {
      accountNavigationSequence++;
      window.clearTimeout(accountNavigationTimer);
      accountNavigationTarget = null;
      scheduleAccountSectionUpdate();
    });
    const dashboard = document.getElementById('loggedInDashboard');
    if (dashboard && 'MutationObserver' in window) {
      new MutationObserver(() => {
        scheduleAccountSectionUpdate();
        // The dashboard starts with display:none, so keybind measurements made
        // during startup are zero. Re-measure after auth reveals the layout.
        window.requestAnimationFrame(() => updateKeybindGridHeight());
      }).observe(dashboard, { attributes: true, attributeFilter: ['style', 'class'] });
    }
    scheduleAccountSectionUpdate();

    // Shared model search used across the ModelMotion pages.
    const searchForm = document.getElementById('headerSearchForm');
    const searchInput = document.getElementById('headerSearchInput');
    const searchPopup = document.getElementById('headerSearchPopup');
    const searchClearBtn = document.getElementById('searchClearBtn');
    const modelCatalog = [{name:'McLaren MP4/4',category:'Motorsport',subtitle:'Formula 1 · 1988',image:'mp4-4-car.png',file:'mclaren-mp4-4'}];
    async function refreshRecentModelCard(){
      const image=$('accountRecentModelImage'),kicker=$('accountRecentModelKicker');
      const name=$('accountRecentModelName'),meta=$('accountRecentModelMeta'),link=$('accountRecentModelCard');
      if(!image||!name||!meta||!link)return;
      try{
        const recent=await getRecentlyViewed(8);
        const recentIds=Array.isArray(recent)?recent.map(row=>row.model_id):[];
        const model=modelCatalog.find(item=>recentIds.includes(item.file))||modelCatalog[0];
        if(!model)return;
        image.src=model.image;image.alt=model.name+' preview';
        name.textContent=model.name;meta.textContent=model.category+' · '+model.subtitle;
        link.href='viewer.html?model='+encodeURIComponent(model.file)+'&autostart=1';
        if(kicker)kicker.textContent=recentIds.includes(model.file)?'LAST VIEWED':'START EXPLORING';
      }catch(error){console.warn('Could not load the last viewed model:',error);}
    }
    function closeSearch(){if(!searchPopup)return;searchPopup.style.display='none';searchInput?.setAttribute('aria-expanded','false');}
    function renderSearchResults(query){
      if(!searchInput||!searchPopup)return;
      searchPopup.replaceChildren();const q=query.trim().toLowerCase();if(!q){closeSearch();return;}
      const matches=modelCatalog.filter(m=>m.name.toLowerCase().includes(q)||m.category.toLowerCase().includes(q)||m.subtitle.toLowerCase().includes(q));
      const heading=document.createElement('div');heading.className='search-popup-heading';
      const label=document.createElement('span');label.textContent='Matching models';
      const count=document.createElement('span');count.className='search-popup-count';count.textContent=matches.length+' result'+(matches.length===1?'':'s');heading.append(label,count);searchPopup.appendChild(heading);
      if(!matches.length){const empty=document.createElement('div');empty.className='search-no-results';empty.innerHTML='<strong>No matching models</strong><span>Try another model name, category or year.</span>';searchPopup.appendChild(empty);}
      else matches.forEach(model=>{
        const link=document.createElement('a');link.className='search-result-item';link.href='viewer.html?model='+encodeURIComponent(model.file);link.setAttribute('role','option');
        const thumb=document.createElement('span');thumb.className='search-result-thumb';const img=document.createElement('img');img.src=model.image;img.alt='';thumb.appendChild(img);
        const copy=document.createElement('span');copy.className='search-result-copy';const name=document.createElement('span');name.className='search-result-name';name.textContent=model.name;
        const category=document.createElement('span');category.className='search-result-category';category.textContent=model.category+' · '+model.subtitle;copy.append(name,category);
        const arrow=document.createElement('span');arrow.className='search-result-arrow';arrow.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>';
        link.append(thumb,copy,arrow);searchPopup.appendChild(link);
      });
      const footer=document.createElement('div');footer.className='search-popup-footer';footer.innerHTML='<span class="search-popup-footer-icon"><svg viewBox="0 0 24 24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg></span><span>More models coming soon</span>';searchPopup.appendChild(footer);
      searchPopup.style.display='block';searchInput.setAttribute('aria-expanded','true');
    }
    if(searchInput&&searchPopup){
      searchInput.addEventListener('input',()=>{renderSearchResults(searchInput.value);searchClearBtn?.classList.toggle('visible',!!searchInput.value);});
      document.addEventListener('click',event=>{if(!searchInput.contains(event.target)&&!searchPopup.contains(event.target))closeSearch();});
      searchInput.addEventListener('keydown',event=>{if(event.key==='Escape'){closeSearch();searchInput.blur();}});
    }
    searchClearBtn?.addEventListener('click',()=>{searchInput.value='';searchClearBtn.classList.remove('visible');closeSearch();searchPopup.replaceChildren();searchInput.focus();});
    searchForm?.addEventListener('submit',event=>{const q=searchInput.value.trim().toLowerCase();if(!q)return;const match=modelCatalog.find(m=>m.name.toLowerCase().includes(q)||m.category.toLowerCase().includes(q)||m.subtitle.toLowerCase().includes(q));if(match){event.preventDefault();location.href='viewer.html?model='+encodeURIComponent(match.file);}});


    // THEME SYNCHRONISATION
    // ==========================================

    applyTheme();

    window.addEventListener('storage', event => {

      if (event.key === 'mm_global_theme') {
        applyTheme(event.newValue || '#e10600');
      }

      if (event.key === null) {
        applyTheme();
      }

    });

    // ==========================================
    // PAGE ELEMENTS
    // ==========================================

    const loggedOutCard = $('loggedOutCard');
    const loggedInDashboard = $('loggedInDashboard');

    const tabs = document.querySelectorAll('.tab');
    const authForm = $('authForm');
    const nameGroup = $('nameGroup');
    const authCardTitle = $('authCardTitle');
    const submitBtn = $('submitBtn');

    let mode = 'login';
    let currentUser = null;
    let authRequestInProgress = false;
    let loginTransitionInProgress = false;

    // Used to prevent an old user's keybind request from
    // overwriting the inputs after another account signs in.
    let keybindLoadToken = 0;

    // ==========================================
    // KEYBINDING CONFIGURATION
    // ==========================================

    const DEFAULT_KEYBINDS = Object.freeze({
      isolate: 'H',
      fit: 'F',
      toggle_lock: 'L',
      reassemble: 'R',
      measure: 'M',
      mode_exterior: '1',
      mode_xray: '2',
      mode_framework: '3',
      show_all: 'A',
      return: 'U',
      view_front: 'V',
      view_side: 'S',
      view_top: 'T',
      view_iso: 'I',
      save_layout: 'B',
      load_layout: 'N',
      toggle_snap: 'P',
      toggle_fullscreen: 'G'
    });

    function getKeybindInputs() {
      return Array.from(
        document.querySelectorAll('#keybindForm input[data-action]')
      );
    }

    function applyKeybinds(keybinds) {
      getKeybindInputs().forEach(input => {
        const action = input.dataset.action;
        const value = keybinds?.[action];

        input.value =
          typeof value === 'string' && value.length === 1
            ? value.toUpperCase()
            : DEFAULT_KEYBINDS[action];
      });
    }

    const keybindSearch = $('keybindSearch');
    const keybindGrid = $('keybindForm');
    const keybindRows = [...document.querySelectorAll('#keybindForm .keybind-row')];
    const keybindSearchEmpty = $('keybindSearchEmpty');
    const keybindExpand = $('keybindExpand');
    let keybindsExpanded = false;
    function keybindCollapsedHeight(){
      if(!keybindGrid||keybindRows.length<=6)return keybindGrid?.scrollHeight||0;
      const gridTop=keybindGrid.getBoundingClientRect().top;
      return Math.max(0,Math.ceil(keybindRows[5].getBoundingClientRect().bottom-gridTop));
    }
    function updateKeybindGridHeight(){
      if(!keybindGrid)return;
      const hasQuery=!!keybindSearch?.value.trim();
      const target=hasQuery||keybindsExpanded?keybindGrid.scrollHeight:keybindCollapsedHeight();
      if(keybindGrid.style.maxHeight==='none'&&target<keybindGrid.scrollHeight){
        keybindGrid.style.maxHeight=keybindGrid.scrollHeight+'px';
        keybindGrid.offsetHeight;
      }
      keybindGrid.style.maxHeight=target+'px';
      keybindGrid.classList.toggle('is-collapsed',!hasQuery&&!keybindsExpanded);
      if(keybindExpand){
        keybindExpand.hidden=hasQuery||keybindRows.length<=6;
        keybindExpand.setAttribute('aria-expanded',String(keybindsExpanded||hasQuery));
        keybindExpand.innerHTML=(keybindsExpanded?'Show fewer shortcuts':'Show all shortcuts')+' <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
      }
      keybindRows.forEach((row,index)=>{
        const clipped=!hasQuery&&!keybindsExpanded&&index>=6;
        row.inert=clipped||row.hidden;
        row.setAttribute('aria-hidden',String(clipped||row.hidden));
      });
    }
    keybindGrid?.addEventListener('transitionend',event=>{
      if(event.propertyName==='max-height'&&(keybindsExpanded||keybindSearch?.value.trim()))keybindGrid.style.maxHeight='none';
    });
    function filterKeybinds(){
      if(!keybindSearch)return;
      const query=keybindSearch.value.trim().toLowerCase();
      let visible=0;
      keybindRows.forEach(row=>{
        const match=!query||row.textContent.toLowerCase().includes(query);
        row.hidden=!match;
        if(match)visible++;
      });
      if(keybindSearchEmpty)keybindSearchEmpty.hidden=visible>0;
      updateKeybindGridHeight();
    }
    keybindExpand?.addEventListener('click',()=>{
      if(keybindGrid?.style.maxHeight==='none')keybindGrid.style.maxHeight=keybindGrid.scrollHeight+'px';
      keybindsExpanded=!keybindsExpanded;
      updateKeybindGridHeight();
    });
    keybindSearch?.addEventListener('input',filterKeybinds);
    window.addEventListener('resize',()=>{if(!keybindSearch?.value.trim())updateKeybindGridHeight();},{passive:true});
    updateKeybindGridHeight();

    function validateKeybinds() {
      const keybinds = {};
      const usedKeys = new Map();

      for (const input of getKeybindInputs()) {
        const action = input.dataset.action;
        const key = input.value.trim().toUpperCase();

        if (!/^[A-Z0-9]$/.test(key)) {
          return {
            valid: false,
            message: `Enter one letter or number for "${action}".`
          };
        }

        if (usedKeys.has(key)) {
          return {
            valid: false,
            message: `"${key}" is assigned to more than one action.`
          };
        }

        usedKeys.set(key, action);
        keybinds[action] = key;
      }

      return {
        valid: true,
        keybinds
      };
    }

    async function loadKeybinds(user) {
      const token = ++keybindLoadToken;

      if (!user?.id || !user?.email) {
        return;
      }

      const status = $('keybindMsg');
      const saveButton = $('saveKeybindsBtn');

      status.textContent = 'Loading your keybindings...';
      status.style.color = 'var(--text-muted)';
      saveButton.disabled = true;

      try {
        const { data, error } = await supabase
          .from('user_keybinds')
          .select('keybinds')
          .eq('user_id', user.id)
          .maybeSingle();

        if (error) throw error;

        // Ignore the result if the account changed while loading.
        if (
          token !== keybindLoadToken ||
          currentUser?.id !== user.id
        ) {
          return;
        }

        if (data?.keybinds && typeof data.keybinds === 'object') {
          applyKeybinds({
            ...DEFAULT_KEYBINDS,
            ...data.keybinds
          });

          status.textContent = 'Keybindings loaded from your account.';
          status.style.color = '#4ade80';
          return;
        }

        // No cloud record exists. Check for the old local version
        // and migrate it to the new database table if available.
        const oldLocalBinds = safeGet(`mm_keybinds_${user.email}`);

        if (oldLocalBinds) {
          try {
            const parsed = JSON.parse(oldLocalBinds);
            const migrated = {
              ...DEFAULT_KEYBINDS
            };

            for (const action of Object.keys(DEFAULT_KEYBINDS)) {
              if (
                typeof parsed[action] === 'string' &&
                /^[A-Za-z0-9]$/.test(parsed[action])
              ) {
                migrated[action] = parsed[action].toUpperCase();
              }
            }

            const { error: migrationError } = await supabase
              .from('user_keybinds')
              .upsert({
                user_id: user.id,
                keybinds: migrated,
                updated_at: new Date().toISOString()
              }, {
                onConflict: 'user_id'
              });

            if (migrationError) throw migrationError;

            if (
              token !== keybindLoadToken ||
              currentUser?.id !== user.id
            ) {
              return;
            }

            applyKeybinds(migrated);

            status.textContent =
              'Previous keybindings migrated and saved to your account.';

            status.style.color = '#4ade80';
            return;

          } catch (migrationError) {
            console.error('Keybinding migration error:', migrationError);

            if (
              token !== keybindLoadToken ||
              currentUser?.id !== user.id
            ) {
              return;
            }

            applyKeybinds(DEFAULT_KEYBINDS);

            status.textContent =
              'Could not migrate old keybindings. Default keys loaded.';

            status.style.color = '#ff7772';
            return;
          }
        }

        applyKeybinds(DEFAULT_KEYBINDS);

        status.textContent =
          'Default keybindings loaded. Save to sync them to your account.';

        status.style.color = 'var(--text-muted)';

      } catch (error) {
        console.error('Keybinding loading error:', error);

        if (
          token !== keybindLoadToken ||
          currentUser?.id !== user.id
        ) {
          return;
        }

        applyKeybinds(DEFAULT_KEYBINDS);

        status.textContent =
          'Could not load cloud keybindings: ' + error.message;

        status.style.color = '#ff7772';

      } finally {
        if (
          token === keybindLoadToken &&
          currentUser?.id === user.id
        ) {
          saveButton.disabled = false;
        }
      }
    }

    async function saveKeybinds() {
      if (!currentUser?.id) {
        $('keybindMsg').textContent = 'Please sign in first.';
        return;
      }

      const validation = validateKeybinds();

      if (!validation.valid) {
        $('keybindMsg').textContent = validation.message;
        $('keybindMsg').style.color = '#ff7772';
        return;
      }

      const button = $('saveKeybindsBtn');
      const status = $('keybindMsg');

      button.disabled = true;
      button.textContent = 'Saving...';

      status.textContent = 'Saving keybindings to your account...';
      status.style.color = 'var(--text-muted)';

      try {
        const userId = currentUser.id;
        const keybinds = validation.keybinds;

        const { error } = await supabase
          .from('user_keybinds')
          .upsert({
            user_id: userId,
            keybinds,
            updated_at: new Date().toISOString()
          }, {
            onConflict: 'user_id'
          });

        if (error) throw error;

        // Keep a local compatibility copy for older viewer code.
        // The database remains the authoritative source.
        safeSet(
          `mm_keybinds_${currentUser.email}`,
          JSON.stringify(keybinds)
        );

        status.textContent = 'Keybindings saved to your account successfully!';
        status.style.color = '#4ade80';

      } catch (error) {
        console.error('Keybinding saving error:', error);

        status.textContent =
          'Could not save keybindings: ' + error.message;

        status.style.color = '#ff7772';

      } finally {
        button.disabled = false;
        button.textContent = 'Save All Keybinds';
      }
    }

    $('saveKeybindsBtn').addEventListener('click', saveKeybinds);

    getKeybindInputs().forEach(input => {
      input.addEventListener('input', () => {
        input.value = input.value
          .replace(/[^a-zA-Z0-9]/g, '')
          .slice(0, 1)
          .toUpperCase();
      });
    });

    // ==========================================
    // DASHBOARD RENDERING
    // ==========================================

    function showLoggedOut() {
      keybindLoadToken++;
      currentUser = null;

      loggedOutCard.style.display = 'block';
      loggedInDashboard.style.display = 'none';

      updateAccountButton(null);

      $('profileName').textContent = 'User Name';
      $('profileEmail').textContent = 'user@example.com';
      $('profileInitials').textContent = 'MM';

      $('keybindMsg').textContent = '';
      $('saveKeybindsBtn').disabled = false;

      applyKeybinds(DEFAULT_KEYBINDS);
      const adminLink = $('adminDashboardLink');
      if (adminLink) adminLink.style.display = 'none';
    }

    async function refreshAdminDashboardLink(userId) {
      const adminLink = $('adminDashboardLink');
      if (!adminLink) return;
      adminLink.style.display = 'none';
      try {
        const { data, error } = await supabase
          .from('mm_admins')
          .select('user_id')
          .eq('user_id', userId)
          .maybeSingle();
        if (!error && data) adminLink.style.display = 'inline-flex';
      } catch (error) {
        console.debug('Admin dashboard link is unavailable.', error);
      }
    }

    function renderAccountSnapshot(user) {
      const status = $('accountVerificationStatus');
      const method = $('accountSignInMethod');
      const since = $('accountMemberSince');
      const identitySummary = $('accountIdentitySummary');
      if (!user) return;

      const identities = Array.isArray(user.identities) ? user.identities : [];
      const verified = Boolean(
        user.email_confirmed_at ||
        user.confirmed_at ||
        identities.some(identity => identity.identity_data?.email_verified === true)
      );
      const provider = user.app_metadata?.provider || identities[0]?.provider || 'email';
      const providerLabels = {
        email: 'Email',
        google: 'Google',
        github: 'GitHub',
        apple: 'Apple',
        discord: 'Discord'
      };
      const providerLabel = providerLabels[String(provider).toLowerCase()] || 'Connected account';
      if (status) {
        status.textContent = verified ? 'Verified' : 'Verification pending';
        status.classList.toggle('is-pending', !verified);
      }
      if (method) method.textContent = providerLabel;
      if (identitySummary) identitySummary.textContent = providerLabel + ' sign-in';

      if (since) {
        const created = user.created_at ? new Date(user.created_at) : null;
        since.textContent = created && !Number.isNaN(created.getTime())
          ? created.toLocaleDateString(undefined, { month: 'short', year: 'numeric' })
          : 'Active workspace';
      }
    }

    function renderViewerSummary() {
      const units = $('prefUnits')?.value || 'mm';
      const camera = $('prefCamera')?.value || '3quarter';
      const motion = $('prefMotion')?.value || 'system';
      const unitLabels = { mm: 'Millimeters', in: 'Inches', m: 'Meters' };
      const cameraLabels = { '3quarter': '3/4 view', front: 'Front', side: 'Side', top: 'Top' };
      const motionLabels = { system: 'System motion', reduced: 'Reduced motion' };
      if ($('accountSummaryUnits')) $('accountSummaryUnits').textContent = unitLabels[units] || 'Millimeters';
      if ($('accountSummaryCamera')) $('accountSummaryCamera').textContent = cameraLabels[camera] || '3/4 view';
      if ($('accountSummaryMotion')) $('accountSummaryMotion').textContent = motionLabels[motion] || 'System motion';
    }

    function updateSavedViewSummary(count) {
      const summary = $('accountSummarySavedViews');
      if (summary) summary.textContent = count + (count === 1 ? ' view' : ' views');
    }

    function showLoggedIn(user) {
      const normalizedUser = normalizeUser(user);

      if (!normalizedUser || !normalizedUser.email || !normalizedUser.id) {
        showLoggedOut();
        return;
      }

      const accountChanged = currentUser?.id !== normalizedUser.id;

      currentUser = normalizedUser;
      refreshAdminDashboardLink(normalizedUser.id);

      loggedOutCard.style.display = 'none';
      loggedInDashboard.style.display = 'block';

      const email = normalizedUser.email;
      const metadataName = getDisplayName(normalizedUser);

      const savedName =
        safeGet(`mm_displayname_${email}`, metadataName) ||
        metadataName;

      $('profileName').textContent = savedName;
      $('profileEmail').textContent = email;
      $('profileInitials').textContent = getInitials(savedName);
      renderAccountSnapshot(normalizedUser);

      $('customDisplayName').value = savedName;

      const savedTheme = getAccent();

      $('customTheme').value = savedTheme;
      applyTheme(savedTheme);

      if (accountChanged) {
        applyKeybinds(DEFAULT_KEYBINDS);
        loadKeybinds(normalizedUser);
      }

      renderSavedInspectionViews(normalizedUser);
      loadPreferences(normalizedUser);
      renderViewerSummary();
      refreshRecentModelCard();

      updateAccountButton(normalizedUser);
      window.requestAnimationFrame(() => {
        updateKeybindGridHeight();
        scheduleAccountSectionUpdate();
      });
    }

    // ==========================================
    // SIGN-UP ACCESS KEY STRENGTH
    // ==========================================

    function updateSignupPasswordStrength() {
      const accessKey = $('passInput').value;
      const meter = $('signupPasswordStrength');
      const label = $('signupPasswordStrengthLabel');
      const lights = $('signupPasswordStrengthFill');
      const segments = [...lights.querySelectorAll('[data-signup-rev-light]')];

      const hasDigit = /[0-9]/.test(accessKey);
      const hasSymbol = /[^A-Za-z0-9]/.test(accessKey);
      const hasLowercase = /[a-z]/.test(accessKey);
      const hasUppercase = /[A-Z]/.test(accessKey);

      const checks = {
        length12: accessKey.length >= 12,
        mixedCase: hasLowercase && hasUppercase,
        number: hasDigit,
        symbol: hasSymbol
      };

      Object.entries(checks).forEach(([name, passed]) => {
        const item = meter.querySelector('[data-signup-check="' + name + '"]');
        if (item) {
          item.classList.toggle('met', passed);
          item.setAttribute('aria-label', item.textContent.trim() + (passed ? ': met' : ': not met'));
        }
      });

      const allRequirementsMet = Object.values(checks).every(Boolean);
      const lengthPoints = Math.min(8, Math.floor(accessKey.length * 8 / 12));
      const varietyPoints =
        Number(hasLowercase) +
        Number(hasUppercase) +
        Number(hasDigit) * 2 +
        Number(hasSymbol) * 2;
      const earnedPoints = lengthPoints + varietyPoints;
      const activeCount = Math.min(allRequirementsMet ? 14 : 12, earnedPoints);

      let stage;
      if (allRequirementsMet) {
        stage = { text: 'GO', strength: 'strong' };
      } else if (activeCount >= 10) {
        stage = { text: 'GET SET', strength: 'good' };
      } else if (activeCount >= 6) {
        stage = { text: 'HOLD YOUR MARKS', strength: 'fair' };
      } else {
        stage = { text: 'START YOUR ENGINES', strength: accessKey ? 'weak' : 'empty' };
      }

      label.textContent = stage.text;
      meter.dataset.strength = stage.strength;

      segments.forEach((segment, index) => {
        segment.classList.toggle('active', index < activeCount);
      });

      lights.setAttribute(
        'aria-label',
        activeCount + ' of 14 shift lights illuminated' +
          (allRequirementsMet ? '; all four access key requirements met' : '; green lights locked until all four requirements are met')
      );

      if (mode === 'register') {
        submitBtn.disabled = !allRequirementsMet;
        submitBtn.setAttribute('aria-disabled', String(!allRequirementsMet));
      }
      return allRequirementsMet;
    }

    $('passInput').addEventListener('input', () => {
      if (mode === 'register') updateSignupPasswordStrength();
    });

    // ==========================================
    // AUTHENTICATION TABS
    // ==========================================

    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        tabs.forEach(item => item.classList.remove('active'));

        tab.classList.add('active');
        mode = tab.dataset.mode;

        setStatus('authError', '');
        setStatus('authSuccess', '');

        if (mode === 'register') {
          nameGroup.style.display = 'block';

          authCardTitle.textContent = 'Create your account';
          submitBtn.textContent = 'Create Account';

          $('nameInput').required = true;
          $('passInput').autocomplete = 'new-password';
          $('signupPasswordStrength').hidden = false;
          updateSignupPasswordStrength();

        } else {
          nameGroup.style.display = 'none';

          authCardTitle.textContent = 'Sign in to your account';
          submitBtn.textContent = 'Sign In';

          $('nameInput').required = false;
          $('passInput').autocomplete = 'current-password';
          $('signupPasswordStrength').hidden = true;
          submitBtn.disabled = false;
        }
      });
    });

    // ==========================================
    // INITIALIZE ACCOUNT PAGE
    // ==========================================

    async function initAccountPage() {
      try {
        const result = await getSessionUser();
        const user = normalizeUser(result);

        if (!user) {
          showLoggedOut();
          return null;
        }

        showLoggedIn(user);

        try {
          await updateAccountUI(user);
        } catch (error) {
          console.warn('Account icon helper could not update:', error);
        }

        return user;

      } catch (error) {
        console.error('Account initialization error:', error);

        showLoggedOut();

        setStatus(
          'authError',
          'Unable to load your account. Please refresh the page.',
          'error'
        );

        return null;
      }
    }

    // ==========================================
    // AUTH STATE LISTENER
    // ==========================================

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((event, session) => {
      const user = normalizeUser(session?.user);

      if (user && !loginTransitionInProgress) {
        showLoggedIn(user);
      } else if (!user) {
        showLoggedOut();
      }

      Promise.resolve(updateAccountUI(user)).catch(error => {
        console.warn('Could not update shared account UI:', error);
      });

      console.log('ModelMotion authentication event:', event);
    });

    // ==========================================
    // INITIAL PAGE LOAD
    // ==========================================

    await initAccountPage();

    // ==========================================
    // AUTHENTICATION FORM
    // ==========================================

    authForm.addEventListener('submit', async event => {
      event.preventDefault();

      if (authRequestInProgress) return;

      setStatus('authError', '');
      setStatus('authSuccess', '');

      const email = $('emailInput').value.trim().toLowerCase();
      const password = $('passInput').value;
      const fullName = $('nameInput').value.trim();

      if (!email || !password) {
        setStatus('authError', 'Please enter your email and access key.', 'error');
        return;
      }

      if (mode === 'register' && !fullName) {
        setStatus('authError', 'Please enter your name.', 'error');
        return;
      }

      if (mode === 'register' && !updateSignupPasswordStrength()) {
        setStatus('authError', 'Your access key must meet all four requirements shown above.', 'error');
        return;
      }

      authRequestInProgress = true;
      submitBtn.disabled = true;
      submitBtn.textContent = 'Please wait...';

      try {
        if (mode === 'register') {
          const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: {
              data: {
                full_name: fullName
              },
              emailRedirectTo: window.location.origin + '/account.html'
            }
          });

          if (error) throw error;

          if (data.user) {
            window.dispatchEvent(new Event('mm:signup-completed'));
          }

          if (data.session && data.user) {
            setStatus(
              'authSuccess',
              'Account created successfully!',
              'success'
            );

            showLoggedIn(data.user);

          } else {
            setStatus(
              'authSuccess',
              'Account created! Check your email and confirm your address before signing in.',
              'success'
            );
          }

        } else {
          loginTransitionInProgress = true;
          const { data, error } =
            await supabase.auth.signInWithPassword({
              email,
              password
            });

          if (error) throw error;

          if (!data.user) {
            throw new Error('No user was returned after signing in.');
          }

          setStatus('authSuccess', 'ACCESS GRANTED', 'success');
          submitBtn.textContent = 'ACCESS GRANTED';

          await new Promise(resolve => setTimeout(resolve, 1000));
          window.location.href = 'account.html';
          return;
        }

      } catch (error) {
        console.error('Authentication error:', error);

        loginTransitionInProgress = false;
        const invalidCredentials = mode === 'login' &&
          /invalid login credentials|invalid credentials|incorrect password|wrong password/i.test(error.message || '');

        if (invalidCredentials) {
          setStatus('authError', 'ACCESS DENIED', 'error');
        } else {
          setStatus(
            'authError',
            error.message || 'Authentication failed. Please try again.',
            'error'
          );
        }

      } finally {
        authRequestInProgress = false;
        submitBtn.disabled = false;

        submitBtn.textContent =
          mode === 'register' ? 'Create Account' : 'Sign In';
      }
    });

    // ==========================================
    // LOGOUT
    // ==========================================

    $('logoutBtn').addEventListener('click', async event => {
      event.preventDefault();

      const button = event.currentTarget;

      button.disabled = true;
      button.textContent = 'Signing out...';

      try {
        const { error } = await supabase.auth.signOut();

        if (error) throw error;

        currentUser = null;
        showLoggedOut();

        setStatus(
          'authSuccess',
          'You have signed out successfully.',
          'success'
        );

      } catch (error) {
        console.error('Logout error:', error);

        button.disabled = false;
        button.textContent = 'Sign Out of Workspace';

        alert('Unable to sign out: ' + error.message);
      }
    });

    // ==========================================
    // WORKSPACE CUSTOMIZATION
    // ==========================================

    $('customizationForm').addEventListener('submit', async event => {
      event.preventDefault();

      if (!currentUser) {
        $('customStatus').textContent = 'Please sign in first.';
        return;
      }

      const email = currentUser.email;

      const newName =
        $('customDisplayName').value.trim() ||
        email.split('@')[0];

      const newTheme = $('customTheme').value;
      const status = $('customStatus');

      status.textContent = 'Saving...';

      try {
        if (!safeSet(`mm_displayname_${email}`, newName)) {
          throw new Error('Could not save the display name locally.');
        }

        const { data, error } = await supabase.auth.updateUser({
          data: {
            full_name: newName
          }
        });

        if (error) throw error;

        if (data?.user) {
          currentUser = data.user;
        }

        if (!safeSet('mm_global_theme', newTheme)) {
          throw new Error('Could not save the theme locally.');
        }

        applyTheme(newTheme);

        $('profileName').textContent = newName;
        $('profileInitials').textContent = getInitials(newName);

        if (currentUser) {
          currentUser = {
            ...currentUser,
            user_metadata: {
              ...currentUser.user_metadata,
              full_name: newName
            }
          };

          updateAccountButton(currentUser);

          try {
            await updateAccountUI(currentUser);
          } catch (error) {
            console.warn('Could not refresh account icon:', error);
          }
        }

        status.textContent = 'Customization saved successfully!';

      } catch (error) {
        console.error('Customization error:', error);

        status.textContent =
          'Error saving customization: ' + error.message;
      }
    });

    // ==========================================
    // VIEWER PREFERENCES
    // ==========================================

    async function loadPreferences(user) {
      const email = user.email;
      const cloud = user.user_metadata?.mm_viewer_preferences || {};
      const units =
        cloud.units ||
        safeGet(`mm_pref_units_${email}`) ||
        safeGet('mm_pref_units') ||
        'mm';
      const camera =
        cloud.camera ||
        safeGet('mm_pref_camera_' + email) ||
        safeGet('mm_pref_camera') ||
        '3quarter';
      const motion =
        cloud.motion ||
        safeGet('mm_motion_preference') ||
        'system';

      $('prefUnits').value = ['mm', 'in', 'm'].includes(units) ? units : 'mm';
      $('prefCamera').value = ['3quarter', 'front', 'side', 'top'].includes(camera) ? camera : '3quarter';
      $('prefMotion').value = ['system', 'reduced'].includes(motion) ? motion : 'system';
      applyMotionPreference($('prefMotion').value);
      renderViewerSummary();
    }

    ['prefUnits', 'prefCamera', 'prefMotion'].forEach(id => {
      $(id)?.addEventListener('change', renderViewerSummary);
    });
    $('prefMotion').addEventListener('change', () => {
      applyMotionPreference($('prefMotion').value);
      $('prefsStatus').textContent = 'Motion preview updated. Save preferences to sync this choice to your account.';
    });

    $('savePrefsBtn').addEventListener('click', async event => {
      event.preventDefault();
      if (!currentUser?.id) return;

      const button = $('savePrefsBtn');
      const units = $('prefUnits').value;
      const camera = $('prefCamera').value;
      const motion = $('prefMotion').value;
      button.disabled = true;
      $('prefsStatus').textContent = 'Syncing preferences to your account…';

      try {
        const { data, error } = await supabase.auth.updateUser({
          data: { mm_viewer_preferences: { units, camera, motion } }
        });
        if (error) throw error;
        if (data?.user) currentUser = data.user;
        safeSet('mm_pref_units_' + currentUser.email, units);
        safeSet('mm_pref_camera_' + currentUser.email, camera);
        safeSet('mm_pref_units', units);
        safeSet('mm_pref_camera', camera);
        applyMotionPreference(motion);
        $('prefsStatus').textContent = 'Preferences synced to your account.';
      } catch (error) {
        console.error('Preference sync failed:', error);
        $('prefsStatus').textContent = 'Could not sync preferences: ' + error.message;
      } finally {
        button.disabled = false;
      }
    });

    $('resetDefaultsBtn').addEventListener('click', async event => {
      event.preventDefault();
      if (!currentUser?.id) return;

      const button = $('resetDefaultsBtn');
      button.disabled = true;
      $('prefUnits').value = 'mm';
      $('prefCamera').value = '3quarter';
      $('prefMotion').value = 'system';
      $('prefsStatus').textContent = 'Resetting account preferences…';

      try {
        const { data, error } = await supabase.auth.updateUser({
          data: { mm_viewer_preferences: { units: 'mm', camera: '3quarter', motion: 'system' } }
        });
        if (error) throw error;
        if (data?.user) currentUser = data.user;
        safeSet('mm_pref_units_' + currentUser.email, 'mm');
        safeSet('mm_pref_camera_' + currentUser.email, '3quarter');
        safeSet('mm_pref_units', 'mm');
        safeSet('mm_pref_camera', '3quarter');
        applyMotionPreference('system');
        $('prefsStatus').textContent = 'Default preferences synced to your account.';
      } catch (error) {
        console.error('Preference reset failed:', error);
        $('prefsStatus').textContent = 'Could not reset preferences: ' + error.message;
      } finally {
        button.disabled = false;
      }
    });

    // ==========================================
    // SAVED LAYOUTS
    // ==========================================

    function loadSavedLayouts(email) {
      const container = $('savedLayoutsContainer');

      container.replaceChildren();

      let count = 0;

      try {
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);

          if (!key || !key.startsWith(`mm_layout_${email}_`)) {
            continue;
          }

          count++;

          const suffix = key.replace(`mm_layout_${email}_`, '');
          const parts = suffix.split('_');

          const modelSlug = parts[0] || 'mp4-4';
          const label = parts.slice(1).join(' ') || 'Saved Layout';

          const row = document.createElement('div');
          row.className = 'layout-row';

          const info = document.createElement('div');

          const strong = document.createElement('strong');
          strong.textContent = modelSlug.toUpperCase();

          const labelElement = document.createElement('span');
          labelElement.style.color = 'var(--text-muted)';
          labelElement.style.marginLeft = '8px';
          labelElement.textContent = label;

          info.append(strong, labelElement);

          const actions = document.createElement('div');
          actions.style.display = 'flex';
          actions.style.gap = '8px';

          const launch = document.createElement('a');

          launch.href =
            `viewer.html?model=${encodeURIComponent(modelSlug)}`;

          launch.className = 'btn btn-primary';
          launch.style.padding = '6px 14px';
          launch.style.fontSize = '0.8rem';
          launch.textContent = 'Launch';

          const deleteBtn = document.createElement('button');

          deleteBtn.type = 'button';
          deleteBtn.className = 'btn btn-danger';
          deleteBtn.style.padding = '6px 14px';
          deleteBtn.style.fontSize = '0.8rem';
          deleteBtn.textContent = 'Delete';

          deleteBtn.addEventListener('click', () => {
            safeRemove(key);
            loadSavedLayouts(email);
          });

          actions.append(launch, deleteBtn);
          row.append(info, actions);

          container.appendChild(row);
        }

      } catch (error) {
        console.error('Saved layouts loading error:', error);
      }

      if (count === 0) {
        const message = document.createElement('p');

        message.style.cssText =
          'color:var(--text-muted);font-size:0.88rem;';

        message.textContent =
          'No custom layout configurations saved yet.';

        container.appendChild(message);
      }
    }


    // ==========================================
    // ACCOUNT-SYNCED INSPECTION VIEWS
    // ==========================================

    async function renderSavedInspectionViews(user) {
      const container = $('savedLayoutsContainer');
      if (!container) return;
      container.replaceChildren();
      if (!user?.id) return;

      updateSavedViewSummary(0);
      const loading = document.createElement('p');
      loading.className = 'saved-views-empty';
      loading.textContent = 'Loading saved inspection views…';
      container.appendChild(loading);

      try {
        const views = await getInspectionBookmarks();
        if (currentUser?.id !== user.id) return;
        container.replaceChildren();
        updateSavedViewSummary(views.length);

        if (!views.length) {
          const empty = document.createElement('p');
          empty.className = 'saved-views-empty';
          empty.textContent = 'No inspection views saved yet. Open a model in the viewer and use Save View to keep a camera angle, display mode and component selection here.';
          container.appendChild(empty);
          return;
        }

        views.forEach(view => {
          const row = document.createElement('div');
          row.className = 'layout-row saved-view-row';

          const info = document.createElement('div');
          info.className = 'saved-view-info';
          const title = document.createElement('strong');
          title.textContent = view.name;
          const detail = document.createElement('span');
          const date = view.createdAt ? new Date(view.createdAt) : null;
          const dateLabel = date && !Number.isNaN(date.getTime())
            ? date.toLocaleDateString(undefined, {year:'numeric',month:'short',day:'numeric'})
            : 'Saved view';
          detail.textContent = (view.modelId === 'mclaren-mp4-4' ? 'McLaren MP4/4' : view.modelId) + ' · ' + dateLabel;
          info.append(title, detail);

          const actions = document.createElement('div');
          actions.className = 'saved-view-actions';
          const launch = document.createElement('a');
          launch.href = 'viewer.html?model=' + encodeURIComponent(view.modelId) + '&autostart=1&view=' + encodeURIComponent(view.id);
          launch.className = 'btn btn-primary';
          launch.textContent = 'Open view';

          const remove = document.createElement('button');
          remove.type = 'button';
          remove.className = 'btn btn-danger';
          remove.textContent = 'Delete';
          remove.addEventListener('click', async () => {
            remove.disabled = true;
            remove.textContent = 'Deleting…';
            const result = await deleteInspectionBookmark(view.id);
            if (result.success) {
              row.remove();
              updateSavedViewSummary(container.querySelectorAll('.saved-view-row').length);
              if (!container.querySelector('.saved-view-row')) {
                const empty = document.createElement('p');
                empty.className = 'saved-views-empty';
                empty.textContent = 'No inspection views saved yet. Save a view from the 3D Viewer to see it here.';
                container.appendChild(empty);
              }
            } else {
              remove.disabled = false;
              remove.textContent = 'Delete';
              setStatus('prefsStatus', result.error?.message || 'Could not delete this inspection view.', 'error');
            }
          });

          actions.append(launch, remove);
          row.append(info, actions);
          container.appendChild(row);
        });
      } catch (error) {
        console.error('Could not load inspection views:', error);
        container.replaceChildren();
        const message = document.createElement('p');
        message.className = 'saved-views-empty';
        message.textContent = 'Could not load saved inspection views. Refresh the page to try again.';
        container.appendChild(message);
      }
    }

    // ==========================================
    // PASSWORD STRENGTH
    // ==========================================

    function updatePasswordStrength() {
      const accessKey = $('newPassInput').value;
      const label = $('passwordStrengthLabel');
      const lights = $('passwordStrengthFill');
      const meter = $('passwordStrength');
      const segments = [...lights.querySelectorAll('[data-rev-light]')];

      // Explicit character tests keep each requirement independent.
      const hasDigit = /[0-9]/.test(accessKey);
      const hasSymbol = /[^A-Za-z0-9]/.test(accessKey);
      const hasLowercase = /[a-z]/.test(accessKey);
      const hasUppercase = /[A-Z]/.test(accessKey);

      const checks = {
        length12: accessKey.length >= 12,
        mixedCase: hasLowercase && hasUppercase,
        number: hasDigit,
        symbol: hasSymbol
      };

      Object.entries(checks).forEach(([name, passed]) => {
        const item = meter.querySelector('[data-check="' + name + '"]');
        if (item) {
          item.classList.toggle('met', passed);
          item.setAttribute('aria-label', item.textContent.trim() + (passed ? ': met' : ': not met'));
        }
      });

      const allRequirementsMet = Object.values(checks).every(Boolean);

      // Fill one LED at a time. Green is reserved for a fully compliant key:
      // all four requirements must pass before either green LED can illuminate.
      const lengthPoints = Math.min(8, Math.floor(accessKey.length * 8 / 12));
      const varietyPoints =
        Number(hasLowercase) +
        Number(hasUppercase) +
        Number(hasDigit) * 2 +
        Number(hasSymbol) * 2;
      const earnedPoints = lengthPoints + varietyPoints;
      const activeCount = Math.min(allRequirementsMet ? 14 : 12, earnedPoints);

      let stage;
      if (allRequirementsMet) {
        stage = { text: 'GO', strength: 'strong' };
      } else if (activeCount >= 10) {
        stage = { text: 'GET SET', strength: 'good' };
      } else if (activeCount >= 6) {
        stage = { text: 'HOLD YOUR MARKS', strength: 'fair' };
      } else {
        stage = { text: 'START YOUR ENGINES', strength: accessKey ? 'weak' : 'empty' };
      }

      label.textContent = stage.text;
      meter.dataset.strength = stage.strength;

      segments.forEach((segment, index) => {
        segment.classList.toggle('active', index < activeCount);
      });

      lights.setAttribute(
        'aria-label',
        activeCount + ' of 14 shift lights illuminated' +
          (allRequirementsMet ? '; all four access key requirements met' : '; green lights locked until all four requirements are met')
      );

      const updateButton = $('updateAccessKeyBtn');
      if (updateButton && !updateButton.dataset.updating) {
        updateButton.disabled = !allRequirementsMet;
        updateButton.setAttribute('aria-disabled', String(!allRequirementsMet));
      }
      return allRequirementsMet;
    }
    $('newPassInput').addEventListener('input', updatePasswordStrength);

    $('togglePasswordVisibility').addEventListener('click', () => {
      const input = $('newPassInput');
      const button = $('togglePasswordVisibility');
      const isVisible = input.type === 'text';

      input.type = isVisible ? 'password' : 'text';
      button.classList.toggle('is-visible', !isVisible);
      button.setAttribute('aria-label', isVisible ? 'Show password' : 'Hide password');
      button.setAttribute('aria-pressed', String(!isVisible));
      input.focus();
    });

    // ==========================================
    // PASSWORD UPDATE
    // ==========================================

    $('updatePassForm').addEventListener('submit', async event => {
      event.preventDefault();

      if (!currentUser) {
        setStatus('passError', 'Please sign in first.', 'error');
        return;
      }

      const newPassword = $('newPassInput').value;

      setStatus('passError', '');
      setStatus('passSuccess', '');

      const accessKeyChecks = {
        length: newPassword.length >= 12,
        mixedCase: /[a-z]/.test(newPassword) && /[A-Z]/.test(newPassword),
        number: /[0-9]/.test(newPassword),
        symbol: /[^A-Za-z0-9]/.test(newPassword)
      };

      if (!Object.values(accessKeyChecks).every(Boolean)) {
        setStatus(
          'passError',
          'Your access key must meet all four requirements shown above.',
          'error'
        );
        return;
      }

      const button = $('updateAccessKeyBtn');

      if (button) {
        button.dataset.updating = 'true';
        button.disabled = true;
        button.setAttribute('aria-disabled', 'true');
        button.textContent = 'Updating...';
      }

      try {
        const { error } = await supabase.auth.updateUser({
          password: newPassword
        });

        if (error) throw error;

        setStatus(
          'passSuccess',
          'Access key updated successfully.',
          'success'
        );

        $('newPassInput').value = '';
        updatePasswordStrength();

      } catch (error) {
        console.error('Password update error:', error);

        setStatus(
          'passError',
          error.message || 'Unable to update password.',
          'error'
        );

      } finally {
        if (button) {
          delete button.dataset.updating;
          button.textContent = 'Update Access Key';
          updatePasswordStrength();
        }
      }
    });

    // ==========================================
    // CLEANUP
    // ==========================================

    window.addEventListener('pagehide', () => {
      subscription?.unsubscribe();
    });

  
