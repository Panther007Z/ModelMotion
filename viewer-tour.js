/* Guided inspection tour: explains existing Viewer controls without changing model state. */
(() => {
  const buttonHost = document.querySelector('.viewtop-actions');
  if (!buttonHost || document.getElementById('mmTourTrigger')) return;

  const style = document.createElement('style');
  style.textContent = `
    #mmTourTrigger{border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.055);color:inherit;border-radius:8px;padding:8px 11px;font:600 12px system-ui,sans-serif;cursor:pointer}
    #mmTourTrigger:hover{border-color:var(--red,#e10600);background:rgba(225,6,0,.12)}
    .mm-tour-backdrop{position:fixed;inset:0;z-index:10020;display:grid;place-items:center;padding:20px;background:rgba(3,5,9,.76);backdrop-filter:blur(8px)}
    .mm-tour-backdrop[hidden]{display:none}
    .mm-tour-card{width:min(440px,100%);padding:24px;border:1px solid rgba(255,255,255,.14);border-radius:16px;background:#11141b;color:#f4f6fa;box-shadow:0 28px 90px #0009}
    .mm-tour-kicker{color:var(--red,#e10600);font:700 10px/1.4 system-ui,sans-serif;letter-spacing:.16em}
    .mm-tour-card h2{margin:10px 0 8px;font-size:22px;letter-spacing:-.04em}
    .mm-tour-card p{margin:0;color:#aab2c0;font-size:13px;line-height:1.65}
    .mm-tour-progress{display:flex;gap:6px;margin:20px 0}
    .mm-tour-progress i{height:3px;flex:1;border-radius:4px;background:#343a45}
    .mm-tour-progress i.active{background:var(--red,#e10600)}
    .mm-tour-actions{display:flex;justify-content:space-between;gap:8px}
    .mm-tour-actions button{border:1px solid rgba(255,255,255,.15);border-radius:8px;padding:9px 13px;background:#1a1e27;color:#fff;font:600 12px system-ui;cursor:pointer}
    .mm-tour-actions button.primary{border-color:var(--red,#e10600);background:var(--red,#e10600)}
    .mm-tour-actions button:disabled{opacity:.35;cursor:not-allowed}
    .mm-tour-target{position:relative!important;z-index:10021!important;outline:2px solid var(--red,#e10600)!important;outline-offset:4px!important;box-shadow:0 0 0 7px rgba(225,6,0,.14)!important;border-radius:7px}
    @media(prefers-reduced-motion:no-preference){.mm-tour-card{animation:mmTourIn .2s ease-out}@keyframes mmTourIn{from{opacity:0;transform:translateY(8px) scale(.99)}to{opacity:1;transform:none}}}
  `;
  document.head.appendChild(style);

  const trigger = document.createElement('button');
  trigger.id = 'mmTourTrigger';
  trigger.type = 'button';
  trigger.textContent = 'Guided tour';
  trigger.setAttribute('aria-haspopup','dialog');
  buttonHost.insertBefore(trigger, buttonHost.firstChild);

  const steps = [
    {target:'#assembly',title:'Start with the assembly',body:'Choose an assembly to narrow the component list. Then select an individual component to inspect it in the viewport.'},
    {target:'[data-display="xray"]',title:'Look beneath the surface',body:'Switch to X-Ray to make the outer bodywork translucent, or use Frame to focus on the construction framework.'},
    {target:'#clipX',title:'Reveal a cross-section',body:'Move an axis slider to clip the model and expose its internal geometry. Return the slider to Off when you are finished.'},
    {target:'#measureBtn',title:'Measure between points',body:'Activate Point-to-Point, then select two locations on the model. The viewer reports the distance using the current measurement units.'},
    {target:'#saveLayout',title:'Keep an inspection',body:'Save View stores the current camera and inspection state to your signed-in account. You can reopen it from Account → Saved Inspection Views.'}
  ];

  const backdrop = document.createElement('div');
  backdrop.className = 'mm-tour-backdrop';
  backdrop.hidden = true;
  backdrop.innerHTML = `<section class="mm-tour-card" role="dialog" aria-modal="true" aria-labelledby="mmTourTitle" aria-describedby="mmTourBody">
    <div class="mm-tour-kicker" id="mmTourKicker">VIEWER FIELD GUIDE · 01 / 05</div>
    <h2 id="mmTourTitle"></h2><p id="mmTourBody"></p>
    <div class="mm-tour-progress" aria-hidden="true"></div>
    <div class="mm-tour-actions"><button type="button" data-tour-close>Exit tour</button><div><button type="button" data-tour-prev>Back</button> <button type="button" class="primary" data-tour-next>Next step</button></div></div>
  </section>`;
  document.body.appendChild(backdrop);

  const title = backdrop.querySelector('#mmTourTitle');
  const body = backdrop.querySelector('#mmTourBody');
  const kicker = backdrop.querySelector('#mmTourKicker');
  const progress = backdrop.querySelector('.mm-tour-progress');
  const prev = backdrop.querySelector('[data-tour-prev]');
  const next = backdrop.querySelector('[data-tour-next]');
  let index = 0;
  let previousFocus = null;
  let highlighted = null;

  progress.innerHTML = steps.map(() => '<i></i>').join('');
  const clearHighlight = () => {
    highlighted?.classList.remove('mm-tour-target');
    highlighted = null;
  };
  const render = () => {
    clearHighlight();
    const step = steps[index];
    title.textContent = step.title;
    body.textContent = step.body;
    kicker.textContent = 'VIEWER FIELD GUIDE · ' + String(index + 1).padStart(2,'0') + ' / ' + String(steps.length).padStart(2,'0');
    [...progress.children].forEach((item,i) => item.classList.toggle('active',i <= index));
    prev.disabled = index === 0;
    next.textContent = index === steps.length - 1 ? 'Finish' : 'Next step';
    highlighted = document.querySelector(step.target);
    if (highlighted) {
      highlighted.classList.add('mm-tour-target');
      highlighted.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'nearest'});
    }
  };
  const close = () => {
    backdrop.hidden = true;
    clearHighlight();
    previousFocus?.focus?.();
  };
  const open = () => {
    previousFocus = document.activeElement;
    index = 0;
    backdrop.hidden = false;
    render();
    backdrop.querySelector('[data-tour-close]').focus();
  };
  trigger.addEventListener('click',open);
  backdrop.querySelector('[data-tour-close]').addEventListener('click',close);
  prev.addEventListener('click',() => {if(index>0){index--;render();}});
  next.addEventListener('click',() => {if(index===steps.length-1)close();else{index++;render();}});
  backdrop.addEventListener('click',event => {if(event.target===backdrop)close();});
  document.addEventListener('keydown',event => {
    if(!backdrop.hidden && event.key==='Escape'){event.preventDefault();close();}
  });
})();