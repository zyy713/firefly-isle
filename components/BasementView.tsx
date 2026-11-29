'use client';
import { useState } from 'react';
import dynamic from '../lib/client-dynamic';
import { ArrowLeft, ArrowUp, ArrowDown, ArrowRight, Compass, ScanEye } from 'lucide-react';
const BasementScene=dynamic(()=>import('./BasementScene'),{ssr:false});

export default function BasementView({onReturn,returnLabel,reducedMotion}:{onReturn:()=>void;returnLabel?:string;reducedMotion:boolean}){
 const [ready,setReady]=useState(false),[nearExit,setNearExit]=useState(true),[move,setMove]=useState({x:0,z:0}),[lookReset,setLookReset]=useState(0);
 const buttons=[{icon:ArrowUp,x:0,z:1,label:'沿环廊向前走'},{icon:ArrowLeft,x:-1,z:0,label:'向内侧靠近'},{icon:ArrowDown,x:0,z:-1,label:'沿环廊向后走'},{icon:ArrowRight,x:1,z:0,label:'向外侧靠近'}];
 return <section className="basement-world" aria-label="玻璃顶地下环廊展厅">
  <BasementScene move={move} lookReset={lookReset} reducedMotion={reducedMotion} onReady={()=>setReady(true)} onNearExit={setNearExit} onReturn={onReturn}/>
  <header className="basement-header"><button onClick={onReturn}><ArrowLeft size={16}/>{returnLabel??"回到林间"}</button></header>
  <div className="basement-title"><h1>时光，妥善收藏。</h1><p>头顶是星夜，身旁是旧时光。<br/>沿着环廊，看看墙上的照片。</p></div>
  <footer className="basement-footer"><span><Compass size={15}/>沿着微光，慢慢走<small>W / ↑ 向前，自动沿环廊转弯<br/>拖动自由环视 · A / D 靠近两侧画框</small></span>{nearExit&&<button onClick={onReturn}>返回出发点 <ArrowLeft size={14}/></button>}</footer>
  <div className="basement-movement" aria-label="移动和视角">
   {buttons.map(({icon:Icon,x,z,label})=><button key={label} aria-label={label} title={label} onPointerDown={event=>{event.currentTarget.setPointerCapture(event.pointerId);setMove({x,z})}} onPointerUp={()=>setMove({x:0,z:0})} onPointerCancel={()=>setMove({x:0,z:0})} onLostPointerCapture={()=>setMove({x:0,z:0})} onKeyDown={event=>{if(event.key===' '||event.key==='Enter'){event.preventDefault();setMove({x,z});}}} onKeyUp={()=>setMove({x:0,z:0})} onBlur={()=>setMove({x:0,z:0})}><Icon size={17}/></button>)}
   <button className="basement-look-reset" aria-label="看向前方" title="看向前方" onClick={()=>setLookReset(n=>n+1)}><ScanEye size={17}/><span>看向前方</span></button>
  </div>
  {!ready&&<div className="basement-loading"><span>推开一扇藏在草里的门</span><strong>正在点亮地下环廊</strong></div>}
 </section>;
}
