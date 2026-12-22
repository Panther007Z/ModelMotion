/* ModelMotion Viewer Field Guide — a guided, hands-on tour of the real controls. */
(() => {
  const host = document.querySelector('.viewtop-actions');
  if (!host || document.getElementById('mmTourTrigger')) return;

  const style = document.createElement('style');
  style.textContent = `
    #mmTourTrigger{border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.055);color:inherit;border-radius:8px;padding:8px 11px;font:700 11px system-ui,sans-serif;letter-spacing:.02em;cursor:pointer;transition:background .2s,border-color .2s,transform .2s}
    #mmTourTrigger:hover{border-color:var(--red,#e10600);background:rgba(225,6,0,.12);transform:translateY(-1px)}
    .mm-tour-layer{position:fixed;inset:0;z-index:10020;pointer-events:none}
    .mm-tour-layer[hidden]{display:none}
    .mm-tour-card{position:absolute;right:22px;bottom:22px;width:min(410px,calc(100vw - 28px));padding:21px 22px 18px;border:1px solid rgba(255,255,255,.15);border-radius:15px;background:linear-gradient(145deg,#171b24,#101319 75%);color:#f4f6fa;box-shadow:0 24px 80px rgba(0,0,0,.58);pointer-events:auto}
    .mm-tour-top{display:flex;align-items:center;justify-content:space-between;gap:12px}
    .mm-tour-kicker{color:var(--red,#e10600);font:800 9px/1.4 system-ui,sans-serif;letter-spacing:.17em}
    .mm-tour-counter{color:#8e98a8;font:700 10px system-ui,sans-serif;font-variant-numeric:tabular-nums}
    .mm-tour-card h2{margin:12px 0 7px;font-size:21px;line-height:1.15;letter-spacing:-.045em}
    .mm-tour-card p{margin:0;color:#aeb7c5;font-size:12px;line-height:1.65}
    .mm-tour-task{margin-top:13px;padding:11px 12px;border-left:2px solid var(--red,#e10600);border-radius:0 7px 7px 0;background:rgba(255,255,255,.045)}
    .mm-tour-task strong{display:block;margin-bottom:4px;color:#f0f2f6;font-size:9px;letter-spacing:.1em;text-transform:uppercase}
    .mm-tour-task span{display:block;color:#c3cad4;font-size:11px;line-height:1.55}
    .mm-tour-progress{display:flex;gap:5px;margin:17px 0 15px}
    .mm-tour-progress i{height:3px;flex:1;border-radius:4px;background:#343a45;transition:background .2s}
    .mm-tour-progress i.active{background:var(--red,#e10600)}
    .mm-tour-footer{display:flex;align-items:center;justify-content:space-between;gap:10px}
    .mm-tour-footer button{min-height:34px;border:1px solid rgba(255,255,255,.14);border-radius:7px;padding:7px 11px;background:rgba(255,255,255,.045);color:#e9edf4;font:700 10px system-ui,sans-serif;cursor:pointer}
    .mm-tour-footer button:hover{border-color:rgba(255,255,255,.35);background:rgba(255,255,255,.09)}
    .mm-tour-footer .mm-tour-next{border-color:var(--red,#e10600);background:var(--red,#e10600);color:#fff}
    .mm-tour-footer .mm-tour-next:hover{filter:brightness(1.12)}
    .mm-tour-footer button:focus-visible,#mmTourTrigger:focus-visible{outline:2px solid #fff;outline-offset:3px}
    .mm-tour-target{position:relative!important;outline:2px solid var(--red,#e10600)!important;outline-offset:4px!important;box-shadow:0 0 0 7px rgba(225,6,0,.15)!important;border-radius:7px!important;z-index:10019!important}
    @media(max-width:640px){.mm-tour-card{right:10px;bottom:10px;width:calc(100vw - 20px);padding:17px}.mm-tour-card h2{font-size:19px}}
    @media(prefers-reduced-motion:no-preference){.mm-tour-card{animation:mmTourArrive .22s ease-out}@keyframes mmTourArrive{from{opacity:0;transform:translateY(9px)}to{opacity:1;transform:none}}}
    @media(prefers-reduced-motion:reduce){.mm-tour-progress i,#mmTourTrigger{transition:none}}
  `;
  document.head.appendChild(style);

  const trigger = document.createElement('button');
  trigger.id = 'mmTourTrigger';
  trigger.type = 'button';
  trigger.textContent = 'Field Guide';
  trigger.setAttribute('aria-haspopup','dialog');
  trigger.setAttribute('aria-label','Open the interactive viewer field guide');
  host.insertBefore(trigger,host.firstChild);

  const steps = [
    {target:'#viewport',title:'Welcome to the inspection bay',body:'The main viewport is where the loaded model is displayed. Drag to orbit, scroll to zoom and use the camera presets when you want a known viewpoint.',task:'Try it',instruction:'Move around the car and zoom in on an area you want to inspect.'},
    {target:'#assembly',title:'Navigate the assembly',body:'The Assembly selector filters the hierarchy. It helps narrow a complex model to a specific group before you choose a component.',task:'Try it',instruction:'Open the Assembly selector and choose a group. Choose “All assemblies” to reset.'},
    {target:'#part',title:'Select an individual component',body:'The Component selector lists parts available in the current assembly. Selecting a part updates the inspection context in the viewer.',task:'Try it',instruction:'Choose a component from the list. You can return to the full assembly at any time.'},
    {target:'[data-display="xray"]',title:'Change how the model is shown',body:'Exterior is the normal surface view. X-Ray makes the outer body easier to see through; Frame switches to the framework display where supported by the model.',task:'Try it',instruction:'Switch to X-Ray, then Frame, and return to Exterior when finished.'},
    {target:'#isolate',title:'Focus on one component',body:'Isolate hides the surrounding components so the selected part can be examined on its own. Show All restores the complete visible assembly; Return restores the selected part to its original place.',task:'Try it',instruction:'Select a part first, then use Isolate. Use Show All or Return to restore the view.'},
    {target:'#clipX',title:'Cut into the geometry',body:'Cross-Section Slicing clips the model along the X, Y or Z axis. It is useful for revealing internal relationships that are hidden by the outer surfaces.',task:'Try it',instruction:'Move one axis slider a little, inspect the cut, then return it to Off.'},
    {target:'#measureBtn',title:'Measure between two points',body:'Point-to-Point activates measurement mode. Select two points on the model to create a distance measurement; switch the tool off when you are done.',task:'Try it',instruction:'Activate Point-to-Point and select two clear surface locations in the viewport.'},
    {target:'#saveLayout',title:'Save an inspection to your account',body:'Save View stores the current camera and inspection state in your signed-in ModelMotion account. Load View lets you reopen a saved inspection later.',task:'Try it',instruction:'Save a view after arranging the model. Your saved inspections are also available from Account.'}
  ];

  const layer=document.createElement('div');
  layer.className='mm-tour-layer';
  layer.hidden=true;
  layer.innerHTML=`<section class="mm-tour-card" role="dialog" aria-modal="false" aria-labelledby="mmTourTitle" aria-describedby="mmTourBody">
    <div class="mm-tour-top"><span class="mm-tour-kicker">MODELMOTION · FIELD GUIDE</span><span class="mm-tour-counter" id="mmTourCounter"></span></div>
    <h2 id="mmTourTitle"></h2><p id="mmTourBody"></p>
    <div class="mm-tour-task"><strong id="mmTourTask"></strong><span id="mmTourInstruction"></span></div>
    <div class="mm-tour-progress" aria-hidden="true"></div>
    <div class="mm-tour-footer"><button type="button" data-tour-exit>Exit guide</button><div><button type="button" data-tour-prev>Back</button> <button type="button" class="mm-tour-next" data-tour-next>Next</button></div></div>
  </section>`;
  document.body.appendChild(layer);

  const card=layer.querySelector('.mm-tour-card');
  const title=layer.querySelector('#mmTourTitle');
  const body=layer.querySelector('#mmTourBody');
  const counter=layer.querySelector('#mmTourCounter');
  const task=layer.querySelector('#mmTourTask');
  const instruction=layer.querySelector('#mmTourInstruction');
  const progress=layer.querySelector('.mm-tour-progress');
  const previous=layer.querySelector('[data-tour-prev]');
  const next=layer.querySelector('[data-tour-next]');
  let index=0,highlighted=null,lastFocus=null;

  progress.innerHTML=steps.map(()=>'<i></i>').join('');
  const clearHighlight=()=>{highlighted?.classList.remove('mm-tour-target');highlighted=null;};
  const render=()=>{
    clearHighlight();
    const step=steps[index];
    title.textContent=step.title;
    body.textContent=step.body;
    task.textContent=step.task;
    instruction.textContent=step.instruction;
    counter.textContent=String(index+1).padStart(2,'0')+' / '+String(steps.length).padStart(2,'0');
    [...progress.children].forEach((el,i)=>el.classList.toggle('active',i<=index));
    previous.disabled=index===0;
    next.textContent=index===steps.length-1?'Finish guide':'Next step';
    highlighted=document.querySelector(step.target);
    if(highlighted){
      highlighted.classList.add('mm-tour-target');
      highlighted.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'nearest',inline:'nearest'});
    }
  };
  const close=()=>{
    layer.hidden=true;
    clearHighlight();
    lastFocus?.focus?.();
  };
  const open=()=>{
    lastFocus=document.activeElement;
    index=0;
    layer.hidden=false;
    render();
    layer.querySelector('[data-tour-exit]').focus();
  };
  trigger.addEventListener('click',open);
  layer.querySelector('[data-tour-exit]').addEventListener('click',close);
  previous.addEventListener('click',()=>{if(index>0){index--;render();}});
  next.addEventListener('click',()=>{if(index===steps.length-1)close();else{index++;render();}});
  document.addEventListener('keydown',event=>{
    if(layer.hidden)return;
    if(event.key==='Escape'){event.preventDefault();close();}
    else if(event.key==='ArrowRight'&&!/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName)){event.preventDefault();next.click();}
    else if(event.key==='ArrowLeft'&&!/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName)){event.preventDefault();previous.click();}
    else if(event.key==='Tab'&&card.contains(document.activeElement)){
      const focusables=[...card.querySelectorAll('button:not(:disabled)')];
      const first=focusables[0],last=focusables[focusables.length-1];
      if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
      else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
    }
  });
})();