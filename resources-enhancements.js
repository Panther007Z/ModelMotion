/* ModelMotion resource finder.
   Filters only the real resource cards already present in resources.html. */
(() => {
  const grid = document.querySelector('.resource-grid');
  if (!grid) return;
  const cards = [...grid.querySelectorAll('.resource-card')];
  if (!cards.length) return;

  const style = document.createElement('style');
  style.textContent = `
    .resource-finder{display:grid;grid-template-columns:minmax(220px,1fr) auto;gap:14px;align-items:center;margin:0 0 20px;padding:14px;border:1px solid var(--line,rgba(255,255,255,.08));border-radius:13px;background:rgba(255,255,255,.025)}
    .resource-finder-search{width:100%;min-width:0;padding:12px 14px;border:1px solid var(--line,rgba(255,255,255,.1));border-radius:9px;background:#0d0f14;color:var(--text,#f4f5f7);font:500 13px/1.4 var(--font,'Plus Jakarta Sans',sans-serif)}
    .resource-finder-search:focus{outline:2px solid var(--accent);outline-offset:2px}
    .resource-filter-list{display:flex;flex-wrap:wrap;gap:7px;justify-content:flex-end}
    .resource-filter{padding:9px 11px;border:1px solid var(--line,rgba(255,255,255,.1));border-radius:8px;background:transparent;color:var(--muted,#9299a7);font:600 11px/1.2 var(--font,'Plus Jakarta Sans',sans-serif);cursor:pointer;transition:background .2s,border-color .2s,color .2s}
    .resource-filter:hover{border-color:var(--accent);color:var(--text,#fff)}
    .resource-filter[aria-pressed=true]{border-color:color-mix(in srgb,var(--accent) 55%,transparent);background:color-mix(in srgb,var(--accent) 12%,transparent);color:var(--text,#fff)}
    .resource-finder-meta{grid-column:1/-1;display:flex;justify-content:space-between;gap:12px;color:var(--muted,#9299a7);font-size:11px}
    .resource-card[hidden]{display:none!important}
    @media(max-width:720px){.resource-finder{grid-template-columns:1fr}.resource-filter-list{justify-content:flex-start}.resource-finder-meta{grid-column:auto}}
    @media(prefers-reduced-motion:reduce){.resource-filter{transition:none}}
  `;
  document.head.append(style);

  const categories = [...new Set(cards.map(card => {
    const type = card.querySelector('.resource-type')?.textContent.trim() || '';
    return type.split('/')[0].trim();
  }).filter(Boolean))];
  const wrapper = document.createElement('section');
  wrapper.className = 'resource-finder';
  wrapper.setAttribute('aria-label','Find construction resources');
  const search = document.createElement('input');
  search.className = 'resource-finder-search';
  search.type = 'search';
  search.placeholder = 'Search files, formats or descriptions…';
  search.setAttribute('aria-label','Search construction resources');
  const filters = document.createElement('div');
  filters.className = 'resource-filter-list';
  filters.setAttribute('aria-label','Filter by resource category');
  const meta = document.createElement('div');
  meta.className = 'resource-finder-meta';
  const count = document.createElement('span');
  count.setAttribute('aria-live','polite');
  const hint = document.createElement('span');
  hint.textContent = 'Filters reflect the files currently listed below.';
  meta.append(count,hint);
  const buttons = [];
  function addFilter(label,value){
    const button=document.createElement('button');
    button.type='button';button.className='resource-filter';button.textContent=label;
    button.setAttribute('aria-pressed',String(value==='all'));
    button.dataset.filter=value;
    button.addEventListener('click',()=>{buttons.forEach(item=>item.setAttribute('aria-pressed',String(item===button)));apply();});
    filters.append(button);buttons.push(button);
  }
  addFilter('All files','all');
  categories.forEach(category=>addFilter(category,category));
  wrapper.append(search,filters,meta);
  grid.parentElement.insertBefore(wrapper,grid);
  function apply(){
    const query=search.value.trim().toLowerCase();
    const active=buttons.find(button=>button.getAttribute('aria-pressed')==='true')?.dataset.filter||'all';
    let visible=0;
    cards.forEach(card=>{
      const category=(card.querySelector('.resource-type')?.textContent||'').split('/')[0].trim();
      const text=card.textContent.toLowerCase();
      const show=(active==='all'||category===active)&&(!query||text.includes(query));
      card.hidden=!show;if(show)visible++;
    });
    count.textContent=visible+' of '+cards.length+' resources shown';
  }
  search.addEventListener('input',apply);
  apply();
})();
