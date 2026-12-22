/* Extracted from mclaren-mp4-4.html; original inline script preserved verbatim. */

/*
  VEHICLE PROFILE DATA
  To create another vehicle page, add its data object below and set
  data-vehicle on the html element to that vehicle's ID.
*/
const vehicles={
  'mclaren-mp4-4':{
    id:'mclaren-mp4-4',
    number:'001',
    name:'McLaren MP4/4',
    nameLead:'McLaren',
    nameAccent:'MP4/4',
    year:'1988',
    category:'Motorsport',
    subtitle:'Formula 1 · 1988',
    image:'mp4-4-car.png',
    intro:'One of Formula 1’s most successful cars, the MP4/4 combined a remarkably low chassis with Honda turbo power to dominate the 1988 World Championship.',
    tags:['MOTORSPORT','FORMULA 1','1988'],
    facts:[
      {section:'02',sectionName:'THE MACHINE',target:'machine',label:'Engine displacement',value:'1,494 cc',note:'Honda RA168E · 1.5-litre V6'},
      {section:'02',sectionName:'THE MACHINE',target:'machine',label:'Maximum output',value:'685 hp',note:'Published Honda figure'},
      {section:'03',sectionName:'THE DRIVERS',target:'drivers',label:'Combined podium rate',value:'78.1%',note:'25 podiums from 32 starts · Senna + Prost'},
      {section:'04',sectionName:'THE SEASON',target:'season',label:'Grand Prix wins',value:'15 / 16',note:'McLaren’s 1988 campaign'}
    ],
    storyTitle:'A season that changed the scale of success.',
    story:[
      'In 1988, Formula 1 entered the final season of its original turbo era. McLaren arrived with a new partnership: a chassis shaped by the team’s engineering group and Honda’s RA168E V6. The result was a car that made the most of the regulations without relying on one isolated advantage.',
      'Ayrton Senna and Alain Prost shared the cockpit. Together they won 15 of the 16 races, while Senna took his first Drivers’ title and McLaren secured the Constructors’ Championship. The record is remarkable; the engineering behind it is what makes the MP4/4 worth studying.'
    ],
    highlights:[
      ['01','A low centreline','The compact chassis and low-slung layout helped create a coherent aerodynamic package.'],
      ['02','Turbocharged power','Honda’s RA168E brought a 1.5-litre, 80-degree V6 twin-turbo layout to the final turbo-era campaign.'],
      ['03','One complete system','The chassis, engine and transmission worked together as a single competitive package.']
    ],
      drivers:[
      ['Ayrton Senna','1988 World Champion'],
      ['Alain Prost','Seven race victories']
    ],
    specs:[
      ['Chassis','Carbon-fibre monocoque'],
      ['Engine','Honda RA168E'],
      ['Configuration','80° V6 twin-turbo'],
      ['Displacement','1,494 cc'],
      ['Maximum output','685 hp'],
      ['Transmission','McLaren 6-speed'],
      ['Wheelbase','2,875 mm'],
      ['Weight','540 kg'],
      ['Front suspension','Double wishbone · pull-rod'],
      ['Rear suspension','Double wishbone · push-rod']
    ],
    seasonTitle:'Sixteen rounds. A season of its own.',
    seasonSubtitle:'McLaren · Formula 1 World Championship · 1988',
    seasonBadge:'WORLD CHAMPIONS',
    seasonStats:[
      ['15','RACE WINS'],
      ['15','POLE POSITIONS'],
      ['199','CONSTRUCTORS’ POINTS']
    ],
    sources:[
      ['McLaren Racing · MP4/4 Heritage','https://www.mclaren.com/racing/heritage/formula-1/cars/1988-formula-1-mclaren-mp4-4/'],
      ['Honda Global · 1988 MP4/4 technical record','https://global.honda/en/F1/machine/1988_McLarenHondaMP44/'],
      ['Honda Global · RA168E engine','https://global.honda/en/POWEREDbyHONDA/1988_ra168e/'],
      ['Formula 1 · 1988 Drivers’ Standings','https://www.formula1.com/en/results/1988/drivers'],
      ['F1 Historian · Full 1988 season standings','https://www.f1historian.com/seasons/1988/'],
      ['Ayrton Senna · 1988 season record','https://ayrton-senna.com/seasons/1988/'],
      ['Alain Prost · Season-by-season statistics','https://enaracing.com/drivers/alain-prost/']
    ]
  }
};

function escapeHTML(value){
  return String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
}
function setText(id,value){
  const element=document.getElementById(id);
  if(element)element.textContent=value??'';
}
function renderVehicle(vehicle){
  document.title='ModelMotion · '+vehicle.name;
  setText('breadcrumbName',vehicle.name.toUpperCase());
  setText('profileNumber','MODEL '+vehicle.number);
  setText('profileCategory',vehicle.category.toUpperCase()+' · '+vehicle.subtitle.toUpperCase());
  setText('profileYear',vehicle.year+' SEASON');
  setText('vehicleKicker','VEHICLE PROFILE · '+vehicle.category.toUpperCase());
  document.getElementById('vehicleName').innerHTML=escapeHTML(vehicle.nameLead)+' <span>'+escapeHTML(vehicle.nameAccent)+'</span>';
  setText('vehicleSubtitle',vehicle.subtitle);
  setText('vehicleIntro',vehicle.intro);
  document.getElementById('vehicleTags').innerHTML=vehicle.tags.map(tag=>'<span class="tag">'+escapeHTML(tag)+'</span>').join('');
  const image=document.getElementById('vehicleImage');
  image.src=vehicle.image;
  image.alt=vehicle.name+' vehicle preview';
  setText('stageModelNumber',vehicle.number);
  setText('stageVehicleName',vehicle.name);
  setText('asideModelNumber','MODEL '+vehicle.number);
  document.getElementById('quickFacts').innerHTML=vehicle.facts.map(fact=>
    '<button type="button" class="fact" data-fact-target="'+escapeHTML(fact.target)+'" aria-label="Open section '+escapeHTML(fact.sectionName)+': '+escapeHTML(fact.label)+'"><span class="fact-index">'+escapeHTML(fact.section)+' <i>/ '+escapeHTML(fact.sectionName)+'</i></span><span class="fact-label">'+escapeHTML(fact.label)+'</span><span class="fact-value">'+escapeHTML(fact.value)+'</span><span class="fact-note">'+escapeHTML(fact.note)+'</span><span class="fact-arrow" aria-hidden="true">↗</span></button>'
  ).join('');
  setText('storyTitle',vehicle.storyTitle);
  document.getElementById('vehicleStory').innerHTML=vehicle.story.map(paragraph=>'<p>'+escapeHTML(paragraph)+'</p>').join('');
  document.getElementById('vehicleHighlights').innerHTML=vehicle.highlights.map(item=>
    '<div class="highlight"><span class="highlight-number">'+escapeHTML(item[0])+'</span><div><strong>'+escapeHTML(item[1])+'</strong><span>'+escapeHTML(item[2])+'</span></div></div>'
  ).join('');
  const driverChips=document.getElementById('vehicleDrivers');
  if(driverChips)driverChips.innerHTML=vehicle.drivers.map(item=>'<div class="driver-chip"><strong>'+escapeHTML(item[0])+'</strong><span>'+escapeHTML(item[1])+'</span></div>').join('');
  const specRows=document.getElementById('vehicleSpecs');
  if(specRows)specRows.innerHTML=vehicle.specs.map(item=>'<div class="spec-row"><span>'+escapeHTML(item[0])+'</span><strong>'+escapeHTML(item[1])+'</strong></div>').join('');
  setText('seasonTitle',vehicle.seasonTitle);
  setText('seasonSubtitle',vehicle.seasonSubtitle);
  setText('seasonBadge',vehicle.seasonBadge);
  document.getElementById('seasonStats').innerHTML=vehicle.seasonStats.map(item=>
    '<div class="season-stat"><strong>'+escapeHTML(item[0])+'</strong><span>'+escapeHTML(item[1])+'</span></div>'
  ).join('');
  document.getElementById('vehicleSources').innerHTML=vehicle.sources.map(item=>
    '<a class="source-link" href="'+escapeHTML(item[1])+'" target="_blank" rel="noopener noreferrer">'+escapeHTML(item[0])+' <span>↗</span></a>'
  ).join('');
  const viewerUrl='viewer.html?model='+encodeURIComponent(vehicle.id)+'&autostart=1';
  document.getElementById('openViewer').href=viewerUrl;
  document.getElementById('bottomViewerLink').href=viewerUrl;
  const navViewerLink=document.getElementById('navViewerLink');if(navViewerLink)navViewerLink.href=viewerUrl;
  const specViewerLink=document.getElementById('specViewerLink');
  if(specViewerLink)specViewerLink.href=viewerUrl;
}
const vehicleId=document.documentElement.dataset.vehicle||'mclaren-mp4-4';
const vehicle=vehicles[vehicleId];
if(vehicle){
  renderVehicle(vehicle);
}else{
  document.getElementById('modelPage').innerHTML=
    '<div class="not-found"><div class="eyebrow">MODEL NOT FOUND</div><h1>Vehicle unavailable</h1><p>This vehicle is not currently part of the ModelMotion collection.</p><a class="btn-primary" href="library.html">Return to Library</a></div>';
}

/* MP4/4 dashboard data and interactive charts */
const machineRows=[
 {system:'Power unit',spec:'Engine',value:'Honda RA168E'},{system:'Power unit',spec:'Configuration',value:'80° V6 · twin turbo'},{system:'Power unit',spec:'Displacement',value:'1,494 cc'},{system:'Power unit',spec:'Maximum output',value:'685 hp'},{system:'Power unit',spec:'Maximum engine speed',value:'12,300 rpm'},{system:'Power unit',spec:'Maximum torque',value:'Not published'},{system:'Power unit',spec:'Engine weight',value:'146 kg'},{system:'Power unit',spec:'Fuel injection',value:'PGM-FI · 2 injectors'},
 {system:'Chassis',spec:'Chassis structure',value:'Carbon-fibre monocoque'},{system:'Chassis',spec:'Wheelbase',value:'2,875 mm'},{system:'Chassis',spec:'Front / rear track',value:'1,824 / 1,670 mm'},{system:'Chassis',spec:'Vehicle weight',value:'540 kg'},{system:'Chassis',spec:'Transmission',value:'McLaren 6-speed'},{system:'Chassis',spec:'Front suspension',value:'Double wishbone · pull-rod'},{system:'Chassis',spec:'Rear suspension',value:'Double wishbone · push-rod'},{system:'Chassis',spec:'Dampers',value:'Showa'},
 {system:'Regulations',spec:'Maximum turbo boost',value:'2.5 bar · regulation limit'},{system:'Regulations',spec:'Maximum fuel capacity',value:'150 L · regulation limit'}
];
const machineChart=document.getElementById('machineChart');
function fillMachineSummary(target,system){if(!target)return;target.innerHTML=machineRows.filter(row=>row.system===system&&row.spec!=='Maximum torque').map(row=>'<div><small>'+escapeHTML(row.spec)+'</small><strong>'+escapeHTML(row.value)+'</strong></div>').join('');}
fillMachineSummary(document.getElementById('machinePowerSpecs'),'Power unit');
fillMachineSummary(document.getElementById('machineChassisSpecs'),'Chassis');
function drawMachineChart(){if(!machineChart)return;const filter=document.querySelector('[data-machine-filter].active')?.dataset.machineFilter||'All';const rows=machineRows.filter(row=>filter==='All'||row.system===filter);machineChart.innerHTML=rows.map((row,index)=>'<div class="mm-compact-spec"><span>'+String(index+1).padStart(2,'0')+'</span><b>'+escapeHTML(row.spec)+'</b><strong>'+escapeHTML(row.value)+'</strong></div>').join('');const count=document.getElementById('machineTableCount');if(count)count.textContent=rows.length+' SPECIFICATIONS';const copy=document.getElementById('machineContextCopy'),foot=document.getElementById('machineContextFoot'),title=document.querySelector('.mm-machine-context h3');const context={All:['A complete set of figures covering the RA168E power unit, the MP4/4 chassis and the limits that shaped the 1988 season.','Reading the <em>specification.</em>','18 RECORDS · 3 CATEGORIES'], 'Power unit':['The RA168E was Honda’s 1.5-litre, 80-degree V6 twin-turbo engine. Published output figures depend on operating specification; regulatory limits are kept separate.','Inside the <em>power unit.</em>','8 POWER UNIT RECORDS'],Chassis:['The chassis group covers the carbon-fibre monocoque, dimensions, suspension and transmission — the systems that made up the complete MP4/4.','The <em>vehicle package.</em>','8 CHASSIS RECORDS'],Regulations:['These are season rules, not measured performance figures. The 2.5-bar boost and 150-litre fuel capacity are identified as regulatory limits.','The <em>1988 rulebook.</em>','2 REGULATORY RECORDS']}[filter];if(copy&&context)copy.textContent=context[0];if(title&&context)title.innerHTML=context[1];if(foot&&context)foot.textContent=context[2];}
document.querySelectorAll('[data-machine-filter]').forEach(button=>button.addEventListener('click',()=>{document.querySelectorAll('[data-machine-filter]').forEach(item=>{const active=item===button;item.classList.toggle('active',active);item.setAttribute('aria-pressed',String(active));});drawMachineChart();}));
drawMachineChart();

function openMachineArchive(filter){
 const archive=document.getElementById('machineSpecArchive');
 if(!archive)return;
 archive.open=true;
 document.querySelectorAll('[data-machine-filter]').forEach(button=>{
  const active=button.dataset.machineFilter===filter;
  button.classList.toggle('active',active);
  button.setAttribute('aria-pressed',String(active));
 });
 drawMachineChart();
 archive.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'nearest'});
}
document.querySelectorAll('[data-machine-open]').forEach(button=>button.addEventListener('click',()=>openMachineArchive(button.dataset.machineOpen||'All')));
document.querySelectorAll('[data-fact-target]').forEach(button=>button.addEventListener('click',()=>{
 const target=document.getElementById(button.dataset.factTarget);
 target?.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});
}));
document.querySelectorAll('[data-season-focus]').forEach(button=>button.addEventListener('click',()=>{
 const module=document.getElementById('seasonChartModule');
 if(!module)return;
 if(button.dataset.seasonFocus==='constructors'){
  document.querySelector('[data-season-mode="constructors"]')?.click();
 }else if(button.dataset.seasonFocus==='drivers'){
  document.querySelector('[data-season-mode="drivers"]')?.click();
 }
 module.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'center'});
}));



const rounds=['BRA','SMR','MON','MEX','CAN','DET','FRA','GBR','GER','HUN','BEL','ITA','POR','ESP','JPN','AUS'];
const roundNames=['Brazilian GP','San Marino GP','Monaco GP','Mexican GP','Canadian GP','Detroit GP','French GP','British GP','German GP','Hungarian GP','Belgian GP','Italian GP','Portuguese GP','Spanish GP','Japanese GP','Australian GP'];
const driverSeries=[
 {name:'Ayrton Senna',color:'#e10600',values:[0,9,9,15,24,33,39,48,57,66,75,75,76,79,88,94],results:['DSQ','P1','Ret','P2','P1','P1','P2','P1','P1','P1','P1','P10','P6','P4','P1','P2']},
 {name:'Alain Prost',color:'#d8e0eb',values:[9,15,24,33,39,45,54,54,60,66,72,72,81,90,96,105],results:['P1','P2','P1','P1','P2','P2','P1','Ret','P2','P2','P2','Ret','P1','P1','P2','P1']},
 {name:'Gerhard Berger',color:'#f5a623',values:[6,8,14,18,18,18,21,21,25,28,28,37,37,38,41,41],results:['P2','P5','P2','P3','Ret','Ret','P4','P9','P3','P4','Ret','P1','Ret','P6','P4','Ret']},
 {name:'Thierry Boutsen',color:'#45b7a5',values:[0,3,3,3,7,11,11,11,12,16,16,17,21,21,25,27],results:['P7','P4','P8','P8','P3','P3','Ret','Ret','P6','P3','DSQ','P6','P3','P9','P3','P5']},
 {name:'Michele Alboreto',color:'#a78bfa',values:[2,2,6,9,9,9,13,13,16,16,16,22,24,24,24,24],results:['P5','P18','P3','P4','Ret','Ret','P3','P17','P4','Ret','Ret','P2','P5','Ret','P11','Ret']},
 {name:'Nelson Piquet',color:'#60a5fa',values:[4,8,8,8,11,11,13,15,15,15,18,18,18,18,18,22],results:['P3','P3','Ret','Ret','P4','Ret','P5','P5','Ret','P8','P4','Ret','Ret','P8','Ret','P3']},
 {name:'Ivan Capelli',color:'#f472b6',values:[0,0,0,0,2,2,2,2,4,4,8,10,16,16,16,17],results:['Ret','Ret','P10','P16','P5','DNS','P9','Ret','P5','Ret','P3','P5','P2','Ret','Ret','P6']},
 {name:'Derek Warwick',color:'#a3b18a',values:[3,3,6,8,8,8,8,9,9,9,11,14,17,17,17,17],results:['P4','P9','P4','P5','P7','Ret','Ret','P6','P7','Ret','P5','P4','P4','Ret','Ret','Ret']},
 {name:'Nigel Mansell',color:'#fb923c',values:[0,0,0,0,0,0,0,6,6,6,6,6,6,12,12,12],results:['Ret','Ret','Ret','Ret','Ret','Ret','Ret','P2','Ret','Ret','Ret','—','Ret','P2','Ret','Ret']},
 {name:'Alessandro Nannini',color:'#c084fc',values:[0,1,1,1,1,1,2,6,6,6,6,6,6,10,12,12],results:['Ret','P6','Ret','P7','Ret','Ret','P6','P3','P18','Ret','DSQ','P9','Ret','P3','P5','Ret']}
];
const constructorSeries=[
 {name:'McLaren',color:'#e10600',values:[9,24,33,48,63,78,93,102,117,132,147,147,157,169,184,199]},
 {name:'Ferrari',color:'#d8e0eb',values:[8,10,20,27,27,27,34,34,41,44,44,59,61,62,65,65]},
 {name:'Benetton',color:'#45b7a5',values:[0,4,4,4,8,12,13,17,18,22,22,23,27,31,37,39]},
 {name:'Lotus',color:'#f5a623',values:[5,9,9,9,12,12,14,16,16,16,19,19,19,19,19,23]},
 {name:'Arrows',color:'#a78bfa',values:[3,3,6,9,9,9,9,10,10,10,13,20,23,23,23,23]},
 {name:'March',color:'#60a5fa',values:[0,0,0,0,2,2,2,5,7,9,13,15,21,21,21,22]},
 {name:'Williams',color:'#f472b6',values:[0,0,1,1,1,1,1,7,7,8,8,8,8,16,17,20]},
 {name:'Tyrrell',color:'#a3b18a',values:[0,0,0,2,3,5,5,5,5,5,5,5,5,5,5,5]},
 {name:'Rial',color:'#fb923c',values:[0,0,0,0,0,3,3,3,3,3,3,3,3,3,3,3]},
 {name:'Minardi',color:'#c084fc',values:[0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,1]}
];
const sennaProstSeries=driverSeries.slice(0,2);
function lineChartMarkup(series,options={}){
 const width=1000,height=410,left=68,right=26,top=28,bottom=66,plotW=width-left-right,plotH=height-top-bottom;
 const rawMax=Math.max(...series.flatMap(s=>s.values));
 const step=options.step||20;
 const max=options.max||Math.ceil(rawMax/step)*step;
 const x=i=>left+(plotW*i/15),y=v=>top+plotH-(v/max)*plotH;
 const ticks=options.ticks||Array.from({length:Math.floor(max/step)+1},(_,i)=>i*step);
 const grid=ticks.map(t=>'<g class="mm-svg-grid"><line x1="'+left+'" y1="'+y(t)+'" x2="'+(width-right)+'" y2="'+y(t)+'"/><text x="'+(left-13)+'" y="'+(y(t)+4)+'" text-anchor="end">'+Math.round(t)+'</text></g>').join('');
 const vertical=[0,3,7,11,15].map(i=>'<line x1="'+x(i)+'" y1="'+top+'" x2="'+x(i)+'" y2="'+(height-bottom)+'"/>').join('');
 const labels=rounds.map((r,i)=>'<text class="mm-svg-xlabel" x="'+x(i)+'" y="'+(height-29)+'" text-anchor="middle">'+r+'</text>').join('');
 const paths=series.map((s,si)=>{
  const pts=s.values.map((v,i)=>({x:x(i),y:y(v)}));
  const d=pts.map((p,i)=>(i?'L':'M')+p.x.toFixed(1)+' '+p.y.toFixed(1)).join(' ');
  const lengths=[0];let total=0;
  for(let i=1;i<pts.length;i++){total+=Math.hypot(pts[i].x-pts[i-1].x,pts[i].y-pts[i-1].y);lengths.push(total);}
  const dots=s.values.map((v,i)=>'<circle class="mm-series-point" style="--point-delay:'+((lengths[i]/(total||1))*4.8).toFixed(4)+'s" cx="'+pts[i].x.toFixed(1)+'" cy="'+pts[i].y.toFixed(1)+'" r="4.3" data-round="'+i+'" data-value="'+v+'" tabindex="0" role="button" aria-label="'+escapeHTML(s.name)+' at '+roundNames[i]+': '+(s.results?s.results[i]+' · ':'')+v+' championship points"><title>'+escapeHTML(s.name)+' · '+roundNames[i]+' · '+(s.results?s.results[i]+' · ':'')+v+' points</title></circle>').join('');
  return '<g class="mm-series" data-series="'+si+'" style="--series-color:'+s.color+'"><path class="mm-series-line" pathLength="1" d="'+d+'"/>'+dots+'</g>';
 }).join('');
 return '<svg class="mm-line-svg" viewBox="0 0 '+width+' '+height+'" role="img" aria-label="'+escapeHTML(options.label||'Championship points progression')+'"><g class="mm-svg-vgrid">'+vertical+'</g>'+grid+'<line class="mm-svg-axis" x1="'+left+'" y1="'+top+'" x2="'+left+'" y2="'+(height-bottom)+'"/><line class="mm-svg-axis" x1="'+left+'" y1="'+(height-bottom)+'" x2="'+(width-right)+'" y2="'+(height-bottom)+'"/><text class="mm-svg-axis-title" transform="translate(18 '+(top+plotH/2)+') rotate(-90)" text-anchor="middle">POINTS</text><text class="mm-svg-axis-title" x="'+(left+plotW/2)+'" y="'+(height-5)+'" text-anchor="middle">GRAND PRIX</text>'+labels+paths+'</svg>';
}
function attachChartTooltips(container,series){
 if(!container)return;
 let tip=container.querySelector('.mm-chart-tooltip');
 if(!tip){tip=document.createElement('div');tip.className='mm-chart-tooltip';tip.setAttribute('role','status');tip.setAttribute('aria-live','polite');container.appendChild(tip);}
 const show=point=>{
  const group=point.closest('.mm-series'),item=series[Number(group?.dataset.series)],round=Number(point.dataset.round);
  if(!item)return;
  const result=item.results?.[round];
  tip.innerHTML='<strong>'+escapeHTML(item.name)+'</strong><span>ROUND '+String(round+1).padStart(2,'0')+' · '+roundNames[round]+'</span><b>'+(result?escapeHTML(result)+' · ':'')+Number(point.dataset.value)+' championship points</b>';
  const cr=container.getBoundingClientRect(),pr=point.getBoundingClientRect();
  const pointX=pr.left-cr.left+pr.width/2;
  tip.style.left=Math.max(8,Math.min(cr.width-198,pointX-92))+'px';
  tip.style.top=Math.max(8,pr.top-cr.top-88)+'px';
  tip.classList.add('visible');
  container.querySelectorAll('.mm-series').forEach(line=>line.classList.toggle('is-active',line===group));
  container.querySelector('svg')?.classList.add('has-active-series');
 };
 const hide=()=>{
  tip.classList.remove('visible');
  container.querySelector('svg')?.classList.remove('has-active-series');
  container.querySelectorAll('.mm-series.is-active').forEach(line=>line.classList.remove('is-active'));
 };
 container.querySelectorAll('.mm-series-point').forEach(point=>{
  point.addEventListener('pointerenter',()=>show(point));
  point.addEventListener('pointermove',()=>show(point));
  point.addEventListener('pointerleave',hide);
  point.addEventListener('focus',()=>show(point));
  point.addEventListener('blur',hide);
  point.addEventListener('keydown',event=>{if(event.key==='Escape'){point.blur();hide();}});
 });
}
function activateLineAnimation(container){
 if(!container)return;
 container._lineObserver?.disconnect();
 if(container._lineRevealFrame)cancelAnimationFrame(container._lineRevealFrame);
 container._lineRevealFrame=0;
 const svg=container.querySelector('svg');if(!svg)return;
 const paths=()=>svg.querySelectorAll('.mm-series-line');
 const reset=()=>{
  if(container._lineRevealFrame)cancelAnimationFrame(container._lineRevealFrame);
  container._lineRevealFrame=0;
  container.dataset.revealed='false';
  svg.classList.add('is-resetting');
  svg.classList.remove('is-visible','has-active-series');
  paths().forEach(path=>{path.style.strokeDashoffset='1';});
  container.querySelector('.mm-chart-tooltip')?.classList.remove('visible');
  container.querySelectorAll('.mm-series.is-active').forEach(line=>line.classList.remove('is-active'));
  void svg.getBoundingClientRect().width;
  svg.classList.remove('is-resetting');
 };
 const reveal=()=>{
  if(container.dataset.revealed==='true')return;
  if(container._lineRevealFrame)cancelAnimationFrame(container._lineRevealFrame);
  container._lineRevealFrame=requestAnimationFrame(()=>{
   svg.classList.remove('is-resetting');
   void svg.getBoundingClientRect().width;
   container._lineRevealFrame=requestAnimationFrame(()=>{
    container._lineRevealFrame=0;
    container.dataset.revealed='true';
    svg.classList.add('is-visible');
    paths().forEach(path=>{path.style.strokeDashoffset='0';});
   });
  });
 };
 reset();
 if(!('IntersectionObserver'in window)){reveal();return;}
 // Use a central viewport band: leaving it resets the graph even when the
 // surrounding section is still partly visible. Scrolling back replays it.
 const observer=new IntersectionObserver(entries=>{
  entries.forEach(entry=>{
   if(entry.target!==container)return;
   if(entry.isIntersecting)reveal();
   else reset();
  });
 },{root:null,rootMargin:'-18% 0px -62% 0px',threshold:0});
 container._lineObserver=observer;
 observer.observe(container);
}
function drawDriverProgression(){const el=document.getElementById('driverProgressionChart');if(!el)return;el.innerHTML=lineChartMarkup(sennaProstSeries,{max:120,step:20,ticks:[0,20,40,60,80,100,120],label:'Cumulative championship points for Senna and Prost after each 1988 Grand Prix'});attachChartTooltips(el,sennaProstSeries);activateLineAnimation(el);}
drawDriverProgression();

let seasonMode='drivers';
const seasonChart=document.getElementById('seasonChart'),seasonLegend=document.getElementById('seasonLegend');
function drawSeasonChart(){
 if(!seasonChart)return;
 const drivers=seasonMode==='drivers',series=drivers?driverSeries:constructorSeries,max=drivers?120:200;
 const title=document.getElementById('seasonTableTitle');if(title)title.innerHTML=drivers?'Drivers’ <em>championship</em>':'Constructors’ <em>championship</em>';
 const desc=document.getElementById('seasonTableDescription');if(desc)desc.textContent=drivers?'Cumulative race points scored after each Grand Prix · leading ten drivers.':'Cumulative constructors’ points scored after each Grand Prix · leading ten teams.';
 const count=document.getElementById('seasonTableCount');if(count)count.textContent=drivers?'TOP 10 DRIVERS':'TOP 10 CONSTRUCTORS';
 document.querySelectorAll('[data-season-mode]').forEach(button=>{const active=button.dataset.seasonMode===seasonMode;button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));});
 seasonChart.innerHTML=lineChartMarkup(series,{max,ticks:drivers?[0,20,40,60,80,100,120]:[0,40,80,120,160,200],label:drivers?'Top ten 1988 Formula One drivers points progression':'Top ten 1988 Formula One constructors points progression'});
 if(seasonLegend)seasonLegend.innerHTML=series.map((s,i)=>'<button type="button" class="mm-legend-toggle'+(i<2&&drivers?' emphasized':'')+'" data-legend-index="'+i+'" aria-pressed="true"><i style="--legend-color:'+s.color+'"></i>'+escapeHTML(s.name)+'</button>').join('');
 attachChartTooltips(seasonChart,series);
 activateLineAnimation(seasonChart);
 seasonLegend?.querySelectorAll('[data-legend-index]').forEach(button=>button.addEventListener('click',()=>{const index=Number(button.dataset.legendIndex),visible=button.getAttribute('aria-pressed')==='true',nextVisible=!visible;button.setAttribute('aria-pressed',String(nextVisible));button.classList.toggle('muted',!nextVisible);const line=seasonChart.querySelector('[data-series="'+index+'"]');if(line)line.classList.toggle('muted',!nextVisible);}));
}
document.querySelectorAll('[data-season-mode]').forEach(button=>button.addEventListener('click',()=>{seasonMode=button.dataset.seasonMode;drawSeasonChart();}));
drawSeasonChart();

/* Header search — the same detail-page route convention used across ModelMotion. *//* Header search — the same detail-page route convention used across ModelMotion. */
const modelCatalog=Object.values(vehicles).map(item=>({
  name:item.name,category:item.category,subtitle:item.subtitle,file:item.id,image:item.image
}));
function modelPageUrl(modelId){return encodeURIComponent(modelId)+'.html';}
const searchInput=document.getElementById('headerSearchInput');
const searchPopup=document.getElementById('headerSearchPopup');
const searchClear=document.getElementById('searchClearBtn');
function closeSearch(){
  if(!searchInput||!searchPopup)return;
  searchPopup.style.display='none';
  searchInput.setAttribute('aria-expanded','false');
}
function renderSearch(){
  if(!searchInput||!searchPopup)return;
  const query=searchInput.value.trim().toLowerCase();
  if(!query){closeSearch();searchPopup.replaceChildren();return;}
  const matches=modelCatalog.filter(item=>
    item.name.toLowerCase().includes(query)||
    item.category.toLowerCase().includes(query)||
    item.subtitle.toLowerCase().includes(query)
  );
  searchPopup.innerHTML=matches.length
    ?'<div class="search-popup-heading"><span>Matching models</span><span class="search-popup-count">'+matches.length+' result'+(matches.length===1?'':'s')+'</span></div>'+
      matches.map(item=>'<button type="button" class="search-result-item" data-model="'+escapeHTML(item.file)+'"><span class="search-result-thumb"><img src="'+escapeHTML(item.image)+'" alt=""></span><span class="search-result-copy"><span class="search-result-name">'+escapeHTML(item.name)+'</span><span class="search-result-category">'+escapeHTML(item.category+' · '+item.subtitle)+'</span></span><span class="search-result-arrow" aria-hidden="true">→</span></button>').join('')
    :'<div class="search-no-results"><strong>No matching models</strong><span>Try another vehicle or search term.</span></div>';
  searchPopup.style.display='block';
  searchInput.setAttribute('aria-expanded','true');
  searchPopup.querySelectorAll('[data-model]').forEach(button=>{
    button.addEventListener('click',()=>window.location.href=modelPageUrl(button.dataset.model));
  });
}
if(searchInput){
  searchInput.addEventListener('input',()=>{
    if(searchClear)searchClear.classList.toggle('visible',searchInput.value.length>0);
    renderSearch();
  });
  searchInput.addEventListener('keydown',event=>{
    if(event.key==='Escape'){closeSearch();searchInput.blur();}
  });
  document.getElementById('headerSearchForm')?.addEventListener('submit',event=>{
    const query=searchInput.value.trim().toLowerCase();
    const match=modelCatalog.find(item=>item.name.toLowerCase().includes(query)||item.category.toLowerCase().includes(query)||item.subtitle.toLowerCase().includes(query));
    if(match){event.preventDefault();window.location.href=modelPageUrl(match.file);}
  });
}
searchClear?.addEventListener('click',()=>{
  searchInput.value='';searchClear.classList.remove('visible');closeSearch();searchInput.focus();
});
document.addEventListener('click',event=>{
  if(!event.target.closest('.nav-actions'))closeSearch();
});
window.addEventListener('storage',event=>{
  if(event.key==='mm_global_theme'&&event.newValue){
    document.documentElement.style.setProperty('--accent',event.newValue);
  }
});
