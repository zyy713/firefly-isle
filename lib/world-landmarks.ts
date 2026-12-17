import type {WorldId} from './worlds';
export type WorldLandmark={id:string;world:WorldId;title:string;x:number;y:number;z:number;photos?:boolean;stone?:string};
// Building-related stories always receive one small place card. Photographs
// remain physical exhibition boards at the entrance, alongside the place card.
export const WORLD_LANDMARKS:readonly WorldLandmark[]=[
 {id:'school-life',world:'school',title:'我的校园经历',x:0,y:1.92,z:5.55},
 {id:'school-yibao',world:'school',title:'异宝 · 异宠服务平台',x:-17.3,y:3,z:19.8,stone:'#66d1a5'},
 {id:'school-ielts',world:'school',title:'雅思故事书',x:14,y:3,z:23,stone:'#dcc474'},
 {id:'school-union',world:'school',title:'学生会 · 全媒体运营',x:-10.1,y:2.61,z:13.4,stone:'#d68cb7'},
 {id:'school-graduation',world:'school',title:'巧造 · 毕业设计',x:17.25,y:2.58,z:14.85,stone:'#a68beb'},
 {id:'jd-work',world:'jd',title:'我的京东经历',x:29,y:26,z:32},
 {id:'jd-campus4',world:'jd',title:'4号园区 · 经历与相册',x:44,y:15,z:-141,photos:true},
 {id:'tencent-work',world:'tencent',title:'我的腾讯经历',x:-6,y:12.75,z:7},
];
export type WorldLandmarkLabel={id:string;x:number;y:number;visible:boolean};
