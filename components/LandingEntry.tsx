'use client';
import {useEffect,useRef} from 'react';
import {ArrowUpRight} from 'lucide-react';
import LandingWater from './LandingWater';
import {LANDING_LINES,landingWordMotion} from '../lib/landing-motion';

function Words({text,chinese=false}:{text:string;chinese?:boolean}){
 const words=chinese?Array.from(text):text.split(' ');
 return <span className={`landing-language ${chinese?'landing-zh':'landing-en'}`} data-language lang={chinese?'zh-CN':'en'}>
  {words.map((word,index)=><span className="landing-word" key={index} data-word-index={index} data-word-count={words.length}>{word}{!chinese&&index<words.length-1?' ':''}</span>)}
 </span>;
}

export default function LandingEntry({onEnter}:{onEnter:()=>void}){
 const host=useRef<HTMLElement>(null),lines=useRef<Array<HTMLSpanElement|null>>([]);
 useEffect(()=>{
  const element=host.current;if(!element)return;
  const preference=window.matchMedia('(prefers-reduced-motion: reduce)');
  let raf=0,disposed=false,last=0,elapsed=0,room=0,vertical=18;
  const tokens=lines.current.flatMap((line,lineIndex)=>Array.from(line?.querySelectorAll<HTMLElement>('.landing-word')??[]).map(node=>({node,line:lineIndex,index:Number(node.dataset.wordIndex),count:Number(node.dataset.wordCount),chinese:node.parentElement?.lang==='zh-CN'})));
  const paint=(seconds:number)=>tokens.forEach(({node,line,index,count,chinese})=>{const m=landingWordMotion(seconds,line,index,count,chinese,room,vertical);node.style.setProperty('--word-x',`${m.x.toFixed(3)}px`);node.style.setProperty('--word-y',`${m.y.toFixed(3)}px`);node.style.setProperty('--word-rotate',`${m.rotate.toFixed(3)}deg`);});
  const measure=()=>{const width=element.clientWidth,height=element.clientHeight;let textWidth=0;for(const line of lines.current)for(const language of line?.querySelectorAll<HTMLElement>('[data-language]')??[])textWidth=Math.max(textWidth,language.offsetWidth);room=Math.max(0,(width-textWidth)*.5-(width<700?15:40));vertical=Math.max(8,Math.min(29,height*.032));paint(preference.matches?0:elapsed);};
  const frame=(timestamp:number)=>{if(disposed||document.hidden||preference.matches){raf=0;return;}if(last)elapsed+=Math.min(.1,(timestamp-last)*.001);last=timestamp;paint(elapsed);raf=requestAnimationFrame(frame);};
  const resume=()=>{cancelAnimationFrame(raf);raf=0;last=0;if(preference.matches){elapsed=0;paint(0);}else if(!document.hidden)raf=requestAnimationFrame(frame);};
  const observer=new ResizeObserver(measure);observer.observe(element);for(const line of lines.current)for(const language of line?.querySelectorAll<HTMLElement>('[data-language]')??[])observer.observe(language);measure();resume();
  preference.addEventListener('change',resume);document.addEventListener('visibilitychange',resume);
  return()=>{disposed=true;cancelAnimationFrame(raf);observer.disconnect();preference.removeEventListener('change',resume);document.removeEventListener('visibilitychange',resume);};
 },[]);
 return <main ref={host} className="landing-entry" aria-label="欢迎来到萤屿">
  <LandingWater/>
  <div className="landing-atmosphere" aria-hidden="true"/>
  <div className="landing-brand"><span lang="en">Ying Isle</span><span>萤屿</span></div>
  <div className="landing-copy">
   <h1 aria-label={LANDING_LINES.map(line=>`${line.en} ${line.zh}`).join(' ')}>{LANDING_LINES.map((line,index)=><span className="landing-pair" key={line.en} ref={node=>{lines.current[index]=node;}} aria-hidden="true"><Words text={line.en}/><Words text={line.zh} chinese/></span>)}</h1>
   <button className="landing-enter" onClick={onEnter}><span><span lang="en">Enter the island</span><span>进入小岛</span></span><ArrowUpRight size={20}/></button>
  </div>
 </main>;
}
