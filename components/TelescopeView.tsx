'use client';
import {starCloud} from '../lib/star-dust';
import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,Compass,Minus,Plus,ScanEye,Sparkles} from 'lucide-react';
import {CANCER_CENTER,CANCER_STARS,CANCER_CONNECTIONS,cancerStarDirection,projectSkyDirection,STARGAZING_DEFAULT,STARGAZING_PROFILE} from '../lib/stargazing';

type Props={onReturn:()=>void;returnLabel?:string;reducedMotion:boolean};
export default function TelescopeView({onReturn,returnLabel,reducedMotion}:Props){
 const canvasRef=useRef<HTMLCanvasElement>(null),backRef=useRef<HTMLButtonElement>(null),actionRef=useRef<((action:'in'|'out'|'reset')=>void)|null>(null);
 const live=useRef({reducedMotion});live.current={reducedMotion};
 const [zoom,setZoom]=useState(100),[showProfile,setShowProfile]=useState(true);
 useEffect(()=>{backRef.current?.focus();},[]);
 useEffect(()=>{
  const canvas=canvasRef.current;if(!canvas)return;const ctx=canvas.getContext('2d');if(!ctx)return;
  let width=1,height=1,raf=0,disposed=false;const view={...STARGAZING_DEFAULT} as {yaw:number;pitch:number;fov:number};
  const pointers=new Map<number,{x:number;y:number}>();let seed=41137;
  const random=()=>{seed=seed*16807%2147483647;return(seed-1)/2147483646;};
  const nebula=starCloud();
  const stars=Array.from({length:4700},()=>{const a=random()*Math.PI*2,y=random()*2-1,r=Math.sqrt(1-y*y);return{x:Math.cos(a)*r,y,z:Math.sin(a)*r,size:.3+random()*1.05,phase:random()*6.28,warm:random()>.88};});
  const cancer=CANCER_STARS.map(star=>({...star,direction:cancerStarDirection(star)}));
  const project=(v:{x:number;y:number;z:number})=>projectSkyDirection(v,view.yaw,view.pitch,view.fov,width,height);
  function render(timestamp=0){
   if(disposed||!ctx)return;const t=live.current.reducedMotion?0:timestamp*.001;
   ctx.clearRect(0,0,width,height);const sky=ctx.createLinearGradient(0,0,width*.3,height);sky.addColorStop(0,'#030b22');sky.addColorStop(.5,'#091b40');sky.addColorStop(1,'#102b4c');ctx.fillStyle=sky;ctx.fillRect(0,0,width,height);
   const focus=project(CANCER_CENTER);
   if(focus){
    const w=height*2.22*46/view.fov;
    ctx.save();ctx.globalCompositeOperation='screen';
    ctx.drawImage(nebula,focus.x-w*.52,focus.y-w*.31,w,w*.6);ctx.restore();
   }
   for(let i=0;i<5;i++){
    const p=project({x:Math.sin(-.5+i*.14)*.8,y:.18+i*.13,z:-.9});if(!p)continue;
    const radius=Math.max(width,height)*(.24+i*.025),cloud=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,radius);cloud.addColorStop(0,`rgba(${i%2?48:39},${i%2?59:75},${i%2?91:98},.085)`);cloud.addColorStop(1,'rgba(25,48,70,0)');ctx.fillStyle=cloud;ctx.fillRect(0,0,width,height);
   }
   for(const star of stars){const p=project(star);if(!p||p.x<0||p.x>width||p.y<0||p.y>height)continue;const intensity=.45+Math.sin(t*.35+star.phase)*.13;ctx.fillStyle=star.warm?`rgba(236,217,181,${intensity})`:`rgba(202,224,244,${intensity})`;const r=star.size*(46/view.fov)**.25;ctx.beginPath();ctx.arc(p.x,p.y,r,0,Math.PI*2);ctx.fill();}
   const points=cancer.map(star=>project(star.direction));ctx.lineWidth=.8;ctx.strokeStyle='rgba(171,201,231,.48)';
   for(const [a,b]of CANCER_CONNECTIONS){const from=points[a],to=points[b];if(!from||!to)continue;ctx.beginPath();ctx.moveTo(from.x,from.y);ctx.lineTo(to.x,to.y);ctx.stroke();}
   cancer.forEach((star,index)=>{const p=points[index];if(!p||p.x<-30||p.x>width+30||p.y<-30||p.y>height+30)return;const glow=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,18);glow.addColorStop(0,'rgba(207,232,255,.38)');glow.addColorStop(.2,'rgba(174,209,255,.12)');glow.addColorStop(1,'rgba(150,200,255,0)');ctx.fillStyle=glow;ctx.fillRect(p.x-18,p.y-18,36,36);ctx.fillStyle='#e5f2ff';ctx.strokeStyle='rgba(204,228,255,.6)';ctx.lineWidth=.6;ctx.beginPath();
   ctx.moveTo(p.x-8,p.y);ctx.lineTo(p.x+8,p.y);ctx.moveTo(p.x,p.y-10);ctx.lineTo(p.x,p.y+10);ctx.stroke();ctx.beginPath();ctx.arc(p.x,p.y,star.size*.9,0,Math.PI*2);ctx.fill();ctx.font='11px -apple-system, BlinkMacSystemFont, sans-serif';ctx.fillStyle='rgba(205,224,241,.58)';ctx.fillText(star.label,p.x+10,p.y-8);});
   const center=project(CANCER_CENTER);if(center&&center.x>0&&center.x<width&&center.y>0&&center.y<height){ctx.font='11px -apple-system, BlinkMacSystemFont, sans-serif';ctx.textAlign='center';ctx.fillStyle='rgba(211,228,240,.68)';ctx.fillText('巨蟹座  /  CANCER',center.x,center.y+height*.18*(46/view.fov));ctx.textAlign='left';}
   const shade=ctx.createRadialGradient(width*.54,height*.46,height*.1,width*.5,height*.5,Math.max(width,height)*.7);shade.addColorStop(0,'rgba(0,0,0,0)');shade.addColorStop(1,'rgba(0,6,15,.7)');ctx.fillStyle=shade;ctx.fillRect(0,0,width,height);
  }
  const repaint=()=>{if(live.current.reducedMotion)render();};
  const adjust=(factor:number)=>{view.fov=Math.min(78,Math.max(22,view.fov*factor));setZoom(Math.round(46/view.fov*100));repaint();};
  actionRef.current=action=>{if(action==='reset'){Object.assign(view,STARGAZING_DEFAULT);setZoom(100);repaint();}else adjust(action==='in'?.85:1/.85);};
  const down=(event:PointerEvent)=>{canvas.setPointerCapture(event.pointerId);pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});};
  const move=(event:PointerEvent)=>{
   const previous=pointers.get(event.pointerId);if(!previous)return;
   if(pointers.size===2){const other=[...pointers.entries()].find(([id])=>id!==event.pointerId)?.[1];if(other){const oldDistance=Math.hypot(previous.x-other.x,previous.y-other.y),newDistance=Math.hypot(event.clientX-other.x,event.clientY-other.y);if(oldDistance>5&&newDistance>5)adjust(oldDistance/newDistance);}}
   else{const sensitivity=.0028*view.fov/46;view.yaw-=(event.clientX-previous.x)*sensitivity;view.pitch=Math.max(-1.35,Math.min(1.35,view.pitch+(event.clientY-previous.y)*sensitivity));repaint();}
   pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
  };
  const up=(event:PointerEvent)=>pointers.delete(event.pointerId),blur=()=>pointers.clear();
  const wheel=(event:WheelEvent)=>{event.preventDefault();adjust(Math.exp(Math.max(-120,Math.min(120,event.deltaY))*.0015));};
  const keydown=(event:KeyboardEvent)=>{if((event.target as HTMLElement)?.closest('input,textarea'))return;const key=event.key.toLowerCase();if(key==='r'){actionRef.current?.('reset');return;}if(key==='+'||key==='='){adjust(.85);return;}if(key==='-'){adjust(1/.85);return;}if(!['arrowleft','arrowright','arrowup','arrowdown'].includes(key))return;event.preventDefault();view.yaw+=(key==='arrowright'?.04:key==='arrowleft'?-.04:0);view.pitch=Math.min(1.35,Math.max(-1.35,view.pitch+(key==='arrowup'?.035:key==='arrowdown'?-.035:0)));repaint();};
  const resize=()=>{width=canvas.clientWidth;height=canvas.clientHeight;const dpr=Math.min(window.devicePixelRatio||1,2);canvas.width=Math.max(1,Math.round(width*dpr));canvas.height=Math.max(1,Math.round(height*dpr));ctx.setTransform(dpr,0,0,dpr,0,0);render();};
  const observer=new ResizeObserver(resize);observer.observe(canvas);resize();
  const animate=(t:number)=>{render(t);if(!live.current.reducedMotion&&!disposed)raf=requestAnimationFrame(animate);};if(!live.current.reducedMotion)raf=requestAnimationFrame(animate);
  canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);canvas.addEventListener('lostpointercapture',up);canvas.addEventListener('wheel',wheel,{passive:false});window.addEventListener('keydown',keydown);window.addEventListener('blur',blur);
  return()=>{disposed=true;cancelAnimationFrame(raf);observer.disconnect();actionRef.current=null;pointers.clear();canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerup',up);canvas.removeEventListener('pointercancel',up);canvas.removeEventListener('lostpointercapture',up);canvas.removeEventListener('wheel',wheel);window.removeEventListener('keydown',keydown);window.removeEventListener('blur',blur);};
 },[reducedMotion]);
 return <section className="stargazing-world" aria-label="望远镜里的星空">
  <canvas ref={canvasRef} className="stargazing-canvas" tabIndex={0} aria-label="巨蟹座星空，拖动或方向键环视，滚轮或加减键缩放，R键回到巨蟹座"/>
  <div className="stargazing-lens-edge" aria-hidden="true"/>
  <header className="stargazing-header"><button ref={backRef} onClick={onReturn}><ArrowLeft size={16}/>{returnLabel??"回到林间"}</button><span>FIREFLY OBSERVATORY</span><button onClick={()=>setShowProfile(value=>!value)} aria-expanded={showProfile}><Sparkles size={15}/><span>我的星图</span></button></header>
  <div className="stargazing-title"><h1>把目光，交给星空。</h1></div>
  {showProfile&&<aside className="stargazing-profile" aria-label="我的星空印记">
   <div className="stargazing-profile-heading"><span>我的星空印记</span></div>
   <svg className="stargazing-chart" viewBox="0 0 240 240" role="img" aria-label="巨蟹座与上升天蝎的个人星空图案">
    <defs><radialGradient id="personal-sky-glow"><stop stopColor="#bcd1dd" stopOpacity=".12"/><stop offset="1" stopColor="#a8c8dc" stopOpacity="0"/></radialGradient></defs>
    <circle cx="120" cy="120" r="112" fill="url(#personal-sky-glow)"/><g fill="none" stroke="currentColor"><circle cx="120" cy="120" r="98" opacity=".26"/><circle cx="120" cy="120" r="83" opacity=".16"/><circle cx="120" cy="120" r="56" opacity=".2"/>{Array.from({length:48},(_,i)=><line key={i} x1="120" y1="22" x2="120" y2={i%4===0?33:27} transform={`rotate(${i*7.5} 120 120)`} opacity={i%4===0?.45:.2}/>)}</g>
    <path d="M56 177L111 117L158 68M111 117L174 158" stroke="currentColor" strokeWidth=".75" fill="none" opacity=".45"/><g fill="currentColor"><circle cx="56" cy="177" r="2.5"/><circle cx="111" cy="117" r="3.2"/><circle cx="158" cy="68" r="2.5"/><circle cx="174" cy="158" r="2"/></g>
    <g fill="currentColor"><text x="120" y="94" textAnchor="middle" fontSize="12" letterSpacing="3">CANCER</text><g fill="none" stroke="#f8d69c" strokeWidth="2.6" strokeLinecap="round"><circle cx="109" cy="121" r="8"/><circle cx="131" cy="134" r="8"/><path d="M101 121 C102 106 125 104 139 113 M139 134 C138 149 115 151 101 142"/></g><text x="43" y="195" fontSize="10" opacity=".65">ASC ♏︎</text><text x="166" y="57" fontSize="10" opacity=".65">07 / 13</text></g>
   </svg>
   <div className="stargazing-profile-main"><strong>{STARGAZING_PROFILE.sign}</strong><span>{STARGAZING_PROFILE.personality}</span></div>
   <div className="stargazing-profile-meta"><span>{STARGAZING_PROFILE.rising}</span><time dateTime="2005-07-13">{STARGAZING_PROFILE.birthday}</time></div>
  </aside>}
  <div className="stargazing-controls"><div><button aria-label="放大星空" onClick={()=>actionRef.current?.('in')}><Plus size={18}/></button><span aria-live="polite">{zoom}%</span><button aria-label="缩小星空" onClick={()=>actionRef.current?.('out')}><Minus size={18}/></button></div><button className="stargazing-refocus" onClick={()=>actionRef.current?.('reset')}><ScanEye size={16}/>找到巨蟹座</button></div>
  <footer className="stargazing-footer"><span><Compass size={15}/>拖动环视 · 滚轮 / 双指缩放</span></footer>
 </section>;
}
