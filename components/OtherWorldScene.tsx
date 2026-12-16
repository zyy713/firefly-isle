'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { CameraCommand } from './ForestScene';
import { createJDWorld, createTencentWorld, type WorldModel } from './other-world-models';
import {createWorldSetting} from './world-setting';
import {createSchoolWorld} from './school-world';
import {WORLD_LANDMARKS,type WorldLandmarkLabel} from '../lib/world-landmarks';
import { CAMPUS4_PHOTOS } from '../lib/campus-photos';
import {worldPixelRatio,jdCameraDepth} from '../lib/world-rendering';

type Props = {
  worldId: 'jd' | 'tencent' | 'school';
  onLandmarks?:(labels:WorldLandmarkLabel[])=>void;
  cameraCommand?: CameraCommand;
  onReady: () => void;
  onReturn: () => void;
  onPosition?: (x: number, z: number) => void;
  reducedMotion: boolean;
  paused?: boolean;
  onLandmarkOpen?: (id:string,page?:number) => void;
  onPhotoOpen?: (index:number) => void;
  photoFocusRequest?: number;
};

function portalTexture() {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 256;
  const context = canvas.getContext('2d')!;
  const gradient = context.createRadialGradient(128, 135, 6, 128, 128, 128);
  gradient.addColorStop(0, 'rgba(192,227,207,0.94)');
  gradient.addColorStop(0.48, 'rgba(83,145,140,0.92)');
  gradient.addColorStop(0.88, 'rgba(40,85,96,0.95)');
  gradient.addColorStop(1, 'rgba(25,63,80,1)');
  context.fillStyle = gradient; context.fillRect(0, 0, 256, 256);
  // A quiet echo of the forest on the other side of the door.
  context.fillStyle = 'rgba(26,73,70,0.5)';
  for (const [x, y, h] of [[33, 218, 100], [71, 233, 134], [194, 228, 130], [230, 228, 170]]) {
    context.beginPath(); context.moveTo(x - 34, y); context.lineTo(x, y - h); context.lineTo(x + 34, y); context.fill();
  }
  context.fillStyle = '#f4f3ca';
  for (const [x, y, size] of [[91, 153, 2], [157, 193, 2], [131, 122, 1.5], [58, 205, 1.5]]) {
    context.beginPath(); context.arc(x, y, size, 0, Math.PI * 2); context.fill();
  }
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function returnLabel() {
  const canvas = document.createElement('canvas'); canvas.width = 384; canvas.height = 96;
  const context = canvas.getContext('2d')!;
  context.fillStyle = 'rgba(247,250,244,0.95)';
  context.beginPath(); context.roundRect(16, 16, 352, 64, 32); context.fill();
  context.fillStyle = '#375664'; context.font = '500 27px system-ui, sans-serif';
  context.textAlign = 'center'; context.textBaseline = 'middle'; context.fillText('返回萤屿  ↗', 192, 48);
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export default function OtherWorldScene(props: Props) {
  const mount = useRef<HTMLDivElement>(null);
  const live = useRef(props); live.current = props;
  const cameraAction = useRef<((command: CameraCommand) => void) | null>(null);
  const photoFocusAction = useRef<(() => void) | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => { if (props.photoFocusRequest) photoFocusAction.current?.(); }, [props.photoFocusRequest]);
  useEffect(() => { if (props.cameraCommand) cameraAction.current?.(props.cameraCommand); }, [props.cameraCommand]);
  useEffect(() => { if (controlsRef.current) controlsRef.current.enabled = !props.paused; }, [props.paused]);

  useEffect(() => {
    const host = mount.current;
    if (!host) return;
    setFailed(false);
    let disposed=false,renderRequested=true;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); }
    catch { setFailed(true); live.current.onReady(); return; }
    const isJD=props.worldId==='jd';
    renderer.setPixelRatio(worldPixelRatio(props.worldId,host.clientWidth,host.clientHeight,window.devicePixelRatio));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = .88;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.autoUpdate=!isJD;renderer.shadowMap.needsUpdate=true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor('#d7eaf4');
    const canvas = renderer.domElement;
    canvas.style.cssText = 'width:100%;height:100%;display:block;touch-action:none;outline:none;';
    canvas.tabIndex = 0;
    canvas.setAttribute('aria-label', `${props.worldId === 'jd' ? '京东总部' : props.worldId==='school'?'中国传媒大学':'腾讯企鹅岛'}日间漫游，点击地面前行，拖动环视，滚轮缩放`);
    host.appendChild(canvas);

    const scene = new THREE.Scene();
    let model: WorldModel;
    try { model = props.worldId === 'jd' ? createJDWorld() : props.worldId==='school'?createSchoolWorld():createTencentWorld(); }
    catch (error) {
      console.error('Unable to prepare the daylight world.', error);
      renderer.dispose(); canvas.remove(); setFailed(true); live.current.onReady(); return;
    }
    scene.add(model.group);
    const setting=createWorldSetting(props.worldId);scene.add(setting.group);scene.environment=setting.environment;scene.environmentIntensity=.30;
    const stoneTargets:THREE.Object3D[]=[];
    if(props.worldId==='school')model.group.traverse(object=>{if(typeof object.userData.landmarkId==='string')stoneTargets.push(object);});
    const photoTargets=model.photoGallery?.exhibits.map(entry=>entry.group)??[];
    if(model.photoGallery){
      const loader=new THREE.TextureLoader();
      for(const entry of model.photoGallery.exhibits){
        const texture=loader.load(CAMPUS4_PHOTOS[entry.index].preview,loaded=>{if(disposed)loaded.dispose();else renderRequested=true;});
        texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
        entry.image.material.map=texture;entry.image.material.needsUpdate=true;
      }
    }
    const accent = props.worldId === 'jd' ? '#ec775f' : '#54abc6';
    const camera = new THREE.PerspectiveCamera(44, 1, (isJD||props.worldId==='school')?.45:.12, isJD?1200:6000);
    const baseTarget = model.camera.target.clone();
    const baseOffset = model.camera.position.clone().sub(baseTarget);
    const fog = new THREE.Fog(props.worldId==='school'?'#eddab8':'#dbeaf0', baseOffset.length() * 0.95, baseOffset.length() * 4.2);
    scene.fog = fog;
    camera.position.copy(model.camera.position); camera.lookAt(baseTarget);
    const controls = new OrbitControls(camera, canvas); controlsRef.current = controls;
    controls.target.copy(baseTarget); controls.enableDamping = true; controls.dampingFactor = 0.075;
    controls.rotateSpeed = 0.52; controls.zoomSpeed = 0.85; controls.enablePan = false;
    controls.minDistance = 8; controls.maxDistance = 600;
    controls.minPolarAngle = 0.12; controls.maxPolarAngle = Math.PI / 2 - 0.12;
    controls.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE };
    controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
    controls.enabled = !live.current.paused; controls.update();

    scene.add(new THREE.HemisphereLight(props.worldId==='school'?'#ffe6dc':'#d7edff', '#899792', 1.25));
    const sun = new THREE.DirectionalLight(props.worldId==='school'?'#ffca8e':'#fff0dc',props.worldId==='school'?3.35:3.20);
    sun.target.position.copy(model.focus);sun.position.copy(model.focus).add(props.worldId==='school'?new THREE.Vector3(-83,35,17):isJD?new THREE.Vector3(-135,145,92):new THREE.Vector3(-67,87,40));
    const shadowSize=window.matchMedia('(max-width:700px)').matches?1024:2048;
    sun.castShadow = true; sun.shadow.mapSize.set(shadowSize, shadowSize);
    const span = isJD?151:props.worldId==='school'?52:59;
    Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 1, far: isJD?430:240 });
    sun.shadow.normalBias = 0.06; sun.shadow.bias = -0.00015;
    sun.shadow.camera.updateProjectionMatrix(); scene.add(sun, sun.target);
    const fill = new THREE.DirectionalLight('#ccdeff', 0.36); fill.position.set(50, 30, -60); scene.add(fill);
    const skyTime={value:0};
    const sky = new THREE.Mesh(new THREE.SphereGeometry(2500, 32, 20), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, toneMapped: false,fog:false,
      uniforms: { uSun:{value:sun.position.clone().sub(model.focus).normalize()},uTime:skyTime,top: { value: new THREE.Color(props.worldId==='school'?'#837fa2':'#377abe') }, horizon: { value: new THREE.Color(props.worldId==='school'?'#ffcb90':'#d6ecff') } },
      vertexShader: 'varying vec3 vDirection;void main(){vDirection=position;vec4 clip=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=clip.xyww;}',
      fragmentShader: `varying vec3 vDirection;uniform vec3 top;uniform vec3 uSun;uniform vec3 horizon;uniform float uTime;
        float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
        float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
        float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=noise(p)*a;p=p*2.03+vec2(13.7,9.2);a*=.5;}return v;}
        void main(){vec3 d=normalize(vDirection);float h=pow(max(d.y,0.),.48);vec3 color=mix(horizon,top,h);
          vec2 p=d.xz/max(.20,d.y+.32)*2.5+vec2(uTime*.0018,0.);
          float cloud=smoothstep(.47,.72,fbm(p*vec2(1.,2.55)))*smoothstep(.0,.13,d.y);
          color=mix(color,mix(horizon,vec3(.99,.97,.94),.65),cloud*.80);
          float l=max(dot(d,uSun),0.); float sun=pow(l,44.)*.68+pow(l,540.)*.91+smoothstep(.99975,.99988,l)*2.;
          color+=vec3(.35,.29,.16)*sun;gl_FragColor=vec4(color,1.);
          #include <colorspace_fragment>
        }`,
    }));
    sky.name='Airy daylight sky with drifting high clouds';
    sky.renderOrder = -2; scene.add(sky);

    const player = new THREE.Vector3(model.spawn.x, 0.14, model.spawn.z);
    const traveler = new THREE.Group();
    const coat = new THREE.MeshStandardMaterial({ color: '#ebe4ca', roughness: 0.9 });
    const forestGreen = new THREE.MeshStandardMaterial({ color: '#507568', roughness: 0.85 });
    const backpackMaterial = new THREE.MeshStandardMaterial({ color: accent, roughness: 0.75 });
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.64, 9), coat); body.position.y = 0.48;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 9), new THREE.MeshStandardMaterial({ color: '#dab99d', roughness: 0.85 })); head.position.y = 0.98;
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.22, 10), forestGreen); hat.position.y = 1.18;
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.035, 16), forestGreen); brim.position.y = 1.08;
    const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.36, 0.16), backpackMaterial); backpack.position.set(0, 0.65, 0.2);
    const boots = new THREE.MeshStandardMaterial({ color: '#515d5b', roughness: 1 });
    const feet = [-1, 1].map(side => { const foot = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), boots); foot.scale.z = 1.4; foot.position.set(side * 0.13, 0.09, 0); traveler.add(foot); return foot; });
    traveler.add(body, head, hat, brim, backpack);
    traveler.traverse(object => { if (object instanceof THREE.Mesh) object.castShadow = true; });
    traveler.position.copy(player); scene.add(traveler);
    const ringMaterial = new THREE.MeshBasicMaterial({ color: accent, side: THREE.DoubleSide, transparent: true, opacity: 0.8 });
    const footRing = new THREE.Mesh(new THREE.RingGeometry(0.38, 0.43, 40), ringMaterial);
    footRing.rotation.x = -Math.PI / 2; footRing.position.y = 0.015; traveler.add(footRing);
    const goalMarker = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.4, 40), new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.7, side: THREE.DoubleSide }));
    goalMarker.rotation.x = -Math.PI / 2; goalMarker.visible = false; scene.add(goalMarker);

    const portal = new THREE.Group();
    const portalPosition = new THREE.Vector3(model.spawn.x, 0, Math.min(model.spawn.z + 4.4, model.bounds.maxZ - 1.7));
    portal.position.copy(portalPosition);
    const portalBase = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.95, 0.16, 48), new THREE.MeshStandardMaterial({ color: '#ecefe5', roughness: 0.8 }));
    portalBase.position.y = 0.08; portalBase.receiveShadow = true; portal.add(portalBase);
    const portalRim = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.075, 12, 64), new THREE.MeshStandardMaterial({ color: '#f9fff3', emissive: '#b8dcd1', emissiveIntensity: 0.28, roughness: 0.32, metalness: 0.18 }));
    portalRim.position.y = 1.58; portalRim.castShadow = !isJD; portal.add(portalRim);
    const portalImage = portalTexture();
    const portalFace = new THREE.Mesh(new THREE.CircleGeometry(1.27, 64), new THREE.MeshBasicMaterial({ map: portalImage, side: THREE.DoubleSide, transparent: true, opacity: 0.96 }));
    portalFace.position.y = 1.58; portal.add(portalFace);
    const portalHalo = new THREE.Mesh(new THREE.TorusGeometry(1.47, 0.018, 6, 64), new THREE.MeshBasicMaterial({ color: '#b8d9cc', transparent: true, opacity: 0.45 }));
    portalHalo.position.y = 1.58; portal.add(portalHalo);
    const labelImage = returnLabel();
    const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelImage, transparent: true, depthWrite: false }));
    label.position.y = 3.45; label.scale.set(3.7, 0.925, 1); portal.add(label); scene.add(portal);

    const keys = new Set<string>();
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const raycaster = new THREE.Raycaster();
    let goal: THREE.Vector3 | null = null;
    let frame = 0, lastEmit = -1, blockedFor = 0;
    let mobilePull = 1, customized = false, immersive = false;
    const previousPlayer = player.clone();
    const bounds = model.bounds;
    const collisions = model.collisionBoxes ?? [];
    const allowed = (x: number, z: number) => {
      if (x < bounds.minX + 0.32 || x > bounds.maxX - 0.32 || z < bounds.minZ + 0.32 || z > bounds.maxZ - 0.32) return false;
      if (model.isWalkable && !model.isWalkable(x, z)) return false;
      return !collisions.some(box => x > box.minX - 0.3 && x < box.maxX + 0.3 && z > box.minZ - 0.3 && z < box.maxZ + 0.3);
    };
    const move = (dx: number, dz: number) => {
      const beforeX = player.x, beforeZ = player.z;
      if (allowed(player.x + dx, player.z + dz)) { player.x += dx; player.z += dz; }
      else {
        if (allowed(player.x + dx, player.z)) player.x += dx;
        if (allowed(player.x, player.z + dz)) player.z += dz;
      }
      return Math.hypot(player.x - beforeX, player.z - beforeZ);
    };
    const clearGoal = () => { goal = null; goalMarker.visible = false; blockedFor = 0; };
    const keydown = (event: KeyboardEvent) => {
      if (live.current.paused || (event.target as HTMLElement)?.closest('input,textarea,select,[contenteditable="true"]')) return;
      const key = event.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
        event.preventDefault(); keys.add(key);
      }
    };
    const keyup = (event: KeyboardEvent) => keys.delete(event.key.toLowerCase());
    const blur = () => { keys.clear(); pointers.clear(); gestureMoved = true; };
    window.addEventListener('keydown', keydown); window.addEventListener('keyup', keyup); window.addEventListener('blur', blur);
    const pointers = new Map<number, { x: number; y: number }>();
    let gestureMoved = false, gestureMulti = false;
    const pointerdown = (event: PointerEvent) => {
      if (pointers.size === 0) { gestureMoved = false; gestureMulti = false; }
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pointers.size > 1) gestureMulti = true;
    };
    const pointermove = (event: PointerEvent) => {
      const origin = pointers.get(event.pointerId);
      if (origin && Math.hypot(event.clientX - origin.x, event.clientY - origin.y) > 6) {
        gestureMoved = true;
        if (!live.current.paused) customized = true;
      }
    };
    const pointercancel = (event: PointerEvent) => { gestureMoved = true; pointers.delete(event.pointerId); };
    const pointerup = (event: PointerEvent) => {
      const origin = pointers.get(event.pointerId);
      const tap = !!origin && pointers.size === 1 && !gestureMoved && !gestureMulti && event.button === 0 && Math.hypot(event.clientX - origin.x, event.clientY - origin.y) <= 6;
      pointers.delete(event.pointerId);
      if (live.current.paused || !tap) return;
      controls.update(); camera.updateMatrixWorld();
      const rect = canvas.getBoundingClientRect();
      raycaster.setFromCamera(new THREE.Vector2((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - rect.top) / rect.height * 2), camera);
      const stoneHit=stoneTargets.length?raycaster.intersectObjects(stoneTargets)[0]:undefined;
      if(stoneHit){
        const nearest=raycaster.intersectObject(model.group,true)[0];
        if(!nearest||stoneHit.distance<=nearest.distance+.025){
          clearGoal();keys.clear();live.current.onLandmarkOpen?.(stoneHit.object.userData.landmarkId,stoneHit.object.userData.artPage);return;
        }
      }
      const photoHit=photoTargets.length?raycaster.intersectObjects(photoTargets,true)[0]:undefined;
      if(photoHit){
        const nearest=raycaster.intersectObject(model.group,true)[0];
        if(!nearest||photoHit.distance<=nearest.distance+.025){
          let target:THREE.Object3D|null=photoHit.object;
          while(target&&typeof target.userData.photoIndex!=='number')target=target.parent;
          if(target){clearGoal();keys.clear();live.current.onPhotoOpen?.(target.userData.photoIndex);return;}
        }
      }
      const portalHit = raycaster.intersectObject(portal, true)[0];
      if (portalHit) {
        if (Math.hypot(player.x - portalPosition.x, player.z - portalPosition.z) < 3) {
          clearGoal(); live.current.onReturn(); return;
        }
        const front = new THREE.Vector3(Math.sin(portal.rotation.y), 0, Math.cos(portal.rotation.y)).multiplyScalar(1.9).add(portalPosition);
        if (allowed(front.x, front.z)) goal = front;
        else if (allowed(portalPosition.x, portalPosition.z)) goal = portalPosition.clone();
      } else {
        const hit = new THREE.Vector3();
        if (!raycaster.ray.intersectPlane(groundPlane, hit) || !allowed(hit.x, hit.z)) return;
        goal = hit;
      }
      if (goal) { blockedFor = 0; goalMarker.position.set(goal.x, 0.045, goal.z); goalMarker.visible = true; }
    };
    const wheel = () => { if (!live.current.paused) customized = true; };
    canvas.addEventListener('pointerdown', pointerdown, true);
    canvas.addEventListener('pointermove', pointermove, true);
    canvas.addEventListener('pointerup', pointerup, true);
    canvas.addEventListener('pointercancel', pointercancel, true);
    canvas.addEventListener('wheel', wheel, { passive: true });
    const clearInertia = () => { controls.enableDamping = false; controls.update(); controls.enableDamping = true; };
    const fitOverview = (resetTarget = false) => {
      clearInertia();
      if (resetTarget) controls.target.copy(baseTarget);
      camera.position.copy(controls.target).addScaledVector(baseOffset, mobilePull);
      controls.update(); camera.updateMatrixWorld();
    };
    cameraAction.current = (command: CameraCommand) => {
      renderRequested=true;clearInertia(); previousPlayer.copy(player);
      if (command.action === 'reset' || command.action === 'overview') {
        customized = false; immersive = false; fitOverview(true); return;
      }
      customized = true;
      if (command.action === 'immersive') {
        immersive = true;
        const offset = new THREE.Vector3().setFromSpherical(new THREE.Spherical(22, 1.12, controls.getAzimuthalAngle()));
        controls.target.set(player.x, 1.1, player.z); camera.position.copy(controls.target).add(offset);
      } else {
        const offset = camera.position.clone().sub(controls.target);
        const radius = THREE.MathUtils.clamp(offset.length() * (command.action === 'in' ? 0.8 : 1.25), controls.minDistance, controls.maxDistance);
        camera.position.copy(controls.target).add(offset.setLength(radius));
      }
      controls.update(); camera.updateMatrixWorld();
    };
    photoFocusAction.current=()=>{
      const gallery=model.photoGallery;if(!gallery)return;renderRequested=true;
      clearGoal();keys.clear();clearInertia();customized=true;immersive=false;
      if(allowed(gallery.arrival.x,gallery.arrival.z))player.set(gallery.arrival.x,.14,gallery.arrival.z);
      traveler.position.copy(player);previousPlayer.copy(player);if(isJD)renderer.shadowMap.needsUpdate=true;
      const offset=gallery.camera.position.clone().sub(gallery.camera.target);
      controls.target.copy(gallery.camera.target);camera.position.copy(controls.target).addScaledVector(offset,Math.max(1,1.25/camera.aspect));
      controls.update();camera.updateMatrixWorld();canvas.focus();
    };
    const resize = () => {
      const width = host.clientWidth, height = host.clientHeight;
      if (!width || !height) return;renderRequested=true;
      renderer.setPixelRatio(worldPixelRatio(props.worldId,width,height,window.devicePixelRatio));
      renderer.setSize(width, height); camera.aspect = width / height;
      mobilePull = Math.max(1, 1.07 / camera.aspect);
      controls.maxDistance = props.worldId==='school'?baseOffset.length()*mobilePull*1.18:Math.max(360,baseOffset.length()*mobilePull*1.7);
      if(isJD){const depth=jdCameraDepth(camera.position.distanceTo(controls.target),controls.maxDistance);camera.near=depth.near;camera.far=depth.far;}
      else camera.far = Math.max(6000,controls.maxDistance + 700);
      fog.near = baseOffset.length() * mobilePull * 0.95;
      fog.far = baseOffset.length() * mobilePull * 4.2;
      if (!customized) fitOverview();
      camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    };
    const observer = new ResizeObserver(resize); observer.observe(host); resize();
    if (live.current.cameraCommand) cameraAction.current(live.current.cameraCommand);
    if (live.current.photoFocusRequest) photoFocusAction.current();
    const clock = new THREE.Clock();
    let previousTime = 0, motionTime = 0, notified = false, wasWalking=false;
    const direction = new THREE.Vector3(), forward = new THREE.Vector3(), right = new THREE.Vector3(),follow=new THREE.Vector3();
    const landmarks=WORLD_LANDMARKS.filter(l=>l.world===props.worldId).map(l=>({point:new THREE.Vector3(l.x,l.y,l.z),label:{id:l.id,x:0,y:0,visible:false}}));
    const projected=new THREE.Vector3();
    const labelFrames=landmarks.map(l=>l.label);
    const fineFins:THREE.Object3D[]=[];
    if(isJD){
      model.group.traverse(o=>{o.updateMatrix();o.matrixAutoUpdate=false;if(o.name==='jd-silver-window-fins'||o.name==='jd-side-window-fins'){o.visible=false;fineFins.push(o);}});
      setting.group.traverse(o=>{o.updateMatrix();o.matrixAutoUpdate=false;});
      scene.matrixAutoUpdate=false;
    }
    const animate = () => {
      if (disposed) return;
      frame = requestAnimationFrame(animate);
      const time = clock.getElapsedTime(), delta = Math.min(time - previousTime, 0.05); previousTime = time;
      const current = live.current; controls.enabled = !current.paused;
      if (current.paused) keys.clear();
      if (!current.paused) {
        direction.set(0, 0, 0);
        camera.getWorldDirection(forward); forward.y = 0; forward.normalize(); right.copy(forward).cross(camera.up).normalize();
        if (keys.has('w') || keys.has('arrowup')) direction.add(forward);
        if (keys.has('s') || keys.has('arrowdown')) direction.sub(forward);
        if (keys.has('a') || keys.has('arrowleft')) direction.sub(right);
        if (keys.has('d') || keys.has('arrowright')) direction.add(right);
        let walking = false;
        if (direction.lengthSq() > 0) {
          clearGoal(); direction.normalize(); walking = move(direction.x * delta * 5.2, direction.z * delta * 5.2) > 0.0001;
        } else if (goal) {
          direction.copy(goal).sub(player); direction.y = 0;
          const distance = direction.length();
          if (distance < 0.12) clearGoal();
          else {
            direction.normalize(); const step = Math.min(distance, delta * 5.2);
            walking = move(direction.x * step, direction.z * step) > 0.0001;
            blockedFor = walking ? 0 : blockedFor + delta;
            if (blockedFor > 0.28) clearGoal();
          }
        }
        if (walking) {
          const desired = Math.atan2(direction.x, direction.z);
          traveler.rotation.y += Math.atan2(Math.sin(desired - traveler.rotation.y), Math.cos(desired - traveler.rotation.y)) * (1 - Math.exp(-delta * 13));
        }
        player.y=.14+(props.worldId==='school'?(()=>{const r=Math.hypot(player.x-2,player.z-9);return r<6.7?.4:r<7.7?.29:r<8.8?.15:0})():0);traveler.position.copy(player);
        if (!current.reducedMotion && walking) {
          traveler.position.y += Math.sin(time * 16) * 0.04;
          feet.forEach((foot, index) => { foot.position.z = Math.sin(time * 16 + index * Math.PI) * 0.12; });
        } else feet.forEach(foot => { foot.position.z = 0; });
        follow.copy(player).sub(previousPlayer).multiplyScalar(immersive ? 1 : 0.28);
        camera.position.add(follow); controls.target.add(follow); previousPlayer.copy(player);
        controls.update(delta);
        if(isJD){
          if(walking||wasWalking)renderer.shadowMap.needsUpdate=true;wasWalking=walking;
        }
        if (!current.reducedMotion) motionTime += delta;
        model.update(motionTime);setting.update(motionTime);
        skyTime.value=motionTime;
        portal.rotation.y = Math.atan2(camera.position.x - portalPosition.x, camera.position.z - portalPosition.z);
        const close = Math.hypot(player.x - portalPosition.x, player.z - portalPosition.z) < 3;
        portalHalo.scale.setScalar(1 + (current.reducedMotion ? 0 : Math.sin(motionTime * 1.8) * 0.025));
        (portalRim.material as THREE.MeshStandardMaterial).emissiveIntensity = close ? 0.65 : 0.28;
        (portalHalo.material as THREE.MeshBasicMaterial).opacity = close ? 0.85 : 0.45;
      }
      if(isJD){
        const distance=camera.position.distanceTo(controls.target),depth=jdCameraDepth(distance,controls.maxDistance);
        if(Math.abs(camera.near-depth.near)>.0001||camera.far!==depth.far){camera.near=depth.near;camera.far=depth.far;camera.updateProjectionMatrix();}
        for(const fin of fineFins){if(distance<75)fin.visible=true;else if(distance>95)fin.visible=false;}
      }
      sky.position.copy(camera.position); camera.updateMatrixWorld();
      if (time - lastEmit > 0.1) { lastEmit = time; current.onPosition?.(player.x, player.z); }
      if(!current.paused||!notified||renderRequested){for(const entry of landmarks){const p=projected.copy(entry.point).project(camera),label=entry.label;label.x=(p.x*.5+.5)*host.clientWidth;label.y=(-.5*p.y+.5)*host.clientHeight;label.visible=p.z>-1&&p.z<1&&Math.abs(p.x)<1.1&&Math.abs(p.y)<1.1;}current.onLandmarks?.(labelFrames);}
      if(!current.paused||!notified||renderRequested){renderer.render(scene, camera);renderRequested=false;}
      if (!notified) { notified = true; current.onReady(); }
    };
    animate();

    return () => {
      disposed = true; cancelAnimationFrame(frame); observer.disconnect();
      photoFocusAction.current=null;cameraAction.current = null; controlsRef.current = null; controls.dispose();
      window.removeEventListener('keydown', keydown); window.removeEventListener('keyup', keyup); window.removeEventListener('blur', blur);
      canvas.removeEventListener('pointerdown', pointerdown, true); canvas.removeEventListener('pointermove', pointermove, true);
      canvas.removeEventListener('pointerup', pointerup, true); canvas.removeEventListener('pointercancel', pointercancel, true); canvas.removeEventListener('wheel', wheel);
      scene.remove(setting.group);scene.environment=null;setting.dispose();
      if(model.dispose){scene.remove(model.group);try{model.dispose()}catch{}}
      const geometries = new Set<THREE.BufferGeometry>(), materials = new Set<THREE.Material>(), textures = new Set<THREE.Texture>();
      scene.traverse(object => {
        const mesh = object as THREE.Mesh;
        if (mesh instanceof THREE.InstancedMesh) mesh.dispose();
        if (mesh.geometry) geometries.add(mesh.geometry);
        if (!mesh.material) return;
        for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
          materials.add(material);
          for (const value of Object.values(material)) if (value instanceof THREE.Texture) textures.add(value);
          if (material instanceof THREE.ShaderMaterial) for (const uniform of Object.values(material.uniforms)) if (uniform.value instanceof THREE.Texture) textures.add(uniform.value);
        }
      });
      geometries.forEach(geometry => geometry.dispose()); textures.forEach(texture => texture.dispose()); materials.forEach(material => material.dispose());
      renderer.dispose(); renderer.forceContextLoss(); canvas.remove();
    };
  }, [props.worldId]);

  return <div ref={mount} style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>{failed &&
    <div role="status" style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', padding: 32, textAlign: 'center', color: '#365664', background: 'linear-gradient(#dceff5,#f3f4e9)' }}>
      <div><p style={{ marginBottom: 22, fontSize: 15, lineHeight: 1.8 }}>这个世界暂时无法显示。<br />可以先回到小岛，稍后再来散步。</p><button type="button" onClick={() => live.current.onReturn()} style={{ background: '#365b65', color: '#fffdf2', border: 0, borderRadius: 24, padding: '12px 25px', cursor: 'pointer', fontSize: 14 }}>返回萤屿 ↗</button></div>
    </div>}
  </div>;
}
