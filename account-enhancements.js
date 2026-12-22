/* Live preview of viewer preferences before the user saves them. */
(() => {
  const units=document.getElementById('prefUnits');
  const camera=document.getElementById('prefCamera');
  const save=document.getElementById('savePrefsBtn');
  if(!units||!camera||!save||document.getElementById('mmPreferencePreview'))return;
  const style=document.createElement('style');
  style.textContent=`
    .mm-preference-preview{display:flex;align-items:center;justify-content:space-between;gap:14px;margin:14px 0 4px;padding:14px 16px;border:1px solid rgba(255,255,255,.1);border-radius:11px;background:rgba(255,255,255,.025)}
    .mm-preference-preview small{display:block;margin-bottom:5px;color:var(--text-muted,#8b95a5);font-size:10px;font-weight:700;letter-spacing:.12em}
    .mm-preference-preview strong{display:block;color:var(--text-main,#f4f5f7);font-size:13px}
    .mm-preference-preview span{color:var(--accent);font-size:11px;font-weight:700;text-align:right}
    @media(max-width:560px){.mm-preference-preview{align-items:flex-start;flex-direction:column}.mm-preference-preview span{text-align:left}}
  `;
  document.head.appendChild(style);
  const preview=document.createElement('div');
  preview.className='mm-preference-preview';
  preview.id='mmPreferencePreview';
  preview.innerHTML='<div><small>VIEWER PREFERENCE PREVIEW</small><strong></strong></div><span></span>';
  const card=save.closest('.card');
  const grid=card?.querySelector('.grid-2');
  if(grid)grid.insertAdjacentElement('afterend',preview);
  const update=()=>{
    const unitLabel=units.options[units.selectedIndex]?.textContent||units.value;
    const cameraLabel=camera.options[camera.selectedIndex]?.textContent||camera.value;
    preview.querySelector('strong').textContent=unitLabel+' · '+cameraLabel;
    preview.querySelector('span').textContent='Preview updates as you change the controls';
  };
  units.addEventListener('change',update);
  camera.addEventListener('change',update);
  update();
})();