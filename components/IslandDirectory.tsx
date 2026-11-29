'use client';

import type {ReactNode} from 'react';
import {ArrowUpRight, DoorOpen, Images, Info, Sailboat, Telescope} from 'lucide-react';
import {PROJECTS} from '../lib/portfolio';
import {PORTALS} from '../lib/worlds';
import {WORLD_LANDMARKS, type WorldLandmark} from '../lib/world-landmarks';

type Props = {
  onOpen: (id: number) => void;
  onStory: (landmark: WorldLandmark) => void;
  onPhotos: () => void;
  onBasement: () => void;
  onTelescope: () => void;
  onBoat: () => void;
  onAbout: () => void;
};

function DirectoryItem({children, icon, onClick}: {children: ReactNode; icon?: ReactNode; onClick: () => void}) {
  return (
    <button type="button" className="island-directory-item" onClick={onClick}>
      {icon && <span className="island-directory-icon" aria-hidden="true">{icon}</span>}
      <span>{children}</span>
      <ArrowUpRight size={15} aria-hidden="true"/>
    </button>
  );
}

export default function IslandDirectory({onOpen, onStory, onPhotos, onBasement, onTelescope, onBoat, onAbout}: Props) {
  return (
    <div className="island-directory">
      <h2>内容目录</h2>
      <section className="island-directory-section" aria-labelledby="directory-projects">
        <h3 id="directory-projects">作品与个人资料</h3>
        <div className="island-directory-grid">
          {PROJECTS.map((project, id) => (
            <DirectoryItem
              key={project.title}
              onClick={() => onOpen(id)}
              icon={'cover' in project && project.cover ? <img src={project.cover} alt="" loading="lazy"/> : <Info size={16}/>}
            >
              {id === 3 ? '关于我 · 个人资料' : project.title}
            </DirectoryItem>
          ))}
        </div>
      </section>

      <section className="island-directory-section" aria-labelledby="directory-worlds">
        <h3 id="directory-worlds">异世界</h3>
        <div className="island-directory-grid">
          {PORTALS.map(portal => (
            <section className="island-directory-world" key={portal.worldId} aria-labelledby={`directory-${portal.worldId}`}>
              <h4 id={`directory-${portal.worldId}`}>{portal.name}</h4>
              <DirectoryItem onClick={() => onOpen(portal.id)} icon={<DoorOpen size={16}/>}>进入场景</DirectoryItem>
              {WORLD_LANDMARKS.filter(landmark => landmark.world === portal.worldId).map(landmark => (
                <DirectoryItem key={landmark.id} onClick={() => onStory(landmark)}>{landmark.title}</DirectoryItem>
              ))}
              {portal.worldId === 'jd' && <DirectoryItem onClick={onPhotos} icon={<Images size={16}/>}>4 号园区照片</DirectoryItem>}
            </section>
          ))}
        </div>
      </section>

      <section className="island-directory-section" aria-labelledby="directory-explore">
        <h3 id="directory-explore">岛上探索</h3>
        <div className="island-directory-grid">
          <DirectoryItem onClick={onBasement} icon={<DoorOpen size={16}/>}>地下展厅</DirectoryItem>
          <DirectoryItem onClick={onTelescope} icon={<Telescope size={16}/>}>望远镜与星盘</DirectoryItem>
          <DirectoryItem onClick={onBoat} icon={<Sailboat size={16}/>}>登船出海</DirectoryItem>
          <DirectoryItem onClick={onAbout} icon={<Info size={16}/>}>关于这里</DirectoryItem>
        </div>
      </section>
    </div>
  );
}
