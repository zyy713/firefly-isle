"use client";
import {trackVisit} from '../lib/analytics';
import { useState, useEffect, useRef, useCallback } from "react";
import { ArrowUpRight, ArrowLeft, ArrowRight, X, Volume2, VolumeX, Compass, Navigation, MapPin, MoveUpRight, Menu, ChevronRight, HelpCircle, Plus, Minus, RotateCcw, Layers, Eye, DoorOpen, Telescope, Sailboat, ArrowUp, ArrowDown } from "lucide-react";
import dynamic from "../lib/client-dynamic";
import type { CameraCommand } from "../components/ForestScene";
import { BUILDINGS } from "../lib/island-map";
import { PROJECTS } from "../lib/portfolio";
import { createIslandAmbience } from "../lib/ambient-audio";
import { PORTALS, portalForId, isWorldId, type WorldId } from "../lib/worlds";
import WorldView from "../components/WorldView";
import IslandArrival from "../components/IslandArrival";
import IslandTour from "../components/IslandTour";
import IslandDirectory from "../components/IslandDirectory";
import WorldExperienceDialog from "../components/WorldExperienceDialog";
import CampusPhotoGallery from "../components/CampusPhotoGallery";
import type { WorldLandmark } from "../lib/world-landmarks";
import BasementView from "../components/BasementView";
import TelescopeView from "../components/TelescopeView";
import LandingEntry from "../components/LandingEntry";
import ProjectPortfolio from "../components/ProjectPortfolio";
import { SAILING_ISLANDS } from "../lib/sailing";

const ForestScene = dynamic(() => import("../components/ForestScene"), { ssr: false });


function destinationInfo(id:number){return id<PROJECTS.length?PROJECTS[id]:portalForId(id)!;}

type Label = {id:number; x:number; y:number; visible:boolean};
function Spark({className=""}:{className?:string}) {return <svg className={className} viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="m16 1 3.8 11.2L31 16l-11.2 3.8L16 31l-3.8-11.2L1 16l11.2-3.8L16 1Z" fill="currentColor"/></svg>}
export default function Home(){
 const [tour,setTour]=useState(false);
 const [entered,setEntered]=useState(false);
 const [stargazing,setStargazing]=useState(false),[telescopeNear,setTelescopeNear]=useState(false);
 const [boating,setBoating]=useState(false),[boatNear,setBoatNear]=useState(false),[boatMove,setBoatMove]=useState({x:0,z:0});
 const litIds:number[]=[];const [nearIsland,setNearIsland]=useState<number|null>(null);
 const [cameraCommand,setCameraCommand]=useState<CameraCommand>();
 const cameraAction=useCallback((action:CameraCommand["action"])=>setCameraCommand(v=>({action,id:(v?.id??0)+1})),[]);
 const [world,setWorld]=useState<WorldId|null>(null);
 const [basement,setBasement]=useState(false);
 const [secretNear,setSecretNear]=useState(false);
 const [directoryStory,setDirectoryStory]=useState<WorldLandmark|null>(null);
 const [directoryPhoto,setDirectoryPhoto]=useState<number|null>(null);
 const fromDirectory=useRef(false);
 const directoryButton=useRef<HTMLButtonElement>(null);
 const [mode,setMode]=useState<"explore"|"travel">("explore");
 const [destination,setDestination]=useState<number|null>(null);
 const [near,setNear]=useState<number|null>(null);
 const [labels,setLabels]=useState<Label[]>([]);
 const [position,setPosition]=useState({x:0,z:15});
 const [arriving,setArriving]=useState(true);
 const [ready,setReady]=useState(false);
 const [panel,setPanel]=useState<"works"|"about"|"help"|"worlds"|null>(null);
 const [project,setProject]=useState<number|null>(null);
 const [visited,setVisited]=useState<number[]>([]),[visitedLoaded,setVisitedLoaded]=useState(false);
 const [sound,setSound]=useState(false);
 const [soundVolume,setSoundVolume]=useState(.35);
 const [reducedMotion,setReducedMotion]=useState(false);
 const [toast,setToast]=useState("");
 const dialogRef=useRef<HTMLDivElement>(null);
 const audioRef=useRef<ReturnType<typeof createIslandAmbience>|null>(null);
 const audioToken=useRef(0);
 const panelTrigger=useRef<HTMLElement|null>(null);
 const current=project===null?null:PROJECTS[project];
 useEffect(()=>{if(current)trackVisit('project-'+project,current.title);},[current,project]);
 const notify=(text:string)=>{setToast(text);window.setTimeout(()=>setToast(""),3600)};
 const useTelescope=useCallback(()=>{setDestination(null);setPanel(null);setProject(null);setStargazing(true)},[]);
 const boardBoat=useCallback(()=>{setDestination(null);setPanel(null);setProject(null);setMode("explore");setBoating(true)},[]);
 const returnBoat=useCallback(()=>{setBoating(false);setNearIsland(null);setBoatMove({x:0,z:0})},[]);
 const handleIslandNear=useCallback((id:number|null)=>{setNearIsland(id);},[]);
 const enterBasement=useCallback(()=>{setDestination(null);setPanel(null);setProject(null);setBasement(true)},[]);
 const travel=useCallback((id:number)=>{setStargazing(false);setBoating(false);setPanel(null);setDestination(id);setMode("travel");},[]);
 const enter=useCallback((id:number)=>{setStargazing(false);setDestination(null);const portal=portalForId(id);if(portal){setDestination(null);setWorld(portal.worldId);setPanel(null);setProject(null);history.replaceState(null,"",`#world-${portal.worldId}`);return;}setProject(id);setPanel(null);setVisited(v=>v.includes(id)?v:[...v,id]);history.replaceState(null,"",`#project-${id+1}`);},[]);
 const openDirectory=useCallback(()=>{panelTrigger.current=directoryButton.current;setDestination(null);setBoatMove({x:0,z:0});setPanel("works")},[]);
 const openFromDirectory=useCallback((open:()=>void)=>{fromDirectory.current=true;open()},[]);
 const close=useCallback(()=>{
  const returnToDirectory=fromDirectory.current;
  fromDirectory.current=false;
  setStargazing(false);setBasement(false);setWorld(null);setProject(null);setDirectoryStory(null);setDirectoryPhoto(null);
  setPanel(returnToDirectory?"works":null);
  history.replaceState(null,"",location.pathname);
  if(!returnToDirectory)requestAnimationFrame(()=>{const trigger=panelTrigger.current;if(trigger?.isConnected)trigger.focus();else directoryButton.current?.focus();});
 },[]);
 const closeDirectoryPhoto=useCallback(()=>{
  setDirectoryPhoto(null);
  if(!directoryStory)close();
 },[close,directoryStory]);
 useEffect(()=>{if(!entered)return;const m=window.matchMedia("(prefers-reduced-motion: reduce)");setReducedMotion(m.matches);const stored=localStorage.getItem("firefly-visited");if(stored)try{setVisited(JSON.parse(stored))}catch{};setVisitedLoaded(true);const worldId=location.hash.replace("#world-","");if(isWorldId(worldId)){setWorld(worldId);return;}const id=Number(location.hash.replace("#project-",""))-1;if(Number.isInteger(id)&&id>=0&&id<PROJECTS.length)enter(id);},[enter,entered]);
 useEffect(()=>{if(visitedLoaded)localStorage.setItem("firefly-visited",JSON.stringify(visited));},[visited,visitedLoaded]);
 useEffect(()=>{const key=(e:KeyboardEvent)=>{if(e.key==="Escape"){if(e.defaultPrevented||document.querySelector(".portfolio-reader"))return;if(boating&&!panel&&project===null&&!world&&!basement&&!stargazing&&!directoryStory&&directoryPhoto===null)returnBoat();else close();return;}if((e.target as HTMLElement)?.closest('button,a,input,textarea,select,[role="button"]'))return;if(entered&&!arriving&&!stargazing&&!world&&!basement&&!directoryStory&&directoryPhoto===null&&!panel&&project===null&&!e.repeat&&(e.key==="Enter"||e.key.toLowerCase()==="e")){if(boating){return;}if(telescopeNear){e.preventDefault();useTelescope();return;}if(boatNear){e.preventDefault();boardBoat();return;}if(secretNear){e.preventDefault();enterBasement();return;}if(near!==null){e.preventDefault();enter(near);}}};window.addEventListener("keydown",key);return()=>window.removeEventListener("keydown",key)},[near,panel,project,world,basement,directoryStory,directoryPhoto,returnBoat,secretNear,enter,enterBasement,close,entered,arriving,stargazing,telescopeNear,boatNear,boating,nearIsland,useTelescope,boardBoat]);
 useEffect(()=>{if(panel||project!==null){const old=document.activeElement;if(old instanceof HTMLElement&&!dialogRef.current?.contains(old)&&old!==document.body)panelTrigger.current=old;const frame=requestAnimationFrame(()=>dialogRef.current?.querySelector<HTMLButtonElement>("button")?.focus());const trap=(e:KeyboardEvent)=>{if(e.key!=="Tab"||!dialogRef.current)return;const items=Array.from(dialogRef.current.querySelectorAll<HTMLElement>('button:not([disabled]),a[href],input,[tabindex="0"]'));if(!items.length)return;const first=items[0],last=items[items.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}};window.addEventListener("keydown",trap);return()=>{cancelAnimationFrame(frame);window.removeEventListener("keydown",trap)};}},[panel,project]);
 const toggleSound=useCallback(async()=>{
  const token=++audioToken.current;
  const active=audioRef.current;
  if(active){audioRef.current=null;setSound(false);await active.stop();await active.dispose();return;}
  const ambience=createIslandAmbience();audioRef.current=ambience;ambience.setVolume(soundVolume*(basement?.18:1));
  try{const starting=ambience.start();setSound(true);await starting;if(token!==audioToken.current)await ambience.dispose();}
  catch{if(token===audioToken.current){audioRef.current=null;setSound(false);setToast("环境音暂时无法开启，请再点击一次");window.setTimeout(()=>setToast(""),3600);}await ambience.dispose();}
 },[soundVolume,basement]);
 useEffect(()=>{audioRef.current?.setVolume(soundVolume*(basement?.18:1));},[soundVolume,basement]);
 useEffect(()=>()=>{audioToken.current++;void audioRef.current?.dispose();audioRef.current=null;},[]);
 const handleLabels=useCallback((v:Label[])=>setLabels(v),[]);
 const handlePosition=useCallback((x:number,z:number)=>setPosition({x,z}),[]);
 const handleReady=useCallback(()=>setReady(true),[]);
 const handleTravelEnd=useCallback(()=>setDestination(null),[]);
 const returnLabel=fromDirectory.current?"返回内容目录":undefined;
 const finishArrival=useCallback(()=>setArriving(false),[]);
 const sceneCovered=world!==null||basement||stargazing||directoryStory!==null||directoryPhoto!==null;
 if(!entered)return <LandingEntry onEnter={()=>{trackVisit("enter-island","进入小岛");setTour(true);setEntered(true)}}/>;
 return <main className={`island-app ${boating?"is-boating":""}`}><div className="night-world-shell" inert={arriving||tour||sceneCovered||!!panel||!!current} aria-hidden={sceneCovered||!!panel||!!current}>
  <div className="scene-wrap" aria-label="夜林海岛：点击地面或使用方向键移动，接近建筑后进入项目">
   <ForestScene mode={mode} destination={destination} onNear={setNear} onTravelEnd={handleTravelEnd} onPosition={handlePosition} onReady={handleReady} onEnter={enter} paused={arriving||!!panel||project!==null||sceneCovered} onSecretNear={setSecretNear} onEnterBasement={enterBasement} onTelescopeNear={setTelescopeNear} onUseTelescope={useTelescope} boating={boating} boatMove={boatMove} onBoatNear={setBoatNear} onBoardBoat={boardBoat} sailingLitIds={litIds} onSailingIslandNear={handleIslandNear} reducedMotion={reducedMotion} onLabels={handleLabels} cameraCommand={cameraCommand}/>
  </div>
  <div className="scene-vignette"/>
  <header className="site-header"><a className="brand" href="#" onClick={e=>{e.preventDefault();close();setDestination(null)}} aria-label="萤屿首页"><Spark/><span className="brand-name">萤屿<span>FIREFLY ISLE</span></span></a><nav className="header-nav" aria-label="主要导航"><button className="worlds-link" onClick={()=>setPanel("worlds")}><Spark/>异世界<small>03</small></button><button className="about-link" onClick={()=>setPanel("about")}>关于这里</button><button className={`directory-button ${panel==="works"?"active":""}`} ref={directoryButton} onClick={openDirectory}><span>内容目录</span><Menu size={16}/></button></nav></header>
  <section className={`scene-intro ${near!==null||Math.hypot(position.x,position.z-15)>1.5||cameraCommand?.action==="immersive"||cameraCommand?.action==="in"?"quiet":""}`} aria-label="欢迎来到这里，探索这里并认识我吧！"><h1 lang="en">Welcome here.<br/>Explore and<br/>get to know me.</h1></section>

  <div className="building-labels">{labels.filter(l=>l.visible).map(l=><button key={l.id} className={`building-label ${near===l.id?"is-near":""} ${l.id>=PROJECTS.length?"portal-label":""} ${visited.includes(l.id)?"was-visited":""}`} style={{left:l.x,top:l.y,borderColor:l.id>=PROJECTS.length?portalForId(l.id)?.color+"77":undefined}} onClick={()=>near===l.id?enter(l.id):travel(l.id)} aria-label={`${near===l.id?"进入":"前往"}${destinationInfo(l.id).title}`}><span className="building-no">{l.id>=PROJECTS.length?<Spark/>:`0${l.id+1}`}</span><span className="building-label-text"><b>{destinationInfo(l.id).title}</b><small>{near===l.id?(l.id>=PROJECTS.length?"穿过传送门 ↗":l.id===3?"查看个人资料 ↗":"点击进入项目 ↗"):destinationInfo(l.id).place}</small></span>{near===l.id&&<ArrowUpRight size={15}/>}</button>)}</div>
  <div className={`arrival-card ${near!==null&&project===null&&!world&&!basement&&!secretNear&&!telescopeNear&&!boatNear&&!boating?"show":""}`} aria-live="polite">{near!==null&&<><span className="arrival-spark"><Spark/></span><div><small>{near>=PROJECTS.length?"异世界入口 · ENTER PORTAL":`你已抵达 · 0${near+1}`}</small><strong>{destinationInfo(near).title}</strong></div><button onClick={()=>enter(near)}>{near>=PROJECTS.length?"穿过传送门":near===3?"查看个人资料":"进入项目"} <ArrowUpRight size={17}/><kbd>E</kbd></button></>}</div>
  {secretNear&&!boating&&!telescopeNear&&!panel&&project===null&&!world&&!basement&&<div className="discovery-prompt" role="status"><DoorOpen size={20}/><div><small>草间，有一扇藏起来的门</small><strong>要下去看看吗？</strong></div><button onClick={enterBasement}>探索地下室 <ArrowUpRight size={16}/><kbd>E</kbd></button></div>}
  {telescopeNear&&!boating&&!panel&&project===null&&!world&&!basement&&<div className="discovery-prompt" role="status"><Telescope size={22}/><strong>去看看星星？</strong><button onClick={useTelescope}>望向巨蟹座 <ArrowUpRight size={16}/></button></div>}
  {boatNear&&!boating&&!panel&&project===null&&!world&&!basement&&<div className="discovery-prompt" role="status"><Sailboat size={22}/><strong>海上还有五座小岛。</strong><button onClick={boardBoat}>登船出海 <ArrowUpRight size={16}/></button></div>}
  {boating&&!panel&&project===null&&!sceneCovered&&<div className="boat-controls"><Sailboat size={20}/><span>{nearIsland===null?"去看看远处的小岛":`${SAILING_ISLANDS.find(island=>island.id===nearIsland)?.name??"小岛"}，到啦。`}</span><div className="boat-mobile" aria-label="驾驶方向">{[{x:-1,z:0,icon:ArrowLeft,label:"向左航行"},{x:0,z:1,icon:ArrowUp,label:"向前航行"},{x:0,z:-1,icon:ArrowDown,label:"向后航行"},{x:1,z:0,icon:ArrowRight,label:"向右航行"}].map(({x,z,icon:Icon,label})=><button key={label} aria-label={label} onPointerDown={event=>{event.currentTarget.setPointerCapture(event.pointerId);setBoatMove({x,z})}} onPointerUp={()=>setBoatMove({x:0,z:0})} onPointerCancel={()=>setBoatMove({x:0,z:0})} onLostPointerCapture={()=>setBoatMove({x:0,z:0})}><Icon size={15}/></button>)}</div><button onClick={returnBoat}>返回码头</button></div>}
  <div className="exploration-status"><span className="live-dot"/><span>{destination!==null?`正前往「${destinationInfo(destination).title}」` :near!==null?(near>=PROJECTS.length?"另一边的世界，正在等你":"灯光为你留着，推门看看吧"):"不必着急，随处走走"}</span></div>
  <footer className="scene-controls"><div className="movement-guide"><div className="key-cluster"><kbd>W</kbd><div><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></div></div><span>自由移动<small>点击前行 · 拖动环视</small></span><span className="guide-divider"/><button className="help-button" onClick={()=>setPanel("help")} aria-label="查看漫游指南"><HelpCircle size={17}/></button></div><div className="mode-control" role="group" aria-label="移动方式"><button className={mode==="explore"?"selected":""} onClick={()=>{setMode("explore");setDestination(null)}}><Compass size={17}/>自由探索</button><button className={mode==="travel"?"selected":""} onClick={()=>{setMode("travel");notify("点击建筑名称或右侧地图，即刻前往")}}><Navigation size={16}/>快速抵达</button></div><div className="ambient-controls"><button className={`sound-button ${sound?"on":""}`} onClick={()=>void toggleSound()} title="水声 · 林风 · 远处的夜枭" aria-label={sound?"关闭水声、风声与猫头鹰环境音":"开启水声、风声与猫头鹰环境音"}>{sound?<Volume2 size={17}/>:<VolumeX size={17}/>}<span>环境音{sound?"开":"关"}</span></button><div className="island-time"><span className="moon-icon"/>NIGHTFALL <small>23:08</small></div></div></footer>
  <aside className="camera-tools" aria-label="场景视角与缩放"><div className="camera-presets"><button onClick={()=>cameraAction("overview")} title="俯瞰全岛" aria-label="切换到俯瞰全岛视角"><Layers size={14}/><span>俯瞰</span></button><button onClick={()=>cameraAction("immersive")} title="近景漫游" aria-label="切换到人物附近的近景视角"><Eye size={15}/><span>近景</span></button></div><div className="camera-adjust"><button onClick={()=>cameraAction("in")} title="放大场景" aria-label="放大场景"><Plus size={18}/></button><button onClick={()=>cameraAction("out")} title="缩小场景" aria-label="缩小场景"><Minus size={18}/></button><span className="camera-divider"/><button onClick={()=>cameraAction("reset")} title="回到初始视角" aria-label="回到初始视角"><RotateCcw size={16}/></button></div><span className="camera-hint">拖动换视角 · 滚轮缩放</span></aside>
  <aside className="mini-map" aria-label="小岛快速导航"><div className="map-top"><span>ISLAND MAP</span><span className="map-north">N ↑</span></div><svg viewBox="0 0 170 112" aria-label="点击建筑快速抵达"><path className="map-coast" d="M6 25Q50 7 95 16T163 23"/><path className="map-path" d="M83 105Q83 64 31 65Q57 45 63 30Q103 32 122 46Q153 85 83 105"/>{BUILDINGS.map((b,i)=><g key={b.id} role="button" tabIndex={0} className={`map-building ${near===i?"active":""}`} onClick={()=>travel(i)} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();travel(i)}}} aria-label={`前往${PROJECTS[i].title}`}><rect className="map-hit-area" x={b.x*3+82-13} y={b.z*2.2+50-13} width="26" height="26" fill="transparent"/><rect x={b.x*3+82-5} y={b.z*2.2+50-5} width="10" height="10" rx="1"/><text x={b.x*3+82+9} y={b.z*2.2+54}>{`0${i+1}`}</text></g>)}{PORTALS.map(p=><g key={p.id} role="button" tabIndex={0} className={`map-portal portal-${p.worldId}`} onClick={()=>travel(p.id)} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();travel(p.id)}}} aria-label={`前往${p.title}传送门`}><rect className="map-hit-area" x={p.x*3+82-12} y={p.z*2.2+50-12} width="24" height="24" fill="transparent"/><path d={`M${p.x*3+82} ${p.z*2.2+50-5}l4 5-4 5-4-5Z`} fill={p.color}/></g>)}<circle className="map-player-aura" cx={Math.max(6,Math.min(164,position.x*3+82))} cy={Math.max(8,Math.min(106,position.z*2.2+50))} r="6"/><circle className="map-player" cx={Math.max(6,Math.min(164,position.x*3+82))} cy={Math.max(8,Math.min(106,position.z*2.2+50))} r="2.5"/></svg><div className="map-bottom"><span><i/>你在这里</span><span>{visited.length} / 5 已探索</span></div></aside>

  {toast&&<div className="toast" role="status">{toast}</div>}
 </div>
  {(panel||current)&&<div className={`overlay ${current?"project-overlay":""}`} onClick={e=>{if(e.target===e.currentTarget)close()}}><div className={`dialog ${current?(project===3?"info-dialog profile-dialog":"project-dialog"):panel==="works"||panel==="worlds"?"directory-dialog":"info-dialog"}`} ref={dialogRef} role="dialog" aria-modal="true" aria-label={current?current.title:panel==="works"?"内容目录":panel==="help"?"漫游指南":panel==="worlds"?"异世界传送门":"关于这里"}>
   <button className="close-button" onClick={close} aria-label={fromDirectory.current?"返回内容目录":"关闭"}><X size={20}/></button>
   {panel==="works"&&<IslandDirectory
    onOpen={id=>openFromDirectory(()=>enter(id))}
    onStory={landmark=>openFromDirectory(()=>{setPanel(null);setDirectoryStory(landmark)})}
    onPhotos={()=>openFromDirectory(()=>{setPanel(null);setDirectoryPhoto(0)})}
    onBasement={()=>openFromDirectory(enterBasement)}
    onTelescope={()=>openFromDirectory(useTelescope)}
    onBoat={boating?()=>setPanel(null):boardBoat}
    onAbout={()=>openFromDirectory(()=>setPanel("about"))}
   />}
   {panel==="worlds"&&<><div className="panel-eyebrow">BEYOND THE FOREST / THREE GATES</div><h2>树林尽头，<br/>另有世界。</h2><p className="panel-intro">选择一个异世界，直接进入场景。</p><div className="portal-directory">{PORTALS.map(p=><button key={p.id} className={`portal-directory-card gate-${p.worldId}`} onClick={()=>enter(p.id)}><div className="gate-preview"><div className="gate-orbit"/><div className="gate-opening">{p.worldId==='jd'?<svg viewBox="0 0 200 132"><path d="M20 34h164v44H20ZM20 86h164v44H20Z" fill="#c7cfb4"/><path d="M136 2h48v24h-48Z" fill="#c2cdaa"/><path d="M12 29h178M12 82h178" stroke="#8fa4a1" strokeWidth="4"/><g fill="#bedce6" stroke="#f2f4e8" strokeWidth="1.5"><path d="M147 7h27v15h-27Z"/><path d="M34 49h49v15H34Zm87 0h49v15h-49ZM34 36h49v15H34Zm87 0h49v15h-49ZM83 47h38v4H83ZM34 62h49v16H34Zm87 0h49v16h-49ZM83 62h38v5H83Z"/><path d="M34 102h32v15H34Zm104 0h32v15h-32ZM34 88h32v16H34Zm52 0h32v16H86Zm52 0h32v16h-32ZM66 88h20v5H66Zm52 0h20v5h-20ZM34 115h32v15H34Zm52 0h32v15H86Zm52 0h32v15h-32Z"/></g><path d="M66 122h20m32 0h20" stroke="#bedce6" strokeWidth="4"/><g fontFamily="sans-serif" fontSize="9" textAnchor="middle" fill="#507968"><text x="12" y="103">1</text><text x="12" y="49">2</text><text x="185" y="9">4</text></g></svg>:p.worldId==='tencent'?<svg viewBox="0 0 200 130"><ellipse cx="100" cy="104" rx="87" ry="23" fill="#b3c7a0"/><g fill="#d4e3e2" stroke="#8fb3b6" strokeWidth="1"><rect x="20" y="75" width="21" height="34" rx="5"/><rect x="31" y="48" width="22" height="49" rx="5"/><rect x="52" y="28" width="24" height="60" rx="6"/><rect x="82" y="9" width="27" height="76" rx="7"/><rect x="116" y="31" width="24" height="58" rx="6"/><rect x="151" y="60" width="25" height="43" rx="6"/><rect x="130" y="84" width="23" height="30" rx="5"/></g><g fill="#bed48d"><ellipse cx="30" cy="77" rx="8" ry="3"/><ellipse cx="42" cy="50" rx="9" ry="3"/><ellipse cx="64" cy="30" rx="10" ry="3"/><ellipse cx="96" cy="12" rx="11" ry="4"/></g><g stroke="#edf0df" strokeWidth="5" fill="#a3b6a0"><ellipse cx="103" cy="88" rx="17" ry="7"/><ellipse cx="81" cy="101" rx="18" ry="8"/><ellipse cx="99" cy="118" rx="20" ry="8"/></g><ellipse cx="81" cy="101" rx="7" ry="3" fill="#668c89"/><ellipse cx="99" cy="118" rx="12" ry="4" fill="#e4ece2"/></svg>:<svg viewBox="0 0 200 130"><path d="M60 116V47a40 40 0 0 1 80 0v69" fill="none" stroke="#e1d7ee" strokeWidth="7"/><path d="M77 115V52a23 23 0 0 1 46 0v63" fill="#e1d7ee" opacity=".3"/><path d="M34 118h132" stroke="#e1d7ee" strokeWidth="3"/></svg>}</div></div><span className="gate-card-eyebrow">{p.english}</span><h3>{p.title}<small>{p.name}</small></h3><p>{p.short}</p><span className="gate-card-action">进入异世界 <ArrowUpRight size={16}/></span></button>)}</div></>}
   {panel==="about"&&<><h2>关于这里</h2><p className="about-main">你好呀，我是周以盈～目前是中国传媒大学视觉传达设计的大四学生，我关注服务设计、创新交互与 AI 产品体验，如果你有话想对我说，到海边开始航行吧，一起去看看远处的群岛。</p><p>萤屿-Ying屿，在这里你可以走到想去的位置开始了解我。高草、夜风、萤火，为你亮着灯的地方都是我们会见面的地方。希望慢慢探索能够让你了解我更多一点，或发现我们的共鸣。</p><button className="primary-button" onClick={()=>{fromDirectory.current=false;openDirectory()}}>打开内容目录 <ArrowUpRight size={16}/></button></>}
   {panel==="help"&&<><div className="panel-eyebrow">A GENTLE GUIDE</div><h2>像散步一样探索。</h2><div className="help-steps"><div><span>01</span><section><h3>自由走走</h3><p>按 W A S D / 方向键，或点击任意地面移动。<br/>手机上轻触想去的位置即可。</p></section></div><div><span>02</span><section><h3>循光而行</h3><p>点击建筑名称或地图标记可以前往入口。<br/>打开「内容目录」可以直接查看。</p></section></div><div><span>03</span><section><h3>换个角度看看</h3><p>拖动场景旋转视角，滚轮或双指捏合缩放。<br/>右侧可切换俯瞰、近景，并随时重置视角。</p></section></div><div><span>04</span><section><h3>推门看作品</h3><p>走近门口，点击「进入项目」或按 E / Enter。<br/>按 Esc 随时回到小岛。</p></section></div></div><div className="portal-guide-note"><Spark/><p>林缘还有三扇异世界传送门：学校、京东、腾讯。<br/>从顶部「异世界」可直接进入，也可以走到门前按 E 穿越。</p></div><label className="motion-setting"><input type="checkbox" checked={reducedMotion} onChange={e=>setReducedMotion(e.target.checked)}/><span>减少场景动态</span><small>让夜晚更安静一点</small></label><label className="sound-volume-setting"><span>环境音量</span><input type="range" min="0" max="1" step="0.01" value={soundVolume} onChange={e=>setSoundVolume(Number(e.target.value))} aria-label="环境音量"/><output>{Math.round(soundVolume*100)}%</output></label><p className="sound-layer-note">近岸水声 · 穿林风声 · 远处的夜枭<br/>点击右下角的声音按钮，听见小岛的夜晚。</p><button className="primary-button" onClick={close}>开始散步 <ArrowRight size={16}/></button></>}
   {current&&project===3&&<>
    <div className="project-nav"><button onClick={close}><ArrowLeft size={16}/>{fromDirectory.current?"返回内容目录":"返回小岛"}</button></div>
    <div className="profile-heading"><h2>周以盈</h2><p lang="en">Yiying Zhou</p></div>
    <p className="profile-intro">我喜欢从日常观察里发现问题，再用设计、原型与小规模验证，把想法做成可以体验的东西。</p>
    <dl className="profile-facts">
      <div><dt>教育背景</dt><dd>中国传媒大学 · 视觉传达设计（广告设计方向）本科<br/><span>2023.09 至 2027.07</span></dd></div>
      <div><dt>关注方向</dt><dd>服务设计、创新交互与 AI 产品体验</dd></div>
      <div><dt>实习经历</dt><dd>京东 · AIGC 创意产品经理实习生<br/>腾讯 · AI 产品运营实习生</dd></div>
    </dl>
   </>}
   {current&&project!==3&&<><div className="project-nav"><button onClick={close}><ArrowLeft size={16}/>{fromDirectory.current?"返回内容目录":"返回小岛"}</button></div><div className="project-heading"><div><h2>{current.title}</h2><p>{current.subtitle}</p></div><Spark/></div><details className="project-summary"><summary>项目概览</summary><div className="project-body"><aside><div><small>项目类型</small><span>{current.category}</span></div><div><small>我的参与</small><span>{current.role}</span></div><div><small>探索方向</small><span>{current.focus}</span></div></aside><section><h3>{current.heading}</h3><p>{current.description}</p>{current.highlights.length>0&&<div className="project-highlights">{current.highlights.map(h=><div key={h.title}><h4>{h.title}</h4><p>{h.text}</p></div>)}</div>}</section></div></details><ProjectPortfolio key={project??0} projectId={project===4?6:project??0}/><div className="next-project"><span>继续探索</span><button onClick={()=>{const id=((project??0)+1)%PROJECTS.length;enter(id)}}>{PROJECTS[((project??0)+1)%PROJECTS.length].title}<ArrowUpRight size={22}/></button></div></>}

  </div></div>}
 {directoryStory&&directoryPhoto===null&&<WorldExperienceDialog key={directoryStory.id} landmark={directoryStory} onPhotos={()=>setDirectoryPhoto(0)} onClose={close} closeLabel="返回内容目录"/>}
 {directoryPhoto!==null&&<CampusPhotoGallery index={directoryPhoto} onChange={setDirectoryPhoto} onClose={closeDirectoryPhoto}/>}
 {world&&<WorldView key={world} worldId={world} onReturn={close} returnLabel={returnLabel} reducedMotion={reducedMotion} sound={sound} onToggleSound={()=>void toggleSound()}/> }
 {stargazing&&<TelescopeView onReturn={close} returnLabel={returnLabel} reducedMotion={reducedMotion}/>}
 {basement&&<BasementView onReturn={close} returnLabel={returnLabel} reducedMotion={reducedMotion}/>}
 {arriving&&<IslandArrival ready={ready} onEntered={finishArrival}/>}
 {tour&&!arriving&&ready&&!sceneCovered&&!panel&&!current&&<IslandTour onDone={()=>{setTour(false);requestAnimationFrame(()=>document.querySelector<HTMLCanvasElement>(".scene-wrap canvas")?.focus({preventScroll:true}));}}/>}
 </main>
}
