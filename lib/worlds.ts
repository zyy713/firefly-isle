export type WorldId = 'school' | 'jd' | 'tencent';
export const PORTALS = [
  { id: 4, worldId: 'school' as const, title: '我的学校', name: '中国传媒大学', english: 'CAMPUS WORLD', x: -20, z: -3, color: '#c5acf3', short: '夕阳里的校园经历', place: '林间西侧 · 校园之门' },
  { id: 5, worldId: 'jd' as const, title: '京东', name: '京东总部', english: 'JD · DAYLIGHT', x: -20, z: 16, color: '#ffa87b', short: '1号 · 2号 · 4号园区', place: '林间西侧 · 日光之门' },
  { id: 6, worldId: 'tencent' as const, title: '腾讯', name: '腾讯企鹅岛', english: 'TENCENT · CAMPUS', x: 21, z: 2, color: '#79dcf2', short: '海风里的园区建筑群', place: '林间东侧 · 海风之门' },
];
export const WORLD_INFO = {
  school: { title: '中国传媒大学', eyebrow: 'CAMPUS WORLD / 01', subtitle: '夕阳里的校园。', description: '在短草地与暖色光线之间，走近校园地标，打开我的校园经历。', location: 'BEIJING · A PLACE FOR STORIES', color: '#c5acf3', sourceTitle: '', sourceUrl: '' },
  jd: { title: '京东总部', eyebrow: 'JD WORLD / 02', subtitle: '从夜林，走进一场晴天。', description: '方正的浅蓝玻璃楼群，分布在三块独立地块，1号与2号园区的占地和楼群外轮廓等大。1号是三栋连廊楼与三栋顶部相连的楼；2号分成两排，每排两栋，前排顶部相连、后排底部相连。1号和2号的前后两排均在两端以宽连廊相接，连廊外侧与楼体外缘齐平；4号独栋位于路口另一侧的街角。沿林荫步道，在日光中自由漫游。', location: 'BEIJING · DAYLIGHT', color: '#ec825f', sourceTitle: '查看园区位置参考图', sourceUrl: '/references/jd-campus-zones.png' },
  tencent: { title: '腾讯企鹅岛', eyebrow: 'TENCENT WORLD / 03', subtitle: '海与城市之间，还有另一种可能。', description: '七座高低错落的圆角塔楼，环绕三座圆形公共建筑。沿屋顶花园、林荫小径与滨水步道，走进海风中的园区。', location: 'SHENZHEN · COASTAL CITY', color: '#2a9cba', sourceTitle: '查看建筑群参考图', sourceUrl: '/references/tencent-cluster.png' },
};
export function portalForId(id: number) { return PORTALS.find(p => p.id === id); }
export function isWorldId(value: string): value is WorldId { return value === 'school' || value === 'jd' || value === 'tencent'; }
