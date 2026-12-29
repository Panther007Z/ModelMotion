/* Extracted from viewer.html; original inline script preserved verbatim. */

import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {TransformControls} from 'three/addons/controls/TransformControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

import {
supabase,
updateAccountUI,
recordRecentlyViewed,
getSessionUser,
getInspectionBookmarks,
saveInspectionBookmark
} from './auth.js';

/* -------------------------------------------------------
   GENERAL HELPERS
------------------------------------------------------- */

const $=id=>document.getElementById(id);

function setStatus(message){
$('status').textContent=message;
}

function setLoading(value){
$('loading').style.display=value?'grid':'none';
}

function showError(error){
console.error(error);
setLoading(false);
$('error').textContent=`Could not load model: ${error?.message||error}.`;
setStatus('Awaiting model file.');
}

function escapeHtml(value){
return String(value).replace(/[&<>"']/g,char=>({
'&':'&amp;',
'<':'&lt;',
'>':'&gt;',
'"':'&quot;',
"'":'&#39;'
}[char]));
}

/* -------------------------------------------------------
   ACCOUNT BUTTON
------------------------------------------------------- */

async function refreshAccountButton(){
try{
await updateAccountUI();
}catch(error){
console.warn('Could not update account button:',error);
}
}

refreshAccountButton();

/* -------------------------------------------------------
   SUPABASE RECENTLY VIEWED
------------------------------------------------------- */

let currentAuthUser=null;
let currentLoadedCatalogModel=null;
let lastRecordedUserId=null;
let lastRecordedModelId=null;

async function recordCurrentModelForUser(force=false){
if(!currentAuthUser?.id||!currentLoadedCatalogModel)return;

const userId=currentAuthUser.id;
const modelId=currentLoadedCatalogModel.file;

if(!force&&
lastRecordedUserId===userId&&
lastRecordedModelId===modelId){
return;
}

try{
const result=await recordRecentlyViewed(modelId);

if(result?.success){
lastRecordedUserId=userId;
lastRecordedModelId=modelId;
console.info('Recently viewed model saved:',modelId);
}else if(result?.error){
console.warn('Recently viewed model could not be saved:',result.error);
}
}catch(error){
console.error('Recently viewed tracking failed:',error);
}
}

function setCurrentLoadedModel(model){
currentLoadedCatalogModel=model||null;
lastRecordedUserId=null;
lastRecordedModelId=null;
if(currentLoadedCatalogModel)recordCurrentModelForUser(true);
refreshFavoriteButton();
}

/* Supabase auth metadata keeps favourites synced with the account. */
let favoriteModelIds=[];
async function loadFavoriteModelIds(){
try{
const result=await supabase.auth.getUser();
if(result.error)throw result.error;
const ids=result.data.user?.user_metadata?.favorite_models;
favoriteModelIds=Array.isArray(ids)?ids.filter(id=>modelCatalog.some(model=>model.file===id)):[];
}catch(error){console.warn('Could not load favourites:',error);favoriteModelIds=[];}
refreshFavoriteButton();
}
function refreshFavoriteButton(){
const button=$('favoriteModelBtn');if(!button)return;
const id=currentLoadedCatalogModel?.file;
const active=!!id&&favoriteModelIds.includes(id);
button.disabled=!id;button.classList.toggle('favorite-active',active);
button.setAttribute('aria-pressed',String(active));
button.textContent=active?'★':'☆';
button.setAttribute('aria-label',active?'Remove model from favourites':'Save model to favourites');
button.title=id?(active?'Remove from favourites':'Save this model to favourites'):'Load a catalogue model to favourite it';
}
async function toggleCurrentModelFavourite(){
const button=$('favoriteModelBtn'),id=currentLoadedCatalogModel?.file;
if(!id||!button)return;
button.disabled=true;
try{
const result=await supabase.auth.getUser();if(result.error)throw result.error;
if(!result.data.user){window.location.href='account.html';return;}
const next=favoriteModelIds.includes(id)?favoriteModelIds.filter(item=>item!==id):[...favoriteModelIds,id];
const updated=await supabase.auth.updateUser({data:{favorite_models:next}});
if(updated.error)throw updated.error;
favoriteModelIds=Array.isArray(updated.data.user?.user_metadata?.favorite_models)?updated.data.user.user_metadata.favorite_models:next;
refreshFavoriteButton();
}catch(error){console.error('Could not update favourites:',error);button.textContent='Save failed';setTimeout(refreshFavoriteButton,1400);}
finally{button.disabled=false;}
}
$('favoriteModelBtn').addEventListener('click',toggleCurrentModelFavourite);
loadFavoriteModelIds();

/* -------------------------------------------------------
   THREE.JS SCENE
------------------------------------------------------- */

const canvas=$('canvas');
const viewport=$('viewport');

const renderer=new THREE.WebGLRenderer({
canvas,
antialias:true,
alpha:true,
powerPreference:'high-performance'
});

renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.setSize(viewport.clientWidth,viewport.clientHeight,false);
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.02;
renderer.localClippingEnabled=true;

const scene=new THREE.Scene();
scene.background=null;
renderer.setClearColor(0x000000,0);

const camera=new THREE.PerspectiveCamera(
42,
viewport.clientWidth/viewport.clientHeight,
.001,
100
);

camera.position.set(1.7,1.05,2.4);
let lastCameraIsNarrow=viewport.clientWidth/Math.max(1,viewport.clientHeight)<.9;

const controls=new OrbitControls(camera,renderer.domElement);
controls.enableDamping=true;
controls.dampingFactor=.045;
controls.rotateSpeed=.62;
controls.zoomSpeed=.82;
controls.panSpeed=.72;
controls.screenSpacePanning=true;
controls.minDistance=.12;
controls.maxDistance=20;
controls.target.set(0,.35,0);

const pmrem=new THREE.PMREMGenerator(renderer);
scene.environment=pmrem.fromScene(new RoomEnvironment(),.04).texture;
scene.environmentIntensity=.7;

scene.add(new THREE.HemisphereLight(0xe5e2dc,0x242322,.62));

const key=new THREE.DirectionalLight(0xffffff,1.7);
key.position.set(3,5,4);
scene.add(key);

const fill=new THREE.DirectionalLight(0xd8d4ce,.28);
fill.position.set(-4,2,-3);
scene.add(fill);

const rim=new THREE.DirectionalLight(0xffffff,.82);
rim.position.set(0,3,-5);
scene.add(rim);

/* Cinematic studio floor: replace the generic engineering grid and axes
   with a restrained reflective floor and concentric inspection rings. */
const studioStage=new THREE.Group();
studioStage.name='ModelMotion Studio Stage';
scene.add(studioStage);
function updateStudioStage(root){
  while(studioStage.children.length){
    const child=studioStage.children[studioStage.children.length-1];
    studioStage.remove(child);
    child.geometry?.dispose?.();
    if(Array.isArray(child.material))child.material.forEach(material=>material.dispose?.());
    else child.material?.dispose?.();
  }
  if(!root)return;
  const bounds=new THREE.Box3().setFromObject(root);
  if(bounds.isEmpty())return;
  const size=bounds.getSize(new THREE.Vector3());
  const scale=Math.max(size.x,size.y,size.z,.01);
  const radius=Math.max(Math.hypot(size.x,size.z)*.62,scale*.72);
  const floorY=bounds.min.y-.012*scale;

  const outerRing=new THREE.Mesh(
    new THREE.TorusGeometry(radius*1.13,scale*.0022,8,160),
    new THREE.MeshBasicMaterial({color:0x8e2222,transparent:true,opacity:.34})
  );
  outerRing.name='Red perimeter light';
  outerRing.rotation.x=Math.PI/2;
  outerRing.position.y=floorY+.002*scale;
  studioStage.add(outerRing);

  const innerRing=new THREE.Mesh(
    new THREE.TorusGeometry(radius*.91,scale*.0011,6,144),
    new THREE.MeshBasicMaterial({color:0x87909e,transparent:true,opacity:.22})
  );
  innerRing.name='Inner floor guide';
  innerRing.rotation.x=Math.PI/2;
  innerRing.position.y=floorY+.0025*scale;
  studioStage.add(innerRing);

  /* No red point-light spill: the perimeter guide stays a thin graphic accent. */
}

const transform=new TransformControls(camera,renderer.domElement);
scene.add(transform.getHelper());
transform.setMode('translate');
transform.setSpace('local');
transform.setSize(.75);

const clipPlanes=[
new THREE.Plane(new THREE.Vector3(-1,0,0),10),
new THREE.Plane(new THREE.Vector3(0,-1,0),10),
new THREE.Plane(new THREE.Vector3(0,0,-1),10)
];

let gltfRoot=null;
let metadata=null;
let parts=[];
let partObjects=new Map();
let initial=new Map();
let initialModelDimensions=null;
let measurementUnit='mm';

let selectedId=-1;
let focusTransition=null;
const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const pulseMaterials=new Set();
controls.addEventListener('start',()=>{focusTransition=null;clearActiveCameraPreset();});
let partLocked=true;
let partSnapEnabled=true;
let display='exterior';
let isolated=false;
let assemblyFilter='';
let bodyOpacity=.30;
const clearGlass=true; // Windscreen is permanently clear; no user toggle.
const opacityControl=document.getElementById('opacityControl');
const isInnerLiningPart=part=>/^Bodywork \/ inner lining$/i.test(part?.name||'');
const isTagHeuerPart=part=>/tag\s*heuer/i.test(part?.name||'');

const raycaster=new THREE.Raycaster();
const pointer=new THREE.Vector2();

const initialWorld=new Map();
const initialCenters=new Map();

let measureMode=false;
let measurePoints=[];
let measureMarkers=[];
let measureLine=null;
let measuredMm=null;

/* -------------------------------------------------------
   KEYBINDINGS
------------------------------------------------------- */

const DEFAULT_KEYBINDS={
isolate:'h',
fit:'f',
toggle_lock:'l',
reassemble:'r',
measure:'m',
mode_exterior:'1',
mode_xray:'2',
mode_framework:'3',
show_all:'a',
return:'u',
view_front:'v',
view_side:'s',
view_top:'t',
view_iso:'i',
save_layout:'b',
load_layout:'n',
toggle_snap:'p',
toggle_fullscreen:'g'
};

let userKeybinds={...DEFAULT_KEYBINDS};
let keybindLoadVersion=0;

function normalizeKeybinds(saved){
const normalized={...DEFAULT_KEYBINDS};

if(!saved||typeof saved!=='object')return normalized;

for(const action of Object.keys(DEFAULT_KEYBINDS)){
const value=saved[action];

if(typeof value==='string'&&value.trim().length===1){
normalized[action]=value.trim().toLowerCase();
}
}

return normalized;
}

function updateKeybindBadges(){
document.querySelectorAll('.kbd-badge').forEach(badge=>{
const action=badge.getAttribute('data-action');

if(userKeybinds[action]){
badge.textContent=userKeybinds[action].toUpperCase();
}
});
window.mmRenderShortcutGuide?.();
}

function setKeybindStatus(message,isError=false){
const element=$('keybindStatus');

if(!element)return;

element.textContent=message;
element.style.color=isError?'#ff7772':'var(--muted)';
}

async function loadKeybinds(user=currentAuthUser){
const requestVersion=++keybindLoadVersion;

if(!user?.id){
userKeybinds={...DEFAULT_KEYBINDS};
updateKeybindBadges();
setKeybindStatus('Signed out · using default keybindings.');
return userKeybinds;
}

setKeybindStatus('Loading keybindings from your account…');

try{
const {data,error}=await supabase
.from('user_keybinds')
.select('keybinds')
.eq('user_id',user.id)
.maybeSingle();

if(requestVersion!==keybindLoadVersion)return userKeybinds;
if(currentAuthUser?.id!==user.id)return userKeybinds;

if(error){
console.error('Could not load cloud keybindings:',error);
userKeybinds={...DEFAULT_KEYBINDS};
updateKeybindBadges();
setKeybindStatus('Could not load cloud keybindings. Check your connection and database permissions.',true);
return userKeybinds;
}

if(data?.keybinds){
userKeybinds=normalizeKeybinds(data.keybinds);
updateKeybindBadges();
setKeybindStatus('Keybindings loaded from your Supabase account.');
return userKeybinds;
}

userKeybinds={...DEFAULT_KEYBINDS};
updateKeybindBadges();
setKeybindStatus('No saved keybindings found · using defaults.');
return userKeybinds;

}catch(error){
if(requestVersion!==keybindLoadVersion)return userKeybinds;

console.error('Keybinding load failed:',error);
userKeybinds={...DEFAULT_KEYBINDS};
updateKeybindBadges();
setKeybindStatus('Unable to connect to cloud keybindings.',true);
return userKeybinds;
}
}

/* -------------------------------------------------------
   AUTH INITIALISATION AND AUTH STATE CHANGES
------------------------------------------------------- */

async function initializeCloudKeybinds(){
try{
const {data,error}=await supabase.auth.getUser();

if(error)throw error;

currentAuthUser=data?.user||null;

await loadKeybinds(currentAuthUser);

if(currentAuthUser){
await recordCurrentModelForUser();
}

}catch(error){
console.error('Could not identify signed-in user:',error);
currentAuthUser=null;
userKeybinds={...DEFAULT_KEYBINDS};
updateKeybindBadges();
setKeybindStatus('Signed out · using default keybindings.');
}

supabase.auth.onAuthStateChange((event,session)=>{
const previousUserId=currentAuthUser?.id||null;
currentAuthUser=session?.user||null;

queueMicrotask(async()=>{
await loadKeybinds(currentAuthUser);
await refreshAccountButton();

if(currentAuthUser?.id&&currentAuthUser.id!==previousUserId){
await recordCurrentModelForUser(true);
}

if(!currentAuthUser){
lastRecordedUserId=null;
lastRecordedModelId=null;
}
});
});
}

initializeCloudKeybinds();

/* -------------------------------------------------------
   TRANSFORM CONTROLS
------------------------------------------------------- */

let suppressNextTransformClick=false;
transform.addEventListener('dragging-changed',event=>{
if(event.value){
suppressNextTransformClick=true;
}else if(suppressNextTransformClick){
window.setTimeout(()=>{suppressNextTransformClick=false;},0);
}
controls.enabled=!event.value;

if(!event.value&&transform.object){
const activeObj=transform.object;
const partName=activeObj.userData.mmPartName;
const saved=initial.get(partName);
const plan=explosionPlan.get(partName);
if(saved&&plan){
plan.manual.copy(activeObj.position).sub(plan.home);
const current=activeObj.getWorldPosition(new THREE.Vector3());
const home=activeObj.parent.localToWorld(plan.home.clone());
if(partSnapEnabled&&current.distanceTo(home)<.015){
plan.manual.set(0,0,0);
activeObj.position.copy(plan.home);
activeObj.quaternion.copy(saved.quaternion);
activeObj.scale.copy(saved.scale);
}
updateInspector();
}
}
});

transform.addEventListener('objectChange',()=>updateInspector());

/* -------------------------------------------------------
   MODEL AND PART HELPERS
------------------------------------------------------- */

const isOuterName=name=>
/^(Bodywork \/ (?!engine cover inner|inner lining|miscellaneous)|Nose cone \/|Intakes \/)/.test(name);

const CLUTTER=/^(Cockpit|Rear mechanical|Floor|Sidepods|Engine|Exhaust|Gearbox|Cooling|Chassis)$/;

const sanitizeName=name=>
String(name).replace(/\s/g,'').replace(/[\[\]\.:\/]/g,'');

const normalizePartName=name=>
String(name||'')
.toLowerCase()
.replace(/[^a-z0-9]/g,'');

function nameFor(object){
let current=object;

while(current&&current!==gltfRoot){
if(current.userData&&current.userData.mmPartName){
return current.userData.mmPartName;
}

if(current.name&&partObjects.has(current.name)){
return current.name;
}

current=current.parent;
}

return null;
}

function selectedPart(){
return parts[selectedId]||null;
}

/* -------------------------------------------------------
   CLIPPING
------------------------------------------------------- */

function isClipAxisActive(axis){
const slider=$('clip'+axis);

if(!slider)return false;

const value=Number(slider.value);
const max=Number(slider.max);
const step=Math.abs(Number(slider.step)||0);

return value<max-Math.max(step*.5,1e-8);
}

function getActiveClipPlanes(){
const active=[];

['X','Y','Z'].forEach((axis,index)=>{
if(isClipAxisActive(axis)){
active.push(clipPlanes[index]);
}
});

return active;
}

function refreshMaterialClipping(){
const activePlanes=getActiveClipPlanes();

if(!gltfRoot)return;

gltfRoot.traverse(object=>{
if(!object.isMesh)return;

const materials=Array.isArray(object.material)
?object.material
:[object.material];

materials.forEach(material=>{
if(!material)return;

material.clippingPlanes=activePlanes;
material.clipShadows=activePlanes.length>0;
material.needsUpdate=true;
});
});
}

function updateClipAxis(axis,index){
const slider=$('clip'+axis);
const label=$('clip'+axis+'Val');

const value=Number(slider.value);
const max=Number(slider.max);
const step=Math.abs(Number(slider.step)||0);

clipPlanes[index].constant=value;

const active=value<max-Math.max(step*.5,1e-8);

label.textContent=active?value.toFixed(2)+'m':'Off';

refreshMaterialClipping();
}

function resetClipping(){
['X','Y','Z'].forEach((axis,index)=>{
const slider=$('clip'+axis);

slider.value=slider.max;
clipPlanes[index].constant=Number(slider.max);
$('clip'+axis+'Val').textContent='Off';
});

refreshMaterialClipping();
}

/* -------------------------------------------------------
   INSPECTOR
------------------------------------------------------- */

function formatMeasurement(value){
if(!Number.isFinite(value))return '—';
return measurementUnit==='in'?(value/25.4).toFixed(2):value.toFixed(1);
}
function setMeasurementUnit(unit){
measurementUnit=unit==='in'?'in':'mm';
const switcher=document.querySelector('.unit-switch');
const shouldAnimate=!!switcher&&switcher.classList.contains('unit-is-in')!==(measurementUnit==='in');
if(switcher){
switcher.classList.toggle('unit-is-in',measurementUnit==='in');
if(shouldAnimate){
switcher.classList.remove('is-animating');
void switcher.offsetWidth;
switcher.classList.add('is-animating');
window.setTimeout(()=>switcher.classList.remove('is-animating'),500);
}
}
document.querySelectorAll('[data-measure-unit]').forEach(button=>{
const active=button.dataset.measureUnit===measurementUnit;
button.classList.toggle('selected',active);
button.setAttribute('aria-pressed',String(active));
});
$('dimensionHeading').textContent='Size in '+measurementUnit;
$('positionHeading').textContent='Centre position in '+measurementUnit;
$('inspectorLengthLabel').textContent='Overall length (target '+(measurementUnit==='in'?(550/25.4).toFixed(2):'550')+' '+measurementUnit+')';
if(measuredMm!==null)$('measureResult').textContent=`Distance: ${formatMeasurement(measuredMm)} ${measurementUnit}`;
updateInspector();
}
document.querySelectorAll('[data-measure-unit]').forEach(button=>{
button.addEventListener('click',()=>setMeasurementUnit(button.dataset.measureUnit));
});

function updateInspector(){
const part=selectedPart();
const object=part?partObjects.get(part.name):gltfRoot;
const box=object?new THREE.Box3().setFromObject(object):null;
const boxSize=box?box.getSize(new THREE.Vector3()):null;
const center=box?box.getCenter(new THREE.Vector3()):null;
const modelBox=gltfRoot?new THREE.Box3().setFromObject(gltfRoot):null;
const modelSize=modelBox?modelBox.getSize(new THREE.Vector3()):null;
const modelDimensions=initialModelDimensions|| (modelSize?[modelSize.z*1000,modelSize.x*1000,modelSize.y*1000]:null);
const dimensions=part?.dimensions||modelDimensions;
const position=center?[center.z*1000,center.x*1000,center.y*1000]:null;

$('partName').textContent=part?.name||'Whole car';
$('partGroup').textContent=part?.assembly||'Click any part to inspect it';

$('dimX').textContent=formatMeasurement(dimensions?.[0]);
$('dimY').textContent=formatMeasurement(dimensions?.[1]);
$('dimZ').textContent=formatMeasurement(dimensions?.[2]);
$('posX').textContent=formatMeasurement(position?.[0]);
$('posY').textContent=formatMeasurement(position?.[1]);
$('posZ').textContent=formatMeasurement(position?.[2]);

const totalTriangles=part?(part.triangles||0):parts.reduce((sum,item)=>sum+(item.triangles||0),0);
$('inspectorTriangles').textContent=totalTriangles.toLocaleString();
$('inspectorParts').textContent=parts.length.toLocaleString();
$('inspectorLength').textContent=formatMeasurement(modelDimensions?.[0]);

$('bounds').textContent=part
?'X '+formatMeasurement(part.min?.[0])+' → '+formatMeasurement(part.max?.[0])+' · Y '+formatMeasurement(part.min?.[1])+' → '+formatMeasurement(part.max?.[1])+' · Z '+formatMeasurement(part.min?.[2])+' → '+formatMeasurement(part.max?.[2])+' '+measurementUnit+' · '+(part.triangles||0).toLocaleString()+' triangles.'
:'X = nose-tail; Y = lateral; Z = vertical.';

if(part&&object){
const worldPosition=object.getWorldPosition(new THREE.Vector3());
const originalWorldPosition=initialWorld.get(part.name)||worldPosition;
const displacement=worldPosition.clone().sub(originalWorldPosition).multiplyScalar(1000);
$('displacement').textContent='Moved: X '+formatMeasurement(displacement.x)+', Y '+formatMeasurement(displacement.y)+', Z '+formatMeasurement(displacement.z)+' '+measurementUnit;
}else{
$('displacement').textContent='No component selected.';
}
}

/* -------------------------------------------------------
   SELECTION HIGHLIGHTING
------------------------------------------------------- */

function updateSelectionHighlight(){
pulseMaterials.clear();
for(const part of parts){
const object=partObjects.get(part.name);
if(!object)continue;
const selected=part.id===selectedId;
object.traverse(node=>{
if(!node.isMesh)return;
(Array.isArray(node.material)?node.material:[node.material]).forEach(material=>{
if(!material||!material.emissive)return;
if(material.userData.mmEH===undefined){
material.userData.mmEH=material.emissive.getHex();
material.userData.mmEI=material.emissiveIntensity;
}
if(selected){
material.emissive.setHex(0xe10600);
material.emissiveIntensity=.38;
pulseMaterials.add(material);
}else{
material.emissive.setHex(material.userData.mmEH);
material.emissiveIntensity=material.userData.mmEI;
}
});
});
}
}

function focusOnObject(object){
if(!object)return;
const box=new THREE.Box3().setFromObject(object);
if(box.isEmpty())return;
const size=box.getSize(new THREE.Vector3());
const center=box.getCenter(new THREE.Vector3());
const maxDim=Math.max(size.x,size.y,size.z);
const direction=camera.position.clone().sub(controls.target);
if(direction.lengthSq()<1e-8)direction.set(.82,.52,1.12);
direction.normalize();
const distance=Math.max(size.length()*2.2,maxDim*3.4,controls.minDistance*1.5);
const destination=center.clone().addScaledVector(direction,distance);
focusTransition={
start:performance.now(),
duration:reducedMotion?0:680,
fromPosition:camera.position.clone(),
toPosition:destination,
fromTarget:controls.target.clone(),
toTarget:center
};
if(reducedMotion){
camera.position.copy(destination);
controls.target.copy(center);
controls.update();
focusTransition=null;
}
}

function selectPart(id){
selectedId=(Number.isInteger(id)&&id>=0&&id<parts.length)?id:-1;

const part=selectedPart();

if(part){
const option=[...$('part').options].find(item=>item.value===part.name);
$('part').value=option?part.name:'';
}else{
$('part').value='';
}

const object=part?partObjects.get(part.name):null;
if(isolated){
if(!part)isolated=false;
applyVisibility();
}

if(object&&!partLocked){
transform.attach(object);
}else{
transform.detach();
}

updateInspector();
updateSelectionHighlight();
if(object)focusOnObject(object);
}

/* -------------------------------------------------------
   DISPLAY AND VISIBILITY
------------------------------------------------------- */

function visiblePart(part){
const isFrame=part.assembly==='Construction framework';

if(display==='framework')return isFrame;
if(display==='exterior')return !isFrame;

if(display==='xray')return true;

return true;
}

function applyVisibility(){
const activePlanes=getActiveClipPlanes();
$('opacityControl').classList.toggle('visible',display==='xray');

for(const part of parts){
const object=partObjects.get(part.name);
if(!object)continue;

object.visible=
!isInnerLiningPart(part)&&
visiblePart(part)&&
(!isolated||part.id===selectedId)&&
(!assemblyFilter||part.assembly===assemblyFilter);
if(viewerStory?.type==='build'){
const step=viewerStory.steps.findIndex(item=>item.part.id===part.id);
object.visible=step>=0&&step<=viewerStoryIndex;
}

const isFrame=part.assembly==='Construction framework';
const ghost=display==='xray'&&!isFrame;
const windscreen=/windscreen/i.test(part.name);
const glass=windscreen;
const tagHeuer=isTagHeuerPart(part);

object.traverse(node=>{
if(!node.isMesh)return;
const tagHeuerMesh=tagHeuer||/tag\s*heuer/i.test(node.name||'');

/*
 * Keep one stable, per-mesh set of working materials. Replacing and
 * disposing materials on every display-mode change can invalidate
 * references used by selection highlighting and clipping.
 */
if(!node.userData.mmDisplayMaterials){
const original=Array.isArray(node.material)?node.material:[node.material];
const stable=original.map(material=>{
const working=material.clone();
working.userData.mmDisplayBase={
transparent:material.transparent,
opacity:material.opacity,
depthWrite:material.depthWrite,
clippingPlanes:Array.isArray(material.clippingPlanes)?material.clippingPlanes.slice():[],
clipShadows:material.clipShadows,
side:material.side,
polygonOffset:material.polygonOffset,
polygonOffsetFactor:material.polygonOffsetFactor,
polygonOffsetUnits:material.polygonOffsetUnits
};
working.clippingPlanes=activePlanes;
working.clipShadows=activePlanes.length>0;
return working;
});
node.userData.mmDisplayMaterials=true;
node.material=Array.isArray(node.material)?stable:stable[0];
}

const materials=Array.isArray(node.material)?node.material:[node.material];
for(const material of materials){
if(!material)continue;

const base=material.userData.mmDisplayBase;
if(!base)continue;

const nextTransparent=isFrame?false:(ghost?true:(tagHeuerMesh?false:(glass?true:base.transparent)));
const nextOpacity=isFrame?1:(ghost?bodyOpacity:(tagHeuerMesh?1:(glass?0.18:base.opacity)));
/* Keep depth writes enabled for translucent X-Ray components to avoid
   view-dependent overlap flicker. The framework remains fully opaque. */
const nextDepthWrite=isFrame?true:(ghost?true:(tagHeuerMesh?true:(glass?false:base.depthWrite)));
const nextSide=windscreen?THREE.DoubleSide:base.side;
const nextPolygonOffset=tagHeuerMesh?true:base.polygonOffset;
const nextPolygonOffsetFactor=tagHeuerMesh?-6:base.polygonOffsetFactor;
const nextPolygonOffsetUnits=tagHeuerMesh?-6:base.polygonOffsetUnits;

if(material.transparent!==nextTransparent){
material.transparent=nextTransparent;
material.needsUpdate=true;
}
material.opacity=nextOpacity;
material.depthWrite=nextDepthWrite;
if(material.side!==nextSide){
material.side=nextSide;
material.needsUpdate=true;
}
material.polygonOffset=nextPolygonOffset;
material.polygonOffsetFactor=nextPolygonOffsetFactor;
material.polygonOffsetUnits=nextPolygonOffsetUnits;
if(tagHeuerMesh)material.depthTest=false;
else if(windscreen)material.depthTest=true;
material.clippingPlanes=activePlanes;
material.clipShadows=activePlanes.length>0;
}
if(tagHeuerMesh)node.renderOrder=20;
else if(windscreen)node.renderOrder=2;
else node.renderOrder=0;
});
}

document.querySelectorAll('[data-display]').forEach(button=>{
const active=button.dataset.display===display;
button.classList.toggle('primary',active);
button.setAttribute('aria-pressed',String(active));
});

if(opacityControl)opacityControl.classList.toggle('visible',display==='xray');
$('isolate').classList.toggle('active',isolated);
$('isolate').setAttribute('aria-pressed',String(isolated));

updateSelectionHighlight();
}

/* -------------------------------------------------------
   ASSEMBLY AND PART LISTS
------------------------------------------------------- */

function updateLists(){
const assemblies=[...new Set(parts.map(part=>part.assembly).filter(Boolean))].sort();

$('assembly').innerHTML=
'<option value="">All assemblies</option>'+
assemblies.map(assembly=>`<option value="${escapeHtml(assembly)}">${escapeHtml(assembly)}</option>`).join('');

$('assembly').value=assemblyFilter;

$('part').innerHTML=
'<option value="">Select a part</option>'+
parts
.filter(part=>!isInnerLiningPart(part))
.filter(part=>!assemblyFilter||part.assembly===assemblyFilter)
.map(part=>`<option value="${escapeHtml(part.name)}">${escapeHtml(part.name)}</option>`)
.join('');

if(selectedPart()){
$('part').value=selectedPart().name;
}
}

/* -------------------------------------------------------
   CAMERA AND SCALE
------------------------------------------------------- */

function fitView(){
if(!gltfRoot)return;

const box=new THREE.Box3();

for(const part of parts){
const object=partObjects.get(part.name);

if(object&&object.visible){
box.expandByObject(object);
}
}

if(box.isEmpty()){
box.setFromObject(gltfRoot);
}

const size=box.getSize(new THREE.Vector3());
const center=box.getCenter(new THREE.Vector3());
const maxDim=Math.max(size.x,size.y,size.z);

controls.target.copy(center);

const viewDirection=new THREE.Vector3(.82,.52,1.12).normalize();
let viewDistance=Math.max(size.length()*1.34,maxDim*1.58);
if(camera.aspect<.9){
const half=size.clone().multiplyScalar(.5);
const forward=viewDirection.clone().negate();
const right=new THREE.Vector3().crossVectors(forward,camera.up).normalize();
const up=new THREE.Vector3().crossVectors(right,forward).normalize();
const projected=axis=>Math.abs(axis.x)*half.x+Math.abs(axis.y)*half.y+Math.abs(axis.z)*half.z;
const halfWidth=projected(right),halfHeight=projected(up),halfDepth=projected(viewDirection);
const verticalFov=THREE.MathUtils.degToRad(camera.fov);
const horizontalFov=2*Math.atan(Math.tan(verticalFov/2)*Math.max(camera.aspect,.1));
viewDistance=halfDepth+Math.max(halfHeight/Math.tan(verticalFov/2),halfWidth/Math.tan(horizontalFov/2))*1.12;
}
camera.position.copy(center).add(viewDirection.multiplyScalar(viewDistance));

camera.near=Math.max(maxDim/1000,.001);
camera.far=maxDim*100;
camera.updateProjectionMatrix();

controls.update();
}

function makeScaleRows(){
if(!gltfRoot)return;

const box=new THREE.Box3().setFromObject(gltfRoot);
const size=box.getSize(new THREE.Vector3());

const mm=[size.z*1000,size.x*1000,size.y*1000];

$('scaleRows').innerHTML=[
['Length X',metadata?.target_dimensions_mm?.[0]??'—',mm[0]],
['Width Y',metadata?.target_dimensions_mm?.[1]??'—',mm[1]],
['Height Z',metadata?.target_dimensions_mm?.[2]??'—',mm[2]]
].map(row=>
`<tr><td>${row[0]}</td><td>${typeof row[1]==='number'?row[1].toFixed(1):row[1]}</td><td>${row[2].toFixed(1)}</td></tr>`
).join('');
}

/* -------------------------------------------------------
   INITIAL PART POSITIONS
------------------------------------------------------- */

function cacheInitialCenters(){
initialCenters.clear();

if(!gltfRoot)return;

gltfRoot.updateMatrixWorld(true);

for(const [name,object] of partObjects){
const box=new THREE.Box3().setFromObject(object);
initialCenters.set(name,box.getCenter(new THREE.Vector3()));
}

/* IMPORTANT:
   This closing brace ends cacheInitialCenters().
   setupParts() must remain at module scope so loadModel()
   can call it after the GLB has finished loading.
*/
}

/* -------------------------------------------------------
   FIXED PART REGISTRATION

   The MP4/4 GLB contains:
   - One scene wrapper.
   - One model root node.
   - 111 direct child component nodes.
   - 111 metadata entries in matching order.

   GLTFLoader can alter node names. Therefore, the reliable
   method for this GLB is mapping the model-root children
   to metadata entries by their index.
------------------------------------------------------- */

function setupParts(){
partObjects.clear();
initial.clear();
initialWorld.clear();
initialCenters.clear();

if(!gltfRoot||!parts.length){
console.warn('Cannot register model parts: missing root or metadata.');
return;
}

gltfRoot.updateMatrixWorld(true);

/* Find a node whose direct children correspond to the
   metadata components. Each direct child must contain
   at least one mesh. */

const candidates=[];

const hasMeshInSubtree=object=>{
let found=false;

object.traverse(node=>{
if(node.isMesh)found=true;
});

return found;
};

const getDepth=object=>{
let depth=0;
let current=object;

while(current&&current!==gltfRoot){
depth++;
current=current.parent;
}

return depth;
};

gltfRoot.traverse(object=>{
if(
object.children.length===parts.length&&
object.children.every(child=>hasMeshInSubtree(child))
){
candidates.push(object);
}
});

candidates.sort((a,b)=>getDepth(a)-getDepth(b));

const modelPartsRoot=candidates[0]||null;

/* Name-based resolution is retained as a fallback for
   other GLB files that do not use the MP4/4 hierarchy. */

const byName=new Map(
parts.map((part,index)=>[part.name,index])
);

const bySan=new Map(
parts.map((part,index)=>[sanitizeName(part.name),index])
);

const byNormalized=new Map(
parts.map((part,index)=>[normalizePartName(part.name),index])
);

const resolve=object=>{
const id=object.userData?.partId;

if(Number.isInteger(id)&&parts[id]){
return id;
}

if(byName.has(object.name)){
return byName.get(object.name);
}

const sanitized=sanitizeName(object.name||'');

if(bySan.has(sanitized)){
return bySan.get(sanitized);
}

let normalized=normalizePartName(object.name||'');

if(byNormalized.has(normalized)){
return byNormalized.get(normalized);
}

/* GLTFLoader may append a numeric suffix to duplicate
   object names. Try resolving without that suffix. */

normalized=normalized.replace(/\d+$/,'');

if(normalized&&byNormalized.has(normalized)){
return byNormalized.get(normalized);
}

return -1;
};

/* Register one metadata part against its corresponding
   Three.js object. Tag both the component object and all
   descendant meshes so raycasting and TransformControls
   can identify the correct component. */

const register=(id,object)=>{
const part=parts[id];

if(!part||!object)return false;
if(partObjects.has(part.name))return false;

object.userData.mmPartName=part.name;
object.userData.mmPartId=id;

object.traverse(node=>{
if(node.isMesh){
node.userData.mmPartName=part.name;
node.userData.mmPartId=id;
}
});

partObjects.set(part.name,object);

initial.set(part.name,{
position:object.position.clone(),
quaternion:object.quaternion.clone(),
scale:object.scale.clone()
});

initialWorld.set(
part.name,
object.getWorldPosition(new THREE.Vector3())
);

return true;
};

/* Primary MP4/4 registration path.
   The GLB metadata and root children share the same order. */

if(modelPartsRoot){
console.info(
'ModelMotion: matching GLB model root found.',
modelPartsRoot.name,
modelPartsRoot.children.length
);

modelPartsRoot.children.forEach((object,index)=>{
register(index,object);
});
}

/* Fallback registration for any parts not registered by
   the direct-child mapping. */

if(partObjects.size!==parts.length){
const visit=object=>{
if(!object)return;

const id=resolve(object);

if(id>=0){
register(id,object);
return;
}

for(const child of object.children){
visit(child);
}
};

visit(gltfRoot);
}

/* Cache original component centres after registration. */

cacheInitialCenters();

/* Set clipping slider bounds to the actual model bounds. */

const box=new THREE.Box3().setFromObject(gltfRoot);
const min=box.min;
const max=box.max;

['X','Y','Z'].forEach((axis,index)=>{
const slider=$('clip'+axis);
const minValue=min.getComponent(index);
const maxValue=max.getComponent(index);

slider.min=minValue;
slider.max=maxValue;
slider.step=Math.max((maxValue-minValue)/200,0.000001);
slider.value=maxValue;

clipPlanes[index].constant=maxValue;
$('clip'+axis+'Val').textContent='Off';
});

updateLists();
applyVisibility();
refreshMaterialClipping();
makeScaleRows();

$('triPill').textContent=
parts.reduce((sum,part)=>sum+(part.triangles||0),0).toLocaleString()+' triangles';

const selectable=partObjects.size;

setStatus(`${selectable} of ${parts.length} components selectable.`);

console.info(
'ModelMotion part registration:',
selectable,
'of',
parts.length
);

if(selectable!==parts.length){
const missing=parts.filter(part=>!partObjects.has(part.name));

console.warn(
'Some model parts could not be registered:',
missing
);
}
}

/* -------------------------------------------------------
   MEASUREMENT TOOL
------------------------------------------------------- */

function deepVisible(object){
for(let node=object;node;node=node.parent){
if(!node.visible)return false;
}

return true;
}

function disposeMeasurementObject(object){
object.traverse(node=>{
if(node.geometry)node.geometry.dispose();
if(node.material){
const materials=Array.isArray(node.material)?node.material:[node.material];
materials.forEach(material=>material?.dispose());
}
});
}

function createMeasurementMarker(point){
const marker=new THREE.Group();
const bounds=new THREE.Box3().setFromObject(gltfRoot);
const size=bounds.getSize(new THREE.Vector3());
const arm=Math.max(Math.max(size.x,size.y,size.z)*.012,.003);
const points=[
new THREE.Vector3(-arm,0,0),new THREE.Vector3(arm,0,0),
new THREE.Vector3(0,-arm,0),new THREE.Vector3(0,arm,0),
new THREE.Vector3(0,0,-arm),new THREE.Vector3(0,0,arm)
];
const cross=new THREE.LineSegments(
new THREE.BufferGeometry().setFromPoints(points),
new THREE.LineBasicMaterial({color:0x00e5ff,depthTest:false,depthWrite:false})
);
cross.position.copy(point);
cross.renderOrder=1000;
marker.add(cross);
scene.add(marker);
measureMarkers.push(marker);
}

function clearMeasurements(){
measurePoints=[];
measureMarkers.forEach(marker=>{
scene.remove(marker);
disposeMeasurementObject(marker);
});
measureMarkers=[];
measuredMm=null;
if(measureLine){
scene.remove(measureLine);
disposeMeasurementObject(measureLine);
measureLine=null;
}
$('measureResult').textContent='Click two surface points.';
}

function handleCanvasClick(event){
if(suppressNextTransformClick){
suppressNextTransformClick=false;
return;
}
if(!gltfRoot)return;

const rect=canvas.getBoundingClientRect();

pointer.x=((event.clientX-rect.left)/rect.width)*2-1;
pointer.y=-((event.clientY-rect.top)/rect.height)*2+1;

camera.updateMatrixWorld(true);
gltfRoot.updateMatrixWorld(true);

raycaster.setFromCamera(pointer,camera);

if(measureMode){
const meshes=[];
gltfRoot.traverse(object=>{
if(object.isMesh&&deepVisible(object))meshes.push(object);
});
const hits=raycaster.intersectObjects(meshes,false);
if(!hits.length)return;
if(measurePoints.length>=2)clearMeasurements();

const point=hits[0].point.clone();
measurePoints.push(point);
createMeasurementMarker(point);

if(measurePoints.length===1){
$('measureResult').textContent='Point 1 set. Click the second point.';
}else{
const distanceMm=measurePoints[0].distanceTo(measurePoints[1])*1000;
measureLine=new THREE.Line(
new THREE.BufferGeometry().setFromPoints(measurePoints),
new THREE.LineBasicMaterial({color:0xffffff,depthTest:false,depthWrite:false})
);
measureLine.renderOrder=999;
scene.add(measureLine);
measuredMm=distanceMm;
$('measureResult').textContent=`Distance: ${formatMeasurement(measuredMm)} ${measurementUnit}`;
}

return;
}

const meshes=[];

gltfRoot.traverse(object=>{
if(object.isMesh&&deepVisible(object)){
meshes.push(object);
}
});

const hits=raycaster.intersectObjects(meshes,false);
let fallback=-1;

for(const hit of hits){
const name=nameFor(hit.object);

if(!name)continue;

const id=parts.findIndex(part=>part.name===name);

if(id<0)continue;

const isGhostPart=
(display==='xray'&&isOuterName(parts[id].name))||
(/windscreen/i.test(parts[id].name));

if(isGhostPart){
if(fallback<0)fallback=id;
continue;
}

selectPart(id);
return;
}

selectPart(fallback);
}

canvas.addEventListener('click',handleCanvasClick);

/* -------------------------------------------------------
   MODEL LOADING
------------------------------------------------------- */

const urlParams=new URLSearchParams(window.location.search);
const modelParam=urlParams.get('model');
const autoLaunch=urlParams.get('autostart')==='1';

let requestedCatalogModel=modelParam
?modelCatalog.find(model=>model.file===modelParam)||null
:null;

let initialModelUrl=requestedCatalogModel
?`./${requestedCatalogModel.file}.glb`
:null;

let selectedPickerModel=requestedCatalogModel;
const modelPicker=$('modelPicker');
const modelPickerGrid=$('modelPickerGrid');

function renderModelPicker(){
  if(!modelPickerGrid)return;
  modelPickerGrid.innerHTML=modelCatalog.map(model=>`
    <button type="button" class="model-picker-card ${selectedPickerModel?.file===model.file?'selected':''}" data-picker-model="${model.file}" aria-pressed="${selectedPickerModel?.file===model.file?'true':'false'}">
      <span class="model-picker-card-top">
        <span class="model-picker-category">${model.category}</span>
        <span class="model-picker-newest">Newest addition</span>
      </span>
      <span class="model-picker-image"><img src="${model.image}" alt=""></span>
      <span class="model-picker-card-copy">
        <span class="model-picker-card-title"><span class="model-picker-card-name">McLaren</span><span class="model-picker-card-code">MP4/4</span><span class="model-picker-card-meta">${model.subtitle||''}</span></span>
        <span class="model-picker-card-mark" aria-hidden="true">✓</span>
      </span>
    </button>
  `).join('')+`
    <div class="model-picker-coming-card" aria-label="More models coming soon">
      <span class="model-picker-coming-tag">COMING SOON</span>
      <div class="model-picker-coming-copy">
        <strong>More models.<br>More to explore.</strong>
        <span>New vehicles and engineering models are in development.</span>
      </div>
    </div>`;
  modelPickerGrid.querySelectorAll('[data-picker-model]').forEach(card=>{
    card.addEventListener('click',()=>{
      const clickedModel=modelCatalog.find(model=>model.file===card.dataset.pickerModel)||null;
      selectedPickerModel=selectedPickerModel?.file===clickedModel?.file?null:clickedModel;
      renderModelPicker();
    });
  });
  $('modelPickerLoad').disabled=!selectedPickerModel;
  $('modelPickerHint').textContent=selectedPickerModel
    ?selectedPickerModel.name+' selected. Load it to enter the viewer.'
    :'Select a model to continue.';
}

function openModelPicker(message){
  renderModelPicker();
  if(!modelPicker)return;
  modelPicker.hidden=false;
  modelPicker.style.removeProperty('display');
  modelPicker.style.removeProperty('visibility');
  modelPicker.style.removeProperty('pointer-events');
  modelPicker.setAttribute('aria-hidden','false');
  modelPicker.classList.add('open');
  if(message)$('modelPickerHint').textContent=message;
}
function closeModelPicker(){
  if(!modelPicker)return;
  modelPicker.classList.remove('open');
  modelPicker.setAttribute('aria-hidden','true');
  modelPicker.hidden=true;
  modelPicker.style.setProperty('display','none','important');
  modelPicker.style.setProperty('visibility','hidden','important');
  modelPicker.style.setProperty('pointer-events','none','important');
}

/* The model title is part of the static viewer shell. Recreate it if another
   page script has removed it before this module finishes initializing. */
let modelTitleElement=$('modelTitle');
if(!modelTitleElement){
  const heading=document.querySelector('.viewer-sidebar .sidebar-heading');
  if(heading){
    modelTitleElement=document.createElement('div');
    modelTitleElement.id='modelTitle';
    modelTitleElement.className='modelname';
    heading.appendChild(modelTitleElement);
    console.warn('ModelMotion: restored missing #modelTitle viewer element.');
  }else{
    throw new Error('Viewer shell is incomplete: #modelTitle and .viewer-sidebar .sidebar-heading are missing.');
  }
}

renderModelPicker();
if(requestedCatalogModel){
  modelTitleElement.textContent=requestedCatalogModel.name;
}else if(modelParam){
  $('modelTitle').textContent='Unknown Model';
  $('error').textContent='This model is not currently in the ModelMotion catalogue.';
  setStatus('Model not found.');
}else{
  $('modelTitle').textContent='Select a model';
  setStatus('Choose a model to begin.');
}

$('modelPickerLoad').addEventListener('click',()=>{
  if(!selectedPickerModel)return;
  requestedCatalogModel=selectedPickerModel;
  initialModelUrl=`./${requestedCatalogModel.file}.glb`;
  $('modelTitle').textContent=requestedCatalogModel.name;
  $('error').textContent='';
  closeModelPicker();
  loadModel(initialModelUrl);
});
$('modelPickerCustom').addEventListener('click',()=>$('pickerFile').click());
$('pickerFile').addEventListener('change',event=>{
  const file=event.target.files?.[0];
  if(file){closeModelPicker();loadModel(file);}
  event.target.value='';
});

async function loadModel(modelFileOrUrl){
setLoading(true);
$('error').textContent='';
$('progress').value=0;
$('loadingProgress').value=0;
$('loadingText').textContent='Loading 3D Model…';
setStatus('Loading 3D model…');

try{
const loader=new GLTFLoader();
let result;

if(modelFileOrUrl instanceof File){
const objectUrl=URL.createObjectURL(modelFileOrUrl);

try{
result=await loader.loadAsync(objectUrl);
}finally{
URL.revokeObjectURL(objectUrl);
}
}else{
result=await loader.loadAsync(modelFileOrUrl,event=>{
if(event.total){
const value=event.loaded/event.total*100;

$('progress').value=value;
$('loadingProgress').value=value;
}
});
}

if(gltfRoot){
scene.remove(gltfRoot);
}

transform.detach();

gltfRoot=result.scene;
scene.add(gltfRoot);
updateStudioStage(gltfRoot);

metadata=
result.parser?.json?.extras?.dimensionInspector||
result.userData?.dimensionInspector||
null;

parts=metadata?.parts||[];

if(!parts.length){
parts=[];

gltfRoot.traverse(object=>{
if(object.isMesh){
const box=new THREE.Box3().setFromObject(object);
const size=box.getSize(new THREE.Vector3());

const triangles=object.geometry?.index
?object.geometry.index.count/3
:(object.geometry?.attributes?.position?.count||0)/3;

parts.push({
id:parts.length,
name:object.name||`Component ${parts.length+1}`,
assembly:'Uncategorised',
min:[box.min.z*1000,box.min.x*1000,box.min.y*1000],
max:[box.max.z*1000,box.max.x*1000,box.max.y*1000],
dimensions:[size.z*1000,size.x*1000,size.y*1000],
triangles:Math.round(triangles)
});
}
});
}

/* Register the model parts before enabling selection,
   display modes, or the inspector. */

setupParts();
const originalModelBox=new THREE.Box3().setFromObject(gltfRoot);
const originalModelSize=originalModelBox.getSize(new THREE.Vector3());
initialModelDimensions=[originalModelSize.z*1000,originalModelSize.x*1000,originalModelSize.y*1000];
buildExplosionPlan();

selectedId=-1;
isolated=false;
display='exterior';
assemblyFilter='';

applyVisibility();
updateLists();
updateInspector();
resetClipping();
fitView();
await applyPreferredCameraView();

$('explodeSlider').value=0;
$('explodeLabel').textContent='0%';
$('opacityControl').classList.toggle('visible',display==='xray');

$('loadingProgress').value=100;
$('progress').value=100;

setStatus(`${partObjects.size} of ${parts.length} components selectable.`);
setLoading(false);
closeModelPicker();
updateInspector();

/* Record only successfully loaded catalogue models.
   Custom GLB uploads are deliberately excluded. */

let analyticsModelId='custom-upload';
if(!(modelFileOrUrl instanceof File)){
const loadedUrl=String(modelFileOrUrl);

const loadedCatalogModel=modelCatalog.find(model=>
loadedUrl.endsWith(`/${model.file}.glb`)||
loadedUrl===`./${model.file}.glb`
);

analyticsModelId=loadedCatalogModel?.file||'custom-upload';
setCurrentLoadedModel(loadedCatalogModel||null);
if(loadedCatalogModel){
requestedCatalogModel=loadedCatalogModel;
initialModelUrl=`./${loadedCatalogModel.file}.glb`;
}else{
requestedCatalogModel=null;
initialModelUrl=null;
}
}else{
requestedCatalogModel=null;
initialModelUrl=null;
setCurrentLoadedModel(null);
}
window.__mmPendingViewerModel=analyticsModelId;
window.dispatchEvent(new CustomEvent('mm:viewer-loaded',{detail:{modelId:analyticsModelId}}));
const requestedViewId=new URLSearchParams(location.search).get('view');
if(requestedViewId&&analyticsModelId!=='custom-upload'){
  try{
    const savedViews=await getInspectionBookmarks();
    const requestedView=savedViews.find(view=>
      view.id===requestedViewId&&view.modelId===analyticsModelId
    );
    if(requestedView){
      await restoreInspectionView(requestedView);
    }else{
      setStatus('This saved view was not found in the signed-in account.');
    }
  }catch(error){
    console.error('Could not open the requested saved view:',error);
    setStatus('Could not load this saved view from your account.');
  }
}

}catch(error){
setCurrentLoadedModel(null);
showError(error);
openModelPicker('The model could not be loaded. Select it again or choose another model.');
}
}

if(autoLaunch && requestedCatalogModel && initialModelUrl){
  closeModelPicker();
  loadModel(initialModelUrl);
}

/* -------------------------------------------------------
   MODEL SELECTION
------------------------------------------------------- */

/* The viewer opens with the picker. A model loads only after
   the user confirms their selection. */

/* -------------------------------------------------------
   MODEL CONTROLS
------------------------------------------------------- */

$('reload').onclick=()=>{
const model=currentLoadedCatalogModel||requestedCatalogModel;
window.location.href=model?.file?`./${model.file}.html`:'./library.html';
};

$('file').onchange=event=>{
const file=event.target.files?.[0];

if(file){
loadModel(file);
}

event.target.value='';
};

$('assembly').onchange=event=>{
assemblyFilter=event.target.value;

updateLists();
applyVisibility();
fitView();
};

$('part').onchange=event=>{
const id=parts.findIndex(part=>part.name===event.target.value);
selectPart(id);
};

document.querySelectorAll('[data-display]').forEach(button=>{
button.onclick=()=>{
display=button.dataset.display;
isolated=false;
if(viewerStory?.type==='build'&&display!=='framework')endViewerStory();
applyVisibility();
fitView();
};
});

$('opacity').oninput=event=>{
bodyOpacity=Number(event.target.value)/100;
$('opacityLabel').textContent=event.target.value+'%';

if(display==='xray'){
applyVisibility();
}
};

const explosionPlan=new Map();
let explosionScale=0;
let explosionProgress=0;
let explosionTarget=0;
let lastExplosionFrameTime=0;
let lastCameraExplosionProgress=0;

const smoothExplosion=(a,b,value)=>{
const t=THREE.MathUtils.clamp((value-a)/(b-a),0,1);
return t*t*t*(t*(t*6-15)+10);
};

function localExplosionOffset(object,worldPosition,offset){
if(!object.parent)return offset.clone();
const origin=object.parent.worldToLocal(worldPosition.clone());
const shifted=object.parent.worldToLocal(worldPosition.clone().add(offset));
return shifted.sub(origin);
}

/* Use the reference's two-stage assembly offsets:
   stage one separates the large assemblies, then stage two opens
   each assembly into its individual components. */
function buildExplosionPlan(){
explosionPlan.clear();
if(!gltfRoot||!partObjects.size)return;
gltfRoot.updateMatrixWorld(true);
const partByName=new Map(parts.map(part=>[part.name,part]));
const groups=new Map();
const modelBounds=new THREE.Box3();

for(const [name,object] of partObjects){
const part=partByName.get(name);
const nameGroup=name.split(' / ')[0]?.trim()||'Other';
let group=part?.assembly?.trim()||nameGroup;
if(/^(floorboard|r\d{2})\b/i.test(name))group='Cardboard frame';
const box=new THREE.Box3().setFromObject(object);
modelBounds.union(box);
if(!groups.has(group))groups.set(group,[]);
groups.get(group).push({name,object,box});
}

const size=modelBounds.getSize(new THREE.Vector3());
const modelLength=Math.max(size.x,size.y,size.z,.001);
/* The reference GLB is scaled to a 5.492 unit vehicle length.
   Keep the same separation proportions for this viewer's GLB scale. */
explosionScale=modelLength/5.492;
const layer={
'Bodywork':[0,2.5,0],'Intakes':[0,3.5,0],'Cockpit':[0,1.45,0],
'Chassis':[0,.55,0],'Cardboard frame':[0,.55,0],
'Engine':[0,1.35,-1.3],'Gearbox':[0,.8,-2.2],'Exhaust':[1.5,.8,-1.5],
'Nose cone':[0,1.3,1.7],'Front wing':[0,.35,2.6],'Rear wing':[0,2.1,-2.6],
'Floor':[0,0,0],'Sidepods':[2,.9,0],'Cooling':[1.3,1,0],
'Front suspension':[1,.6,0],'Rear suspension':[1,.6,-.5],
'Front left wheel':[1.6,.3,.4],'Front right wheel':[1.6,.3,.4],
'Rear left wheel':[1.6,.3,-.4],'Rear right wheel':[1.6,.3,-.4]
};
const wheelStack={'hub and upright':0,'brake disc':.4,'brake caliper':.75,'rim':1.2,'tyre':2};
const componentSpread=new THREE.Vector3(.8,1.1,.6);

for(const [group,list] of groups){
const groupBounds=new THREE.Box3();
list.forEach(item=>groupBounds.union(item.box));
const groupCenter=groupBounds.getCenter(new THREE.Vector3());
for(const item of list){
const center=item.box.getCenter(new THREE.Vector3());
const side=center.x<-.02?-1:1;
const values=layer[group]||[0,1,0];
const offA=new THREE.Vector3(values[0],values[1],values[2]).multiplyScalar(explosionScale);
const offB=new THREE.Vector3();
offA.x*=/wheel/i.test(group)?(groupCenter.x<0?-1:1):side;
const label=item.name.includes(' / ')?item.name.split(' / ').slice(1).join(' / ').trim().toLowerCase():item.name.toLowerCase();

if(/wheel/i.test(group)){
offB.x=(wheelStack[label]??0)*explosionScale*(groupCenter.x<0?-1:1);
}else if(group==='Cardboard frame'){
offB.z=center.z*.9;
}else{
offB.copy(center).sub(groupCenter).multiply(componentSpread);
}
if(group==='Floor')offB.set(0,0,0);

const worldPosition=item.object.getWorldPosition(new THREE.Vector3());
const saved=initial.get(item.name);
explosionPlan.set(item.name,{
base:saved?.position.clone()||item.object.position.clone(),
offA:localExplosionOffset(item.object,worldPosition,offA),
offB:localExplosionOffset(item.object,worldPosition,offB),
manual:new THREE.Vector3(),
home:new THREE.Vector3()
});
}
}
explosionProgress=0;
explosionTarget=0;
lastExplosionFrameTime=0;
lastCameraExplosionProgress=0;
}

function applyExplodedView(rawValue){
if(!explosionPlan.size)buildExplosionPlan();
explosionTarget=THREE.MathUtils.clamp(Number(rawValue)||0,0,1);
}

function animateExplodedView(time){
if(!explosionPlan.size)return;
const dt=lastExplosionFrameTime?Math.min(.05,(time-lastExplosionFrameTime)/1000):1/60;
lastExplosionFrameTime=time;
const blend=reducedMotion?1:1-Math.exp(-dt*3.2);
explosionProgress+=(explosionTarget-explosionProgress)*blend;
if(Math.abs(explosionTarget-explosionProgress)<.0005)explosionProgress=explosionTarget;
const firstStage=smoothExplosion(0,.62,explosionProgress);
const secondStage=smoothExplosion(.45,1,explosionProgress);

for(const [name,plan] of explosionPlan){
const object=partObjects.get(name);
if(!object)continue;
plan.home.copy(plan.base).addScaledVector(plan.offA,firstStage).addScaledVector(plan.offB,secondStage);
/* keep wherever the user dragged the part, on top of the exploded position */
if(transform.dragging&&transform.object===object)plan.manual.copy(object.position).sub(plan.home);
else object.position.copy(plan.home).add(plan.manual);
}

const cameraDelta=explosionProgress-lastCameraExplosionProgress;
if(Math.abs(cameraDelta)>.00001){
const oldDistanceFactor=1+lastCameraExplosionProgress*.75;
const newDistanceFactor=1+explosionProgress*.75;
const orbit=camera.position.clone().sub(controls.target).multiplyScalar(newDistanceFactor/oldDistanceFactor);
camera.position.copy(controls.target).add(orbit);
const lift=cameraDelta*1.1*explosionScale;
camera.position.y+=lift;
controls.target.y+=lift;
lastCameraExplosionProgress=explosionProgress;
}
}

$('explodeSlider').oninput=event=>{
let value=Number(event.target.value);
$('explodeLabel').textContent=value+'%';
const assembling=value>50;
$('explodeToggle').innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+(assembling?'M4 4l6 6M10 5v5H5M20 20l-6-6M14 19v-5h5':'M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7')+'"/></svg><span>'+(assembling?'Assemble':'Explode')+'</span>';
$('explodeToggle').setAttribute('aria-pressed',String(value>0));
applyExplodedView(value/100);
updateInspector();
};
$('explodeToggle').onclick=()=>{
const nextValue=Number($('explodeSlider').value)>50?0:100;
$('explodeSlider').value=String(nextValue);
$('explodeSlider').dispatchEvent(new Event('input',{bubbles:true}));
};
/* -------------------------------------------------------
   CLIPPING CONTROLS
------------------------------------------------------- */

$('clipX').oninput=()=>updateClipAxis('X',0);
$('clipY').oninput=()=>updateClipAxis('Y',1);
$('clipZ').oninput=()=>updateClipAxis('Z',2);

/* -------------------------------------------------------
   MEASUREMENT BUTTON
------------------------------------------------------- */

$('measureBtn').onclick=()=>{
measureMode=!measureMode;

$('measureBtn').textContent=
measureMode?'Disable Measurement':'Point-to-Point';

$('measureBtn').classList.toggle('primary',measureMode);

clearMeasurements();
};

/* -------------------------------------------------------
   ISOLATION AND REASSEMBLY
------------------------------------------------------- */

$('isolate').onclick=()=>{
if(selectedId>=0){
isolated=!isolated;
applyVisibility();
fitView();
}
};

$('showAll').onclick=()=>{
isolated=false;
assemblyFilter='';
updateLists();
applyVisibility();
fitView();
};

$('return').onclick=()=>{
endViewerStory();
for(const [name,object] of partObjects){
const saved=initial.get(name),plan=explosionPlan.get(name);
if(!saved)continue;
plan?.manual.set(0,0,0);
object.position.copy(plan?plan.home:saved.position);
object.quaternion.copy(saved.quaternion);
object.scale.copy(saved.scale);
}
clearMeasurements();
isolated=false;
assemblyFilter='';
updateLists();
applyVisibility();
selectPart(-1);
$('explodeSlider').value='0';
$('explodeSlider').dispatchEvent(new Event('input',{bubbles:true}));
$('sectionToggle').classList.remove('active');
$('sectionToggle').setAttribute('aria-pressed','false');
$('sectionControls').hidden=true;
$('explosionControl').classList.remove('section-open');
resetClipping();
setPartLock(true);
setStoryMode('exterior');
fitView();
};

/* -------------------------------------------------------
   PART LOCK
------------------------------------------------------- */

function syncDockToggle(button,label,action,enabled){
if(!button.querySelector('.dock-toggle-track')){
const track=document.createElement('span');
track.className='dock-toggle-track';
track.setAttribute('aria-hidden','true');
track.innerHTML='<i></i>';
button.appendChild(track);
}
let badge=button.querySelector('.kbd-badge');
if(!badge){badge=document.createElement('kbd');badge.className='kbd-badge';button.appendChild(badge);}
badge.dataset.action=action;
badge.textContent=(userKeybinds[action]||DEFAULT_KEYBINDS[action]).toUpperCase();
button.querySelector('.dock-label').textContent=label;
button.classList.toggle('primary',enabled);
button.classList.toggle('is-on',enabled);
button.setAttribute('aria-pressed',String(enabled));
}

function setPartLock(locked){
partLocked=!!locked;

const button=$('partLock');
syncDockToggle(button,'Part lock','toggle_lock',partLocked);

const lockPill=$('modePill');
lockPill.textContent=partLocked?'PART LOCKED':'PART LOCK OFF';
lockPill.classList.toggle('is-locked',partLocked);

const part=selectedPart();
const object=part?partObjects.get(part.name):null;

if(partLocked){
transform.detach();
}else if(object){
transform.attach(object);
}
}

$('partLock').onclick=()=>{
setPartLock(!partLocked);
};
setPartLock(partLocked);

function setPartSnap(enabled){
partSnapEnabled=!!enabled;
const button=$('partSnap');
syncDockToggle(button,'Part snap','toggle_snap',partSnapEnabled);
const status=$('partSnapPill');
if(status){status.textContent='PART SNAP · '+(partSnapEnabled?'ON':'OFF');status.classList.toggle('is-locked',partSnapEnabled);}
}
$('partSnap').onclick=()=>setPartSnap(!partSnapEnabled);
setPartSnap(true);

/* Reference-style dock tools, section controls, and guided walkthrough. */
const toolDock=document.querySelector('.tool-dock');
const explosionControl=$('explosionControl');
const sectionControls=$('sectionControls');
const sectionPosition=$('sectionPosition');
let sectionAxis='z';
let viewerStory=null;
let viewerStoryIndex=0;
let storyFocusTimeout=0;

function setViewerToolPane(name,showPanel){
document.querySelectorAll('[data-tool-tab]').forEach(button=>{
const active=button.dataset.toolTab===name;
button.classList.toggle('active',active);
button.setAttribute('aria-pressed',String(active));
});
document.querySelectorAll('[data-tool-pane]').forEach(pane=>{
pane.classList.toggle('active',pane.dataset.toolPane===name&&showPanel);
});
document.querySelector('.context-tool-panel')?.classList.toggle('is-open',!!showPanel);
}

function applySectionPosition(){
if(!$('sectionToggle').classList.contains('active'))return;
const axes=['x','y','z'];
axes.forEach(axis=>{
const slider=$('clip'+axis.toUpperCase());
const index=axes.indexOf(axis);
if(axis!==sectionAxis){
slider.value=slider.max;
updateClipAxis(axis.toUpperCase(),index);
return;
}
const min=Number(slider.min);
const max=Number(slider.max);
slider.value=String(min+(max-min)*Number(sectionPosition.value)/100);
updateClipAxis(axis.toUpperCase(),index);
});
}

document.querySelectorAll('[data-section-axis]').forEach(button=>{
button.addEventListener('click',()=>{
sectionAxis=button.dataset.sectionAxis;
document.querySelectorAll('[data-section-axis]').forEach(item=>item.classList.toggle('active',item===button));
applySectionPosition();
});
});
sectionPosition.addEventListener('input',applySectionPosition);

$('sectionToggle').addEventListener('click',()=>{
const active=sectionControls.hidden;
$('sectionToggle').classList.toggle('active',active);
$('sectionToggle').setAttribute('aria-pressed',String(active));
sectionControls.hidden=!active;
explosionControl.classList.toggle('section-open',active);
setViewerToolPane('section',false);
document.querySelector('[data-tool-pane="section"]')?.classList.remove('active');
document.querySelector('.context-tool-panel')?.classList.remove('is-open');
if(active){
applySectionPosition();
}else{
resetClipping();
}
});

$('toolMeasure').addEventListener('click',()=>{
$('sectionToggle').classList.remove('active');
$('sectionToggle').setAttribute('aria-pressed','false');
sectionControls.hidden=true;
explosionControl.classList.remove('section-open');
resetClipping();
const opening=!measureMode;
setViewerToolPane(opening?'measure':'camera',opening);
$('measureBtn').click();
});

$('rotateToggle').addEventListener('click',()=>{
const active=!controls.autoRotate;
controls.autoRotate=active;
controls.autoRotateSpeed=.7;
$('rotateToggle').classList.toggle('active',active);
$('rotateToggle').setAttribute('aria-pressed',String(active));
});

const tourSteps=[
{title:'McLaren MP4/4',text:'Start with the complete 1988 Formula 1 car and its overall proportions.',match:null,mode:'exterior',explode:0},
{title:'Front wing',text:'The front wing guides airflow and creates load over the front tyres.',match:/front wing/i,mode:'exterior',explode:0},
{title:'Cockpit',text:'The steering wheel, instruments and cockpit surround sit low inside the tub.',match:/steering wheel|dashboard|cockpit surround/i,mode:'xray',explode:14},
{title:'Honda turbo V6',text:'The engine, exhaust and gearbox form the compact power unit behind the driver.',match:/v6 turbo engine block|engine block|gearbox/i,mode:'xray',explode:28},
{title:'Every part',text:'The whole car opens into its assemblies. Use the Explode slider to inspect how they fit together.',match:null,mode:'exterior',explode:100}
];

/* Build progress is remembered in this browser, stored by part name so it survives model edits. */
const buildKey=()=>'mm_build_step_'+(currentLoadedCatalogModel?.file||'custom');
function savedBuildIndex(steps){
try{
const name=localStorage.getItem(buildKey());
return Math.max(0,steps.findIndex(step=>step.part.name===name));
}catch(error){return 0;}
}
function saveBuildStep(name){
try{
if(name)localStorage.setItem(buildKey(),name);
else localStorage.removeItem(buildKey());
}catch(error){console.warn('Could not save build progress:',error);}
}

function setStoryMode(mode){
const button=document.querySelector('[data-display="'+mode+'"]');
if(button&&!button.classList.contains('primary'))button.click();
}

function findStoryPart(match){
if(!match)return null;
return parts.find(part=>match.test(part.name)||match.test(part.assembly))||null;
}

function renderViewerStoryStep(){
if(!viewerStory)return;
const step=viewerStory.steps[viewerStoryIndex];
const building=viewerStory.type==='build';
$('viewerTourRestart').hidden=!building;
if(building){
saveBuildStep(step.part.name);
const rib=/^R\d/.test(step.part.name),size=step.part.dimensions||[];
step.title='Step '+(step.index+1)+' of '+step.total+': '+step.part.name.split(' / ')[0];
step.text=(rib?'Glue on the '+step.part.name.split(' / ')[1]+'. Width ':'Cut the floorboard first. Length '+formatMeasurement(size[0])+' '+measurementUnit+', width ')+formatMeasurement(size[1])+' '+measurementUnit+(rib?', height '+formatMeasurement(size[2])+' '+measurementUnit:'')+'.';
}
$('viewerTourTitle').textContent=step.title;
$('viewerTourText').textContent=step.text;
$('viewerTourProgress').style.width=((viewerStoryIndex+1)/viewerStory.steps.length*100)+'%';
$('viewerTourBack').disabled=viewerStoryIndex===0;
$('viewerTourNext').textContent=viewerStoryIndex===viewerStory.steps.length-1?'Finish':'Next';
setStoryMode(step.mode||'exterior');
$('explodeSlider').value=String(step.explode||0);
$('explodeSlider').dispatchEvent(new Event('input',{bubbles:true}));
const part=step.part||findStoryPart(step.match);
if(part){
selectPart(part.id);
}else{
selectPart(-1);
fitView();
}
if(building){
applyVisibility();
focusTransition=null;
setCameraPosition(new THREE.Vector3(1,.8,.9));
}
}

function endViewerStory(){
clearTimeout(storyFocusTimeout);
const wasBuilding=viewerStory?.type==='build';
viewerStory=null;
if(wasBuilding)applyVisibility();
$('viewerTourCard').classList.remove('is-open');
$('viewerTourCard').hidden=true;
$('tourBtn').classList.remove('active');
$('buildBtn').classList.remove('active');
}

function startViewerStory(type){
if(viewerStory?.type===type){
endViewerStory();
return;
}
endViewerStory();
if(type==='tour'){
viewerStory={type,steps:tourSteps};
$('tourBtn').classList.add('active');
}else{
const frame=parts
.filter(part=>part.assembly==='Construction framework')
.sort((a,b)=>/^R\d/.test(a.name)-/^R\d/.test(b.name)||a.name.localeCompare(b.name));
if(!frame.length){setStatus('This model has no construction framework to build.');return;}
viewerStory={
type,
steps:frame.map((part,index)=>({part,index,total:frame.length,mode:'framework',explode:0}))
};
$('buildBtn').classList.add('active');
}
viewerStoryIndex=type==='build'?savedBuildIndex(viewerStory.steps):0;
$('viewerTourCard').hidden=false;
requestAnimationFrame(()=>{$('viewerTourCard').classList.add('is-open');});
renderViewerStoryStep();
}

$('tourBtn').addEventListener('click',()=>startViewerStory('tour'));
$('buildBtn').addEventListener('click',()=>startViewerStory('build'));
$('viewerTourBack').addEventListener('click',()=>{
if(!viewerStory)return;
viewerStoryIndex=Math.max(0,viewerStoryIndex-1);
renderViewerStoryStep();
});
$('viewerTourNext').addEventListener('click',()=>{
if(!viewerStory)return;
if(viewerStoryIndex>=viewerStory.steps.length-1){
if(viewerStory.type==='build')saveBuildStep(null);
endViewerStory();
selectPart(-1);
$('explodeSlider').value='0';
$('explodeSlider').dispatchEvent(new Event('input',{bubbles:true}));
setStoryMode('exterior');
fitView();
return;
}
viewerStoryIndex++;
renderViewerStoryStep();
});
$('viewerTourRestart').addEventListener('click',()=>{
if(!viewerStory)return;
viewerStoryIndex=0;
renderViewerStoryStep();
});
$('viewerTourClose').addEventListener('click',()=>{
endViewerStory();
selectPart(-1);
$('explodeSlider').value='0';
$('explodeSlider').dispatchEvent(new Event('input',{bubbles:true}));
setStoryMode('exterior');
fitView();
});

$('photoBtn').addEventListener('click',()=>{
try{
const anchor=document.createElement('a');
renderer.render(scene,camera);
const shot=document.createElement('canvas');
shot.width=renderer.domElement.width;
shot.height=renderer.domElement.height;
const paint=shot.getContext('2d');
paint.fillStyle='#000';
paint.fillRect(0,0,shot.width,shot.height);
paint.drawImage(renderer.domElement,0,0);
anchor.href=shot.toDataURL('image/png');
anchor.download='modelmotion-inspection.png';
anchor.click();
}catch(error){
setStatus('Could not capture the model image in this browser.');
}
});

/* -------------------------------------------------------
   ACCOUNT-SYNCED SAVED VIEWS
------------------------------------------------------- */

async function saveCurrentInspectionView(){
const button=$('saveLayout');
const status=$('layoutStatus');
if(!button||button.disabled)return;

const modelId=currentLoadedCatalogModel?.file||requestedCatalogModel?.file||modelParam;
if(!modelId){
status.textContent='Load a catalogue model before saving a view.';
return;
}

button.disabled=true;
status.textContent='Saving view to your account…';
try{
const user=await getSessionUser();
if(!user){
status.textContent='Sign in to your ModelMotion account to save views.';
window.location.href='account.html';
return;
}

const selectedName=selectedPart()?.name||'3D inspection';
const now=new Date();
const time=now.toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'});
const date=now.toLocaleDateString([], {day:'numeric',month:'short'});
const bookmark={
id:globalThis.crypto?.randomUUID?.()||('view-'+Date.now()+'-'+Math.random().toString(36).slice(2,8)),
modelId,
name:selectedName+' · '+date+' '+time,
createdAt:now.toISOString(),
snapshot:{
camera:camera.position.toArray(),
target:controls.target.toArray(),
selectedPart:selectedPart()?.name||null,
display,
assembly:assemblyFilter,
isolated,
exploded:Number($('explodeSlider').value)||0,
clipping:{
x:Number($('clipX').value),
y:Number($('clipY').value),
z:Number($('clipZ').value)
}
}
};
const result=await saveInspectionBookmark(bookmark);
if(!result.success){
throw result.error||new Error(result.signedIn?'The account could not save this view.':'Sign in to save views.');
}
status.textContent='View saved to your account. Open Account → Saved Views to access it on your other devices.';
setStatus('Inspection view saved: '+bookmark.name);
button.textContent='✓ View Saved';
setTimeout(()=>{if(button.isConnected)button.textContent='Save View';},1800);
}catch(error){
console.error('Save view failed:',error);
status.textContent='Could not save view: '+(error?.message||'Unknown error');
setStatus('Save view failed. Check your connection and account permissions.');
}finally{
button.disabled=false;
}
}

async function restoreInspectionView(bookmark){
if(!bookmark?.snapshot)return false;
const state=bookmark.snapshot;
try{
if(['exterior','xray','framework'].includes(state.display)&&state.display!==display){
document.querySelector('[data-display="'+state.display+'"]')?.click();
}
if(typeof state.assembly==='string'&&state.assembly!==assemblyFilter){
$('assembly').value=state.assembly;
$('assembly').dispatchEvent(new Event('change'));
}
if(typeof state.selectedPart==='string'){
$('part').value=state.selectedPart;
$('part').dispatchEvent(new Event('change'));
}
if(typeof state.isolated==='boolean'&&state.isolated!==isolated&&selectedId>=0){
$('isolate').click();
}
if(Number.isFinite(Number(state.exploded))){
$('explodeSlider').value=String(Math.max(0,Math.min(100,Number(state.exploded))));
$('explodeSlider').dispatchEvent(new Event('input'));
}
for(const axis of ['x','y','z']){
const value=Number(state.clipping?.[axis]);
if(Number.isFinite(value)){
const slider=$('clip'+axis.toUpperCase());
slider.value=String(Math.max(Number(slider.min),Math.min(Number(slider.max),value)));
slider.dispatchEvent(new Event('input'));
}
}
if(Array.isArray(state.camera)&&state.camera.length===3&&state.camera.every(Number.isFinite)){
camera.position.fromArray(state.camera);
}
if(Array.isArray(state.target)&&state.target.length===3&&state.target.every(Number.isFinite)){
controls.target.fromArray(state.target);
}
controls.update();
updateInspector();
setStatus('Restored saved view: '+bookmark.name);
$('layoutStatus').textContent='Saved view restored.';
return true;
}catch(error){
console.error('Restore view failed:',error);
$('layoutStatus').textContent='Could not restore this view: '+(error?.message||'Unknown error');
return false;
}
}

$('saveLayout').addEventListener('click',saveCurrentInspectionView);

$('loadLayout').addEventListener('click',async()=>{
const button=$('loadLayout');
const list=$('modalLayoutList');
button.disabled=true;
list.replaceChildren();
const loading=document.createElement('p');
loading.className='hint';
loading.textContent='Loading your saved views…';
list.appendChild(loading);
try{
const user=await getSessionUser();
if(!user){
list.replaceChildren();
const signIn=document.createElement('p');
signIn.className='hint';
signIn.textContent='Sign in to view your saved inspections.';
list.appendChild(signIn);
}else{
const modelId=currentLoadedCatalogModel?.file||requestedCatalogModel?.file||modelParam;
const views=(await getInspectionBookmarks()).filter(view=>!modelId||view.modelId===modelId);
list.replaceChildren();
if(!views.length){
const empty=document.createElement('p');
empty.className='hint';
empty.textContent='No saved views for this model yet. Use Save View to save the current inspection.';
list.appendChild(empty);
}else{
views.forEach(view=>{
const row=document.createElement('div');
row.className='layout-choice';
const name=document.createElement('span');
name.textContent=view.name;
const load=document.createElement('button');
load.type='button';
load.className='primary';
load.textContent='Restore';
load.addEventListener('click',async()=>{
load.disabled=true;
load.textContent='Restoring…';
const ok=await restoreInspectionView(view);
if(ok)$('layoutModal').classList.remove('open');
else{load.disabled=false;load.textContent='Retry';}
});
row.append(name,load);
list.appendChild(row);
});
}
}
$('layoutModal').classList.add('open');
}catch(error){
console.error('Could not load saved views:',error);
list.replaceChildren();
const message=document.createElement('p');
message.className='hint';
message.textContent='Could not load saved views: '+(error?.message||'Unknown error');
list.appendChild(message);
$('layoutModal').classList.add('open');
}finally{
button.disabled=false;
}
});

$('modalClose').onclick=()=>$('layoutModal').classList.remove('open');
$('layoutModal').addEventListener('click',event=>{
if(event.target===$('layoutModal'))$('layoutModal').classList.remove('open');
});

/* -------------------------------------------------------
   VIEWER DISPLAY UTILITIES
------------------------------------------------------- */

const mainViewer=document.querySelector('main');
const shortcutsModal=$('shortcutsModal');
const shortcutDescriptions={
isolate:'Isolate selected component',fit:'Fit model to view',toggle_lock:'Toggle part lock',
reassemble:'Reassemble model',measure:'Point-to-point measure',mode_exterior:'Exterior display',
mode_xray:'X-Ray display',mode_framework:'Framework display',show_all:'Show all components',
return:'Reassemble model',view_front:'Front camera',view_side:'Side camera',
view_top:'Top camera',view_iso:'Isometric camera',save_layout:'Save layout',
load_layout:'Load layout',toggle_snap:'Toggle part snap',toggle_fullscreen:'Toggle fullscreen view'
};
function renderShortcutGuide(){
const list=$('shortcutsList');if(!list)return;
list.innerHTML=Object.entries(shortcutDescriptions).map(([action,label])=>
'<div class="shortcut-row"><span>'+label+'</span><kbd>'+escapeHtml((userKeybinds[action]||DEFAULT_KEYBINDS[action]||'—').toUpperCase())+'</kbd></div>'
).join('');
}
window.mmRenderShortcutGuide=renderShortcutGuide;
renderShortcutGuide();
function openShortcutGuide(){renderShortcutGuide();shortcutsModal.classList.add('open');$('shortcutsClose').focus();}
function closeShortcutGuide(){shortcutsModal.classList.remove('open');$('shortcutHelpBtn').focus();}
$('shortcutHelpBtn').addEventListener('click',openShortcutGuide);
$('shortcutsClose').addEventListener('click',closeShortcutGuide);
shortcutsModal.addEventListener('click',event=>{if(event.target===shortcutsModal)closeShortcutGuide();});
async function toggleViewerFullscreen(){
try{
if(document.fullscreenElement)await document.exitFullscreen();
else await mainViewer.requestFullscreen();
}catch(error){console.warn('Fullscreen unavailable:',error);}
}
$('fullscreenBtn').addEventListener('click',toggleViewerFullscreen);
document.addEventListener('fullscreenchange',()=>{
const active=!!document.fullscreenElement;
$('fullscreenBtn').textContent=active?'×':'⛶';
$('fullscreenBtn').title=active?'Exit fullscreen':'Enter fullscreen';
$('fullscreenBtn').setAttribute('aria-label',active?'Exit fullscreen':'Enter fullscreen');
});
function closeMobilePanels(){
document.querySelector('.panel.left')?.classList.remove('mobile-open');
document.querySelector('.panel.right')?.classList.remove('mobile-open');
$('mobileControlsBtn')?.setAttribute('aria-expanded','false');
$('mobileInspectorBtn')?.setAttribute('aria-expanded','false');
}
$('mobileControlsBtn').addEventListener('click',()=>{
const panel=document.querySelector('.panel.left'),opening=!panel.classList.contains('mobile-open');
closeMobilePanels();if(opening){panel.classList.add('mobile-open');$('mobileControlsBtn').setAttribute('aria-expanded','true');}
});
$('mobileInspectorBtn').addEventListener('click',()=>{
const panel=document.querySelector('.panel.right'),opening=!panel.classList.contains('mobile-open');
closeMobilePanels();if(opening){panel.classList.add('mobile-open');$('mobileInspectorBtn').setAttribute('aria-expanded','true');}
});
window.addEventListener('resize',()=>{if(window.innerWidth>640)closeMobilePanels();});

/* -------------------------------------------------------
   KEYBOARD SHORTCUTS
------------------------------------------------------- */

window.addEventListener('keydown',event=>{
const keyPressed=event.key.toLowerCase();

// The slash key is the only keyboard control for opening and closing this guide.
if(shortcutsModal.classList.contains('open')){
if(keyPressed==='/'){
event.preventDefault();
event.stopPropagation();
event.stopImmediatePropagation();
closeShortcutGuide();
}
return;
}

const target=event.target;
if(
target instanceof HTMLElement&&
(
target.isContentEditable||
['INPUT','SELECT','TEXTAREA'].includes(target.tagName)
)
)return;

if(event.ctrlKey||event.altKey||event.metaKey||event.repeat)return;

if(keyPressed==='/'){
event.preventDefault();
openShortcutGuide();
return;
}
if(keyPressed==='escape'){
closeMobilePanels();
selectPart(-1);
clearMeasurements();

if(measureMode){
$('measureBtn').click();
}

return;
}

const matches=action=>userKeybinds[action]===keyPressed;

if(matches('isolate')&&selectedId>=0){
window.dispatchEvent(new CustomEvent('mm:viewer-feature',{detail:{feature:'isolate'}}));
isolated=!isolated;
applyVisibility();
fitView();
}else if(matches('fit')){
window.dispatchEvent(new CustomEvent('mm:viewer-feature',{detail:{feature:'fit_view'}}));
fitView();
}else if(matches('toggle_lock')){
window.dispatchEvent(new CustomEvent('mm:viewer-feature',{detail:{feature:'part_lock'}}));
setPartLock(!partLocked);
}else if(matches('reassemble')){
$('return').click();
}else if(matches('measure')){
$('measureBtn').click();
}else if(matches('show_all')){
$('showAll').click();
}else if(matches('return')){
$('return').click();
}else if(matches('save_layout')){
setViewerToolPane('views',true);
$('saveLayout').click();
}else if(matches('load_layout')){
setViewerToolPane('views',true);
$('loadLayout').click();
}else if(matches('mode_exterior')){
document.querySelector('[data-display="exterior"]').click();
}else if(matches('mode_xray')){
document.querySelector('[data-display="xray"]').click();
}else if(matches('mode_framework')){
document.querySelector('[data-display="framework"]').click();
}else if(matches('view_front')){
$('camFront').click();
}else if(matches('view_side')){
$('camSide').click();
}else if(matches('view_top')){
$('camTop').click();
}else if(matches('view_iso')){
$('camIso').click();
}else if(matches('toggle_snap')){
$('partSnap').click();
}else if(matches('toggle_fullscreen')){
window.dispatchEvent(new CustomEvent('mm:viewer-feature',{detail:{feature:'fullscreen'}}));
toggleViewerFullscreen();
}
},true);

/* -------------------------------------------------------
   CAMERA PRESETS
------------------------------------------------------- */

function getCameraFrame(){
const box=new THREE.Box3();
for(const part of parts){
if(isInnerLiningPart(part))continue;
const object=partObjects.get(part.name);
if(object&&object.visible)box.expandByObject(object);
}
if(box.isEmpty()&&gltfRoot)box.setFromObject(gltfRoot);
const size=box.getSize(new THREE.Vector3());
const center=box.getCenter(new THREE.Vector3());
const maxDim=Math.max(size.x,size.y,size.z)||1;
return {center,maxDim};
}

function setCameraPosition(direction,presetId=''){
const {center,maxDim}=getCameraFrame();
const distance=maxDim*1.65;
camera.position.copy(center).add(direction.clone().normalize().multiplyScalar(distance));
controls.target.copy(center);
camera.near=Math.max(maxDim/1500,.001);
camera.far=maxDim*80;
camera.updateProjectionMatrix();
controls.update();
 setActiveCameraPreset(presetId);
}

async function applyPreferredCameraView(){
let preferred='3quarter';
try{
const user=await getSessionUser();
const cloudCamera=user?.user_metadata?.mm_viewer_preferences?.camera;
const email=user?.email;
preferred=cloudCamera||
(email&&localStorage.getItem('mm_pref_camera_'+email))||
localStorage.getItem('mm_pref_camera')||
'3quarter';
}catch(error){console.warn('Could not read the preferred camera view:',error);}
if(preferred==='front')setCameraPosition(new THREE.Vector3(0,.10,1),'camFront');
else if(preferred==='side')setCameraPosition(new THREE.Vector3(1,.10,0),'camSide');
else if(preferred==='top')setCameraPosition(new THREE.Vector3(0,1,.01),'camTop');
else setActiveCameraPreset('camIso'); // 3/4 keeps fitView()'s initial angle and framing.
}

function setActiveCameraPreset(activeId){
['camFront','camSide','camTop','camIso'].forEach(id=>{
const button=$(id),active=id===activeId;
button.classList.toggle('active',active);
button.setAttribute('aria-pressed',String(active));
});
}

function clearActiveCameraPreset(){setActiveCameraPreset('');}

$('camFront').onclick=()=>setCameraPosition(new THREE.Vector3(0,.10,1),'camFront');
$('camSide').onclick=()=>setCameraPosition(new THREE.Vector3(1,.10,0),'camSide');
$('camTop').onclick=()=>setCameraPosition(new THREE.Vector3(0,1,.01),'camTop');
$('camIso').onclick=()=>{fitView();setActiveCameraPreset('camIso');};

const viewerPartSearch=$('viewerPartSearch');
viewerPartSearch?.addEventListener('input',()=>{
const query=viewerPartSearch.value.trim().toLocaleLowerCase();
window.mmApplyPartTreeSearch?.(query);
});

document.addEventListener('pointermove',event=>{
const target=event.target.closest?.('.viewer-workspace button:not(.mm-tree-node):not(#favoriteModelBtn),.viewer-workspace .stage-feature-banner');
if(!target)return;
const rect=target.getBoundingClientRect();
target.style.setProperty('--x',(event.clientX-rect.left)+'px');
target.style.setProperty('--y',(event.clientY-rect.top)+'px');
});

const displaySwitch=document.querySelector('.display-switch');
const displayButtons=[...(displaySwitch?.querySelectorAll('button')||[])];
const syncModeIndicator=()=>{
if(!displaySwitch||!displayButtons.length)return;
const active=displayButtons.find(button=>button.classList.contains('primary'))||displayButtons[0];
displaySwitch.style.setProperty('--mode-offset',(active.offsetLeft-displayButtons[0].offsetLeft)+'px');
displaySwitch.style.setProperty('--mode-width',active.offsetWidth+'px');
};
displayButtons.forEach(button=>button.addEventListener('click',()=>requestAnimationFrame(syncModeIndicator)));
if(displaySwitch){
new MutationObserver(syncModeIndicator).observe(displaySwitch,{subtree:true,attributes:true,attributeFilter:['class','aria-pressed']});
new ResizeObserver(syncModeIndicator).observe(displaySwitch);
requestAnimationFrame(syncModeIndicator);
}

const dock=document.querySelector('.tool-dock');
const dockHover=$('dockHover');
dock?.addEventListener('pointerover',event=>{
const button=event.target.closest?.('.dock-button');
if(!button||!dockHover)return;
const buttonRect=button.getBoundingClientRect();
const dockRect=dock.getBoundingClientRect();
dockHover.style.width=buttonRect.width+'px';
dockHover.style.transform='translateX('+(buttonRect.left-dockRect.left)+'px)';
dockHover.style.opacity='1';
});
dock?.addEventListener('pointerleave',()=>{
if(dockHover)dockHover.style.opacity='0';
});

/* -------------------------------------------------------
   CSV EXPORT
------------------------------------------------------- */

$('export').onclick=()=>{
const rows=[
[
'Component',
'Assembly',
'Length X '+measurementUnit,
'Width Y '+measurementUnit,
'Height Z '+measurementUnit,
'Triangles'
],
...parts.map(part=>[
part.name,
part.assembly,
...(part.dimensions||['','','']).map(value=>Number.isFinite(value)?Number(formatMeasurement(value)):value),
part.triangles||0
])
];

const csv=rows.map(row=>
row.map(value=>
'"'+String(value??'').replace(/"/g,'""')+'"'
).join(',')
).join('\n');

const anchor=document.createElement('a');

const url=URL.createObjectURL(
new Blob([csv],{type:'text/csv'})
);

anchor.href=url;
anchor.download='model-dimensions-'+measurementUnit+'.csv';
anchor.click();

URL.revokeObjectURL(url);
};

/* -------------------------------------------------------
   RESIZE AND RENDER LOOP
------------------------------------------------------- */

function syncStageHeaderLane(){
const header=document.querySelector('.viewer-stage .stage-header');
const stage=$('viewport');
const left=document.querySelector('.viewer-workspace .panel.left');
const right=document.querySelector('.viewer-workspace .panel.right');
if(!header||!stage||window.innerWidth<981)return;
const stageRect=stage.getBoundingClientRect();
const leftRect=left?.getBoundingClientRect(),rightRect=right?.getBoundingClientRect();
if(leftRect)header.style.left=Math.max(0,leftRect.right-stageRect.left+12)+'px';
if(rightRect)header.style.right=Math.max(0,stageRect.right-rightRect.left+12)+'px';
}
function syncStageHeaderControls(){
const header=document.querySelector('.viewer-stage .stage-header');
if(!header||window.innerWidth<981)return;
header.style.display='flex';header.style.alignItems='center';header.style.justifyContent='center';
header.style.gap=window.innerWidth<1240?'6px':'8px';
}
const resizeObserver=new ResizeObserver(()=>{
const width=viewport.clientWidth;
const height=viewport.clientHeight;

if(!width||!height)return;

renderer.setSize(width,height,false);
syncStageHeaderLane();
syncStageHeaderControls();
camera.aspect=width/height;
camera.updateProjectionMatrix();
const narrow=width/height<.9;
if(narrow!==lastCameraIsNarrow&&gltfRoot){lastCameraIsNarrow=narrow;fitView();}
});

resizeObserver.observe(viewport);

renderer.setAnimationLoop(time=>{
if(focusTransition){
const raw=focusTransition.duration?Math.min(1,(time-focusTransition.start)/focusTransition.duration):1;
const eased=raw>=1?1:1-Math.pow(1-raw,3);
camera.position.lerpVectors(focusTransition.fromPosition,focusTransition.toPosition,eased);
controls.target.lerpVectors(focusTransition.fromTarget,focusTransition.toTarget,eased);
if(raw>=1)focusTransition=null;
}
controls.update();
animateExplodedView(time);
if(!reducedMotion&&pulseMaterials.size){
const pulse=.30+.18*(.5+.5*Math.sin(time*.0045));
pulseMaterials.forEach(material=>{material.emissiveIntensity=pulse;});
}
renderer.render(scene,camera);
});


