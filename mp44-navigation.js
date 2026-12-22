/* Extracted from mclaren-mp4-4.html; original inline script preserved verbatim. */

document.addEventListener('DOMContentLoaded',()=>{
 const desktopLinks=[...document.querySelectorAll('.profile-side-link')];
 const mobileLinks=[...document.querySelectorAll('.profile-mobile-nav a')];
 const allLinks=[...desktopLinks,...mobileLinks];
 const sections=desktopLinks.map(link=>document.getElementById(link.dataset.target)).filter(Boolean);
 const nav=document.getElementById('profile-side-nav');
 const railProgress=document.getElementById('profile-side-progress');
 const activeBox=document.createElement('span');
 activeBox.className='profile-side-active-box';
 activeBox.setAttribute('aria-hidden','true');
 if(nav)nav.appendChild(activeBox);
 const percentLabel=document.getElementById('profile-scroll-percent');
 const mobileProgress=document.getElementById('profile-mobile-progress-fill');
 if(!sections.length)return;
 const reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
 let activeId='',scrollFrame=0,measureFrame=0;
 let sectionTops=[],profileStart=0,profileEnd=0;
 const clamp=value=>Math.max(0,Math.min(1,value));
 const setActive=id=>{
  if(!id||id===activeId)return;
  activeId=id;
  allLinks.forEach(link=>{
   const active=link.dataset.target===id;
   link.classList.toggle('active',active);
   if(active)link.setAttribute('aria-current','location');
   else link.removeAttribute('aria-current');
  });
  const mobileActive=mobileLinks.find(link=>link.dataset.target===id);
  if(mobileActive&&window.innerWidth<=720)mobileActive.scrollIntoView({behavior:reduceMotion.matches?'auto':'smooth',block:'nearest',inline:'center'});
 };
 const measure=()=>{
  const scrollY=window.scrollY;
  sectionTops=sections.map(section=>section.getBoundingClientRect().top+scrollY);
  profileStart=sectionTops[0]??0;
  const last=sections[sections.length-1];
  profileEnd=last.getBoundingClientRect().bottom+scrollY-window.innerHeight;
  if(profileEnd<profileStart)profileEnd=profileStart;
 };
 const update=()=>{
  scrollFrame=0;
  const range=profileEnd-profileStart;
  const pageProgress=range>0?clamp((window.scrollY-profileStart)/range):(window.scrollY>=profileStart?1:0);
  if(percentLabel)percentLabel.textContent=Math.round(pageProgress*100)+'%';
  if(mobileProgress)mobileProgress.style.width=(pageProgress*100).toFixed(3)+'%';
  const focal=window.scrollY+window.innerHeight*.32;
  let segment=0;
  while(segment<sectionTops.length-1&&sectionTops[segment+1]<=focal)segment++;
  const next=Math.min(segment+1,desktopLinks.length-1);
  const segmentStart=sectionTops[segment]??profileStart;
  const segmentEnd=sectionTops[next]??segmentStart;
  const between=next===segment?0:clamp((focal-segmentStart)/Math.max(1,segmentEnd-segmentStart));
  const currentIndex=(next!==segment&&between>=.5)?next:segment;
  if(nav&&activeBox&&desktopLinks.length&&window.innerWidth>720){
   const navRect=nav.getBoundingClientRect();
   const activeRect=desktopLinks[currentIndex].getBoundingClientRect();
   const boxTop=activeRect.top-navRect.top;
   activeBox.style.height=activeRect.height.toFixed(2)+'px';
   activeBox.style.transform='translate3d(0,'+boxTop.toFixed(2)+'px,0)';
   activeBox.classList.add('is-ready');
   if(railProgress){
    const lineProgress=clamp((boxTop+activeRect.height/2-8)/Math.max(1,nav.clientHeight-16));
    railProgress.style.setProperty('transform','scaleY('+lineProgress.toFixed(5)+')','important');
   }
  }
  setActive(sections[currentIndex]?.id);
 };
 const requestUpdate=()=>{if(!scrollFrame)scrollFrame=requestAnimationFrame(update);};
 const requestMeasure=()=>{
  if(measureFrame)return;
  measureFrame=requestAnimationFrame(()=>{measureFrame=0;measure();update();});
 };
 allLinks.forEach(link=>link.addEventListener('click',event=>{
  const target=document.getElementById(link.dataset.target);
  if(!target)return;
  event.preventDefault();
  history.replaceState(null,'','#'+link.dataset.target);
  target.scrollIntoView({behavior:reduceMotion.matches?'auto':'smooth',block:'start'});
 }));
 window.addEventListener('scroll',requestUpdate,{passive:true});
 window.addEventListener('resize',requestMeasure,{passive:true});
 window.addEventListener('load',requestMeasure,{once:true});
 if(document.fonts?.ready)document.fonts.ready.then(requestMeasure);
 if('ResizeObserver'in window){
  const observer=new ResizeObserver(requestMeasure);
  sections.forEach(section=>observer.observe(section));
  if(nav)observer.observe(nav);
 }
 requestMeasure();
});
