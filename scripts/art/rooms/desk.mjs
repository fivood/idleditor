/**
 * 桌面房间（你的私人办公室）背景（320×180）：正对一扇大窗，窗外是夜里的哥特城；
 * 月光穿过窗格，在桌面上投出一块带窗棂影子的冷光，这是这间房的标志。
 * 左墙挂着城堡画和小肖像，右墙是哥特挂钟、书架和一支红蜡烛；桌面是木板 + 红丝绒桌旗。
 *
 * 桌上的物件（征稿羽毛笔 / 投稿箱 / 打字机 / 猫 / 台灯）是 DeskRoom.tsx 里叠上去的 PNG 精灵，
 * 背景只负责桌面，给它们留出位置：
 *   羽毛笔 x 13…51、投稿箱 x 54…93（y 119…169）
 *   打字机 x 118…189（y 90…173）
 *   猫 x 221…278（y 104…180）、台灯 x 278…314（y 122…176，灯罩朝左下）
 */
import { Painter, rand } from '../lib.mjs'
import { R } from '../palette.mjs'
import { W, H, wall, ceiling, frame, sconce } from '../parts.mjs'

const DESK = 136 // 桌面后沿
const WIN = { x0: 74, x1: 222, y0: 18, y1: 120 } // 玻璃区
const MULL_X = [123, 172]
const MULL_Y = 64

/** 月光落在桌面上：一块往左下斜的平行四边形，里面有窗棂的影子 */
const moonlight = (x, y) => {
  if (y >= DESK + 2) {
    const d = y - DESK - 2
    const left = 92 - d * 0.45
    const right = 222 - d * 0.45
    if (x < left || x > right) return 0
    const u = (x - left) / (right - left)
    if (Math.abs(u - 0.33) < 0.02 || Math.abs(u - 0.66) < 0.02) return 0.04 // 竖棂影
    if (Math.abs(d - 18) < 1.2) return 0.04 // 横棂影
    const fade = Math.min(1, (right - x) / 8, (x - left) / 8) * (1 - d / 60)
    return 0.42 * Math.max(0, fade)
  }
  // 窗四周的墙也带一点冷色
  const dx = Math.max(0, WIN.x0 - 6 - x, x - WIN.x1 - 6)
  const dy = Math.max(0, y - WIN.y1 - 8)
  return 0.12 * Math.max(0, 1 - Math.hypot(dx, dy) / 30)
}

const LIGHTS = [
  { x: 286, y: 134, r: 92, ry: 62, i: 0.85, halo: 14 }, // 台灯（精灵在上面）
  { x: 240, y: 72, r: 52, ry: 54, i: 0.7, halo: 13 }, // 右墙红蜡烛
  { x: 30, y: 82, r: 56, ry: 64, i: 0.7, halo: 13 }, // 左墙壁烛
  { fn: moonlight, cool: true },
]

const ambient = (x, y) => {
  const dx = (x - 160) / 190
  const dy = (y - 110) / 110
  return Math.max(0.22, 0.56 - 0.28 * dx * dx - 0.3 * dy * dy - (y < 30 ? (30 - y) * 0.006 : 0))
}

export function desk() {
  const p = new Painter(W, H, { ambient, lights: LIGHTS, dither: 0.2, vignette: 0.55, exposure: 1.32, haloGain: 1.1 })
  wall(p, { y1: DESK, seed: 3 })
  ceiling(p)
  bigWindow(p)
  leftWall(p)
  rightWall(p)
  deskTop(p)
  return p
}

// ── 窗 ────────────────────────────────────────────────────

/** 一层城市剪影：返回每一列的屋顶高度。kind 决定尖塔多不多 */
function skyline(seed, base, minH, maxH, spire) {
  const top = new Map()
  for (let x = WIN.x0; x < WIN.x1;) {
    const w = 5 + Math.floor(rand(x, 1, seed) * 8)
    const h = minH + Math.floor(rand(x, 2, seed) * (maxH - minH))
    const kind = rand(x, 3, seed)
    for (let i = 0; i < w; i++) {
      let t = base - h
      if (kind < spire) t -= Math.max(0, Math.round((w / 2 - Math.abs(i - w / 2 + 0.5)) * 2.2)) // 尖顶
      else if (kind < spire + 0.25 && i % 2 === 0) t -= 1 // 雉堞
      top.set(x + i, t)
    }
    x += w
  }
  return top
}

function bigWindow(p) {
  const { x0, x1, y0, y1 } = WIN
  const far = skyline(81, 100, 6, 18, 0.3)
  const mid = skyline(83, 108, 10, 30, 0.45)
  const near = skyline(85, 120, 8, 26, 0.35)
  // 近景正中偏右一座大城堡：主塔 + 尖顶
  for (let x = 156; x < 200; x++) {
    const keep = x > 166 && x < 190
    const spireH = x >= 174 && x <= 182 ? 58 - Math.abs(x - 178) * 5 : 0
    near.set(x, Math.min(near.get(x) ?? 120, keep ? 120 - 46 - (x % 3 === 0 ? 1 : 0) : 120 - 30, spireH ? 120 - 46 - spireH + 10 : 999))
  }
  const bats = [[100, 40], [138, 31], [112, 52], [150, 46]]
  p.area(x0 - 5, y0 - 5, x1 + 5, y1 + 5, (x, y) => {
    // 窗框：外圈深、内圈亮
    if (x < x0 || x >= x1 || y < y0 || y >= y1) {
      const d = Math.min(x - (x0 - 5), x1 + 4 - x, y - (y0 - 5), y1 + 4 - y)
      return [R.wood, d === 0 ? 0.25 : d === 1 ? 0.62 : d === 4 ? 0.3 : 0.48]
    }
    if (MULL_X.some((m) => Math.abs(x - m) <= 1) || Math.abs(y - MULL_Y) <= 1) {
      const edge = MULL_X.some((m) => x === m - 1) || y === MULL_Y - 1
      return [R.wood, edge ? 0.62 : 0.42]
    }
    // 窗外
    const moon = Math.hypot(x - 196, y - 34)
    if (moon < 5.5) return [R.moon, moon < 3.5 ? 1 : 0.5, false]
    if (moon < 12) return [R.night, 0.62 + (12 - moon) * 0.02, false]
    for (const [bx, by] of bats) {
      const dx = Math.abs(x - bx)
      if (dx <= 3 && y === by + (dx === 0 ? 1 : dx === 3 ? -1 : 0)) return [R.night, 0.05, false]
    }
    if (y > (near.get(x) ?? 999)) {
      const win = x % 3 === 1 && (y - y0) % 4 === 1 && rand(x, y, 87) < 0.22
      return win ? [R.brass, 0.85, false] : [R.night, 0.08, false]
    }
    if (y > (mid.get(x) ?? 999)) {
      const win = x % 3 === 0 && (y - y0) % 4 === 2 && rand(x, y, 89) < 0.12
      return win ? [R.brass, 0.62, false] : [R.night, 0.22, false]
    }
    if (y > (far.get(x) ?? 999)) return [R.night, 0.38, false]
    if (rand(x, y, 91) < 0.008) return [R.moon, 0.15, false]
    const cloud = Math.sin(x / 9 + y / 3) + Math.sin(x / 23 - y / 7) > 1.4 ? 0.06 : 0
    return [R.night, 0.3 + ((y - y0) / (y1 - y0)) * 0.32 + cloud, false]
  })
  // 窗台：石头，往前伸出来，底下一道影
  p.area(x0 - 9, y1 + 5, x1 + 9, y1 + 10, (x, y) => [R.stone, [0.8, 0.66, 0.55, 0.4, 0.22][y - y1 - 5]])
  p.darken(x0 - 7, y1 + 10, x1 + 7, y1 + 14, (x, y) => 0.5 + (y - y1 - 10) * 0.12)
}

// ── 两侧墙 ────────────────────────────────────────────────

function leftWall(p) {
  // 夕阳下的城堡（和办公室墙上那幅是同一座城）
  frame(p, 22, 24, 30, 52, (i, j) => {
    const castle = (i > 8 && i < 18 && j > 22) || ((i === 9 || i === 17) && j > 14) || (i === 13 && j > 8) || (i > 18 && i < 23 && j > 30)
    if (castle) return rand(i, j, 93) < 0.12 && j > 24 ? [R.brass, 0.9, false] : [R.iron, 0.12]
    if (j > 38) return [R.iron, 0.2]
    return [j < 12 ? R.plum : R.rug, 0.62 - j * 0.008]
  })
  // 两张小画：一只蝙蝠剪影、一轮月亮
  frame(p, 6, 30, 12, 16, (i, j) => (Math.abs(i - 3.5) + Math.abs(j - 5) * 2 < 3 && j < 7 ? [R.iron, 0.1] : [R.copper, 0.3 + j * 0.02]))
  frame(p, 6, 52, 12, 14, (i, j) => (Math.hypot(i - 4, j - 4) < 2.5 ? [R.paper, 0.75] : [R.night, 0.3, false]))
  // 红衣女人小像
  frame(p, 54, 48, 14, 22, (i, j) => {
    if (Math.hypot(i - 5, j - 6) < 3) return [R.paper, 0.62]
    if (j < 9 && Math.hypot(i - 5, j - 5.5) < 4.5) return [R.iron, 0.15]
    if (j > 9) return [R.rug, 0.55 - Math.abs(i - 5) * 0.03]
    return [R.iron, 0.3]
  })
  sconce(p, 30, 80)
}

function rightWall(p) {
  // 哥特挂钟：尖顶木壳 + 钟面 + 摆锤窗
  const cx = 256
  p.darken(cx - 12, 20, cx + 15, 62, (x, y) => (x > cx + 10 || y > 58 ? 0.65 : 1))
  p.area(cx - 11, 16, cx + 12, 58, (x, y) => {
    const dx = Math.abs(x - cx)
    if (y < 28 && dx > (y - 16) * 0.9) return null // 尖顶
    if (dx > 10) return null
    const d = Math.hypot(x - cx, y - 32)
    if (d < 6.5) {
      if (d > 5.4) return [R.brass, x < cx ? 0.8 : 0.55]
      if (Math.abs(d - 4.5) < 0.6 && (Math.round(Math.atan2(y - 32, x - cx) / (Math.PI / 6)) % 3 === 0)) return [R.iron, 0.2]
      return [R.paper, 0.72 - d * 0.02]
    }
    if (y > 42 && y < 54 && dx < 4) return [R.iron, 0.1] // 摆锤窗
    return [R.wood, dx > 8 ? 0.36 : x < cx ? 0.56 : 0.46]
  })
  p.line(cx, 32, cx, 28, R.iron, 0.15)
  p.line(cx, 32, cx + 3, 34, R.iron, 0.15)
  p.area(cx - 1, 44, cx + 1, 50, () => [R.brass, 0.5])
  p.area(cx - 2, 50, cx + 2, 53, () => [R.brass, 0.8])

  // 上层书架 + 一排书 + 一颗当书挡的骷髅
  shelfRow(p, 272, 320, 40, 21, 0)
  p.sprite(273, 33, ['.###.', '#####', '#.#.#', '#####', '.#.#.'], { '#': [R.paper, 0.68] })
  // 中层搁板：红蜡烛 + 两只小罐
  p.area(228, 80, 320, 84, (x, y) => [R.wood, [0.7, 0.52, 0.38, 0.2][y - 80]])
  p.darken(228, 84, 320, 88, (x, y) => 0.5 + (y - 84) * 0.12)
  p.sprite(238, 66, ['..f..', '.fFf.', '..F..', '.rRr.', '.rRr.', '.rRr.', '.rrr.', '.rrr.', '.rrr.', '.rrr.', 'bBBBb', 'bbbbb'], {
    f: [R.flame, 0.1, false],
    F: [R.flame, 1, false],
    r: [R.rug, 0.6],
    R: [R.rug, 0.85],
    b: [R.brass, 0.5],
    B: [R.brass, 0.78],
  })
  p.box(252, 72, 6, 8, R.green, 0.45, { hi: 0.2 })
  p.box(260, 74, 5, 6, R.copper, 0.5, { hi: 0.2 })
  // 下层书柜，桌面挡住下半截
  p.area(228, 90, 320, DESK, (x, y) => {
    if (x < 231) return [R.wood, x === 228 ? 0.6 : 0.46]
    return [R.wood, 0.12]
  })
  shelfRow(p, 231, 320, 112, 20, 1)
  shelfRow(p, 231, 320, 134, 20, 2)
}

/** 一层书：底边 by，书高最多 maxH */
function shelfRow(p, x0, x1, by, maxH, seed) {
  p.area(x0, by, x1, by + 3, (x, y) => [R.wood, [0.68, 0.5, 0.3][y - by]])
  const ramps = [R.rug, R.green, R.night, R.plum, R.copper, R.wood, R.paper]
  for (let x = x0 + 3; x < x1 - 2;) {
    const bw = 2 + Math.floor(rand(x, seed, 95) * 3)
    const bh = maxH - 7 + Math.floor(rand(x, seed, 97) * 7)
    const ramp = ramps[Math.floor(rand(x, seed, 99) * ramps.length)]
    if (rand(x, seed, 101) < 0.06) { x += bw + 1; continue }
    p.area(x, by - bh, x + bw, by, (xx, yy) => {
      if (yy === by - bh + 2 || yy === by - 3) return [R.brass, 0.6]
      return [ramp, xx === x ? 0.62 : xx === x + bw - 1 ? 0.34 : 0.5]
    })
    x += bw
  }
}

// ── 桌面 ──────────────────────────────────────────────────

function deskTop(p) {
  // 后沿（贴着墙的那条边）
  p.area(0, DESK, W, DESK + 3, (x, y) => [R.wood, [0.36, 0.74, 0.58][y - DESK]])
  // 木板：横着铺，越近越宽
  const seams = [DESK + 3, 146, 157, 170, H]
  p.area(0, DESK + 3, W, H, (x, y) => {
    const k = seams.findIndex((s, i) => y >= s && y < seams[i + 1])
    if (y === seams[k] && k > 0) return [R.wood, 0.2]
    if (y === seams[k] + 1 && k > 0) return [R.wood, 0.66]
    const grain = rand(Math.floor(x / 7) + k * 50, y, 103) < 0.14 ? -0.07 : 0
    return [R.wood, 0.56 + (rand(k, 0, 105) - 0.5) * 0.06 + grain]
  })
  // 红丝绒桌旗：后窄前宽，金边
  p.area(60, DESK + 4, 262, H, (x, y) => {
    const d = y - DESK - 4
    const l = 98 - d * 0.62
    const r = 222 + d * 0.62
    if (x < l || x > r) return null
    const e = Math.min(x - l, r - x, d * 1.4)
    if (e < 1) return [R.rug, 0.2]
    if (e < 2.4) return [R.brass, (x + y) % 2 ? 0.5 : 0.66]
    if (e < 3.4) return [R.rug, 0.3]
    return [R.rug, 0.55 + Math.sin((x - 160) / 5) * 0.03]
  })
  // 桌旗后沿垂下的流苏
  for (let x = 99; x < 222; x += 2) p.px(x, DESK + 3, R.brass, 0.55)
  // 空处：一封盖了火漆的信 + 两张散页
  p.box(192, 168, 20, 9, R.paper, 0.72, { hi: 0.1, lo: -0.25 })
  p.line(193, 169, 201, 173, R.paper, 0.5)
  p.line(210, 169, 202, 173, R.paper, 0.5)
  p.area(200, 172, 204, 175, () => [R.rug, 0.7])
  p.box(96, 150, 14, 4, R.paper, 0.66, { hi: 0.1, lo: -0.25 })
  p.box(194, 146, 12, 3, R.paper, 0.6, { hi: 0.1, lo: -0.25 })
}
