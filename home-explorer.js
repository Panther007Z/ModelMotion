/* Interactive filters for the real capabilities already listed on the homepage. */
(() => {
  const grid = document.querySelector('.capability-grid');
  if (!grid || grid.dataset.explorerReady) return;
  const cards = [...grid.querySelectorAll('.capability-card')];
  if (!cards.length) return;
  grid.dataset.explorerReady = 'true';
  const categories = [
    {id:'all',label:'All capabilities'},
    {id:'inspect',label:'Inspect'},
    {id:'analyse',label:'Analyse'},
    {id:'measure',label:'Measure'},
    {id:'customise',label:'Customise'}
  ];
  const style = document.createElement('style');
  style.textContent = `
    .mm-capability-tools{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;margin:0 0 18px}
    .mm-capability-filters{display:flex;gap:7px;flex-wrap:wrap}
    .mm-capability-filters button{border:1px solid rgba(255,255,255,.12);border-radius:999px;padding:8px 12px;background:rgba(255,255,255,.035);color:#aeb6c4;font:600 11px system-ui;cursor:pointer;transition:background .2s,border-color .2s,color .2s}
    .mm-capability-filters button[aria-pressed=true]{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 15%,transparent);color:#fff}
    .mm-capability-count{color:var(--text-muted,#8e98a8);font:600 10px system-ui;letter-spacing:.08em}
    .capability-card[hidden]{display:none!important}
  `;
  document.head.appendChild(style);
  const tools = document.createElement('div');
  tools.className = 'mm-capability-tools';
  tools.innerHTML = '<div class="mm-capability-filters" role="group" aria-label="Filter platform capabilities"></div><span class="mm-capability-count" aria-live="polite"></span>';
  const filters = tools.querySelector('.mm-capability-filters');
  const count = tools.querySelector('.mm-capability-count');
  categories.forEach(category=>{
    const button=document.createElement('button');
    button.type='button';
    button.textContent=category.label;
    button.dataset.capabilityFilter=category.id;
    button.setAttribute('aria-pressed',String(category.id==='all'));
    filters.appendChild(button);
  });
  grid.parentElement.insertBefore(tools,grid);
  const categoryFor = card => (card.querySelector('.capability-number')?.textContent||'').split('/').pop().trim().toLowerCase();
  const apply = id => {
    let visible=0;
    cards.forEach(card=>{
      const show=id==='all'||categoryFor(card)===id;
      card.hidden=!show;
      if(show)visible++;
    });
    filters.querySelectorAll('button').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.capabilityFilter===id)));
    count.textContent=String(visible).padStart(2,'0')+' / '+String(cards.length).padStart(2,'0')+' SHOWN';
  };
  filters.addEventListener('click',event=>{
    const button=event.target.closest('[data-capability-filter]');
    if(button)apply(button.dataset.capabilityFilter);
  });
  apply('all');
})();