/* Local print-preparation checklist for the existing MP4/4 templates. */
(() => {
  const grid = document.querySelector('.resource-grid');
  if (!grid || document.getElementById('mmPrintPrep')) return;
  const style = document.createElement('style');
  style.textContent = `
    .mm-print-prep{margin:22px 0;padding:20px 22px;border:1px solid rgba(255,255,255,.12);border-radius:14px;background:linear-gradient(135deg,rgba(255,255,255,.045),rgba(255,255,255,.015))}
    .mm-print-prep-head{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;margin-bottom:14px}
    .mm-print-prep h2{margin:0 0 5px;font-size:16px}.mm-print-prep p{margin:0;color:var(--muted,#aab2c0);font-size:12px;line-height:1.55}
    .mm-print-progress{white-space:nowrap;color:var(--accent);font:700 11px system-ui}
    .mm-print-track{height:4px;margin:13px 0 15px;border-radius:4px;background:rgba(255,255,255,.09);overflow:hidden}
    .mm-print-track span{display:block;width:0;height:100%;background:var(--accent);transition:width .2s ease}
    .mm-print-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 18px}
    .mm-print-list label{display:flex;align-items:flex-start;gap:9px;color:#d9dee7;font-size:12px;line-height:1.5;cursor:pointer}
    .mm-print-list input{accent-color:var(--accent);margin:2px 0 0}
    .mm-print-reset{border:0;background:transparent;color:var(--muted,#aab2c0);font:600 11px system-ui;cursor:pointer;padding:5px}
    @media(max-width:620px){.mm-print-list{grid-template-columns:1fr}.mm-print-prep{padding:16px}}
  `;
  document.head.appendChild(style);
  const items = [
    ['paper','Select A4 paper for the rib and floor template set.'],
    ['scale','Set print scaling to Actual size / 100% — do not use “Fit to page”.'],
    ['calibration','Measure the printed calibration bar before cutting.'],
    ['test','Print and check a test page before committing to the full set.']
  ];
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem('mm_print_prep_v1') || '{}') || {}; } catch (_) {}
  const panel = document.createElement('section');
  panel.className = 'mm-print-prep';
  panel.id = 'mmPrintPrep';
  panel.setAttribute('aria-labelledby','mmPrintPrepTitle');
  panel.innerHTML = `<div class="mm-print-prep-head"><div><h2 id="mmPrintPrepTitle">Print preparation</h2><p>A quick pre-flight check for the downloadable A4 cutting templates. This checklist does not validate printer output.</p></div><div><span class="mm-print-progress" aria-live="polite"></span><button class="mm-print-reset" type="button">Reset</button></div></div><div class="mm-print-track" aria-hidden="true"><span></span></div><div class="mm-print-list"></div>`;
  panel.querySelector('.mm-print-list').innerHTML = items.map(([id,label]) => `<label><input type="checkbox" data-print-check="${id}" ${saved[id]?'checked':''}><span>${label}</span></label>`).join('');
  const update = () => {
    const checks = [...panel.querySelectorAll('[data-print-check]')];
    const done = checks.filter(input=>input.checked).length;
    panel.querySelector('.mm-print-progress').textContent = done + ' / ' + checks.length + ' checked';
    panel.querySelector('.mm-print-track span').style.width = (done/checks.length*100) + '%';
    const state = Object.fromEntries(checks.map(input=>[input.dataset.printCheck,input.checked]));
    try { localStorage.setItem('mm_print_prep_v1',JSON.stringify(state)); } catch (_) {}
  };
  panel.addEventListener('change',event=>{if(event.target.matches('[data-print-check]'))update();});
  panel.querySelector('.mm-print-reset').addEventListener('click',()=>{
    panel.querySelectorAll('[data-print-check]').forEach(input=>input.checked=false);
    update();
  });
  grid.insertAdjacentElement('afterend',panel);
  update();
})();