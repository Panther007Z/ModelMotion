/* Extracted from viewer.html; original inline script preserved verbatim. */

/* -------------------------------------------------------
   MODEL CATALOGUE AND HEADER SEARCH
------------------------------------------------------- */

function modelPageUrl(modelId) {
  return `${encodeURIComponent(modelId)}.html`;
}

const modelCatalog = [
{
name:'McLaren MP4/4',
category:'Motorsport',
subtitle:'Formula 1 · 1988',
file:'mclaren-mp4-4',
image:'mp4-4-car.png'
}
];

const searchInput=document.getElementById('headerSearchInput');
const searchPopup=document.getElementById('headerSearchPopup');
const searchClear=document.getElementById('searchClearBtn');

function closeSearch(){
if(!searchPopup||!searchInput)return;
searchPopup.style.display='none';
searchInput.setAttribute('aria-expanded','false');
}
function getSearchMatches(query){
const q=query.trim().toLowerCase();
if(!q)return [];
return modelCatalog.filter(model=>model.name.toLowerCase().includes(q)||model.category.toLowerCase().includes(q)||(model.subtitle||'').toLowerCase().includes(q));
}
function updateSearchClear(){
if(searchClear&&searchInput)searchClear.classList.toggle('visible',searchInput.value.length>0);
}
function showSearchResults(query){
if(!searchInput||!searchPopup)return [];
const q=query.trim();
if(!q){closeSearch();searchPopup.replaceChildren();return [];}
const filtered=getSearchMatches(q);
let html='';
if(filtered.length){
html=`<div class="search-popup-heading"><span>Matching models</span><span class="search-popup-count">${filtered.length} result${filtered.length===1?'':'s'}</span></div>
${filtered.map(model=>`<button type="button" class="search-result-item" data-model="${model.file}" role="option" aria-label="Open ${model.name}">
<span class="search-result-thumb"><img src="${model.image}" alt=""></span>
<span class="search-result-copy"><span class="search-result-name">${model.name}</span><span class="search-result-category">${model.category} · ${model.subtitle||''}</span></span>
<span class="search-result-arrow" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg></span>
</button>`).join('')}`;
}else{
html='<div class="search-popup-heading"><span>Search results</span><span class="search-popup-count">0 results</span></div><div class="search-no-results"><strong>No matching models</strong><span>Try searching for another model or category.</span></div>';
}
html+='<div class="search-popup-footer"><span class="search-popup-footer-icon"><svg viewBox="0 0 24 24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg></span><span>More models coming soon</span></div>';
searchPopup.innerHTML=html;
searchPopup.querySelectorAll('.search-result-item').forEach(item=>{
item.addEventListener('click',()=>{
const modelId=item.dataset.model;
if(!modelCatalog.some(model=>model.file===modelId))return;
window.location.href=modelPageUrl(modelId);
});
});
searchPopup.style.display='block';
searchInput.setAttribute('aria-expanded','true');
return filtered;
}
if(searchInput&&searchPopup){
searchInput.addEventListener('input',event=>{updateSearchClear();showSearchResults(event.target.value);});
searchInput.addEventListener('focus',()=>{if(searchInput.value.trim())showSearchResults(searchInput.value);});
searchInput.addEventListener('keydown',event=>{
if(event.key==='Enter'){const matches=getSearchMatches(searchInput.value);if(matches.length){event.preventDefault();window.location.href=modelPageUrl(matches[0].file);}}
if(event.key==='Escape'){closeSearch();searchInput.blur();}
});
searchClear?.addEventListener('click',()=>{searchInput.value='';updateSearchClear();closeSearch();searchPopup.replaceChildren();searchInput.focus();});
document.addEventListener('click',event=>{if(!searchInput.contains(event.target)&&!searchPopup.contains(event.target)&&!searchClear?.contains(event.target))closeSearch();});
updateSearchClear();
}
/* -------------------------------------------------------
   THEME SYNCHRONISATION
------------------------------------------------------- */

function applyThemeMode(mode){
if(mode==='light'||mode==='dark'){
document.documentElement.dataset.theme=mode;
}
}

window.addEventListener('storage',event=>{
if(event.key==='mm_global_theme'){
document.documentElement.style.setProperty('--red',event.newValue||'#e10600');
}

if(event.key==='mm_theme'||event.key==='mm_color_mode'){
applyThemeMode(event.newValue);
}
});
