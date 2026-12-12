import { chapters as blueChapters } from './blue/chapters.ts'
import { chapters as canalChapters } from './canal/chapters.ts'
import { chapters as bunkerChapters } from './bunker/chapters.ts'
import { chapters as sophonChapters } from './sophon/chapters.ts'
import { chapters as flatlandChapters } from './flatland/chapters.ts'
import { chapters as fourthDimensionChapters } from './fourth-dimension/chapters.ts'
import { chapters as universe647Chapters } from './universe-647/chapters.ts'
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
  {
    id: 'human-computer',
    name: '人列计算机',
    english: 'Human Computer',
    book: '三体',
    film: {
      duration: 72,
      chapters: [
        {
          start: 0,
          title: '秦一号',
          text: '日出时，六公里见方的平原上，三千万人站在各自的位置。旗阵沿中央大道向两侧展开。',
        },
        {
          start: 8,
          title: '第一声鼓',
          text: '鼓声从高台传向远处。相隔一公里的两排人，听见这声鼓的时间相差约三秒。',
        },
        {
          start: 11,
          title: '三人一门',
          text: '白旗代表 0，黑旗代表 1。两人输入，第三人先看清两面旗，再举旗。只有两面输入都是黑旗，与门才输出黑旗。',
        },
        {
          start: 23,
          title: '涟漪',
          text: '一组的输出交给下一组。这里的每列有四十组门，逐位完成八位加法。',
        },
        {
          start: 31,
          title: '总线',
          text: '信使沿中央通道疾驰，与另一队擦身而过。马蹄落在黄土上，扬起的尘土顺风散开。',
        },
        {
          start: 43,
          title: '进位',
          text: '把上一位的进位和两面输入旗合到一起，才算得出这一位的和。切入探索，点选阵中的三人组，可以核对每一步。',
        },
        {
          start: 49,
          title: '三千万',
          text: '从阵中升至六公里高空。队列收拢成方块，通道勾出一枚芯片的轮廓。',
        },
        {
          start: 56,
          title: '芯片里的人',
          text: '从正上方俯冲到阵中。前排的旗先变，后排那个人举起黑旗，传出 214 + 137 的最后一位进位。',
        },
        {
          start: 66,
          title: '观象台',
          text: '从浑仪和大鼓之间望向平原。远端的最后几组人，正在完成自己的运算。',
        },
      ],
      load: async () => (await import('./human-computer/index')).createExhibit(),
    },
  },
  {
    id: 'syzygy',
    name: '三日连珠',
    english: 'Syzygy',
    book: '三体',
    film: {
      duration: 72,
      chapters: [
        {
          start: 0,
          title: '一轮红日',
          text: '平原上只见一轮太阳。它身后，还有两颗恒星在同一条直线上。',
        },
        { start: 7, title: '逆尘', text: '浑仪还在运转，浮尘却开始升向天空。' },
        { start: 12.5, title: '脚下', text: '旗手的鞋底与影子之间，渐渐出现一道光。' },
        { start: 20, title: '石台崩解', text: '从最上层开始，沉重的石块沿着砌缝分开。' },
        { start: 29, title: '浑仪', text: '托座已经脱落，刻度和铜环在空中慢慢翻转。' },
        {
          start: 32.5,
          title: '石之海',
          text: '最后一层巨石离开地面。平原尽头的天光从石台下面透了过来。',
        },
        { start: 36, title: '空阵', text: '升到高处俯看，原本由人组成的电路在大地上留下印痕。' },
        { start: 47, title: '失声', text: '天空转黑，风声断了。碎屑反射着日光，向上汇成一道旋涡。' },
        { start: 54, title: '宇宙之眼', text: '另外两颗恒星从光轮两侧露出，三重日面拼成一只眼睛。' },
      ],
      load: async () => (await import('./syzygy/index')).createExhibit(),
    },
  },
  {
    id: 'universe-647',
    name: '647 号小宇宙',
    english: 'Universe 647',
    book: '死神永生',
    film: {
      duration: 72,
      chapters: universe647Chapters,
      load: async () => (await import('./universe-647/index')).createExhibit(),
    },
  },
  {
    id: 'fourth-dimension',
    name: '四维碎块',
    english: 'The Ring',
    book: '死神永生',
    film: {
      duration: 72,
      chapters: fourthDimensionChapters,
      load: async () => (await import('./fourth-dimension/index')).createExhibit(),
    },
  },
  {
    id: 'flatland',
    name: '太阳系二维化',
    english: 'Flatland',
    book: '死神永生',
    film: {
      duration: 72,
      chapters: flatlandChapters,
      load: async () => (await import('./flatland/index')).createExhibit(),
    },
  },
  {
    id: 'sophon',
    name: '智子展开',
    english: 'Sophon',
    book: '三体',
    film: {
      duration: 72,
      chapters: sophonChapters,
      load: async () => (await import('./sophon/index')).createExhibit(),
    },
  },
  {
    id: 'bunker',
    name: '掩体世界',
    english: 'Bunker World',
    book: '死神永生',
    film: {
      duration: 72,
      chapters: bunkerChapters,
      load: async () => (await import('./bunker/index')).createExhibit(),
    },
  },
  {
    id: 'canal',
    name: '古筝行动',
    english: 'Guzheng',
    book: '三体',
    film: {
      duration: 72,
      chapters: canalChapters,
      load: async () => (await import('./canal/index')).createExhibit(),
    },
  },
  {
    id: 'blue',
    name: '一千八百九十万年',
    english: 'Blue Planet',
    book: '死神永生',
    film: {
      duration: 72,
      chapters: blueChapters,
      load: async () => (await import('./blue/index')).createExhibit(),
    },
  },
]
