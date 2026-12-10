'use client';
import {schoolArt} from '../lib/school-art';
import {trackVisit} from '../lib/analytics';
import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,ArrowUpRight,X,Images,Gem} from 'lucide-react';
import type {WorldLandmark} from '../lib/world-landmarks';
import {WORLD_STORIES} from '../lib/world-stories';
import ProjectPortfolio, {PortfolioReader} from './ProjectPortfolio';

type Props={onClose:()=>void;closeLabel?:string;initialPage?:number} & (
 {landmark:WorldLandmark;onPhotos:()=>void;onIndex?:()=>void}
 | {entries:readonly WorldLandmark[];onRead:(id:string)=>void}
);

const workGalleries: Record<string, {company:string; prefix:string; images:[number,number,number][]}> = {
 'jd-work': {company:'京东', prefix:'jd', images:[[463,3024,1712],[464,3024,1710],[467,3024,1710],[468,1254,1254],[469,1254,1254]]},
 'tencent-work': {company:'腾讯', prefix:'tencent', images:[[465,2560,1354],[466,2557,1351],[472,1536,2732],[471,1536,2732],[470,2559,1353],[473,1248,1872]]},
};

export default function WorldExperienceDialog(props:Props){
 const {onClose}=props;
 const host=useRef<HTMLDivElement>(null);
 const landmark='landmark' in props?props.landmark:undefined;
 useEffect(()=>{if(landmark)trackVisit("experience-"+landmark.id,landmark.title);},[landmark]);
 const story=landmark?WORLD_STORIES[landmark.id]:undefined;
 const projectId=story?.projectId;
 const gallery=landmark && workGalleries[landmark.id];
 const [readerIndex,setReaderIndex]=useState<number|null>(props.initialPage??null);
 const campus=schoolArt.find(item=>item.id===landmark?.id);
 const pages=campus?.pages??gallery?.images.map(([id,width,height],index)=>({
  number:index+1, width, height, projectTitle:gallery.company+'工作展示',
  alt:gallery.company+'工作展示 '+(index+1),
  fullSrc:import.meta.env.BASE_URL+'projects/work/'+gallery.prefix+'-'+id+'-full.webp',
  src:import.meta.env.BASE_URL+'projects/work/'+gallery.prefix+'-'+id+'.png'
 }));
 useEffect(()=>{
  const previous=document.activeElement;
  host.current?.querySelector<HTMLButtonElement>('button')?.focus();
  const key=(event:KeyboardEvent)=>{
   if(document.querySelector('.portfolio-reader'))return;
   if(event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();onClose();}
   if(event.key!=='Tab')return;
   const items=host.current?.querySelectorAll<HTMLElement>('button:not([disabled]),select,a[href]');
   if(!items?.length)return;
   const first=items[0],last=items[items.length-1];
   if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
   else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
  };
  window.addEventListener('keydown',key,true);
  return()=>{window.removeEventListener('keydown',key,true);if(previous instanceof HTMLElement&&previous.isConnected)previous.focus({preventScroll:true});};
 },[onClose]);
 return <div className="world-experience-overlay" onClick={event=>{if(event.target===event.currentTarget)onClose();}}>
  <div ref={host} className={`world-experience world-story${projectId!==undefined?' world-story-portfolio':''}`} role="dialog" aria-modal="true" aria-labelledby="world-experience-title">
   <button className="experience-close" onClick={onClose} aria-label={props.closeLabel??"返回场景"}><X size={20}/></button>
   {'onIndex' in props&&props.onIndex&&<button className="story-index-link" onClick={props.onIndex}><ArrowLeft size={15}/>校园经历速览</button>}
   <h2 id="world-experience-title">{landmark?.title??'校园经历速览'}</h2>
   {'entries' in props&&<div className="story-index">{props.entries.map(entry=><button key={entry.id} onClick={()=>props.onRead(entry.id)}><Gem size={17} style={{color:entry.stone}}/>{entry.title}<ArrowUpRight size={15}/></button>)}</div>}
   {story&&<><p className="story-meta">{story.meta}</p>{story.sections.map(section=><section key={section.title}><h3>{section.title}</h3><p>{section.text}</p></section>)}</>}
   {(campus||gallery)&&<section className={campus?'work-gallery school-art':'work-gallery'} aria-label={campus?.title??gallery?.company+'工作展示'}>
     <h3>{campus?.title??'工作展示'}</h3>
     <div>{pages?.map((page,index)=><button key={page.src} type="button" aria-label={'放大查看'+page.alt} onClick={event=>{event.currentTarget.focus({preventScroll:true});setReaderIndex(index);}}>
      <img loading="lazy" src={page.src} alt={page.alt} draggable={false}/>
     </button>)}</div>
     {pages && readerIndex!==null && <PortfolioReader pages={pages} index={readerIndex} onChange={setReaderIndex} onClose={()=>setReaderIndex(null)} fitSmallImages/>}
   </section>}
   {story?.externalUrl&&<a className="experience-photos experience-website" href={story.externalUrl} target="_blank" rel="noopener noreferrer">打开雅思故事书<ArrowUpRight size={16}/></a>}
   {projectId!==undefined&&<ProjectPortfolio projectId={projectId}/>}
   {landmark?.photos&&'onPhotos' in props&&<><p>门前展板收藏了三张培训与团队活动照片。</p><button className="experience-photos" onClick={props.onPhotos}><Images size={17}/>看看门口的照片<ArrowUpRight size={16}/></button></>}
  </div>
 </div>;
}
