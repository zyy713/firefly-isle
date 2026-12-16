'use client';
import { useState, useCallback, useEffect, useRef } from 'react';
import dynamic from '../lib/client-dynamic';
import { MapPin,ArrowLeft, ArrowUpRight, Plus, Minus, RotateCcw, Layers, Eye, Compass, Volume2, VolumeX, Images, Gem, BookOpen } from 'lucide-react';
import type { CameraCommand } from './ForestScene';
import { WORLD_INFO, type WorldId } from '../lib/worlds';
import {WORLD_LANDMARKS,type WorldLandmarkLabel} from '../lib/world-landmarks';
import WorldExperienceDialog from './WorldExperienceDialog';
import CampusPhotoGallery from './CampusPhotoGallery';
const OtherWorldScene = dynamic(() => import('./OtherWorldScene'), { ssr: false });

type Props = { worldId: WorldId; onReturn:()=>void; returnLabel?:string; reducedMotion:boolean; sound:boolean; onToggleSound:()=>void; };
export default function WorldView({worldId,onReturn,returnLabel,reducedMotion,sound,onToggleSound}:Props){
 const backRef=useRef<HTMLButtonElement>(null);
 const info=WORLD_INFO[worldId];
 const [ready,setReady]=useState(false);
 const [cameraCommand,setCameraCommand]=useState<CameraCommand>();
 const landmarkNodes=useRef(new Map<string,HTMLButtonElement>());
 const placeLandmarks=useCallback((labels:WorldLandmarkLabel[])=>{for(const label of labels){const node=landmarkNodes.current.get(label.id);if(!node)continue;node.style.transform=`translate3d(${label.x.toFixed(2)}px,${label.y.toFixed(2)}px,0) translate(-50%,-100%)`;node.style.visibility=label.visible?'visible':'hidden';}},[]);
 const [experience,changeExperience]=useState<string|null>(null);
 const [initialPage,setInitialPage]=useState<number>();
 const setExperience=useCallback((id:string|null,page?:number)=>{setInitialPage(page);changeExperience(id)},[]);
 const closeExperience=useCallback(()=>setExperience(null),[]);
 const readingList=experience==='campus-reading';
 const campusEntries=WORLD_LANDMARKS.filter(l=>l.world==='school');
 const selected=WORLD_LANDMARKS.find(l=>l.id===experience);
 const [details,setDetails]=useState(false);
 const [photoIndex,setPhotoIndex]=useState<number|null>(null);
 const [photoFocusRequest,setPhotoFocusRequest]=useState(0);
 const openPhoto=useCallback((index:number)=>setPhotoIndex(index),[]);
 const closePhotos=useCallback(()=>setPhotoIndex(null),[]);
 const action=useCallback((action:CameraCommand['action'])=>setCameraCommand(c=>({action,id:(c?.id??0)+1})),[]);
 const onReady=useCallback(()=>setReady(true),[]);
 useEffect(()=>{backRef.current?.focus()},[worldId]);
 return <section className={`other-world world-${worldId}`} aria-label={`${info.title}世界`}>
  <div className="world-content" inert={photoIndex!==null||experience!==null} aria-hidden={photoIndex!==null||experience!==null?true:undefined}>
  <OtherWorldScene key={worldId} worldId={worldId} onReady={onReady} onReturn={onReturn} reducedMotion={reducedMotion} cameraCommand={cameraCommand} paused={photoIndex!==null||experience!==null} onPhotoOpen={openPhoto} onLandmarkOpen={setExperience} onLandmarks={placeLandmarks} photoFocusRequest={photoFocusRequest}/>

  <div className="world-edge-shade"/>
  <header className="world-header"><button ref={backRef} className="world-back" onClick={onReturn}><ArrowLeft size={17}/><span>{returnLabel??"回到萤屿"}</span></button><div className="world-breadcrumb"><span>FIREFLY ISLE</span><i>/</i>{info.title}</div><button className={`world-audio ${sound?'on':''}`} onClick={onToggleSound} title="林间声场" aria-label={sound?'关闭环境音':'开启林间环境音'}>{sound?<Volume2 size={17}/>:<VolumeX size={17}/>}</button></header>
  {<><div className="world-title"><h1>{info.title}<i>。</i></h1><p>{info.subtitle}</p>{worldId==='jd'&&<div className="world-campus-key" aria-label="三块独立园区"><span><i>1</i>号园区<small>楼群</small></span><span><i>2</i>号园区<small>楼群</small></span><span><i>4</i>号园区<small>街角独栋</small></span></div>}{worldId==='jd'&&<button className="world-photo-entry" disabled={!ready} onClick={()=>{setDetails(false);setPhotoFocusRequest(value=>value+1);setPhotoIndex(0)}}><Images size={14}/><span>4号园区相册<small>03 张照片</small></span><ArrowUpRight size={14}/></button>}{worldId==='school'&&<button className="world-photo-entry" onClick={()=>setExperience('campus-reading')}><BookOpen size={15}/><span>校园经历速览</span><ArrowUpRight size={14}/></button>}<button onClick={()=>setDetails(!details)} aria-expanded={details}>关于这片世界 <ArrowUpRight size={13}/></button>{details&&<div className="world-details"><p>{info.description}</p><small>根据建筑参考图概括的场景意象</small>{info.sourceUrl&&<a href={info.sourceUrl} target="_blank" rel="noreferrer">{info.sourceTitle}<ArrowUpRight size={12}/></a>}</div>}</div><div className="world-camera"><div><button onClick={()=>action('overview')} aria-label="俯瞰世界"><Layers size={15}/><span>俯瞰</span></button><button onClick={()=>action('immersive')} aria-label="近景漫游"><Eye size={16}/><span>近景</span></button></div><div><button onClick={()=>action('in')} aria-label="放大场景"><Plus size={18}/></button><button onClick={()=>action('out')} aria-label="缩小场景"><Minus size={18}/></button><button onClick={()=>action('reset')} aria-label="重置视角"><RotateCcw size={16}/></button></div></div><footer className="world-footer"><div className="world-walk-hint"><Compass size={17}/><span>随处走走<small>WASD / 点击前行 · 拖动环视 · 滚轮缩放</small></span></div><span className="world-location"><i/>{info.location}</span><button onClick={onReturn}><span>{returnLabel??"穿回夜林"}</span><ArrowLeft size={16}/></button></footer></>}
  <div className="world-landmark-labels">{WORLD_LANDMARKS.filter(l=>l.world===worldId).map(landmark=><button className="world-landmark-label" aria-label={landmark.title} title={landmark.title} key={landmark.id} ref={node=>{if(node)landmarkNodes.current.set(landmark.id,node);else landmarkNodes.current.delete(landmark.id);}} style={{left:0,top:0,visibility:'hidden',willChange:'transform'}} onClick={()=>setExperience(landmark.id)}>{landmark.stone?<Gem size={14} style={{color:landmark.stone}}/>:<MapPin size={12}/>}<span>{landmark.title}</span><ArrowUpRight size={13}/></button>)}</div>
  {!ready&&<div className="world-loading"><div className="world-loading-ring"/><span>正在穿过微光</span><strong>{info.title}</strong><small>ANOTHER WORLD IS WAITING</small></div>}
  </div>
  {readingList&&<WorldExperienceDialog entries={campusEntries} onRead={setExperience} onClose={closeExperience}/>}
  {selected&&<WorldExperienceDialog key={selected.id} initialPage={initialPage} landmark={selected} onIndex={worldId==='school'?()=>setExperience('campus-reading'):undefined} onClose={closeExperience} onPhotos={()=>{setExperience(null);setPhotoIndex(0)}}/>}
  {photoIndex!==null&&<CampusPhotoGallery index={photoIndex} onChange={setPhotoIndex} onClose={closePhotos}/>}
 </section>
}
