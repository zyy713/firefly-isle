'use client';
import {useEffect,useRef} from 'react';
import {landingWaterline} from '../lib/landing-motion';
import {createLandingWaterRenderer} from '../lib/landing-water-renderer';

type Point={x:number;y:number};
// A small Voronoi mesh gives the seabed organic connected caustic cells. It is
// prepared once; only a smooth refraction field moves its vertices per frame.
function causticCells(random:()=>number){
 const columns=18,rows=12,points:Point[]=[];
 for(let row=0;row<rows;row++)for(let column=0;column<columns;column++)points.push({x:-1.9+(column+.2+random()*.6)*3.8/columns,y:(row+.2+random()*.6)*1.55/rows});
 return points.map((point,index)=>{
  let polygon:Point[]=[{x:-2,y:0},{x:2,y:0},{x:2,y:1.6},{x:-2,y:1.6}];
  const row=Math.floor(index/columns),column=index%columns;
  for(let dr=-2;dr<=2;dr++)for(let dc=-2;dc<=2;dc++){
   if(!dr&&!dc||row+dr<0||row+dr>=rows||column+dc<0||column+dc>=columns)continue;
   const other=points[(row+dr)*columns+column+dc],nx=other.x-point.x,ny=other.y-point.y;
   const boundary=(other.x*other.x+other.y*other.y-point.x*point.x-point.y*point.y)*.5;
   const clipped:Point[]=[];
   for(let i=0;i<polygon.length;i++){
    const a=polygon[i],b=polygon[(i+1)%polygon.length],da=a.x*nx+a.y*ny-boundary,db=b.x*nx+b.y*ny-boundary;
    if(da<=0)clipped.push(a);
    if((da<0)!==(db<0)){const t=da/(da-db);clipped.push({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});}
   }
   polygon=clipped;
  }
  return polygon;
 });
}

function mountCanvasFallback(canvas:HTMLCanvasElement){
  const ctx=canvas.getContext('2d');if(!ctx)return()=>{};
  const preference=window.matchMedia('(prefers-reduced-motion: reduce)');
  let width=1,height=1,raf=0,disposed=false,last=0,elapsed=0,lastPaint=-1;
  let seed=71305;const random=()=>{seed=seed*16807%2147483647;return(seed-1)/2147483646;};
  const stars=Array.from({length:100},()=>({x:random(),y:.015+random()*.24,size:.45+random()*.8,phase:random()*6.28}));
  const particles=Array.from({length:75},()=>({x:random(),y:random(),size:.45+random()*1.5,speed:.005+random()*.008,phase:random()*6.28}));
  const cells=causticCells(random);
  const surface=(x:number,time:number)=>landingWaterline(x/width,time,height);
  const waterPath=(time:number)=>{ctx.beginPath();ctx.moveTo(0,surface(0,time));for(let x=8;x<width+8;x+=8)ctx.lineTo(x,surface(x,time));ctx.lineTo(width,height);ctx.lineTo(0,height);ctx.closePath();};
  const draw=(time:number)=>{
   ctx.clearRect(0,0,width,height);
   const sky=ctx.createLinearGradient(0,0,width*.25,height*.48);sky.addColorStop(0,'#06152e');sky.addColorStop(.65,'#0a2142');sky.addColorStop(1,'#143857');ctx.fillStyle=sky;ctx.fillRect(0,0,width,height);
   const skyglow=ctx.createRadialGradient(width*.78,height*.06,0,width*.78,height*.06,width*.48);skyglow.addColorStop(0,'rgba(112,166,193,.11)');skyglow.addColorStop(.4,'rgba(75,126,156,.035)');skyglow.addColorStop(1,'rgba(43,98,124,0)');ctx.fillStyle=skyglow;ctx.fillRect(0,0,width,height*.42);
   for(const star of stars){ctx.fillStyle=`rgba(194,219,233,${.14+Math.sin(time*.19+star.phase)*.07})`;ctx.beginPath();ctx.arc(star.x*width,star.y*height,star.size,0,Math.PI*2);ctx.fill();}
   ctx.save();waterPath(time);ctx.clip();
   const water=ctx.createLinearGradient(width*.72,height*.26,width*.22,height);water.addColorStop(0,'#245264');water.addColorStop(.17,'#153b4e');water.addColorStop(.59,'#102e41');water.addColorStop(1,'#061b2b');ctx.fillStyle=water;ctx.fillRect(0,0,width,height);
   const bloom=ctx.createRadialGradient(width*.76,height*.36,0,width*.62,height*.52,width*.55);bloom.addColorStop(0,'rgba(124,197,207,.12)');bloom.addColorStop(.4,'rgba(56,136,163,.08)');bloom.addColorStop(1,'rgba(16,68,95,0)');ctx.fillStyle=bloom;ctx.fillRect(0,0,width,height);
   // Refracted columns of skylight, clipped by the moving air/water boundary.
   for(let i=0;i<5;i++){
    const x=width*(.53+i*.095)+Math.sin(time*.12+i*.7)*width*.012,y=surface(x,time),reach=width*(.06+i*.012);
    const ray=ctx.createLinearGradient(x,y,x-reach*.6,height);ray.addColorStop(0,`rgba(153,218,225,${.075-i*.008})`);ray.addColorStop(.5,'rgba(113,184,207,.024)');ray.addColorStop(1,'rgba(96,171,196,0)');ctx.fillStyle=ray;
    ctx.beginPath();ctx.moveTo(x-width*.008,y-5);ctx.lineTo(x+width*.02,y-5);ctx.lineTo(x+reach*.2,height);ctx.lineTo(x-reach,height);ctx.closePath();ctx.fill();
   }
   const project=(p:Point):Point=>{
    const x=p.x+Math.sin(p.y*7+p.x*3+time*.26)*.026+Math.cos(p.y*12-time*.17)*.012;
    const z=p.y+Math.sin(p.x*8+p.y*4-time*.21)*.016;
    return {x:width*.5+x*width*.44*(.35+z*.57),y:height*(.43+z*.43)};
   };
   ctx.save();ctx.globalCompositeOperation='screen';
   const caustic=ctx.createLinearGradient(0,height*.43,0,height);caustic.addColorStop(0,'rgba(126,218,224,0)');caustic.addColorStop(.3,'rgba(123,206,213,.09)');caustic.addColorStop(.65,'rgba(128,216,221,.27)');caustic.addColorStop(1,'rgba(108,191,203,.19)');ctx.strokeStyle=caustic;ctx.lineWidth=1.05;
   for(const cell of cells){if(cell.length<3)continue;const points=cell.map(project),first=points[0],lastPoint=points[points.length-1];ctx.beginPath();ctx.moveTo((first.x+lastPoint.x)*.5,(first.y+lastPoint.y)*.5);for(let i=0;i<points.length;i++){const p=points[i],next=points[(i+1)%points.length];ctx.quadraticCurveTo(p.x,p.y,(p.x+next.x)*.5,(p.y+next.y)*.5);}ctx.closePath();ctx.stroke();}
   ctx.restore();
   // Broken underwater reflections hug the wave and gradually disappear below it.
   for(let layer=0;layer<14;layer++){
    const offset=5+layer*layer*.48,alpha=(1-layer/16)*.055;
    const shine=ctx.createLinearGradient(0,0,width,0);shine.addColorStop(0,'rgba(173,218,227,0)');shine.addColorStop(.35,`rgba(159,211,223,${alpha*.3})`);shine.addColorStop(.75,`rgba(183,228,234,${alpha})`);shine.addColorStop(1,'rgba(167,217,229,0)');ctx.strokeStyle=shine;ctx.lineWidth=.7+layer*.04;ctx.beginPath();
    for(let x=0;x<=width+8;x+=8){const y=surface(x,time)+offset+Math.sin(x/width*39+time*.55+layer*.9)*(1+layer*.27);if(!x)ctx.moveTo(x,y);else ctx.lineTo(x,y);}ctx.stroke();
   }
   for(const particle of particles){const progress=(particle.y+time*particle.speed)%1,x=particle.x*width+Math.sin(time*.18+particle.phase)*width*.008;const ceiling=surface(x,time),y=ceiling+(1-progress)*(height-ceiling);const fade=Math.sin(progress*Math.PI);ctx.beginPath();ctx.arc(x,y,particle.size,0,Math.PI*2);if(particle.size>1.4){ctx.strokeStyle=`rgba(170,221,231,${fade*.14})`;ctx.lineWidth=.6;ctx.stroke();}else{ctx.fillStyle=`rgba(169,219,227,${fade*.16})`;ctx.fill();}}
   // Text remains clear in the quieter middle of the water column.
   const shade=ctx.createRadialGradient(width*.5,height*.57,0,width*.5,height*.58,width*.42);shade.addColorStop(0,'rgba(1,17,30,.18)');shade.addColorStop(.56,'rgba(1,17,30,.04)');shade.addColorStop(1,'rgba(1,17,30,0)');ctx.fillStyle=shade;ctx.fillRect(0,0,width,height);
   ctx.restore();
   const line=ctx.createLinearGradient(0,0,width,0);line.addColorStop(0,'rgba(120,178,195,.13)');line.addColorStop(.26,'rgba(164,216,223,.24)');line.addColorStop(.6,'rgba(181,229,231,.44)');line.addColorStop(.82,'rgba(191,236,237,.66)');line.addColorStop(1,'rgba(137,201,215,.22)');ctx.strokeStyle=line;ctx.lineWidth=1.3;ctx.beginPath();for(let x=0;x<=width+8;x+=8){if(!x)ctx.moveTo(x,surface(x,time));else ctx.lineTo(x,surface(x,time));}ctx.stroke();
  };
  const resize=()=>{width=canvas.clientWidth||window.innerWidth;height=canvas.clientHeight||window.innerHeight;const dpr=Math.min(window.devicePixelRatio||1,width<700?1.35:1.5);canvas.width=Math.max(1,Math.round(width*dpr));canvas.height=Math.max(1,Math.round(height*dpr));ctx.setTransform(dpr,0,0,dpr,0,0);draw(preference.matches?0:elapsed);};
  const frame=(timestamp:number)=>{if(disposed||document.hidden||preference.matches){raf=0;return;}if(last)elapsed+=Math.min(.1,(timestamp-last)*.001);last=timestamp;if(timestamp-lastPaint>=1000/30){draw(elapsed);lastPaint=timestamp;}raf=requestAnimationFrame(frame);};
  const resume=()=>{cancelAnimationFrame(raf);raf=0;last=0;lastPaint=-1;if(preference.matches){elapsed=0;draw(0);}else if(!document.hidden)raf=requestAnimationFrame(frame);};
  const observer=new ResizeObserver(resize);observer.observe(canvas);resize();resume();preference.addEventListener('change',resume);document.addEventListener('visibilitychange',resume);
  return()=>{disposed=true;cancelAnimationFrame(raf);observer.disconnect();preference.removeEventListener('change',resume);document.removeEventListener('visibilitychange',resume);};
}

export default function LandingWater(){
 const host=useRef<HTMLCanvasElement>(null),gpu=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
  const canvas=host.current,webgl=gpu.current;if(!canvas||!webgl)return;
  let stopFallback:(()=>void)|undefined;
  const fallback=()=>{canvas.hidden=false;webgl.hidden=true;stopFallback??=mountCanvasFallback(canvas);};
  const stopGpu=createLandingWaterRenderer(webgl,fallback);
  if(stopGpu){canvas.hidden=true;webgl.hidden=false;}else fallback();
  return()=>{stopGpu?.();stopFallback?.();};
 },[]);
 return <><canvas ref={gpu} className="landing-water landing-water-gpu" aria-hidden="true"/><canvas ref={host} className="landing-water landing-water-fallback" aria-hidden="true"/></>;
}
