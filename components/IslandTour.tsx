import {useLayoutEffect, useRef, useState} from 'react';

const instructions = [
  '用上下左右键或点击对应位置自由移动探索',
  '不想徒步，点此快速浏览项目',
  '点击小地图上的标记，快速前往对应地点',
];

export default function IslandTour({onDone}: {onDone: () => void}) {
  const [step, setStep] = useState(0);
  const card = useRef<HTMLDivElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const [position, setPosition] = useState({left:0, top:0, width:0, height:0, cardLeft:0, cardTop:0});
  useLayoutEffect(() => {
    next.current?.focus({preventScroll:true});
    const update = () => {
      const w = window.innerWidth, h = window.innerHeight;
      let left = w*.25, top = h*.33, right = w*.75, bottom = h*.65;
      if (step === 0) {
        const objects = Array.from(document.querySelectorAll('.building-label:not(.portal-label)'))
          .map(el => el.getBoundingClientRect())
          .filter(r => r.left >= 0 && r.right <= w && r.top > 0 && r.bottom < h*.8);
        objects.sort((a,b) => Math.abs(a.left+a.width/2-w/2)-Math.abs(b.left+b.width/2-w/2));
        if (objects.length) {
          const r = objects[0];
          left = r.left-32; right = r.right+32; top = r.top-8; bottom = r.bottom+Math.min(110,h*.15);
        }
      } else {
        const r = document.querySelector(step===1?'.directory-button':'.mini-map')?.getBoundingClientRect();
        if (r) { left=r.left-6; right=r.right+6; top=r.top-6; bottom=r.bottom+6; }
      }
      left=Math.max(5,left); right=Math.min(w-5,right); top=Math.max(5,top); bottom=Math.min(h-5,bottom);
      const cw=card.current?.offsetWidth??280, ch=card.current?.offsetHeight??130;
      setPosition({left,top,width:right-left,height:bottom-top,
        cardLeft:Math.max(10,Math.min(w-cw-10,(left+right-cw)/2)),
        cardTop:Math.max(8,Math.min(h-ch-8,bottom+ch+18<h?bottom+12:top-ch-12))});
    };
    update();
    const observer=new ResizeObserver(update);
    if(card.current) observer.observe(card.current);
    window.addEventListener('resize',update);
    return ()=>{observer.disconnect();window.removeEventListener('resize',update);};
  },[step]);
  const {cardLeft,cardTop,...frame}=position;
  return <div className="island-tour" role="dialog" aria-modal="true" aria-label="新手指引" onKeyDown={event=>{
    if (/^(Arrow(Up|Down|Left|Right)|[wasd])$/i.test(event.key)) return;
    event.stopPropagation();
    if(event.key==='Escape')onDone();
    if(event.key==='Tab'){event.preventDefault();next.current?.focus();}
  }}>
    <div className="tour-frame" style={frame}/>
    <div className="tour-card" ref={card} style={{left:cardLeft,top:cardTop}}>
      <small>{step+1} / {instructions.length}</small>
      <p aria-live="polite">{instructions[step]}</p>
      <button ref={next} onClick={()=>step===instructions.length-1?onDone():setStep(step+1)}>Get！Get！</button>
    </div>
  </div>;
}
