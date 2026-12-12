import type { Episode } from '../core/types'

export const catalog: Episode[] = [
  {
    id: 'droplet',
    name: '水滴',
    english: 'Droplet',
    book: '黑暗森林',
    film: {
      duration: 72,
      chapters: [
        {
          start: 0,
          title: '镜面',
          text: '木星的云带在它的腹部弯成一道弧。再靠近些，那些排列整齐的光点，正是人类舰队的倒影。',
        },
        {
          start: 16,
          title: '列阵',
          text: '两千艘恒星级战舰列成方阵。从这里望过去，整片星空像是有了经纬。',
        },
        {
          start: 20,
          title: '擦过舰桥',
          text: '从编号 0026 的舷侧掠过。舰桥的灯还亮着，身后是整齐的引擎阵列。',
        },
        { start: 24, title: '两千艘', text: '向后拉远。身边的一艘船，渐渐变成方阵中的一点。' },
        { start: 34, title: '第一束光', text: '第一处闪光亮起时，远处的舰船依然保持着整齐的队形。' },
        {
          start: 48,
          title: '火海',
          text: '火光沿着方阵次第亮起。方阵的另一角，两艘飞船正向深空驶去。',
        },
        {
          start: 60,
          title: '余烬',
          text: '木星的云带仍在缓慢流动。那片曾经映满舰灯的镜面，现在只剩下星光。',
        },
      ],
      load: async () => (await import('./droplet/index')).createExhibit(),
    },
  },
  { id: 'human-computer', name: '人列计算机', english: 'Human Computer', book: '三体' },
  { id: 'syzygy', name: '三日连珠', english: 'Syzygy', book: '三体' },
  { id: 'universe-647', name: '647 号小宇宙', english: 'Universe 647', book: '死神永生' },
  { id: 'fourth-dimension', name: '四维碎块', english: 'The Ring', book: '死神永生' },
  { id: 'flatland', name: '太阳系二维化', english: 'Flatland', book: '死神永生' },
  { id: 'sophon', name: '智子展开', english: 'Sophon', book: '三体' },
  { id: 'bunker', name: '掩体世界', english: 'Bunker World', book: '死神永生' },
  { id: 'canal', name: '古筝行动', english: 'Guzheng', book: '三体' },
  { id: 'blue', name: '一千八百九十万年', english: 'Blue Planet', book: '死神永生' },
]
