/**
 * 档案室背景（320×180）：左边整面卡片目录抽屉墙，中间一架装订日志，右墙挂着文学奖的蜡封卷轴，
 * 右前方是放记忆碎片的玻璃柜（罐子自己发光），中央前景一张账本桌，天花板垂下一盏提灯。
 * 这里家具是饱和的木头，地面反过来用低饱和的石板。
 *
 * 和 src/components/scene/rooms/ArchiveRoom.tsx 的热区对齐：
 *   档案柜   x 13…173，y 11…140
 *   日志册   x 179…275，y 11…140
 *   账本桌   x 96…224，y 126…158
 *   文学奖   x 282…314，y 50…115
 * 右下的发光罐子柜原本对应「记忆碎片柜」热区，玩法改版后去掉了那个功能，现在只是摆设。
 */
import { Painter, rand } from '../lib.mjs'
import { R } from '../palette.mjs'
import { W, H, FLOOR, wall, ceiling, leftDoor, candle } from '../parts.mjs'

const BASE = FLOOR + 6 // 柜子底边：比墙脚往前一点

/** 提灯往下打的一束光：带着灰尘，正好落在账本桌上 */
const cone = (x, y) => {
  if (y < 38 || y > 150) return 0
  const t = (y - 38) / 112
  const e = 1 - Math.abs(x - 176 + t * 16) / (4 + t * 46)
  return e > 0 ? 0.22 * Math.min(1, e * 2.5) * (1 - t * 0.5) : 0
}

const LIGHTS = [
  { x: 176, y: 31, r: 120, ry: 95, i: 0.85, halo: 16 }, // 吊灯
  { x: 196, y: 108, r: 62, ry: 42, i: 0.8, halo: 10 }, // 账本桌上的蜡烛
  { x: 299, y: 146, r: 22, ry: 20, i: 0.3, cool: true }, // 记忆罐的光
  { x: 4, y: 84, r: 50, ry: 60, i: 0.55 },
  { fn: cone },
]

const ambient = (x, y) => {
  const dx = (x - 165) / 185
  const dy = (y - 100) / 110
  return Math.max(0.22, 0.5 - 0.28 * dx * dx - 0.3 * dy * dy)
}

export function archive() {
  const p = new Painter(W, H, { ambient, lights: LIGHTS, dither: 0.2, vignette: 0.55, exposure: 1.32, haloGain: 1.1 })
  wall(p)
  ceiling(p)
  leftDoor(p)
  stoneFloor(p)
  catalog(p, 12, 174)
  ledgers(p, 178, 276)
  awards(p)
  lantern(p, 176)
  // 光束里飘的灰尘
  for (let k = 0; k < 70; k++) {
    const y = 42 + rand(k, 0, 51) * 100
    const t = (y - 38) / 112
    const x = 176 - t * 16 + (rand(k, 1, 51) - 0.5) * 2 * (4 + t * 40)
    p.px(x, y, R.paper, 0.35 + rand(k, 2, 51) * 0.3, false)
  }
  cobweb(p, 12, 18, 1)
  cobweb(p, 276, 18, -1)
  stepStool(p, 58)
  for (const [x, y] of [[40, 128], [46, 131], [84, 150], [238, 140]]) p.box(x, y, 5, 3, R.paper, 0.72, { hi: 0.1, lo: -0.3 }) // 散落的卡片
  ledgerTable(p)
  memoryCabinet(p, 282)
  return p
}

/** 透视石板地：大块方砖，灰缝朝灭点汇聚 */
function stoneFloor(p) {
  const tile = (x, y) => {
    const z = 150 / (y - 30)
    const row = Math.floor(z / 0.32)
    const col = Math.floor(((x - 160) * z) / 24 + (row % 2) * 0.5)
    return [col, row]
  }
  p.area(0, FLOOR, W, H, (x, y) => {
    const [c, r] = tile(x, y)
    const [cR] = tile(x + 1, y)
    const [, rD] = tile(x, y + 1)
    if (c !== cR || r !== rD) return [R.stone, 0.16]
    const crack = rand(c, r, 33) < 0.15 && Math.abs(((x * 0.5 + y) % 9) - 4) < 0.3
    return [R.stone, crack ? 0.34 : 0.56 + (rand(c, r, 31) - 0.5) * 0.14 + (rand(x, y, 35) - 0.5) * 0.04]
  })
  p.darken(0, FLOOR, W, BASE + 6, (x, y) => (y < BASE ? 0.5 : 0.5 + (y - BASE) * 0.08))
}

/** 卡片目录墙：4 段，每段 4 列 × 11 行小抽屉，偶尔拉开一格露出卡片 */
function catalog(p, x0, x1) {
  const top = 12
  p.area(x0, top, x1, top + 6, (x, y) => [R.wood, [0.7, 0.56, 0.46, 0.46, 0.34, 0.2][y - top]])
  p.area(x0, BASE - 7, x1, BASE, (x, y) => [R.wood, y === BASE - 7 ? 0.6 : y === BASE - 1 ? 0.2 : 0.42])
  p.area(x0, top + 6, x1, BASE - 7, (x, y) => {
    const sx = (x - x0) % 40
    if (sx < 3) return [R.wood, sx === 0 ? 0.6 : sx === 1 ? 0.5 : 0.3] // 立柱
    return [R.wood, 0.1] // 抽屉之间的缝
  })
  for (let s = 0; s < 4; s++) {
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 11; r++) {
        const x = x0 + s * 40 + 3 + c * 9
        const y = top + 7 + r * 7.6
        const open = rand(s * 4 + c, r, 37) < 0.05
        drawer(p, x, Math.round(y), open)
      }
    }
  }
  // 顶上的铜牌
  p.box(78, 13, 30, 4, R.brass, 0.62, { hi: 0.15, lo: -0.2 })
  p.area(81, 14, 105, 15, (x) => (x % 2 ? [R.brass, 0.32] : null))
}

function drawer(p, x, y, open) {
  const w = 8
  const h = 7
  const dy = open ? 2 : 0
  if (open) p.area(x, y, x + w, y + 2, (xx, yy) => [R.paper, yy === y ? 0.5 : 0.7]) // 露出的卡片顶
  p.area(x, y + dy, x + w, y + h - 1 + dy, (xx, yy) => {
    const e = yy === y + dy || xx === x ? 0.62 : yy === y + h - 2 + dy || xx === x + w - 1 ? 0.3 : 0.47
    return [R.wood, open ? e + 0.06 : e]
  })
  // 铜标签框 + 纸签 + 拉手
  p.area(x + 2, y + 1 + dy, x + 6, y + 3 + dy, (xx, yy) => (xx === x + 2 || xx === x + 5 ? [R.brass, 0.66] : [R.paper, 0.66]))
  p.px(x + 4, y + 4 + dy, R.brass, 0.8)
}

/** 一架装订好的出版日志：厚皮面，三道竹节，烫金年份签 */
function ledgers(p, x0, x1) {
  const top = 12
  const leathers = [R.rug, R.wood, R.green, R.copper, R.rug, R.night]
  p.area(x0, top, x1, top + 6, (x, y) => [R.wood, [0.7, 0.56, 0.46, 0.46, 0.34, 0.2][y - top]])
  p.area(x0, top + 6, x1, BASE, (x, y) => {
    if (x < x0 + 3 || x >= x1 - 3) return [R.wood, x === x0 ? 0.6 : x === x1 - 1 ? 0.26 : 0.46]
    if (y >= BASE - 7) return [R.wood, y === BASE - 7 ? 0.6 : y === BASE - 1 ? 0.2 : 0.42]
    const fy = (y - top - 6) % 21
    if (fy >= 19) return [R.wood, fy === 19 ? 0.64 : 0.34]
    return [R.wood, 0.1]
  })
  for (let k = 0; k < 4; k++) {
    const by = top + 6 + k * 21 + 19
    for (let x = x0 + 4, n = 0; x < x1 - 9; n++) {
      const bw = 7 + Math.floor(rand(x, k, 41) * 2)
      const bh = 16 + Math.floor(rand(x, k, 43) * 2)
      const ramp = leathers[(n + k * 2) % leathers.length]
      p.area(x, by - bh, x + bw, by, (xx, yy) => {
        const j = yy - (by - bh)
        if (xx === x + bw - 1) return [ramp, 0.2] // 书间暗缝
        if (j === 2 || j === bh - 3 || j === Math.floor(bh / 2) + 2) return [ramp, 0.7] // 竹节
        if (j > 4 && j < 8 && xx > x && xx < x + bw - 2) {
          // 年份签：金底上一道暗字
          if (j === 6 && xx > x + 1 && xx < x + bw - 3) return [R.brass, 0.3]
          return [R.brass, j === 5 ? 0.7 : 0.55]
        }
        return [ramp, xx === x ? 0.62 : 0.48]
      })
      x += bw
    }
  }
}

/** 右墙：两卷挂起来的获奖证书（上下木轴、红蜡封）+ 一面奖章 */
function awards(p) {
  const scroll = (x, y, w, h) => {
    p.line(x + w / 2, y - 6, x, y, R.rug, 0.5) // 挂绳
    p.line(x + w / 2, y - 6, x + w - 1, y, R.rug, 0.5)
    p.px(x + w / 2, y - 7, R.brass, 0.8)
    p.darken(x + 2, y + 2, x + w + 2, y + h + 3, () => 0.65)
    p.area(x, y + 1, x + w, y + h, (xx, yy) => {
      const line = (yy - y) % 3 === 0 && yy > y + 4 && yy < y + h - 8 && xx > x + 1 && xx < x + w - 2 && rand(xx, yy, 45) < 0.75
      return [R.paper, line ? 0.42 : xx === x ? 0.82 : 0.7 - (xx - x) * 0.01]
    })
    for (const ry of [y, y + h]) p.area(x - 1, ry - 1, x + w + 1, ry + 1, (xx, yy) => [R.wood, yy === ry - 1 ? 0.62 : 0.4])
    // 蜡封 + 两条缎带
    p.line(x + w / 2 - 1, y + h - 5, x + w / 2 - 3, y + h + 4, R.rug, 0.6)
    p.line(x + w / 2 + 1, y + h - 5, x + w / 2 + 3, y + h + 4, R.rug, 0.5)
    p.area(x + w / 2 - 3, y + h - 8, x + w / 2 + 3, y + h - 2, (xx, yy) =>
      Math.hypot(xx - (x + w / 2 - 0.5), yy - (y + h - 5.5)) < 3 ? [R.rug, xx < x + w / 2 ? 0.75 : 0.55] : null)
  }
  scroll(284, 54, 12, 26)
  scroll(301, 60, 12, 28)
  // 镶框的金奖章
  p.box(287, 96, 22, 16, R.wood, 0.5)
  p.area(289, 98, 307, 110, () => [R.plum, 0.3])
  p.area(292, 98, 304, 110, (x, y) => (Math.hypot(x - 298, y - 104) < 4.5 ? [R.brass, Math.hypot(x - 296.5, y - 102.5) < 2 ? 0.92 : 0.66] : null))
  p.line(296, 98, 298, 100, R.rug, 0.6)
  p.line(300, 98, 298, 100, R.rug, 0.6)
}

function lantern(p, cx) {
  p.area(cx, 12, cx + 1, 26, (x, y) => (y % 2 ? [R.iron, 0.5] : [R.iron, 0.3])) // 铁链
  p.sprite(cx - 5, 26, [
    '....ii....',
    '..iiiiii..',
    '.iIIIIIIi.',
    '.i.gggg.i.',
    '.igfFFfgi.',
    '.igFFFFgi.',
    '.igfFFfgi.',
    '.i.gggg.i.',
    '.iIIIIIIi.',
    '..iiiiii..',
    '....ii....',
  ], {
    i: [R.iron, 0.36],
    I: [R.iron, 0.6],
    g: [R.brass, 0.8, false],
    f: [R.flame, 0.1, false],
    F: [R.flame, 1, false],
  })
}

function ledgerTable(p) {
  const x0 = 100
  const x1 = 221
  p.shadow(160, 162, 66, 6, 0.6)
  // 腿 + 横撑
  for (const lx of [x0 + 3, x1 - 7]) p.area(lx, 140, lx + 4, 161, (x) => [R.wood, x === lx ? 0.58 : 0.34])
  p.area(x0 + 7, 152, x1 - 7, 154, (x, y) => [R.wood, y === 152 ? 0.46 : 0.26])
  // 桌面（略见顶面）+ 前挡板两个抽屉
  p.area(x0, 127, x1, 133, (x, y) => [R.wood, y === 127 ? 0.6 : y < 132 ? 0.72 : 0.5])
  p.area(x0 + 1, 133, x1 - 1, 141, (x, y) => [R.wood, y === 133 ? 0.26 : y === 140 ? 0.3 : 0.46])
  for (const dx of [8, 64]) {
    p.box(x0 + dx, 134, 49, 6, R.wood, 0.48, { hi: 0.1, lo: -0.16 })
    p.area(x0 + dx + 22, 136, x0 + dx + 27, 137, () => [R.brass, 0.75])
  }
  // 摊开的大账本：皮面垫底，两页纸往中缝微微下陷，横格 + 红竖线 + 一行行数字
  p.area(124, 118, 180, 129, (x, y) => [R.rug, y === 128 ? 0.3 : 0.42])
  p.area(126, 116, 178, 128, (x, y) => {
    const dx = Math.abs(x - 151.5)
    const sag = dx < 3 ? 1 : 0 // 中缝
    if (y < 116 + sag) return null
    if (dx < 1) return [R.paper, 0.4]
    if (y === 116 + sag) return [R.paper, 0.86]
    if ((x - 126) % 9 === 0) return [R.rug, 0.55] // 红竖线
    if ((y - 116) % 3 === 0) return [R.paper, 0.58] // 横格
    if ((y - 116) % 3 === 1 && rand(x, y, 47) < 0.45 && dx > 2) return [R.paper, 0.5] // 数字
    return [R.paper, 0.76 - dx * 0.002]
  })
  // 墨水瓶 + 羽毛笔
  p.box(178, 122, 5, 5, R.iron, 0.3, { hi: 0.25 })
  p.line(181, 121, 186, 110, R.paper, 0.9)
  p.line(182, 117, 186, 111, R.paper, 0.7)
  candle(p, 194, 107, 13)
  // 放大镜
  p.area(108, 118, 120, 128, (x, y) => {
    const d = Math.hypot(x - 113, y - 122)
    if (d > 4.2) return null
    return d > 3 ? [R.brass, 0.7] : [R.paper, d < 1.4 ? 0.9 : 0.55]
  })
  p.line(117, 125, 121, 128, R.wood, 0.5)
  // 一叠文件夹
  for (let k = 0; k < 4; k++) p.box(203 - k, 125 - k * 2, 14, 2, k % 2 ? R.copper : R.paper, 0.6, { hi: 0.12, lo: -0.2 })
  // 印章
  p.area(140, 122, 143, 127, (x) => [R.wood, x === 140 ? 0.62 : 0.42])
  p.area(139, 120, 144, 122, () => [R.wood, 0.55])
}

/** 记忆碎片柜：小玻璃门柜，两层，每层三只自己发光的罐子 */
function memoryCabinet(p, x0) {
  const x1 = 317
  const top = 128
  const bot = 166
  p.shadow((x0 + x1) / 2, bot + 2, 22, 3, 0.6)
  p.area(x0 - 1, top - 3, x1 + 1, top, (x, y) => [R.wood, [0.72, 0.55, 0.3][y - top + 3]])
  p.area(x0, top, x1, bot, (x, y) => {
    if (x < x0 + 2 || x >= x1 - 2 || y >= bot - 4) return [R.wood, x === x0 ? 0.6 : x === x1 - 1 ? 0.26 : y === bot - 4 ? 0.56 : 0.44]
    if (y === top + 16 || y === top + 17) return [R.wood, y === top + 16 ? 0.6 : 0.34] // 层板
    return [R.wood, 0.1]
  })
  const glows = [R.plum, R.night, R.brass, R.green, R.plum, R.night]
  for (let k = 0; k < 6; k++) {
    const jx = x0 + 3 + (k % 3) * 10
    const jy = k < 3 ? top + 4 : top + 21
    const g = glows[k]
    p.sprite(jx, jy, ['.ccccc.', '.ggggg.', 'gsssssg', 'gsSSSsg', 'gsSWSsg', 'gsSSSsg', 'gsssssg', '.ggggg.'], {
      c: [R.wood, 0.62],
      g: [R.iron, 0.6],
      s: [g, 0.5, false],
      S: [g, 0.8, false],
      W: [R.moon, 0.6, false],
    })
  }
  // 玻璃门：竖框 + 两道斜反光
  p.area(x0 + 17, top, x0 + 18, bot - 4, () => [R.wood, 0.5])
  for (const gx of [x0 + 5, x0 + 22]) p.line(gx, top + 34, gx + 7, top + 2, R.iron, 0.75, false)
  p.px(x0 + 15, top + 18, R.brass, 0.8)
  p.px(x0 + 20, top + 18, R.brass, 0.8)
}

/** 够高处抽屉用的两级木踏凳 */
function stepStool(p, x) {
  p.shadow(x + 11, 147, 15, 3, 0.6)
  p.box(x, 124, 22, 3, R.wood, 0.6, { hi: 0.12, lo: -0.25 })
  p.box(x + 9, 133, 13, 3, R.wood, 0.56, { hi: 0.12, lo: -0.25 })
  for (const lx of [x + 1, x + 19]) p.area(lx, 127, lx + 2, 146, (xx) => [R.wood, xx === lx ? 0.5 : 0.3])
  p.area(x + 10, 136, x + 12, 146, (xx) => [R.wood, xx === x + 10 ? 0.46 : 0.28])
  p.area(x + 3, 140, x + 19, 141, () => [R.wood, 0.36])
}

/** 柜子顶角的蛛网：dir 1 朝右下张 / -1 朝左下张 */
function cobweb(p, x, y, dir) {
  for (const [dx, dy] of [[14, 0], [12, 6], [7, 11], [0, 14]]) p.line(x, y, x + dx * dir, y + dy, R.paper, 0.32, false)
  for (const r of [5, 9, 12]) {
    for (let a = 0; a <= 10; a++) {
      if (rand(r, a, 53) < 0.3) continue
      const th = (a / 10) * (Math.PI / 2)
      p.px(x + Math.cos(th) * r * dir, y + Math.sin(th) * r, R.paper, 0.28, false)
    }
  }
}
