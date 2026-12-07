import {trackVisit} from '../lib/analytics';
import ImageSaveDialog from '../components/ImageSaveDialog';
import {createRoot} from 'react-dom/client';
import Home from '../app/page';
import '../app/globals.css';
import '../app/worlds.css';
import '../app/glass.css';
import '../app/stargazing.css';
import '../app/landing.css';
import '../app/sailing.css';
import '../app/portfolio.css';

const root=document.getElementById('root');
if(!root)throw new Error('页面入口未能载入。');
trackVisit('/firefly-isle/', '萤屿首页');
createRoot(root).render(<><Home/><ImageSaveDialog/></>);
