'use client';

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ArrowRight, Expand, Maximize, Minus, Plus, X } from 'lucide-react';
import { getPortfolioPages } from '../lib/portfolio-pages';

type PortfolioPage = Pick<ReturnType<typeof getPortfolioPages>[number], 'number' | 'projectTitle' | 'src' | 'width' | 'height' | 'alt'> & { fullSrc?: string };
type ImageState = 'loading' | 'ready' | 'error';
type Point = { x: number; y: number };
type ReaderLayout = { width: number; height: number; canvasWidth: number; canvasHeight: number };

const pageNumber = (number: number) => String(number).padStart(2, '0');
const boundZoom = (zoom: number) => Math.min(6, Math.max(1, zoom));

function PortfolioImage({ page, eager = false, onOpen }: {
  page: PortfolioPage;
  eager?: boolean;
  onOpen?: () => void;
}) {
  const [state, setState] = useState<ImageState>('loading');
  const [attempt, setAttempt] = useState(0);
  const imageSource = eager ? page.fullSrc ?? page.src : page.src;
  const source = attempt ? `${imageSource}${imageSource.includes('?') ? '&' : '?'}retry=${attempt}` : imageSource;

  return <div className={`portfolio-sheet is-${state}`} style={{ aspectRatio: `${page.width} / ${page.height}` }} aria-busy={state === 'loading'}>
    <img
      key={source}
      src={source}
      width={page.width}
      height={page.height}
      alt={page.alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      draggable={false}
      onLoad={() => setState('ready')}
      onError={() => setState('error')}
    />
    {state === 'loading' && <div className="portfolio-image-status" role="status"><span className="portfolio-loading-dot" aria-hidden="true"/><span>正在载入第 {pageNumber(page.number)} 页</span></div>}
    {state === 'error' && <div className="portfolio-image-status portfolio-image-error" role="status">
      <span>这一页暂时未能载入</span>
      <button type="button" onClick={() => { setState('loading'); setAttempt(value => value + 1); }}>重新载入</button>
    </div>}
    {onOpen && state !== 'error' && <button type="button" className="portfolio-sheet-open" onClick={event => { event.currentTarget.focus({ preventScroll: true }); onOpen(); }} aria-label={`放大阅读${page.projectTitle}第 ${pageNumber(page.number)} 页`}><span aria-hidden="true"><Expand size={16}/></span></button>}
  </div>;
}

export function PortfolioReader({ pages, index, onChange, onClose, fitSmallImages = false }: {
  fitSmallImages?: boolean;
  pages: PortfolioPage[];
  index: number;
  onChange: (index: number) => void;
  onClose: () => void;
}) {
  const titleId = useId();
  const hintId = useId();
  const dialog = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const [zoom, setZoom] = useState(1);
  const [dragging, setDragging] = useState(false);
  const zoomValue = useRef(1);
  const layoutValue = useRef<ReaderLayout>({ width: 1, height: 1, canvasWidth: 1, canvasHeight: 1 });
  const pendingAnchor = useRef<{ x: number; y: number; viewX: number; viewY: number } | null>(null);
  const pointers = useRef(new Map<number, Point>());
  const pan = useRef<{ point: Point; left: number; top: number } | null>(null);
  const pinch = useRef<{ distance: number; zoom: number } | null>(null);
  const live = useRef({ index, onChange, onClose });
  useLayoutEffect(() => { live.current = { index, onChange, onClose }; }, [index, onChange, onClose]);

  const page = pages[index];
  const fit = Math.min(Math.max(1, viewport.width - 32) / page.width, Math.max(1, viewport.height - 32) / page.height, fitSmallImages ? Infinity : 1);
  const imageWidth = page.width * fit * zoom;
  const imageHeight = page.height * fit * zoom;
  const canvasWidth = Math.max(viewport.width, imageWidth + 32);
  const canvasHeight = Math.max(viewport.height, imageHeight + 32);

  const changeZoom = useCallback((value: number, anchor?: Point) => {
    const element = stage.current;
    const next = boundZoom(value);
    if (!element || Math.abs(next - zoomValue.current) < 0.001) return;
    const bounds = element.getBoundingClientRect();
    const viewX = anchor ? anchor.x - bounds.left : element.clientWidth / 2;
    const viewY = anchor ? anchor.y - bounds.top : element.clientHeight / 2;
    const layout = layoutValue.current;
    pendingAnchor.current = {
      x: (element.scrollLeft + viewX - (layout.canvasWidth - layout.width) / 2) / layout.width,
      y: (element.scrollTop + viewY - (layout.canvasHeight - layout.height) / 2) / layout.height,
      viewX,
      viewY,
    };
    zoomValue.current = next;
    setZoom(next);
  }, []);

  useLayoutEffect(() => {
    layoutValue.current = { width: imageWidth, height: imageHeight, canvasWidth, canvasHeight };
    const element = stage.current;
    const anchor = pendingAnchor.current;
    if (!element || !anchor) return;
    element.scrollLeft = (canvasWidth - imageWidth) / 2 + anchor.x * imageWidth - anchor.viewX;
    element.scrollTop = (canvasHeight - imageHeight) / 2 + anchor.y * imageHeight - anchor.viewY;
    pendingAnchor.current = null;
  }, [canvasWidth, canvasHeight, imageWidth, imageHeight]);

  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    const measure = () => setViewport({ width: element.clientWidth, height: element.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    const wheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      event.stopPropagation();
      changeZoom(zoomValue.current * Math.exp(-event.deltaY * 0.01), { x: event.clientX, y: event.clientY });
    };
    element.addEventListener('wheel', wheel, { passive: false });
    return () => { observer.disconnect(); element.removeEventListener('wheel', wheel); };
  }, [changeZoom]);

  const changePage = useCallback((nextIndex: number) => {
    if (nextIndex === live.current.index || nextIndex < 0 || nextIndex >= pages.length) return;
    zoomValue.current = 1;
    pendingAnchor.current = null;
    pointers.current.clear();
    pan.current = null;
    pinch.current = null;
    setZoom(1);
    setDragging(false);
    stage.current?.scrollTo(0, 0);
    live.current.onChange(nextIndex);
  }, [pages.length]);

  useEffect(() => {
    const previous = document.activeElement;
    const scrollPositions: { element: HTMLElement; top: number; left: number }[] = [];
    if (previous instanceof HTMLElement) {
      for (let element = previous.parentElement; element; element = element.parentElement) {
        if (element.scrollHeight > element.clientHeight || element.scrollWidth > element.clientWidth) scrollPositions.push({ element, top: element.scrollTop, left: element.scrollLeft });
      }
    }
    const background = Array.from(document.body.children).filter((element): element is HTMLElement => element instanceof HTMLElement && element !== dialog.current);
    const inertValues = background.map(element => ({ element, inert: element.inert }));
    background.forEach(element => { element.inert = true; });
    closeButton.current?.focus({ preventScroll: true });

    const focusable = () => Array.from(dialog.current?.querySelectorAll<HTMLElement>('button:not([disabled]),[tabindex="0"]') ?? []);
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Tab') {
        event.stopImmediatePropagation();
        const items = focusable();
        const first = items[0], last = items.at(-1);
        if (!dialog.current?.contains(document.activeElement) || (event.shiftKey && document.activeElement === first)) { event.preventDefault(); (event.shiftKey ? last : first)?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
        return;
      }
      if (event.key === 'Escape') {
        event.preventDefault(); event.stopImmediatePropagation(); live.current.onClose();
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault(); event.stopImmediatePropagation();
        changePage(live.current.index + (event.key === 'ArrowLeft' ? -1 : 1));
      } else if (['+', '=', '-', '0'].includes(event.key)) {
        event.preventDefault(); event.stopImmediatePropagation();
        changeZoom(event.key === '0' ? 1 : zoomValue.current * (event.key === '-' ? 1 / 1.35 : 1.35));
      }
    };
    const keepFocus = (event: FocusEvent) => {
      if (event.target instanceof Node && !dialog.current?.contains(event.target)) closeButton.current?.focus({ preventScroll: true });
    };
    // The island also handles Escape and Tab; the reader owns these while open.
    window.addEventListener('keydown', key, true);
    document.addEventListener('focusin', keepFocus, true);
    return () => {
      window.removeEventListener('keydown', key, true);
      document.removeEventListener('focusin', keepFocus, true);
      inertValues.forEach(({ element, inert }) => { element.inert = inert; });
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true });
      scrollPositions.forEach(({ element, top, left }) => { element.scrollTop = top; element.scrollLeft = left; });
    };
  }, [changeZoom, changePage]);

  const startPointer = (event: ReactPointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest('button') || (event.pointerType === 'mouse' && event.button !== 0)) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const points = Array.from(pointers.current.values());
    if (points.length === 2) {
      pinch.current = { distance: Math.hypot(points[1].x - points[0].x, points[1].y - points[0].y), zoom: zoomValue.current };
      pan.current = null;
    } else {
      pan.current = { point: points[0], left: event.currentTarget.scrollLeft, top: event.currentTarget.scrollTop };
    }
    setDragging(true);
  };

  const movePointer = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(event.pointerId)) return;
    event.preventDefault();
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const points = Array.from(pointers.current.values());
    if (points.length >= 2 && pinch.current) {
      const distance = Math.hypot(points[1].x - points[0].x, points[1].y - points[0].y);
      changeZoom(pinch.current.zoom * distance / Math.max(1, pinch.current.distance), { x: (points[0].x + points[1].x) / 2, y: (points[0].y + points[1].y) / 2 });
    } else if (pan.current) {
      event.currentTarget.scrollLeft = pan.current.left - (event.clientX - pan.current.point.x);
      event.currentTarget.scrollTop = pan.current.top - (event.clientY - pan.current.point.y);
    }
  };

  const endPointer = (event: ReactPointerEvent<HTMLDivElement>) => {
    pointers.current.delete(event.pointerId);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    pinch.current = null;
    const point = Array.from(pointers.current.values())[0];
    pan.current = point ? { point, left: event.currentTarget.scrollLeft, top: event.currentTarget.scrollTop } : null;
    if (!point) setDragging(false);
  };

  return createPortal(<div
    className="portfolio-reader"
    ref={dialog}
    role="dialog"
    aria-modal="true"
    aria-labelledby={titleId}
    aria-describedby={hintId}
    data-portfolio-reader="true"
    onClick={event => event.stopPropagation()}
    onPointerDown={event => event.stopPropagation()}
  >
    <header className="portfolio-reader-header">
      <div className="portfolio-reader-heading"><h2 id={titleId}>{page.projectTitle}</h2><span aria-live="polite">第 {pageNumber(page.number)} 页 <i aria-hidden="true">·</i> {index + 1} / {pages.length}</span></div>
      <div className="portfolio-reader-tools">
        <div className="portfolio-zoom-tools" aria-label="缩放页面">
          <button type="button" onClick={() => changeZoom(zoomValue.current / 1.35)} disabled={zoom <= 1} aria-label="缩小页面"><Minus size={18}/></button>
          <button type="button" className="portfolio-zoom-reset" onClick={() => changeZoom(1)} aria-label="页面适合窗口" title="适合窗口（0）">{Math.round(zoom * 100)}%</button>
          <button type="button" onClick={() => changeZoom(zoomValue.current * 1.35)} disabled={zoom >= 6} aria-label="放大页面"><Plus size={18}/></button>
          <button type="button" className="portfolio-fit-button" onClick={() => changeZoom(1)} aria-label="适合窗口" title="适合窗口（0）"><Maximize size={17}/></button>
        </div>
        <button type="button" className="portfolio-reader-close" ref={closeButton} onClick={onClose} aria-label="关闭大图，返回原阅读位置"><X size={21}/></button>
      </div>
    </header>
    <div
      ref={stage}
      className={`portfolio-reader-stage${zoom > 1 ? ' is-zoomed' : ''}${dragging ? ' is-dragging' : ''}`}
      tabIndex={0}
      aria-label="作品页面。放大后可拖动或滚动查看细节"
      onPointerDown={startPointer}
      onPointerMove={movePointer}
      onPointerUp={endPointer}
      onPointerCancel={endPointer}
      onDoubleClick={event => { if (!(event.target as HTMLElement).closest('button')) changeZoom(zoomValue.current > 1 ? 1 : 2.5, { x: event.clientX, y: event.clientY }); }}
    >
      <div className="portfolio-reader-canvas" style={{ width: canvasWidth, height: canvasHeight }}>
        <div className="portfolio-reader-page" style={{ width: imageWidth, height: imageHeight, left: (canvasWidth - imageWidth) / 2, top: (canvasHeight - imageHeight) / 2 }}>
          <PortfolioImage key={page.src} page={page} eager/>
        </div>
      </div>
    </div>
    <footer className="portfolio-reader-footer">
      <p id={hintId}>{zoom > 1 ? '拖动或滚动查看细节 · 双击还原' : '双击放大 · 双指缩放'}</p>
      <nav aria-label="翻阅作品页面"><button type="button" onClick={() => changePage(index - 1)} disabled={index === 0} aria-label="上一页"><ArrowLeft size={18}/><span>上一页</span></button><button type="button" onClick={() => changePage(index + 1)} disabled={index === pages.length - 1} aria-label="下一页"><span>下一页</span><ArrowRight size={18}/></button></nav>
    </footer>
  </div>, document.body);
}

export default function ProjectPortfolio({ projectId }: { projectId: number }) {
  const isYibao = projectId === 4;
  const pages = useMemo(() => getPortfolioPages(projectId), [projectId]);
  const [readerIndex, setReaderIndex] = useState<number | null>(null);
  const titleId = useId();
  const pageElements = useRef(new Map<number, HTMLLIElement>());
  const closeReader = useCallback(() => setReaderIndex(null), []);
  if (!pages.length) return null;

  return <section className={isYibao ? "project-portfolio yibao-portfolio" : "project-portfolio"} aria-labelledby={titleId}>
    <header className="portfolio-header"><div><h3 id={titleId}>{projectId === 3 ? '完整作品集' : '完整项目'}</h3><span>{pages.length} 页 <i aria-hidden="true">·</i> 点击页面放大阅读</span></div>
      <select aria-label="跳转到作品页" defaultValue="" onChange={event => {
        const target = pageElements.current.get(Number(event.currentTarget.value));
        target?.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        target?.focus({ preventScroll: true });
        event.currentTarget.value = '';
      }}><option value="" disabled>跳至页面</option>{pages.map(page => <option key={page.number} value={page.number}>{pageNumber(page.number)}{projectId === 3 ? ` · ${page.projectTitle}` : ''}</option>)}</select>
    </header>
    <ol className="portfolio-pages">{pages.map((page, index) => <li key={page.src} className={isYibao ? (page.kind === "document" ? "yibao-document" : page.width > page.height ? "yibao-web" : undefined) : undefined} ref={element => { if (element) pageElements.current.set(page.number, element); else pageElements.current.delete(page.number); }} data-portfolio-page={page.number} tabIndex={-1} aria-label={`${page.projectTitle}第 ${pageNumber(page.number)} 页`}>
      {projectId === 3 && (index === 0 || page.projectTitle !== pages[index - 1].projectTitle) && <div className="portfolio-chapter"><h4>{page.projectTitle}</h4><span>{pageNumber(page.number)}—{pageNumber(pages.filter(item => item.projectTitle === page.projectTitle).at(-1)?.number ?? page.number)}</span></div>}
      <figure className={page.height>page.width*1.5?'portfolio-portrait':undefined}><PortfolioImage page={page} onOpen={() => setReaderIndex(index)}/><figcaption><span>{pageNumber(page.number)}</span><span>放大阅读 <Expand size={12} aria-hidden="true"/></span></figcaption></figure>
    </li>)}</ol>
    {readerIndex !== null && <PortfolioReader pages={pages} index={readerIndex} onChange={setReaderIndex} onClose={closeReader}/>}
  </section>;
}
