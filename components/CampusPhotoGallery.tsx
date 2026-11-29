'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, X, ZoomIn, ZoomOut } from 'lucide-react';
import { CAMPUS4_PHOTOS } from '../lib/campus-photos';

type Props = { index: number; onChange: (index: number) => void; onClose: () => void };
export default function CampusPhotoGallery({ index, onChange, onClose }: Props) {
  const dialog = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [zoomed, setZoomed] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const live = useRef({ index, onChange, onClose });
  live.current = { index, onChange, onClose };
  const photo = CAMPUS4_PHOTOS[index];
  const change = (value: number) => {
    setZoomed(false);
    onChange((value + CAMPUS4_PHOTOS.length) % CAMPUS4_PHOTOS.length);
  };
  useEffect(() => {
    setImageFailed(false);
    setZoomed(false);
    stage.current?.scrollTo(0, 0);
  }, [index]);
  useEffect(() => {
    const previous = document.activeElement;
    closeButton.current?.focus();
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault(); event.stopImmediatePropagation(); live.current.onClose();
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault(); event.stopImmediatePropagation(); setZoomed(false);
        live.current.onChange((live.current.index + (event.key === 'ArrowLeft' ? -1 : 1) + CAMPUS4_PHOTOS.length) % CAMPUS4_PHOTOS.length);
      } else if (event.key === 'Tab') {
        const buttons = Array.from(dialog.current?.querySelectorAll<HTMLButtonElement>('button:not([disabled])') ?? []);
        const first = buttons[0], last = buttons.at(-1);
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
      }
    };
    // Handle Escape before the island's own return shortcut.
    window.addEventListener('keydown', key, true);
    return () => {
      window.removeEventListener('keydown', key, true);
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
    };
  }, []);
  return <div className="campus-gallery" ref={dialog} role="dialog" aria-modal="true" aria-labelledby="campus-gallery-title">
    <header className="campus-gallery-header">
      <div><h2 id="campus-gallery-title">片刻存档<span>4号园区</span></h2></div>
      <div className="campus-gallery-actions">
        <button type="button" disabled={imageFailed} onClick={() => setZoomed(value => !value)} aria-label={zoomed ? '还原照片' : '放大照片'} aria-pressed={zoomed}>{zoomed ? <ZoomOut size={18}/> : <ZoomIn size={18}/>}</button>
        <button type="button" ref={closeButton} onClick={onClose} aria-label="关闭相册，回到4号园区"><X size={21}/></button>
      </div>
    </header>
    <div className={`campus-gallery-stage ${zoomed ? 'is-zoomed' : ''}`} ref={stage}>
      {imageFailed ? <div className="campus-gallery-error" role="status">照片暂时未能加载。<a href={photo.src} target="_blank" rel="noreferrer">打开照片</a></div> :
        <button type="button" className="campus-gallery-image" onClick={() => setZoomed(value => !value)} aria-label={zoomed ? '还原照片大小' : '点击放大照片'}>
          <img key={photo.src} src={photo.src} alt={photo.alt} onError={() => setImageFailed(true)} draggable={false}/>
        </button>}
    </div>
    <footer className="campus-gallery-footer">
      <div className="campus-gallery-caption" aria-live="polite"><span>0{index + 1} / 03</span><h3>{photo.title}</h3><small>{zoomed ? '滚动查看细节 · 点击还原' : '完整画面 · 点击放大'}</small></div>
      <nav className="campus-gallery-thumbnails" aria-label="选择照片">{CAMPUS4_PHOTOS.map((item, i) => <button type="button" key={item.src} onClick={() => change(i)} aria-label={`查看照片${i + 1}：${item.title}`} aria-current={i === index ? 'true' : undefined}><img src={item.preview} alt=""/><span>0{i + 1}</span></button>)}</nav>
      <div className="campus-gallery-arrows"><button type="button" onClick={() => change(index - 1)} aria-label="上一张照片"><ArrowLeft size={19}/></button><button type="button" onClick={() => change(index + 1)} aria-label="下一张照片"><ArrowRight size={19}/></button></div>
    </footer>
  </div>;
}
