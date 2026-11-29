import {useEffect, useState} from 'react';
import LandingWater from './LandingWater';

export default function IslandArrival({ready, onEntered}: {ready:boolean; onEntered:()=>void}) {
  const [welcomeShown, setWelcomeShown] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setWelcomeShown(true), 2400);
    return () => window.clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (!ready || !welcomeShown) return;
    const fallback = window.setTimeout(onEntered, 1100);
    return () => window.clearTimeout(fallback);
  }, [ready, welcomeShown, onEntered]);
  return <section className={`landing-entry island-arrival${ready && welcomeShown ? ' arrival-leaving' : ''}`}
    onAnimationEnd={event => {if(event.target === event.currentTarget && event.animationName === 'island-reveal') onEntered();}}>
    <LandingWater/>
    <div className="landing-atmosphere" aria-hidden="true"/>
    <div className="arrival-bubbles" aria-hidden="true">
      {Array.from({length:22}, (_, i) => <i key={i} style={{
        left:`${(i*37+7)%100}%`, bottom:`${3+(i*17)%42}%`,
        width:6+(i*7)%18, animationDelay:`${(i%8)*.16}s`, animationDuration:`${3+(i%4)*.6}s`
      }}/>)}
    </div>
    <p role="status">欢迎成为<span lang="en">ZYY Land</span>最初代探索者，<br/>那么我们应该从哪开始呢～</p>
  </section>;
}
