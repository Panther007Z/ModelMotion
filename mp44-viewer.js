/* Extracted from mclaren-mp4-4.html; original inline script preserved verbatim. */

import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';

const stage=document.querySelector('.hero-stage');
const canvas=document.getElementById('vehiclePreviewCanvas');
const loading=document.getElementById('previewLoading');
const loadButton=document.getElementById('previewLoadButton');
if(stage&&canvas){
  let renderer,scene,camera,controls,frameId,started=false,paused=false;
  const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const connection=navigator.connection||navigator.mozConnection||navigator.webkitConnection;
  const lowBandwidth=!!(connection&&(connection.saveData||connection.effectiveType==='slow-2g'||connection.effectiveType==='2g'));
  const setLoading=(message,loaded=false)=>{
    if(!loading)return;
    loading.textContent=message;
    loading.classList.toggle('loaded',loaded);
  };
  const fallbackImage=document.getElementById('vehicleImage');
  const rotationToggle=document.getElementById('rotationToggle');
  const setRotationToggle=(enabled)=>{
    if(!rotationToggle)return;
    rotationToggle.dataset.state=enabled?'on':'off';
    rotationToggle.setAttribute('aria-pressed',String(enabled));
    rotationToggle.setAttribute('aria-label',`Automatic rotation ${enabled?'on':'off'}. Activate to ${enabled?'pause':'resume'} rotation.`);
    const state=rotationToggle.querySelector('[data-rotation-state]');
    if(state)state.textContent=enabled?'ON':'OFF';
  };
  const showFallback=()=>{
    setLoading('3D PREVIEW UNAVAILABLE');
    canvas.style.display='none';
    const fallback=document.getElementById('vehicleImage');
    if(fallback)fallback.classList.add('preview-fallback');
  };
  const startPreview=()=>{
    if(started)return;
    started=true;
    if(loadButton)loadButton.hidden=true;
    try{
      renderer=new THREE.WebGLRenderer({canvas,antialias:false,alpha:true,powerPreference:'high-performance'});
      renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.1));
      renderer.setClearColor(0x000000,0);
      renderer.outputColorSpace=THREE.SRGBColorSpace;
      renderer.toneMapping=THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure=1.22;
      scene=new THREE.Scene();
      camera=new THREE.PerspectiveCamera(36,1,.01,100);
      camera.position.set(2.82,1.26,3.08);
      scene.add(new THREE.HemisphereLight(0xeaf2ff,0x303744,2.15));
      scene.add(new THREE.AmbientLight(0xffffff,.5));
      const key=new THREE.DirectionalLight(0xffffff,4.8);key.position.set(3.5,5.5,4.5);scene.add(key);
      const fill=new THREE.DirectionalLight(0xd5e2ff,2.9);fill.position.set(-4,2.6,3);scene.add(fill);
      const rim=new THREE.DirectionalLight(0xffffff,4.2);rim.position.set(0,3.8,-5);scene.add(rim);
      const low=new THREE.DirectionalLight(0xf1f4ff,1.55);low.position.set(-2,-3,4);scene.add(low);
      const front=new THREE.DirectionalLight(0xffffff,1.35);front.position.set(0,1.1,6);scene.add(front);
      controls=new OrbitControls(camera,canvas);
      controls.enableDamping=true;
      controls.dampingFactor=.06;
      controls.enablePan=false;
      controls.enableZoom=false;
      controls.autoRotate=!reducedMotion;
      controls.autoRotateSpeed=.48;
      setRotationToggle(controls.autoRotate);
      rotationToggle?.addEventListener('click',()=>{
        controls.autoRotate=!controls.autoRotate;
        setRotationToggle(controls.autoRotate);
      });
      controls.minPolarAngle=Math.PI*.22;
      controls.maxPolarAngle=Math.PI*.72;
      controls.target.set(0,0,0);
      const resize=()=>{
        if(!renderer||!camera)return;
        const rect=canvas.getBoundingClientRect();
        const width=Math.max(1,rect.width),height=Math.max(1,rect.height);
        renderer.setSize(width,height,false);
        camera.aspect=width/height;
        camera.updateProjectionMatrix();
      };
      const resizeObserver=new ResizeObserver(resize);resizeObserver.observe(canvas);resize();
      const loader=new GLTFLoader();
      loader.load('./mclaren-mp4-4.glb',gltf=>{
        const model=gltf.scene;
        model.traverse(object=>{
          const objectName=(object.name||'').trim();
          const normalizedName=objectName.replace(/[\s_.-]+/g,'').toLowerCase();
          const isFrameworkPart=
            /framework|temporarysupport|displaystand|structuralsupport|supportframe/.test(normalizedName)||
            /^r(?:0?[1-9]|[12]\d|3[01])/.test(normalizedName)||
            /^floorboard/.test(normalizedName);
          if(isFrameworkPart){
            object.visible=false;
            object.traverse(child=>{child.visible=false;});
            return;
          }
          if(object.isMesh){
            object.frustumCulled=true;
            const materials=Array.isArray(object.material)?object.material:[object.material];
            materials.forEach(material=>{
              if(!material)return;
              material.side=THREE.DoubleSide;
              if(/windscreen|windshield|glass.?cover/i.test(objectName)||/windscreen|windshield/i.test(material.name||'')){
                material.transparent=true;
                material.opacity=.12;
                material.depthWrite=false;
                material.roughness=.035;
                material.metalness=0;
                if(material.color)material.color.setRGB(1,1,1);
                if('transmission' in material){
                  material.transmission=.72;
                  material.ior=1.46;
                  material.thickness=.012;
                }
              }
              material.needsUpdate=true;
            });
          }
        });
        model.updateMatrixWorld(true);
        const bounds=new THREE.Box3();
        model.traverse(object=>{
          if(object.isMesh&&object.visible)bounds.union(new THREE.Box3().setFromObject(object));
        });
        const center=bounds.getCenter(new THREE.Vector3());
        const size=bounds.getSize(new THREE.Vector3());
        const maxDimension=Math.max(size.x,size.y,size.z)||1;
        model.position.sub(center);
        model.scale.setScalar(3.58/maxDimension);
        scene.add(model);
        controls.target.set(0,0,0);
        camera.position.set(2.82,1.26,3.08);
        camera.lookAt(0,0,0);
        controls.update();
        stage.classList.add('preview-ready');
        if(rotationToggle)rotationToggle.hidden=false;
        if(fallbackImage)fallbackImage.classList.remove('preview-fallback');
        setLoading('',true);
      },event=>{
        if(event.total>0)setLoading('LOADING 360° PREVIEW · '+Math.min(100,Math.round(event.loaded/event.total*100))+'%');
        else setLoading('LOADING 360° PREVIEW');
      },error=>{
        console.error('ModelMotion 3D preview failed to load:',error);
        showFallback();
      });
      let stageInView=true;
      const stageObserver=new IntersectionObserver(entries=>{
        stageInView=entries.some(entry=>entry.isIntersecting);
        if(stageInView&&!paused)animate();
        else cancelAnimationFrame(frameId);
      },{threshold:.01});
      stageObserver.observe(stage);
      const animate=()=>{
        if(paused||!stageInView)return;
        cancelAnimationFrame(frameId);
        frameId=requestAnimationFrame(animate);
        controls.update();
        renderer.render(scene,camera);
      };
      const setPaused=()=>{
        paused=document.hidden;
        if(paused)cancelAnimationFrame(frameId);
        else if(started)animate();
      };
      document.addEventListener('visibilitychange',setPaused);
      animate();
    }catch(error){
      console.error('Could not initialise the 3D preview:',error);
      showFallback();
    }
  };
  if(loadButton){
    loadButton.addEventListener('click',startPreview);
    if(lowBandwidth)loadButton.hidden=false;
  }
  if(lowBandwidth){
    setLoading('360° PREVIEW AVAILABLE ON REQUEST',true);
  }else{
    const schedule=()=>{
      if('requestIdleCallback' in window)requestIdleCallback(()=>startPreview(),{timeout:2800});
      else setTimeout(startPreview,1100);
    };
    if('IntersectionObserver' in window){
      const intersection=new IntersectionObserver(entries=>{
        if(entries.some(entry=>entry.isIntersecting)){intersection.disconnect();schedule();}
      },{rootMargin:'60px'});
      intersection.observe(stage);
    }else schedule();
  }
}
