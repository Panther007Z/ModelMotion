/* Extracted from index.html; original inline script preserved verbatim. */


    import {
      getLoggedInUserEmail,
      getLoggedInUserName,
      getSessionUser
    } from './auth.js';


    /* =========================================
       THEME MANAGEMENT
    ========================================== */

    const DEFAULT_ACCENT = '#e10600';

    function getAccent() {
      return getComputedStyle(document.documentElement)
        .getPropertyValue('--accent')
        .trim() || DEFAULT_ACCENT;
    }

    function applyTheme(accent) {
      const selectedAccent = accent || DEFAULT_ACCENT;

      document.documentElement.style.setProperty(
        '--accent',
        selectedAccent
      );
    }

    window.addEventListener('storage', (event) => {

      if (event.key === 'mm_global_theme') {

        applyTheme(
          event.newValue || DEFAULT_ACCENT
        );

      }

    });


    /* =========================================
       ACCOUNT BUTTON
    ========================================== */

    async function checkAccountButton() {

      const accountBtn = document.getElementById('accountTriggerBtn');

      if (!accountBtn) return;

      let email = null;
      let name = null;

      try {

        email = await getLoggedInUserEmail().catch(() => null);

        name = await getLoggedInUserName().catch(() => null);

        if (!email || !name) {

          const session = await getSessionUser().catch(() => null);

          if (session) {

            const user = session.user || session.data?.user || session;

            email = email || user.email || null;

            name = name ||
              user.user_metadata?.full_name ||
              user.user_metadata?.name ||
              session.user_metadata?.full_name ||
              null;

          }

        }

      } catch (error) {

        console.warn('Could not retrieve account information:', error);

      }

      /* Local fallback values */

      try {

        email = email ||
          localStorage.getItem('mm_user_email') ||
          localStorage.getItem('user_email');

        name = name ||
          localStorage.getItem('mm_user_name') ||
          localStorage.getItem('user_name');

      } catch (error) {

        console.warn('Could not retrieve local account information:', error);

      }

      if (!email && !name) return;

      const displayName = name || email?.split('@')[0] || 'Account';

      const nameParts = displayName
        .trim()
        .split(/\s+/)
        .filter(Boolean);

      let initials;

      if (nameParts.length >= 2) {

        initials = nameParts[0][0] + nameParts[nameParts.length - 1][0];

      } else {

        initials = displayName.slice(0, 2);

      }

      initials = initials.toUpperCase();

      accountBtn.classList.add('active-account');

      accountBtn.textContent = initials;

      accountBtn.setAttribute(
        'aria-label',
        `Account settings. Signed in as ${email || displayName}`
      );

      accountBtn.title = `Signed in as ${email || displayName}`;

      /* Styling is controlled by CSS variables, so theme changes
         automatically update the border, initials and glow. */

      accountBtn.style.background = 'rgba(255, 255, 255, 0.06)';
      accountBtn.style.color = getAccent();
      accountBtn.style.border = `1.5px solid ${getAccent()}`;
      accountBtn.style.boxShadow =
        `0 0 12px color-mix(in srgb, ${getAccent()} 25%, transparent)`;

    }

    checkAccountButton();


    /* =========================================
       MODEL SEARCH
    ========================================== */

    /*
       Only models that are actually available should
       appear in the search results.
    */

    function modelPageUrl(modelId) {
  return `${encodeURIComponent(modelId)}.html`;
}

const modelCatalog = [

      {
        name: 'McLaren MP4/4',
        category: 'Motorsport',
        subtitle: 'Formula 1 · 1988',
        image: 'mp4-4-car.png',
        file: 'mclaren-mp4-4'
      }

    ];

    const searchInput = document.getElementById('headerSearchInput');
    const searchPopup = document.getElementById('headerSearchPopup');
    const searchClearBtn = document.getElementById('searchClearBtn');
    const searchForm = document.getElementById('headerSearchForm');


    if (searchInput && searchPopup) {

      function closeSearch() {
        searchPopup.style.display = 'none';
        searchInput.setAttribute('aria-expanded', 'false');
      }


      function showSearchResults(query) {

        searchPopup.replaceChildren();

        const normalizedQuery = query.trim().toLowerCase();

        if (!normalizedQuery) {

          closeSearch();

          return;

        }

        const filtered = modelCatalog.filter(model => (
          model.name.toLowerCase().includes(normalizedQuery) ||
          model.category.toLowerCase().includes(normalizedQuery) ||
          (model.subtitle||'').toLowerCase().includes(normalizedQuery)
        ));


        const heading=document.createElement('div');
        heading.className='search-popup-heading';
        const headingLabel=document.createElement('span');
        headingLabel.textContent='Matching models';
        const count=document.createElement('span');
        count.className='search-popup-count';
        count.textContent=filtered.length+' result'+(filtered.length===1?'':'s');
        heading.append(headingLabel,count);
        searchPopup.appendChild(heading);

        if (filtered.length === 0) {
          const emptyMessage=document.createElement('div');
          emptyMessage.className='search-no-results';
          emptyMessage.innerHTML='<strong>No matching models</strong><span>Try another model name, category or year.</span>';
          searchPopup.appendChild(emptyMessage);
        } else {

          filtered.forEach(model => {

            const link = document.createElement('a');

            link.className = 'search-result-item';

            link.href =
              modelPageUrl(model.file);


            link.setAttribute('role','option');
            const thumb=document.createElement('span');
            thumb.className='search-result-thumb';
            const image=document.createElement('img');
            image.src=model.image||'mp4-4-car.png';
            image.alt='';
            thumb.appendChild(image);
            const copy=document.createElement('span');
            copy.className='search-result-copy';
            const name=document.createElement('span');
            name.className='search-result-name';
            name.textContent=model.name;
            const category=document.createElement('span');
            category.className='search-result-category';
            category.textContent=model.category+' · '+(model.subtitle||'');
            copy.append(name,category);
            const arrow=document.createElement('span');
            arrow.className='search-result-arrow';
            arrow.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>';
            link.append(thumb,copy,arrow);
            searchPopup.appendChild(link);

          });

        }


        const footer=document.createElement('div');
        footer.className='search-popup-footer';
        footer.innerHTML='<span class="search-popup-footer-icon"><svg viewBox="0 0 24 24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg></span><span>More models coming soon</span>';
        searchPopup.appendChild(footer);
        searchPopup.style.display = 'block';
        searchInput.setAttribute('aria-expanded', 'true');
        searchClearBtn?.classList.toggle('visible',searchInput.value.length>0);

      }


      searchInput.addEventListener('input', (event) => {
        showSearchResults(event.target.value);
        searchClearBtn?.classList.toggle('visible',event.target.value.length>0);
      });


      document.addEventListener('click', (event) => {

        if (
          !searchInput.contains(event.target) &&
          !searchPopup.contains(event.target)
        ) {

          closeSearch();

        }

      });


      searchInput.addEventListener('keydown', (event) => {

        if (event.key === 'Escape') {

          closeSearch();

          searchInput.blur();

        }

      });

    }


    if(searchClearBtn&&searchInput){
      searchClearBtn.addEventListener('click',()=>{
        searchInput.value='';
        searchClearBtn.classList.remove('visible');
        searchPopup.style.display='none';
        searchPopup.replaceChildren();
        searchInput.setAttribute('aria-expanded','false');
        searchInput.focus();
      });
    }
    if(searchForm){
      searchForm.addEventListener('submit',event=>{
        const q=searchInput.value.trim();
        if(!q)return;
        const match=modelCatalog.find(m=>m.name.toLowerCase().includes(q.toLowerCase())||m.category.toLowerCase().includes(q.toLowerCase())||(m.subtitle||'').toLowerCase().includes(q.toLowerCase()));
        if(match){event.preventDefault();window.location.href=modelPageUrl(match.file);}
      });
    }

    /* =========================================
       SHOWROOM SLIDESHOW
    ========================================== */
    const showroomSlides=Array.from(document.querySelectorAll('.showroom-slide'));
    const showroomIndicators=Array.from(document.querySelectorAll('.showroom-indicator'));
    const slideEyebrow=document.getElementById('slideEyebrow');
    const slideTitle=document.getElementById('slideTitle');
    const slideSub=document.getElementById('slideSub');
    const slideDesc=document.getElementById('slideDesc');
    const slideActionBtn=document.getElementById('slideActionBtn');
    const slideMeta=document.getElementById('slideMeta');
    const prevSlideBtn=document.getElementById('prevSlideBtn');
    const nextSlideBtn=document.getElementById('nextSlideBtn');

    if(showroomSlides.length){
      let currentSlide=0;
      let showroomTimer=null;
      let showroomPaused=false;
      let showroomRemaining=7000;
      let showroomStartedAt=0;
      const showroomDuration=7000;

      function scheduleShowroomAdvance(){
        clearTimeout(showroomTimer);
        if(showroomPaused)return;
        showroomStartedAt=Date.now();
        showroomTimer=setTimeout(()=>showShowroomSlide(currentSlide+1),showroomRemaining);
      }

      function pauseShowroom(){
        if(showroomPaused)return;
        showroomPaused=true;
        clearTimeout(showroomTimer);
        showroomRemaining=Math.max(0,showroomRemaining-(Date.now()-showroomStartedAt));
        const activeFill=document.querySelector('.showroom-indicator.active span');
        if(activeFill)activeFill.style.animationPlayState='paused';
      }

      function resumeShowroom(){
        if(!showroomPaused)return;
        showroomPaused=false;
        const activeFill=document.querySelector('.showroom-indicator.active span');
        if(activeFill)activeFill.style.animationPlayState='running';
        scheduleShowroomAdvance();
      }

      function showShowroomSlide(index){
        currentSlide=(index+showroomSlides.length)%showroomSlides.length;
        const active=showroomSlides[currentSlide];

        showroomSlides.forEach((slide,i)=>slide.classList.toggle('active-slide',i===currentSlide));
        showroomIndicators.forEach((indicator,i)=>{
          indicator.classList.toggle('active',i===currentSlide);
          const fill=indicator.querySelector('span');
          if(fill){
            fill.style.animation='none';
            fill.style.animationPlayState=showroomPaused?'paused':'running';
            fill.style.width='0%';
            if(i===currentSlide){
              void fill.offsetWidth;
              fill.style.animation='';
              fill.style.animationPlayState=showroomPaused?'paused':'running';
            }
          }
        });

        if(slideEyebrow)slideEyebrow.textContent=active.dataset.eyebrow||'';
        if(slideTitle)slideTitle.innerHTML=active.dataset.title||'';
        if(slideSub)slideSub.textContent=active.dataset.sub||'';
        if(slideDesc)slideDesc.textContent=active.dataset.desc||'';
        if(slideActionBtn){
          slideActionBtn.textContent=active.dataset.btnText||'Explore';
          slideActionBtn.href=active.dataset.btnLink||'library.html';
        }
        const heroSecondaryBtn=document.getElementById('heroSecondaryBtn');
        if(heroSecondaryBtn){
          heroSecondaryBtn.hidden=currentSlide===1;
        }
        if(slideMeta){
          const parts=(active.dataset.meta||'').split('|');
          slideMeta.replaceChildren();
          const dot=document.createElement('span');
          dot.className='hero-meta-dot';
          slideMeta.append(dot,document.createTextNode(' '+(parts[0]||'')));
          if(parts[1]){
            const divider=document.createElement('span');
            divider.className='hero-meta-divider';
            slideMeta.append(divider,document.createTextNode(parts[1]));
          }
        }

        showroomRemaining=showroomDuration;
        scheduleShowroomAdvance();
      }

      prevSlideBtn?.addEventListener('click',()=>showShowroomSlide(currentSlide-1));
      nextSlideBtn?.addEventListener('click',()=>showShowroomSlide(currentSlide+1));
      showroomIndicators.forEach((indicator,i)=>indicator.addEventListener('click',()=>showShowroomSlide(i)));
      const showroom=document.querySelector('.showroom-visual');
      const showroomSlidesWrap=showroom?.querySelector('.showroom-slides');
      const pauseReasons=new Set();

      function syncShowroomPause(){
        if(pauseReasons.size)pauseShowroom();
        else resumeShowroom();
      }

      showroom?.addEventListener('mouseenter',()=>{pauseReasons.add('pointer');syncShowroomPause();});
      showroom?.addEventListener('mouseleave',()=>{
        pauseReasons.delete('pointer');
        showroom.style.setProperty('--showroom-tilt-x','0deg');
        showroom.style.setProperty('--showroom-tilt-y','0deg');
        showroom.style.setProperty('--showroom-pointer-x','50%');
        showroom.style.setProperty('--showroom-pointer-y','50%');
        syncShowroomPause();
      });
      showroom?.addEventListener('focusin',()=>{pauseReasons.add('focus');syncShowroomPause();});
      showroom?.addEventListener('focusout',event=>{
        if(!showroom.contains(event.relatedTarget)){pauseReasons.delete('focus');syncShowroomPause();}
      });
      showroom?.addEventListener('pointermove',event=>{
        if(event.pointerType==='touch')return;
        const rect=showroom.getBoundingClientRect();
        const x=Math.max(0,Math.min(1,(event.clientX-rect.left)/rect.width));
        const y=Math.max(0,Math.min(1,(event.clientY-rect.top)/rect.height));
        showroom.style.setProperty('--showroom-pointer-x',`${x*100}%`);
        showroom.style.setProperty('--showroom-pointer-y',`${y*100}%`);
        showroom.style.setProperty('--showroom-tilt-x',`${((x-.5)*7).toFixed(2)}deg`);
        showroom.style.setProperty('--showroom-tilt-y',`${((.5-y)*5).toFixed(2)}deg`);
      },{passive:true});

      let swipeStart=null;
      let suppressShowroomClickUntil=0;
      showroomSlidesWrap?.addEventListener('pointerdown',event=>{
        if(event.button!==0||event.target.closest('button'))return;
        swipeStart={id:event.pointerId,x:event.clientX,y:event.clientY};
        showroomSlidesWrap.setPointerCapture?.(event.pointerId);
      });
      showroomSlidesWrap?.addEventListener('pointerup',event=>{
        if(!swipeStart||event.pointerId!==swipeStart.id)return;
        const dx=event.clientX-swipeStart.x;
        const dy=event.clientY-swipeStart.y;
        swipeStart=null;
        if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.2){
          suppressShowroomClickUntil=Date.now()+450;
          showShowroomSlide(currentSlide+(dx<0?1:-1));
        }
      });
      showroomSlidesWrap?.addEventListener('pointercancel',()=>{swipeStart=null;});
      showroomSlidesWrap?.addEventListener('click',event=>{
        if(Date.now()>suppressShowroomClickUntil)return;
        if(event.target.closest('a')){event.preventDefault();event.stopPropagation();suppressShowroomClickUntil=0;}
      },true);
      showroom?.addEventListener('keydown',event=>{
        if(event.target.closest('button,input,textarea,select'))return;
        if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
          event.preventDefault();
          showShowroomSlide(currentSlide+(event.key==='ArrowRight'?1:-1));
        }
      });
      document.addEventListener('visibilitychange',()=>{
        if(document.hidden)pauseReasons.add('hidden');
        else pauseReasons.delete('hidden');
        syncShowroomPause();
      });
      showShowroomSlide(0);
    }

  