/**
 * 办公室背景（320×180）：四个部门工位 + 圆窗 + 茶水间 + 两扇门。
 *
 * 和 src/components/scene/rooms/OfficeRoom.tsx 的热区对齐：
 *   工位   x = 14.4 + 69.44·i，宽 51，y 50…97
 *   茶水间 x 250…314，y 108…166
 *   徽标   x 102…218，y 140…172（地毯中央）
 * 光源只有烛火和门缝，全在 LIGHTS 里，render 时统一结算。
 */
import { Painter, rand } from '../lib.mjs'
import { R } from '../palette.mjs'
import { W, H, FLOOR, wall, ceiling, baseboard, pilaster, sconce, leftDoor, floor, frame, crate, cat, arch } from '../parts.mjs'

const DESK_X = [0, 1, 2, 3].map((i) => Math.round(14.4 + 69.44 * i))
const DESK_W = 51
const DESK_DY = 12 // 工位离墙往镜头挪的距离：桌脚落在 FLOOR + 12

// 部门旗帜徽记（7×7）：编辑 羽毛笔 / 设计 调色盘 / 市场 号角 / 版权 火漆印
const QUILL = ['.....##', '....###', '...###.', '..###..', '.##....', '.#.....', '#......']
const PALETTE = ['.#####.', '##+#+##', '#######', '#+#####', '####...', '.###...', '.......']
const HORN = ['......#', '....###', '#.#####', '#######', '#.#####', '....###', '......#']
const SEAL = ['..###..', '.#####.', '##+#+##', '###+###', '##+#+##', '.#####.', '..###..']
const DEPTS = [
  { ramp: R.rug, icon: QUILL },
  { ramp: R.plum, icon: PALETTE },
  { ramp: R.copper, icon: HORN },
  { ramp: R.green, icon: SEAL },
]

const LIGHTS = [
  ...DESK_X.map((x) => ({ x: x + 40, y: 61 + DESK_DY, r: 50, ry: 38, i: 0.9, halo: 11 })),
  { x: 74, y: 26, r: 38, ry: 46, i: 0.7, halo: 15 },
  { x: 213, y: 26, r: 38, ry: 46, i: 0.7, halo: 15 },
  { x: 300, y: 110, r: 76, ry: 80, i: 0.95 },
  { x: 306, y: 105, r: 1, i: 0, halo: 12 },
  { x: 4, y: 84, r: 62, ry: 72, i: 0.75 },
  { x: 57, y: 152, r: 60, ry: 46, i: 0.9, halo: 9 }, // 地上的提灯
]

const ambient = (x, y) => {
  const dx = (x - 160) / 180
  const dy = (y - 120) / 100
  return Math.max(0.22, 0.66 - 0.3 * dx * dx - 0.32 * dy * dy - (y < 30 ? (30 - y) * 0.006 : 0))
}

export function office() {
  const p = new Painter(W, H, { ambient, lights: LIGHTS, dither: 0.2, vignette: 0.55, exposure: 1.32, haloGain: 1.1 })
  wall(p)
  // 三个石拱龛：两边各框一个工位，中间的大拱把圆窗和中间两个工位框在一起
  arch(p, 13, 70, 16, 32)
  arch(p, 79, 209, 15, 34)
  arch(p, 218, 277, 16, 32)
  ceiling(p)
  baseboard(p)
  oculus(p, 143, 30, 13)
  for (const x of [70, 209, 277]) pilaster(p, x, 12)
  pilaster(p, 139, 47)
  sconce(p, 74, 24)
  sconce(p, 213, 24)
  DESK_X.forEach((x, i) => banner(p, x + 25, 22, DEPTS[i]))
  wallDecor(p)
  leftDoor(p)
  archiveDoor(p, 292, 34)
  floor(p)
  rug(p, 160, 130)
  strayPages(p)
  DESK_X.forEach((x, i) => desk(p, x, DEPTS[i], i))
  DESK_X.forEach((x) => chair(p, x + 25, 88 + DESK_DY))
  crates(p)
  sideboard(p, 248, 122)
  return p
}

// ── 墙 / 顶 ────────────────────────────────────────────────

function oculus(p, cx, cy, r) {
  const towers = [[-10, 2, 6], [-5, 2, 11], [1, 3, 7], [7, 2, 9]]
  const base = cy + r * 0.35
  const skyTop = (x) => {
    let top = base - Math.floor(rand(x >> 1, 1, 7) * 3)
    for (const [dx, w, h] of towers) {
      const ax = Math.abs(x - (cx + dx))
      if (ax <= w) top = Math.min(top, base - h + ax * 2)
    }
    return top
  }
  p.area(cx - r - 3, cy - r - 3, cx + r + 4, cy + r + 4, (x, y) => {
    const d = Math.hypot(x - cx, y - cy)
    if (d > r + 2.5) return null
    if (d > r) return [R.wood, d > r + 1.5 ? 0.3 : x - cx + (y - cy) < 0 ? 0.62 : 0.42]
    if (x === cx || y === cy || Math.abs(d - r * 0.55) < 0.5) return [R.iron, 0.35]
    const md = Math.hypot(x - (cx + 6), y - (cy - 6))
    if (md < 3.2) return [R.moon, md < 2 ? 1 : 0.5, false]
    if (md < 5) return [R.night, 0.62, false]
    if (y > skyTop(x)) {
      if (rand(x, y, 13) < 0.07 && y > skyTop(x) + 1) return [R.brass, 0.85, false]
      return [R.night, 0.12, false]
    }
    if (rand(x, y, 17) < 0.025) return [R.moon, 0.2, false]
    return [R.night, 0.3 + ((y - cy + r) / (2 * r)) * 0.3, false]
  })
  p.area(cx - r - 1, cy + r + 2, cx + r + 2, cy + r + 5, (x, y) => [R.wood, [0.65, 0.45, 0.25][y - cy - r - 2]])
}

function banner(p, cx, top, { ramp, icon }) {
  const L = 28
  p.area(cx - 11, top, cx + 12, top + 2, (x, y) => [R.brass, y === top ? 0.75 : 0.45])
  p.px(cx - 12, top, R.brass, 0.6)
  p.px(cx + 12, top, R.brass, 0.6)
  p.darken(cx + 10, top + 3, cx + 12, top + L - 2, () => 0.7)
  p.area(cx - 9, top + 2, cx + 10, top + 2 + L, (x, y) => {
    const dx = x - cx
    const dy = y - top - 2
    if (dy > L - 7 && Math.abs(dx) < (dy - (L - 7)) * 1.3) return null // 燕尾
    if (Math.abs(dx) === 9) return [R.brass, 0.5]
    if (dy === 0) return [ramp, 0.3]
    return [ramp, 0.55 + Math.sin((dx + 9) / 3.2) * 0.08 - (dx > 4 ? 0.05 : 0)]
  })
  p.sprite(cx - 3, top + 8, icon, { '#': [R.brass, 0.85], '+': [R.brass, 0.5] })
}

// ── 门 ────────────────────────────────────────────────────

function archiveDoor(p, x0, top) {
  const w = 26
  const r = w / 2
  const cx = x0 + r - 0.5
  const inArch = (x, y, rr) => y >= top + r || Math.hypot(x - cx, y - (top + r)) <= rr
  p.area(x0 - 2, top - 3, x0 + w + 2, FLOOR, (x, y) => {
    if (!inArch(x, y, r + 2)) return null
    if (!inArch(x, y, r)) return [R.wood, x < cx && y < top + r + 4 ? 0.62 : 0.4]
    if (y === top + 18 || y === top + 19 || y === FLOOR - 16 || y === FLOOR - 15) {
      return [R.iron, (x - x0) % 5 === 2 ? 0.75 : 0.42] // 铁箍 + 铆钉
    }
    const c = (x - x0) % 5
    return [R.wood, c === 0 ? 0.2 : c === 1 ? 0.46 : 0.36 + (rand(x, y >> 2, 19) - 0.5) * 0.05]
  })
  p.box(x0 + 8, top + 25, 10, 5, R.brass, 0.6) // 铜牌
  p.area(x0 + 10, top + 27, x0 + 16, top + 28, (x) => (x % 2 ? [R.brass, 0.3] : null))
  p.sprite(x0 + 3, top + 36, ['.#.', '#.#', '.#.'], { '#': [R.brass, 0.7] })
}

// ── 地面 ──────────────────────────────────────────────────

function rug(p, cx, top) {
  const hw = (y) => 0.46 * (y - 30) // 和地板同一个灭点 y = 30
  p.area(cx - 70, top - 2, cx + 71, H, (x, y) => {
    const w = hw(Math.max(y, top))
    const dx = Math.min(x - (cx - w), cx + w - x)
    if (dx < 0) return null
    if (y < top) return x % 2 === 0 && dx > 1 ? [R.brass, y === top - 1 ? 0.55 : 0.4] : null // 流苏
    const dy = (y - top) * 1.2
    const d = Math.min(dx, dy)
    const along = dx < dy ? y : x
    if (d < 1) return [R.rug, 0.15]
    if (d < 3) return [R.brass, (x + y) % 2 ? 0.45 : 0.62]
    if (d < 4) return [R.rug, 0.2]
    if (d < 9) return Math.floor(d) === 6 && along % 5 === 0 ? [R.brass, 0.55] : [R.rug, 0.62]
    if (d < 10) return [R.brass, 0.4]
    const u = x - cx
    const v = (y - top) * 2
    return [R.rug, (u + v) % 14 === 0 || (u - v) % 14 === 0 ? 0.36 : 0.5]
  })
  crest(p, cx, top + 26)
}

/** 地毯中央的社徽：一本摊开的书长出两只蝙蝠翼 */
function crest(p, cx, cy) {
  p.shadow(cx, cy + 4, 26, 6, 0.35)
  for (const s of [-1, 1]) {
    for (let ax = 7; ax <= 24; ax++) {
      const k = ax - 7
      const yT = cy - 2 - Math.round(k * 0.62)
      const yB = cy + 4 - Math.round(k * 0.42) - (k % 4 === 3 ? 2 : k % 4 === 2 ? 1 : 0)
      for (let y = yT; y <= yB; y++) {
        const t = y === yT ? 0.78 : y === yB ? 0.35 : k % 4 === 0 ? 0.36 : 0.56
        p.px(cx + s * ax, y, R.brass, t)
      }
    }
  }
  // 摊开的书：两页向中缝微微下陷
  p.area(cx - 8, cy - 3, cx + 9, cy + 4, (x, y) => {
    const ax = Math.abs(x - cx)
    if (ax === 0) return [R.brass, 0.3]
    if (y === cy - 3 && ax < 3) return null
    if (y === cy - 3) return [R.paper, 0.82]
    return [R.paper, ax === 8 ? 0.45 : (y - cy) % 2 && ax > 1 && ax < 7 ? 0.55 : 0.72]
  })
  p.area(cx - 9, cy + 4, cx + 10, cy + 6, (x, y) => [R.rug, y === cy + 4 ? 0.7 : 0.4])
  // 书上方一滴血
  p.sprite(cx - 1, cy - 9, ['.r.', 'rRr', 'rrr', '.r.'], { r: [R.rug, 0.6], R: [R.rug, 0.95] })
}

// ── 墙上的零碎：画框 / 挂钟 / 告示 / 蛛网 ─────────────────────

function wallDecor(p) {
  // 老社长肖像：苍白的脸、黑发、红领
  frame(p, 54, 24, 13, 18, (i, j) => {
    const face = ((i - 4.5) / 2.4) ** 2 + ((j - 6) / 3.2) ** 2 <= 1
    const hair = ((i - 4.5) / 3.6) ** 2 + ((j - 5) / 4.4) ** 2 <= 1
    if (face) return [R.paper, i < 4 ? 0.72 : 0.58]
    if (hair && j < 9) return [R.iron, 0.2]
    if (j >= 10) return [Math.abs(i - 4.5) < 1.5 ? R.paper : R.rug, j === 10 ? 0.75 : 0.5]
    return [R.plum, 0.4 - j * 0.015]
  })
  // 挂钟
  p.area(80, 27, 95, 42, (x, y) => {
    const d = Math.hypot(x - 87, y - 34)
    if (d > 7.2) return null
    if (d > 6) return [R.brass, x + y < 114 ? 0.78 : 0.45]
    return [R.paper, 0.72 - d * 0.03]
  })
  for (const [x, y] of [[87, 29], [92, 34], [87, 39], [82, 34]]) p.px(x, y, R.iron, 0.3)
  p.line(87, 34, 87, 30, R.iron, 0.2)
  p.line(87, 34, 90, 36, R.iron, 0.2)
  p.area(86, 42, 89, 44, () => [R.brass, 0.5])
  // 城堡风景画（和你办公室那幅是同一座城）
  frame(p, 191, 26, 17, 13, (i, j) => {
    const castle = (i > 4 && i < 10 && j > 4) || ((i === 5 || i === 9) && j > 1) || (i === 7 && j > 0)
    if (castle) return rand(i, j, 81) < 0.15 && j > 5 ? [R.brass, 0.9, false] : [R.iron, 0.15]
    if (j > 7) return [R.iron, 0.22]
    return [R.rug, 0.75 - j * 0.06]
  })
  // 告示板：钉着几张单子
  p.box(220, 26, 14, 18, R.wood, 0.42)
  p.area(221, 27, 233, 43, () => [R.copper, 0.32])
  for (const [x, y, w, h] of [[222, 28, 5, 6], [228, 29, 4, 5], [222, 36, 6, 5], [229, 35, 4, 7]]) {
    p.box(x, y, w, h, R.paper, 0.7, { hi: 0.08, lo: -0.2 })
    p.px(x + (w >> 1), y, R.rug, 0.8)
  }
  // 两张小画框
  frame(p, 15, 36, 9, 11, (i, j) => [R.night, 0.3 + j * 0.04, false])
  p.px(19, 40, R.moon, 0.5, false)
  frame(p, 264, 26, 9, 12, (i, j) => (Math.abs(i - 2.5) + Math.abs(j - 3.5) < 2.5 ? [R.rug, 0.6] : [R.green, 0.25]))
  // 左上角蛛网
  for (const [x1, y1] of [[13, 12], [11, 18], [6, 22], [0, 24]]) p.line(0, 12, x1, y1, R.iron, 0.5)
  for (const r of [4, 8, 11]) {
    for (let a = 0; a <= 12; a++) {
      if (rand(r, a, 83) < 0.3) continue
      const th = (a / 12) * (Math.PI / 2)
      p.px(Math.cos(th) * r, 12 + Math.sin(th) * r, R.iron, 0.45)
    }
  }
}

/** 地上掉的几页稿纸 */
function strayPages(p) {
  for (const [x, y, w] of [[96, 112, 6], [100, 114, 5], [214, 117, 6], [236, 150, 7]]) {
    p.area(x, y, x + w, y + 2, (xx, yy) => [R.paper, yy === y ? 0.72 : 0.55])
    p.px(x + 1, y + 1, R.paper, 0.35)
  }
}

// ── 工位 ──────────────────────────────────────────────────

function desk(p, x0, { ramp }, idx) {
  const x1 = x0 + DESK_W
  const o = DESK_DY
  p.shadow(x0 + 25, FLOOR + o, 30, 4, 0.55) // 桌脚落在地板上的影子
  // 书格
  p.area(x0 + 4, 52 + o, x0 + 47, 74 + o, () => [R.wood, 0.16])
  const cells = [
    [x0 + 4, 52 + o], [x0 + 18, 52 + o], [x0 + 32, 52 + o],
    [x0 + 4, 64 + o], [x0 + 18, 64 + o], [x0 + 32, 64 + o],
  ]
  cells.forEach(([cx, cy], k) => cell(p, cx, cy, 13, 9, ramp, rand(idx, k, 51)))
  for (const dx of [17, 31]) p.area(x0 + dx, 52 + o, x0 + dx + 1, 74 + o, () => [R.wood, 0.52])
  p.area(x0 + 4, 61 + o, x0 + 47, 64 + o, (x, y) => [R.wood, [0.62, 0.45, 0.22][y - 61 - o]])
  p.area(x0 + 2, 50 + o, x0 + 4, 74 + o, (x) => [R.wood, x === x0 + 2 ? 0.5 : 0.62])
  p.area(x0 + 47, 50 + o, x0 + 49, 74 + o, (x) => [R.wood, x === x0 + 47 ? 0.4 : 0.3])
  p.area(x0 + 1, 48 + o, x0 + 50, 51 + o, (x, y) => [R.wood, [0.68, 0.5, 0.3][y - 48 - o]])
  // 桌面 + 柜体
  p.area(x0, 74 + o, x1, 78 + o, (x, y) => [R.wood, [0.78, 0.66, 0.5, 0.26][y - 74 - o]])
  p.area(x0 + 16, 78 + o, x0 + 35, 102 + o, () => [R.wood, 0.1])
  pedestal(p, x0 + 2, 78 + o)
  pedestal(p, x0 + 35, 78 + o)
  p.area(x0 + 1, 102 + o, x1 - 1, 104 + o, (x, y) => [R.wood, y === 102 + o ? 0.36 : 0.2])

  // 稿件堆
  for (let y = 66 + o; y < 74 + o; y++) {
    const j = Math.round((rand(idx, y, 53) - 0.5) * 2)
    p.area(x0 + 6 + j, y, x0 + 19 + j, y + 1, () => [R.paper, y === 66 + o ? 0.8 : y % 2 ? 0.5 : 0.66])
  }
  p.area(x0 + 12, 66 + o, x0 + 13, 74 + o, () => [ramp, 0.6])
  DESK_PROPS[idx](p, x0 + 22, 73 + o)
  // 蜡烛
  p.sprite(x0 + 38, 59 + o, [
    '..f..',
    '.fFf.',
    '..F..',
    '..w..',
    '..W..',
    '..W..',
    '..W..',
    '..W..',
    '..W..',
    '..W..',
    '.bBb.',
    '.bBb.',
    'bBBBb',
    'bbbbb',
  ], {
    f: [R.flame, 0.1, false],
    F: [R.flame, 1, false],
    w: [R.paper, 1],
    W: [R.paper, 0.88],
    b: [R.brass, 0.5],
    B: [R.brass, 0.78],
  })
}

/** 每个部门桌上一件标志物，(x, by) 是左下角，宽约 12 */
const DESK_PROPS = [
  // 编辑部：墨水瓶 + 羽毛笔 + 一张批满红字的校样
  (p, x, by) => {
    p.area(x, by - 1, x + 8, by + 1, (xx, y) => [R.paper, y === by - 1 ? 0.7 : 0.5])
    for (const dx of [1, 3, 6]) p.px(x + dx, by - 1, R.rug, 0.7)
    p.box(x + 9, by - 3, 4, 4, R.iron, 0.3, { hi: 0.25 })
    p.line(x + 11, by - 4, x + 14, by - 12, R.paper, 0.9)
    p.line(x + 12, by - 7, x + 14, by - 11, R.paper, 0.7)
  },
  // 设计部：插满画笔的罐子 + 一块色板
  (p, x, by) => {
    p.box(x + 2, by - 5, 5, 6, R.copper, 0.45)
    for (const [dx, h, r] of [[3, 9, R.rug], [4, 11, R.plum], [5, 8, R.green]]) {
      p.line(x + dx, by - 5, x + dx + (dx - 4), by - h, R.wood, 0.6)
      p.px(x + dx + (dx - 4), by - h, r, 0.7)
    }
    p.area(x + 8, by - 1, x + 14, by + 1, (xx, y) => [R.paper, y === by - 1 ? 0.65 : 0.45])
    for (const [dx, r] of [[9, R.rug], [11, R.night], [13, R.brass]]) p.px(x + dx, by - 1, r, 0.8)
  },
  // 市场部：传声铜喇叭 + 一卷海报
  (p, x, by) => {
    p.sprite(x, by - 6, [
      '.........##',
      '.......####',
      '##.########',
      '###########',
      '.....######',
      '......#####',
      '.......####',
    ], { '#': [R.brass, 0.6] })
    p.area(x + 2, by - 4, x + 8, by - 3, () => [R.brass, 0.82])
    p.area(x - 1, by, x + 12, by + 1, (xx) => [R.copper, xx % 3 ? 0.55 : 0.4])
  },
  // 版权部：小天平 + 火漆印章
  (p, x, by) => {
    p.area(x + 6, by - 10, x + 7, by, () => [R.brass, 0.7])
    p.area(x + 1, by - 10, x + 12, by - 9, () => [R.brass, 0.8])
    for (const cx of [x + 1, x + 11]) {
      p.px(cx, by - 8, R.brass, 0.5)
      p.area(cx - 2, by - 6, cx + 3, by - 5, () => [R.brass, 0.6])
    }
    p.area(x + 4, by, x + 9, by + 1, () => [R.brass, 0.5])
    p.box(x + 13, by - 4, 3, 5, R.wood, 0.55)
    p.px(x + 14, by - 5, R.green, 0.7)
  },
]

/** 书格里的一格：书 / 卷轴 / 信 三选一 */
function cell(p, x, y, w, h, ramp, r) {
  if (r < 0.5) {
    const ramps = [ramp, R.rug, R.wood, R.green, R.night, ramp]
    for (let bx = x + 1, k = 0; bx < x + w - 1; k++) {
      const bw = 2 + Math.floor(rand(bx, y, 57) * 2)
      const bh = h - 1 - Math.floor(rand(bx, y, 59) * 3)
      const br = ramps[k % ramps.length]
      p.area(bx, y + h - bh, Math.min(bx + bw, x + w - 1), y + h, (xx, yy) => {
        if (yy === y + h - bh + 2) return [R.brass, 0.6]
        return [br, xx === bx ? 0.68 : 0.5]
      })
      bx += bw
    }
  } else if (r < 0.72) {
    // 卷轴横躺着码起来，两头系部门色的绳
    for (let k = 0; k < 3; k++) {
      const sy = y + h - 2 - k * 2
      const sx = x + 1 + (k % 2)
      p.area(sx, sy, sx + w - 3, sy + 2, (xx, yy) => {
        if (xx === sx || xx === sx + w - 4) return [R.paper, 0.35]
        if (xx === sx + 2 || xx === sx + w - 6) return [ramp, 0.5]
        return [R.paper, yy === sy ? 0.6 : 0.4]
      })
    }
  } else {
    // 档案盒：部门色，贴一张标签
    for (let bx = x + 1; bx + 5 < x + w; bx += 6) {
      p.box(bx, y + 1, 5, h - 1, ramp, 0.48)
      p.area(bx + 1, y + 3, bx + 4, y + 5, () => [R.paper, 0.6])
    }
  }
}

function pedestal(p, x, y) {
  const w = 14
  p.area(x, y, x + w, y + 24, (xx, yy) => {
    const c = xx - x
    const r = (yy - y) % 8
    if (c === 0) return [R.wood, 0.55]
    if (c === w - 1) return [R.wood, 0.28]
    if (r === 7) return [R.wood, 0.18]
    return [R.wood, r === 0 ? 0.56 : 0.44]
  })
  for (let k = 0; k < 3; k++) {
    p.px(x + 6, y + 3 + k * 8, R.brass, 0.85)
    p.px(x + 7, y + 3 + k * 8, R.brass, 0.5)
  }
}

function chair(p, cx, top) {
  p.shadow(cx, top + 24, 11, 3, 0.55)
  p.sprite(cx - 8, top, [
    '..#############..',
    '.###############.',
    '.#+++++++++++++#.',
    '.#.#..#...#..#.#.',
    '.#.#..#...#..#.#.',
    '.#.#..#...#..#.#.',
    '.#.#..#...#..#.#.',
    '.#.#..#...#..#.#.',
    '.#.#..#...#..#.#.',
    '.#.#..#...#..#.#.',
    '.#.#..#...#..#.#.',
    '.#.#..#...#..#.#.',
    '.#.#..#...#..#.#.',
    '*###############*',
    '#+++++++++++++++#',
    '.#.............#.',
    '.#.............#.',
    '.#.............#.',
    '.#.............#.',
    '.#.............#.',
    '.#.............#.',
    '.#.............#.',
    '.#.............#.',
  ], {
    '#': [R.wood, 0.5],
    '+': [R.wood, 0.28],
    '*': [R.wood, 0.66],
  })
  p.area(cx - 6, top, cx + 7, top + 1, () => [R.wood, 0.66])
}

// ── 前景：左边投稿箱，右边茶水间 ────────────────────────────

function crates(p) {
  p.shadow(36, 166, 26, 5, 0.6)
  crate(p, 18, 134, 32, 31)
  // 贴在箱子上的收件单
  p.box(28, 144, 10, 7, R.paper, 0.78, { hi: 0.1 })
  for (const y of [146, 148]) p.area(30, y, 36, y + 1, (x) => (rand(x, y, 63) < 0.7 ? [R.paper, 0.35] : null))
  // 箱顶一捆用麻绳扎的稿子，猫睡在旁边
  for (let k = 0; k < 3; k++) p.box(38 - k, 125 + k * 2, 13, 2, R.paper, 0.7 - k * 0.06, { hi: 0.1, lo: -0.25 })
  p.area(43, 125, 44, 131, () => [R.copper, 0.5])
  sack(p, 78, 154)
  cat(p, 27, 125)
  // 提灯：铁框 + 玻璃 + 火苗
  p.shadow(57, 164, 8, 2, 0.5)
  p.sprite(54, 144, [
    '...i...',
    '..i.i..',
    '.IIIII.',
    '.gg.gg.',
    '.gfFfg.',
    '.gFFFg.',
    '.gfFfg.',
    '.gg.gg.',
    '.IIIII.',
    'iiiiiii',
  ], {
    i: [R.iron, 0.35],
    I: [R.iron, 0.55],
    g: [R.brass, 0.75, false],
    f: [R.flame, 0.2, false],
    F: [R.flame, 1, false],
  })
}

function sack(p, cx, cy) {
  p.shadow(cx + 2, cy + 12, 14, 3, 0.5)
  p.area(cx - 12, cy - 16, cx + 13, cy + 13, (x, y) => {
    const v = (y - cy) / 12
    const hw = y < cy - 10 ? 3 : 11 * Math.sqrt(Math.max(0, 1 - v * v * (v < 0 ? 0.9 : 0.6)))
    const u = (x - cx) / hw
    if (Math.abs(u) > 1) return null
    if (y >= cy - 11 && y <= cy - 10) return [R.copper, 0.45] // 扎口麻绳
    const t = 0.56 - u * 0.14 + ((x + y) % 2 ? 0.03 : -0.03) - (Math.abs(u) > 0.85 ? 0.12 : 0)
    return [R.wood, t * 1.05]
  })
  // 漏出来的信
  for (const [x, y, w] of [[cx + 8, cy + 9, 7], [cx + 12, cy + 7, 6], [cx - 14, cy + 10, 6]]) {
    p.box(x, y, w, 3, R.paper, 0.8, { hi: 0.12, lo: -0.3 })
  }
  p.px(cx + 11, cy + 10, R.rug, 0.6) // 火漆
}

function sideboard(p, x0, top) {
  const w = 68
  const b0 = top + 4
  const b1 = top + 40
  p.shadow(x0 + w / 2, b1 + 5, w / 2 + 6, 5, 0.6)
  p.area(x0, top, x0 + w, b0, (x, y) => [R.wood, [0.8, 0.66, 0.5, 0.25][y - top]])
  p.area(x0 + 2, b0, x0 + w - 2, b1, (x, y) => {
    if (y === b0) return [R.wood, 0.2]
    return [R.wood, x === x0 + 2 ? 0.55 : x === x0 + w - 3 ? 0.25 : 0.42]
  })
  // 抽屉
  for (const dx of [4, 34]) {
    p.box(x0 + dx, b0 + 2, 30, 6, R.wood, 0.46)
    p.px(x0 + dx + 14, b0 + 4, R.brass, 0.85)
    p.px(x0 + dx + 15, b0 + 4, R.brass, 0.5)
  }
  // 柜门：外框 + 凹板
  for (const dx of [4, 34]) {
    p.box(x0 + dx, b0 + 10, 30, b1 - b0 - 12, R.wood, 0.45)
    p.box(x0 + dx + 3, b0 + 13, 24, b1 - b0 - 18, R.wood, 0.38, { inset: true })
    p.box(x0 + dx + 6, b0 + 16, 18, b1 - b0 - 24, R.wood, 0.42, { hi: 0.06, lo: -0.06 })
  }
  p.area(x0 + 32, b0 + 20, x0 + 33, b0 + 24, () => [R.brass, 0.7])
  p.area(x0 + 35, b0 + 20, x0 + 36, b0 + 24, () => [R.brass, 0.7])
  p.area(x0 + 2, b1, x0 + w - 2, b1 + 2, (x, y) => [R.wood, y === b1 ? 0.4 : 0.22])
  for (const x of [x0 + 3, x0 + w - 6]) p.area(x, b1 + 2, x + 3, b1 + 6, (xx) => [R.wood, xx === x ? 0.45 : 0.28])

  const sy = top - 1 // 台面上物件的底线
  samovar(p, x0 + 15, sy)
  // 茶杯
  p.area(x0 + 26, sy - 1, x0 + 35, sy + 1, (x, y) => [R.paper, y === sy ? 0.5 : 0.7])
  p.area(x0 + 28, sy - 5, x0 + 33, sy - 1, (x, y) => [R.paper, y === sy - 5 ? 0.35 : x === x0 + 28 ? 0.95 : 0.8])
  p.area(x0 + 33, sy - 4, x0 + 34, sy - 2, () => [R.paper, 0.7])
  decanter(p, x0 + 41, sy)
  goblet(p, x0 + 49, sy)
  // 烛台
  p.sprite(x0 + 56, sy - 17, [
    '..f..',
    '.fFf.',
    '.fFf.',
    '..F..',
    '..w..',
    '..W..',
    '..W..',
    '..W..',
    '..W..',
    '..W..',
    '..W..',
    '..W..',
    '.bBb.',
    '..B..',
    '..B..',
    '.bBb.',
    'bBBBb',
    'bbbbb',
  ], {
    f: [R.flame, 0.1, false],
    F: [R.flame, 1, false],
    w: [R.paper, 1],
    W: [R.paper, 0.88],
    b: [R.brass, 0.5],
    B: [R.brass, 0.78],
  })
}

/** 铜茶炊：按行给半宽，横向按圆柱打光 */
function samovar(p, cx, by) {
  const prof = [1, 2, 2, 3, 3, 3, 5, 6, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 6, 5, 3, 3, 5, 5, 6]
  const top = by - prof.length + 1
  prof.forEach((hw, j) => {
    const y = top + j
    for (let x = cx - hw; x <= cx + hw; x++) {
      const u = (x - cx) / hw
      let t = 0.42 + 0.42 * Math.exp(-(((u + 0.45) / 0.28) ** 2)) - 0.18 * Math.max(0, u)
      if (Math.abs(u) === 1) t -= 0.12
      if (j === 9 || j === 18) t -= 0.12 // 腰线
      p.px(x, y, R.copper, t)
    }
  })
  for (const s of [-1, 1]) p.sprite(cx + s * 8 - 1, top + 7, ['##.', '#.#', '##.'].map((r) => (s < 0 ? r : [...r].reverse().join(''))), { '#': [R.brass, 0.6] })
  p.area(cx + 7, top + 15, cx + 11, top + 16, () => [R.brass, 0.7]) // 龙头
  p.px(cx + 10, top + 16, R.brass, 0.5)
  // 蒸汽
  for (let y = top - 18; y < top - 1; y++) {
    if (rand(y, 0, 71) < 0.35) continue
    const x = cx + Math.round(Math.sin(y / 3) * 2 + (top - y) * 0.15)
    p.px(x, y, R.iron, 0.9 - (top - y) * 0.02)
  }
}

function decanter(p, cx, by) {
  p.area(cx - 1, by - 20, cx + 1, by - 18, () => [R.brass, 0.7])
  p.area(cx - 1, by - 18, cx + 1, by - 12, (x) => [R.iron, x === cx - 1 ? 0.75 : 0.5])
  const hw = [2, 3, 4, 4, 4, 4, 4, 4, 4, 4, 3, 3]
  hw.forEach((h, j) => {
    const y = by - 11 + j
    for (let x = cx - h; x < cx + h; x++) {
      const u = (x - cx + 0.5) / h
      if (j < 2) p.px(x, y, R.iron, 0.6)
      else p.px(x, y, R.rug, u < -0.6 && j < 9 ? 0.95 : 0.5 - u * 0.15)
    }
  })
}

function goblet(p, cx, by) {
  p.sprite(cx - 3, by - 8, [
    '.ggggg.',
    '.gwwwg.',
    '..www..',
    '...g...',
    '...g...',
    '...g...',
    '..ggg..',
    '.ggggg.',
    '.......',
  ], { g: [R.iron, 0.6], w: [R.rug, 0.55] })
}
