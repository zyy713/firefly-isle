'use client';
import {useEffect,useRef} from 'react';
import * as THREE from 'three';
import {createBasementEnvironment} from './basement-environment';

type Props={move:{x:number;z:number};lookReset?:number;reducedMotion:boolean;onReady:()=>void;onNearExit:(near:boolean)=>void;onReturn:()=>void};

export default function BasementScene(props:Props){
 const host=useRef<HTMLDivElement>(null),live=useRef(props);live.current=props;
 useEffect(()=>{
  if(!host.current)return;const mount=host.current;let renderer:THREE.WebGLRenderer;
  try{renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});}catch{live.current.onReady();return;}
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.6));renderer.setClearColor('#142b34');renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.3;
  const canvas=renderer.domElement;canvas.style.cssText='display:block;width:100%;height:100%;touch-action:none';canvas.tabIndex=0;canvas.setAttribute('aria-label','玻璃顶地下环廊，向前走会沿展厅自动转弯，拖动自由环视，用WASD或方向按钮移动');mount.appendChild(canvas);
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(68,1,.05,2600);camera.rotation.order='YXZ';
  const environment=createBasementEnvironment();scene.add(environment.group);
  // Route heading and looking are independent: visitors can inspect a frame
  // without steering into the wall or having their view snapped back.
  let routeAngle=Math.PI/2,radius=10,lookYaw=0,pitch=.12,resetId=live.current.lookReset??0;
  const keys=new Set<string>();let nearExit=true,disposed=false,raf=0,drag:{x:number;y:number}|null=null,last=0,ready=false,centering=false;
  const keydown=(e:KeyboardEvent)=>{
   if((e.target as HTMLElement)?.closest('input,textarea,[contenteditable="true"]'))return;
   const k=e.key.toLowerCase();
   if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){e.preventDefault();keys.add(k);}
   if(k==='e'&&nearExit&&!e.repeat){e.preventDefault();live.current.onReturn();}
  };
  const keyup=(e:KeyboardEvent)=>keys.delete(e.key.toLowerCase()),blur=()=>{keys.clear();drag=null;};
  const down=(e:PointerEvent)=>{canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);centering=false;drag={x:e.clientX,y:e.clientY};};
  const move=(e:PointerEvent)=>{if(!drag)return;lookYaw-=(e.clientX-drag.x)*.0032;pitch=THREE.MathUtils.clamp(pitch-(e.clientY-drag.y)*.0028,-.75,1.22);drag={x:e.clientX,y:e.clientY};};
  const up=()=>{drag=null;};
  window.addEventListener('keydown',keydown);window.addEventListener('keyup',keyup);window.addEventListener('blur',blur);canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);canvas.addEventListener('lostpointercapture',up);
  const resize=()=>{const w=mount.clientWidth,h=mount.clientHeight;if(!w||!h)return;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();};const observer=new ResizeObserver(resize);observer.observe(mount);resize();
  const clock=new THREE.Clock();
  const animate=()=>{
   if(disposed)return;raf=requestAnimationFrame(animate);const t=clock.getElapsedTime(),dt=Math.min(.05,t-last);last=t;
   const z=THREE.MathUtils.clamp((keys.has('w')||keys.has('arrowup')?1:0)-(keys.has('s')||keys.has('arrowdown')?1:0)+live.current.move.z,-1,1);
   const x=THREE.MathUtils.clamp((keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0)+live.current.move.x,-1,1);
   const norm=Math.max(1,Math.hypot(x,z)),walking=!!(x||z);
   radius=THREE.MathUtils.clamp(radius+x/norm*dt*2.7,8.65,11.35);
   routeAngle-=z/norm*dt*2.7/radius;
   if((live.current.lookReset??0)!==resetId){resetId=live.current.lookReset??0;lookYaw=THREE.MathUtils.euclideanModulo(lookYaw+Math.PI,Math.PI*2)-Math.PI;centering=true;}
   if(centering){const f=live.current.reducedMotion?1:1-Math.exp(-dt*8);lookYaw=THREE.MathUtils.lerp(lookYaw,0,f);pitch=THREE.MathUtils.lerp(pitch,.12,f);if(Math.abs(lookYaw)<.001&&Math.abs(pitch-.12)<.001)centering=false;}
   camera.position.set(Math.cos(routeAngle)*radius,1.65+(walking&&!live.current.reducedMotion?Math.sin(t*9)*.012:0),Math.sin(routeAngle)*radius);
   camera.rotation.set(pitch,-routeAngle+lookYaw,0);
   environment.update(live.current.reducedMotion?0:t,camera.position,live.current.reducedMotion);
   const near=Math.hypot(camera.position.x,camera.position.z-10)<2.5;if(near!==nearExit){nearExit=near;live.current.onNearExit(near);}
   renderer.render(scene,camera);if(!ready){ready=true;live.current.onReady();}
  };animate();
  return()=>{disposed=true;cancelAnimationFrame(raf);observer.disconnect();window.removeEventListener('keydown',keydown);window.removeEventListener('keyup',keyup);window.removeEventListener('blur',blur);canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerup',up);canvas.removeEventListener('pointercancel',up);canvas.removeEventListener('lostpointercapture',up);environment.dispose();renderer.dispose();renderer.forceContextLoss();canvas.remove();};
 },[]);
 return <div ref={host} className="basement-scene"/>;
}
