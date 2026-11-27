/**
 * 藏书阁背景（320×180）：一点透视的长厅，两侧墙是顶天立地的书架，尽头一扇彩色玻璃尖窗，
 * 月光从窗里落到地上；前景是一张阅读桌和绿罩台灯。
 *
 * 和 src/components/scene/rooms/ShelfRoom.tsx 的热区对齐：
 *   左书架 x 6…96 / 右书架 x 224…314，y 36…153
 *   阅读桌 x 122…198，y 137…158
 */
import { Painter, rand } from '../lib.mjs'
import { R } from '../palette.mjs'
import { W, H, wall, floor, sconce, cat } from '../parts.mjs'

const VX = 160
const VY = 62 // 灭点 = 视平线
const BX0 = 98 // 后墙左右边
const BX1 = 222
const BTOP = 14 // 后墙顶 / 墙脚
const BBOT = 112

/** 侧墙上 x 处相对后墙角的放大倍数（后墙角 = 1，越靠镜头越大） */
const scale = (x) => Math.abs(x - VX) / (VX - BX0)
/** 后墙角高度 yb 投到侧墙 x 处的屏幕 y，以及反投影 */
const proj = (x, yb) => VY + (yb - VY) * scale(x)
const unproj = (x, y) => VY + (y - VY) / scale(x)

const SPINES = [R.rug, R.green, R.night, R.plum, R.copper, R.wood, R.rug, R.green, R.paper]

const moon = (x, y) => {
  if (y >= BBOT) {
    const t = (y - BBOT) / 40
    const ex = 1 - Math.abs(x - VX) / (22 + t * 14)
    if (ex <= 0) return 0
    return 0.36 * Math.min(1, ex * 3) * Math.max(0, 1 - Math.max(0, t - 0.8) * 3)
  }
  return 0
}

const LIGHTS = [
  { x: 135, y: 136, r: 74, ry: 42, i: 1.0, halo: 10 }, // 台灯
  { x: 116, y: 38, r: 40, ry: 50, i: 0.6, halo: 13 },
  { x: 204, y: 38, r: 40, ry: 50, i: 0.6, halo: 13 },
  { x: 21, y: 46, r: 56, ry: 70, i: 0.8, halo: 14 }, // 书架上的烛台
  { x: 298, y: 46, r: 56, ry: 70, i: 0.8, halo: 14 },
  { fn: moon, cool: true },
]

const ambient = (x, y) => {
  const dx = (x - VX) / 190
  const dy = (y - 110) / 110
  return Math.max(0.2, 0.58 - 0.3 * dx * dx - 0.3 * dy * dy)
}

export function shelf() {
  const p = new Painter(W, H, { ambient, lights: LIGHTS, dither: 0.2, vignette: 0.55, exposure: 1.32, haloGain: 1.1 })
  floor(p, { vx: VX, vy: VY })
  runner(p)
  ceiling(p)
  wall(p, { x0: BX0, x1: BX1, y0: BTOP, y1: BBOT })
  p.area(BX0, BBOT - 4, BX1, BBOT, (x, y) => [R.wood, [0.6, 0.45, 0.4, 0.22][y - BBOT + 4]])
  stainedGlass(p, 134, 24, 52, 72)
  sconce(p, 116, 36)
  sconce(p, 204, 36)
  p.box(150, 16, 20, 5, R.brass, 0.55) // 窗上铜牌
  p.area(153, 18, 167, 19, (x) => (x % 2 ? [R.brass, 0.3] : null))
  bookcase(p, -1)
  bookcase(p, 1)
  p.darken(BX0, BBOT, BX1, BBOT + 6, (x, y) => 0.55 + 0.07 * (y - BBOT))
  ladder(p)
  table(p)
  bookPile(p)
  return p
}

// ── 结构 ──────────────────────────────────────────────────

function ceiling(p) {
  // 侧墙顶线以上 + 后墙顶以上都是天花：木梁朝灭点汇聚
  p.area(0, 0, W, BTOP, (x, y) => {
    if (x >= BX0 && x < BX1 && y >= BTOP) return null
    const z = 150 / (VY - y)
    const col = Math.floor(((x - VX) * z) / 22)
    const colR = Math.floor(((x + 1 - VX) * z) / 22)
    if (col !== colR) return [R.wood, 0.42]
    return [R.wood, 0.24 + (col % 2 ? 0.04 : 0)]
  })
  p.area(BX0, BTOP - 2, BX1, BTOP, (x, y) => [R.wood, y === BTOP - 1 ? 0.2 : 0.5])
}

function runner(p) {
  p.area(0, BBOT, W, H, (x, y) => {
    const hw = 14 * ((y - VY) / 50)
    const d = hw - Math.abs(x - VX)
    if (d < 0) return null
    if (d < 1) return [R.rug, 0.15]
    if (d < 2.2) return [R.brass, (Math.floor(y / 2) % 2) ? 0.42 : 0.6]
    if (d < 3.4) return [R.rug, 0.25]
    const z = 150 / (y - VY)
    return [R.rug, Math.floor(z * 12) % 3 === 0 && d > 5 ? 0.42 : 0.55]
  })
}

/** 彩色玻璃尖窗：铅条分格，每格随机色，背后是月光（自发光） */
function stainedGlass(p, x0, top, w, h) {
  const cx = x0 + w / 2 - 0.5
  const r = w * 0.8
  const spring = top + 26 // 起拱线
  const inside = (x, y, pad) => {
    if (x < x0 - pad || x > x0 + w - 1 + pad || y > top + h - 1 + pad) return false
    if (y >= spring) return true
    return Math.hypot(x - (x0 + w - 1 - r), y - spring) <= r + pad && Math.hypot(x - (x0 + r), y - spring) <= r + pad
  }
  const mullions = [x0 + Math.round(w / 3), x0 + Math.round((2 * w) / 3)]
  const medal = [cx, top + 50] // 中间一枚金色书本徽章
  p.area(x0 - 4, top - 4, x0 + w + 4, top + h + 4, (x, y) => {
    if (!inside(x, y, 3)) return null
    if (!inside(x, y, 0)) return [R.wood, inside(x, y, 1) ? 0.62 : x < cx ? 0.48 : 0.34] // 石框
    // 月亮在窗后偏右上：越近越亮
    const glow = 0.12 * Math.max(0, 1 - Math.hypot(x - cx - 10, y - top - 18) / 40)
    // 顶上的玫瑰窗
    const rd = Math.hypot(x - cx, y - (top + 14))
    if (rd < 9) {
      if (Math.abs(rd - 8.5) < 0.6 || Math.abs(rd - 4.5) < 0.5 || rd < 1.6) return [R.iron, 0.28]
      const a = Math.floor(((Math.atan2(y - top - 14, x - cx) + Math.PI) / (2 * Math.PI)) * 8)
      if (rd < 4.5) return [R.brass, 0.62 + glow, false]
      return [a % 2 ? R.rug : R.night, 0.42 + glow, false]
    }
    // 石竖棂把窗分成三联
    for (const m of mullions) if (Math.abs(x - m) < 1 && y > top + 22) return [R.wood, x < m ? 0.5 : 0.3]
    // 徽章：金圈 + 一本摊开的书
    const md = Math.hypot((x - medal[0]) * 1.1, y - medal[1])
    if (md < 9) {
      if (md > 7.6) return [R.brass, 0.6 + glow, false]
      const book = Math.abs(y - medal[1]) < 3 && Math.abs(x - medal[0]) < 5.5 && x !== Math.round(medal[0])
      return book ? [R.paper, 0.72, false] : [R.rug, 0.4 + glow, false]
    }
    // 斜格铅条（菱形小玻璃）
    const u = x - x0 + (y - top)
    const v = x - x0 - (y - top)
    if (((u % 6) + 6) % 6 === 0 || ((v % 6) + 6) % 6 === 0) return [R.iron, 0.22]
    // 每块玻璃：外圈红边，中间深蓝，零星金块 / 红块
    const edge = Math.min(x - x0, x0 + w - 1 - x, top + h - 1 - y)
    const cell = [Math.floor(u / 6), Math.floor(v / 6)]
    const r = rand(cell[0], cell[1], 91)
    let ramp = R.night
    if (edge < 4) ramp = R.rug
    else if (r < 0.1) ramp = R.brass
    else if (r < 0.18) ramp = R.rug
    else if (r < 0.24) ramp = R.green
    const base = ramp === R.night ? 0.46 : ramp === R.brass ? 0.5 : 0.42
    return [ramp, base - ((y - top) / h) * 0.12 + glow + (r - 0.5) * 0.06, false]
  })
  // 窗台
  p.area(x0 - 3, top + h, x0 + w + 3, top + h + 3, (x, y) => [R.wood, [0.66, 0.45, 0.25][y - top - h]])
}

/** 侧墙书架。side = -1 左墙 / 1 右墙。书按「深度 Z」排，越靠镜头越宽 */
function bookcase(p, side) {
  const seed = side < 0 ? 1 : 2
  const TOP = 18 // 后墙角坐标系里的格子范围
  const STEP = 12
  const KICK = 102
  const depth = (x) => 6200 / Math.abs(x - VX) // 后墙角 100，画面边缘约 39
  const shelves = []
  for (let k = 0; k < (KICK - TOP) / STEP; k++) {
    const list = []
    for (let z = 36; z < 101;) {
      const w = 1.2 + rand(k, Math.floor(z * 10), seed) * 1.5
      const gap = rand(k, Math.floor(z * 10), seed + 4) < 0.05
      list.push({ z0: z, z1: z + w, h: 6 + rand(k, Math.floor(z * 10), seed + 1) * 3.6, ramp: SPINES[Math.floor(rand(k, Math.floor(z * 10), seed + 2) * SPINES.length)], gap })
      z += w
    }
    shelves.push(list)
  }
  const bookAt = (k, Z) => shelves[k]?.find((b) => b.z0 <= Z && Z < b.z1)
  const isPost = (Z) => Z % 22 < 2.2

  const [xa, xb] = side < 0 ? [0, BX0] : [BX1, W]
  p.area(xa, 0, xb, H, (x, y) => {
    const yb = unproj(x, y)
    if (yb < BTOP - 2 || yb >= BBOT) return null
    const Z = depth(x)
    if (yb < TOP) return [R.wood, yb < BTOP ? 0.6 : yb < BTOP + 1.5 ? 0.66 : 0.4] // 顶冠
    if (yb >= KICK) return [R.wood, yb < KICK + 1.2 ? 0.58 : 0.36] // 踢脚
    if (isPost(Z)) return [R.wood, Z % 22 < 0.5 ? 0.62 : 0.5] // 立柱
    const k = Math.floor((yb - TOP) / STEP)
    const fy = yb - TOP - k * STEP
    if (fy > STEP - 1.6) return [R.wood, fy < STEP - 1.05 ? 0.64 : 0.38] // 层板
    const b = bookAt(k, Z)
    if (!b || b.gap || fy < STEP - 1.6 - b.h) return [R.wood, 0.12] // 书架背板
    // 书与书之间留一条暗缝：看相邻像素是不是另一本
    const bn = bookAt(k, depth(x + (side < 0 ? 1 : -1)))
    if (bn !== b && b.z1 - b.z0 > 0.6) return [b.ramp, 0.28]
    const ft = fy - (STEP - 1.6 - b.h) // 书脊内的高度位置
    if (Math.abs(ft - 1.3) < 0.45 || Math.abs(ft - (b.h - 1.6)) < 0.45) return [R.brass, 0.62] // 烫金线
    return [b.ramp, 0.5]
  })
  // 墙脚接触阴影
  p.darken(xa, 0, xb, H, (x, y) => {
    const d = y - proj(x, BBOT)
    return d >= 0 && d < 5 ? 0.55 + d * 0.09 : 1
  })
  // 靠镜头的立柱上挂一盏烛台
  const cxs = side < 0 ? 21 : 298
  p.sprite(cxs - 3, 44, ['..f..', '.fFf.', '..F..', '..w..', '..W..', '..W..', '.bBb.', 'bBBBb', '..i..', '..i..'], {
    f: [R.flame, 0.1, false],
    F: [R.flame, 1, false],
    w: [R.paper, 1],
    W: [R.paper, 0.85],
    b: [R.brass, 0.5],
    B: [R.brass, 0.78],
    i: [R.iron, 0.4],
  })
}

/** 靠在左书架上的移动梯，顶上挂在铜轨上 */
function ladder(p) {
  p.line(0, proj(0, 24), BX0, proj(BX0, 24), R.brass, 0.6) // 铜轨
  const rails = [[52, 6, 58, 150], [64, 12, 71, 146]]
  for (let k = 1; k < 13; k++) {
    const t = k / 13
    const ya = 6 + (150 - 6) * t
    const yb = 12 + (146 - 12) * t
    p.line(54 + 6 * t, ya + 1, 63 + 7 * t, yb + 1, R.wood, 0.2) // 踏板下沿的影
    p.line(54 + 6 * t, ya, 63 + 7 * t, yb, R.wood, 0.72)
  }
  for (const [x0, y0, x1, y1] of rails) {
    p.line(x0 - 1, y0, x1 - 1, y1, R.wood, 0.2)
    p.line(x0, y0, x1, y1, R.wood, 0.78)
    p.line(x0 + 1, y0, x1 + 1, y1, R.wood, 0.55)
    p.line(x0 + 2, y0, x1 + 2, y1, R.wood, 0.2)
  }
  p.shadow(66, 151, 10, 2.5, 0.5)
}

// ── 前景 ──────────────────────────────────────────────────

function table(p) {
  const near = 147
  const far = 137
  const hw = (y) => 46 * ((y - VY) / (near - VY))
  p.shadow(VX, 168, 52, 6, 0.6)
  // 腿
  for (const [x, y0, y1] of [[121, 151, 160], [197, 151, 160], [115, 151, 170], [203, 151, 170]]) {
    p.area(x, y0, x + 3, y1, (xx) => [R.wood, xx === x ? 0.55 : 0.32])
  }
  // 桌面：木纹顺着长边朝灭点
  p.area(110, far, 211, near, (x, y) => {
    const h = hw(y)
    if (Math.abs(x - VX) > h) return null
    if (y === far) return [R.wood, 0.5]
    const u = (x - VX) / h
    return [R.wood, Math.floor((u + 1) * 7) !== Math.floor((u + 1) * 7 + 0.08) ? 0.45 : 0.66]
  })
  p.area(VX - 46, near, VX + 47, near + 4, (x, y) => [R.wood, [0.56, 0.44, 0.4, 0.24][y - near]])

  // 银行家台灯：绿玻璃罩 + 铜杆
  p.area(130, 139, 141, 141, (x, y) => [R.brass, y === 139 ? 0.75 : 0.5])
  p.area(135, 130, 136, 139, () => [R.brass, 0.7])
  p.area(127, 125, 144, 131, (x, y) => {
    if (y === 125 && (x < 129 || x > 141)) return null
    if (y === 130) return [R.green, 0.85, false] // 罩口透出的光
    return [R.green, y === 125 ? 0.7 : x < 132 ? 0.55 : 0.4]
  })
  p.area(141, 131, 142, 135, () => [R.brass, 0.6]) // 拉链
  // 摊开的书
  p.area(150, 137, 175, 143, (x, y) => {
    if (x === 162) return [R.paper, 0.35]
    const line = (y - 137) % 2 === 1 && x % 3 !== 0 && Math.abs(x - 162) > 1 && Math.abs(x - 162) < 11
    return [R.paper, line ? 0.45 : y === 137 ? 0.85 : 0.72]
  })
  p.area(149, 143, 176, 144, () => [R.rug, 0.4])
  // 一摞书
  for (const [i, ramp] of [[0, R.night], [1, R.rug], [2, R.green]]) {
    const y = 139 - i * 4
    p.box(183 + i, y - 3, 13 - i, 4, ramp, 0.52)
    p.area(184 + i, y - 2, 195, y, () => [R.paper, 0.6])
  }
}

/** 右下角地上一堆还没上架的书，猫睡在上面 */
function bookPile(p) {
  p.shadow(268, 176, 26, 4, 0.6)
  // [x, y, 宽, 厚, 封面色]：从下往上码，每本稍微错开
  const books = [[244, 167, 46, 8, R.rug], [249, 160, 38, 7, R.night], [246, 154, 36, 6, R.green], [253, 149, 28, 5, R.copper]]
  for (const [x, y, w, h, ramp] of books) {
    p.area(x, y, x + w, y + h, (xx, yy) => {
      if (yy === y) return [ramp, 0.66] // 上封面
      if (yy === y + h - 1) return [ramp, 0.36] // 下封面
      if (xx < x + 3) return [ramp, xx === x ? 0.6 : 0.5] // 书脊
      if (xx === x + w - 1) return [R.paper, 0.4]
      return [R.paper, (yy - y) % 2 ? 0.62 : 0.54] // 书页
    })
    p.area(x, y + 1, x + 3, y + 2, () => [R.brass, 0.6])
  }
  cat(p, 268, 145)
}
