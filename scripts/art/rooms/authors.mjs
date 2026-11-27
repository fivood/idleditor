/**
 * 作者接待室背景（320×180）：墙纸 + 护墙板，后墙四幅签约作家肖像，
 * 中间铺丝绒桌布的圆桌（烛台、茶具、稿子），三把椅子，角落落地烛台，右前方留声机，左前方衣帽架。
 *
 * 和 src/components/scene/rooms/AuthorsRoom.tsx 的热区对齐：
 *   肖像墙 x 26…294，y 32…90
 *   圆桌   x 115…205，y 115…148
 */
import { Painter, rand } from '../lib.mjs'
import { R } from '../palette.mjs'
import { W, H, FLOOR, ceiling, baseboard, floor, leftDoor, sconce } from '../parts.mjs'

const PORTRAIT_X = [38, 104, 176, 242] // 画框左边，宽 40
const PORTRAIT_Y = 34

const LIGHTS = [
  ...PORTRAIT_X.map((x) => ({ x: x + 20, y: 34, r: 30, ry: 44, i: 0.5 })), // 画灯
  { x: 160, y: 104, r: 90, ry: 60, i: 1.0, halo: 18 }, // 桌上烛台
  { x: 160, y: 42, r: 40, ry: 40, i: 0.45, halo: 14 }, // 墙上三头烛台
  { x: 30, y: 56, r: 56, ry: 70, i: 0.75, halo: 15 },
  { x: 290, y: 56, r: 56, ry: 70, i: 0.75, halo: 15 },
  { x: 4, y: 84, r: 50, ry: 60, i: 0.55 },
]

const ambient = (x, y) => {
  const dx = (x - 160) / 180
  const dy = (y - 115) / 100
  return Math.max(0.26, 0.6 - 0.26 * dx * dx - 0.3 * dy * dy - (y < 30 ? (30 - y) * 0.006 : 0))
}

export function authors() {
  const p = new Painter(W, H, { ambient, lights: LIGHTS, dither: 0.2, vignette: 0.55, exposure: 1.32, haloGain: 1.1 })
  damask(p)
  ceiling(p)
  wainscot(p)
  baseboard(p)
  leftDoor(p)
  PORTRAIT_X.forEach((x, i) => portrait(p, x, PORTRAIT_Y, PORTRAITS[i]))
  wallCandelabra(p, 160, 40)
  floor(p)
  rug(p)
  standingCandelabra(p, 30)
  standingCandelabra(p, 290)
  backChair(p)
  sideChair(p, 92, 1)
  sideChair(p, 228, -1)
  table(p)
  coatStand(p)
  gramophone(p)
  return p
}

// ── 墙 ────────────────────────────────────────────────────

/** 大马士革花纹墙纸：菱形格里一朵四瓣花，两档明暗 */
function damask(p) {
  p.area(0, 10, W, 86, (x, y) => {
    const row = Math.floor((y - 10) / 18)
    const u = ((x + (row % 2) * 8) % 16) - 7.5
    const v = ((y - 10) % 18) - 8.5
    const petal = Math.abs(u) * 1.1 + Math.abs(v) * 0.7 < 5.5 && !(Math.abs(u) < 1 && Math.abs(v) > 2)
    const dot = Math.abs(u) + Math.abs(v) < 1.6
    const stripe = (x % 16) === 0
    let t = 0.42
    if (petal) t = dot ? 0.38 : 0.58
    if (stripe) t = 0.34
    return [R.damask, t + (rand(x, y, 5) - 0.5) * 0.03]
  })
  // 顶冠线
  p.area(0, 10, W, 14, (x, y) => [R.wood, [0.62, 0.48, 0.4, 0.22][y - 10]])
}

function wainscot(p) {
  p.area(0, 86, W, FLOOR - 5, (x, y) => {
    if (y < 89) return [R.wood, [0.68, 0.52, 0.28][y - 86]]
    const px = x % 26
    const py = y - 89
    if (px === 0 || px === 25) return [R.wood, px === 0 ? 0.55 : 0.3]
    if (px > 3 && px < 22 && py > 1 && py < 8) {
      const edge = px === 4 || py === 2 ? 0.34 : px === 21 || py === 7 ? 0.58 : 0.46 // 凹板：上左暗、下右亮
      return [R.wood, edge]
    }
    return [R.wood, 0.5]
  })
  p.darken(0, 89, W, 91, () => 0.7)
}

// ── 肖像 ──────────────────────────────────────────────────

/** 四位签约作家：吸血鬼伯爵 / 高领女作家 / 戴眼镜的狼人 / 半透明的幽灵诗人 */
const PORTRAITS = [
  { bg: R.rug, bgT: 0.3, skin: [R.paper, 0.62], hair: [R.iron, 0.14], coat: R.iron, collar: R.rug, eyes: [R.rug, 0.95, false] },
  { bg: R.green, bgT: 0.32, skin: [R.paper, 0.66], hair: [R.wood, 0.25], coat: R.iron, collar: R.paper, bun: true, cameo: true },
  { bg: R.night, bgT: 0.36, skin: [R.iron, 0.6], hair: [R.iron, 0.5], coat: R.copper, collar: R.paper, wolf: true },
  { bg: R.plum, bgT: 0.3, skin: [R.night, 0.8, false], hair: [R.night, 0.62, false], coat: R.night, collar: R.night, ghost: true },
]

function portrait(p, x, y, P) {
  const w = 40
  const h = 50
  // 画灯：铜杆 + 灯罩
  p.area(x + 12, y - 5, x + 29, y - 3, (xx, yy) => [R.brass, yy === y - 5 ? 0.75 : 0.45])
  p.area(x + 20, y - 3, x + 21, y, () => [R.brass, 0.5])
  p.area(x + 13, y - 3, x + 28, y - 2, () => [R.flame, 0.05, false]) // 灯罩下沿透出的光
  p.darken(x + 2, y + h, x + w + 2, y + h + 3, () => 0.6)
  p.darken(x + w, y + 2, x + w + 3, y + h, () => 0.65)
  // 画框：外暗线 + 金边（左上亮右下暗）+ 内暗线，四角各一颗亮饰
  p.area(x, y, x + w, y + h, (xx, yy) => {
    const d = Math.min(xx - x, yy - y, x + w - 1 - xx, y + h - 1 - yy)
    if (d === 0) return [R.brass, 0.25]
    if (d < 4) {
      const lit = xx - x < 4 || yy - y < 4
      const corner = (xx - x < 5 || x + w - 1 - xx < 5) && (yy - y < 5 || y + h - 1 - yy < 5)
      return [R.brass, corner ? 0.85 : d === 2 ? (lit ? 0.72 : 0.5) : lit ? 0.58 : 0.4]
    }
    if (d === 4) return [R.wood, 0.15]
    return null
  })
  // 画布
  const ix = x + 5
  const iy = y + 5
  const iw = w - 10
  const ih = h - 10
  const cx = iw / 2 - 0.5
  const hy = ih * 0.38
  p.area(ix, iy, ix + iw, iy + ih, (xx, yy) => {
    const i = xx - ix
    const j = yy - iy
    const bg = [P.bg, P.bgT + (1 - j / ih) * 0.08 - Math.abs(i - cx) / iw * 0.08]
    // 幽灵：下半身慢慢散掉，越往下透出的背景越多
    if (P.ghost && j > hy + 8 && rand(i, j, 7) < (j - hy - 8) / (ih - hy - 8)) return bg
    const head = ((i - cx) / 6) ** 2 + ((j - hy) / 7.5) ** 2 <= 1
    const hair = ((i - cx) / 7.2) ** 2 + ((j - hy + 1.5) / 8) ** 2 <= 1 && j < hy - 1
    const bun = P.bun && Math.hypot(i - cx, j - (hy - 9)) < 3.5
    const ear = P.wolf && j < hy - 5 && j > hy - 10 && Math.abs(Math.abs(i - cx) - 5) < (j - (hy - 10)) * 0.5
    const body = ((i - cx) / 14) ** 2 + ((j - ih - 3) / 16) ** 2 <= 1
    const neck = Math.abs(i - cx) < 2.5 && j > hy + 5 && j < hy + 10
    if (ear) return [P.hair[0], P.hair[1] + 0.08]
    if (bun) return [P.hair[0], P.hair[1] + (i < cx ? 0.08 : 0)]
    if (head) {
      // 脸：五官
      if (Math.abs(j - hy) < 0.5 && Math.abs(Math.abs(i - cx) - 2.5) < 0.6) {
        if (P.eyes) return P.eyes
        if (P.wolf) return [R.brass, 0.8] // 眼镜片反光
        return [P.skin[0], P.skin[1] - 0.35, P.skin[2]]
      }
      if (P.wolf && Math.abs(j - hy) < 0.5 && Math.abs(i - cx) < 1) return [R.brass, 0.6] // 镜梁
      if (P.wolf && j > hy + 1 && Math.abs(i - cx) < 3) return [R.paper, j > hy + 4 && Math.abs(i - cx) < 1 ? 0.2 : 0.6] // 吻部 + 鼻头
      if (P.ghost && Math.abs(j - hy) < 1.5 && Math.abs(Math.abs(i - cx) - 2.5) < 1) return [R.night, 0.15, false] // 空眼窝
      if (j > hy + 3.5 && j < hy + 4.5 && Math.abs(i - cx) < 1.5 && !P.wolf) return [P.skin[0], P.skin[1] - 0.2, P.skin[2]]
      return [P.skin[0], P.skin[1] + (i < cx - 1 ? 0.06 : i > cx + 2 ? -0.08 : 0), P.skin[2]]
    }
    if (hair) return [P.hair[0], P.hair[1] + (i < cx ? 0.06 : 0), P.hair[2]]
    if (neck) return [P.skin[0], P.skin[1] - 0.12, P.skin[2]]
    if (body) {
      const v = Math.abs(i - cx) < (j - hy - 8) * 0.55 // V 领
      if (P.cameo && Math.hypot(i - cx, j - (hy + 13)) < 1.6) return [R.brass, 0.85]
      if (v || (Math.abs(i - cx) < 4 && j < hy + 12)) return [P.collar, P.ghost ? 0.7 : 0.62, !P.ghost]
      return [P.coat, P.ghost ? 0.62 : 0.3 + (i < cx ? 0.06 : 0), !P.ghost]
    }
    return bg
  })
  // 底边铭牌
  p.box(x + 14, y + h - 4, 12, 3, R.brass, 0.62, { hi: 0.15, lo: -0.2 })
}

function wallCandelabra(p, cx, y) {
  sconce(p, cx, y)
  sconce(p, cx - 8, y + 4)
  sconce(p, cx + 8, y + 4)
  p.area(cx - 8, y + 13, cx + 9, y + 14, () => [R.brass, 0.6])
}

// ── 地面 ──────────────────────────────────────────────────

function rug(p) {
  const [cx, cy, rx, ry] = [160, 142, 96, 26]
  p.area(cx - rx - 1, cy - ry - 1, cx + rx + 2, cy + ry + 2, (x, y) => {
    const d = Math.hypot((x - cx) / rx, (y - cy) / ry)
    if (d > 1) return null
    const e = (1 - d) * ry // 离边的大致像素距离
    if (e < 1) return [R.rug, 0.15]
    if (e < 2.4) return [R.brass, (x + y) % 2 ? 0.45 : 0.6]
    if (e < 3.4) return [R.rug, 0.22]
    if (e < 7) {
      const a = Math.atan2((y - cy) / ry, (x - cx) / rx)
      return Math.floor(a * 10) % 2 && e > 4.5 && e < 5.5 ? [R.brass, 0.5] : [R.rug, 0.6]
    }
    if (e < 8) return [R.brass, 0.4]
    return [R.rug, d < 0.35 ? 0.58 : 0.48]
  })
}

function standingCandelabra(p, cx) {
  p.shadow(cx, 114, 9, 2, 0.6)
  p.sprite(cx - 4, 110, ['..bBb..', '.bBBBb.', 'bbbbbbb'], { b: [R.brass, 0.45], B: [R.brass, 0.7] })
  p.area(cx, 68, cx + 1, 110, () => [R.brass, 0.62])
  p.area(cx - 6, 66, cx + 7, 68, (x, y) => [R.brass, y === 66 ? 0.75 : 0.45])
  for (const dx of [-6, 0, 6]) {
    const top = dx ? 56 : 52
    p.sprite(cx + dx - 2, top, ['..f..', '.fFf.', '..F..', '..w..', ...Array(66 - top - 6).fill('..W..'), '.bBb.'], {
      f: [R.flame, 0.1, false],
      F: [R.flame, 1, false],
      w: [R.paper, 1],
      W: [R.paper, 0.85],
      b: [R.brass, 0.5],
      B: [R.brass, 0.75],
    })
  }
}

// ── 桌椅 ──────────────────────────────────────────────────

const TABLE = { cx: 160, cy: 124, rx: 40, ry: 9 }

function backChair(p) {
  // 桌子后面那把：只露出椭圆靠背
  p.area(144, 94, 177, 118, (x, y) => {
    const d = Math.hypot((x - 160) / 15, (y - 106) / 11)
    if (d > 1) return y > 112 && Math.abs(x - 160) > 10 && Math.abs(x - 160) < 13 ? [R.wood, 0.4] : null
    if (d > 0.78) return [R.wood, x < 158 ? 0.62 : 0.42]
    return [R.green, 0.5 - (y - 100) * 0.008 + ((x + y) % 4 === 0 ? 0.08 : 0)] // 墨绿丝绒 + 钉扣
  })
  p.px(160, 93, R.wood, 0.6)
}

/** 侧椅：dir = 1 面朝右（左边那把） / -1 面朝左 */
function sideChair(p, x0, dir) {
  const back = dir > 0 ? x0 : x0 + 20
  p.shadow(x0 + 10, 147, 14, 3, 0.55)
  // 靠背
  p.area(back - 2, 98, back + 3, 132, (x, y) => {
    if (y < 103 && Math.abs(x - back) > 1) return null
    if (x === back - 2 || x === back + 2) return [R.wood, x === back - 2 ? 0.6 : 0.36] // 木框
    return [y < 124 ? R.green : R.wood, y < 124 ? 0.52 : 0.45]
  })
  p.area(back - 3, 97, back + 4, 99, () => [R.wood, 0.66])
  // 坐垫
  p.area(x0, 124, x0 + 22, 131, (x, y) => [y < 129 ? R.green : R.wood, y === 124 ? 0.7 : y < 129 ? 0.54 : 0.4])
  // 腿
  for (const lx of [x0 + 1, x0 + 19]) p.area(lx, 131, lx + 2, 146, (x) => [R.wood, x === lx ? 0.5 : 0.3])
  for (const lx of [x0 + 5, x0 + 15]) p.area(lx, 131, lx + 1, 141, () => [R.wood, 0.26])
}

function table(p) {
  const { cx, cy, rx, ry } = TABLE
  p.shadow(cx, 147, 46, 5, 0.6)
  // 垂下来的桌布：前沿跟着椭圆走，下摆是一圈蕾丝
  p.area(cx - rx - 1, cy, cx + rx + 2, cy + ry + 16, (x, y) => {
    const u = (x - cx) / (rx + 1)
    if (Math.abs(u) > 1) return null
    const rim = cy + ry * Math.sqrt(1 - u * u)
    const hem = rim + 13 + Math.round(Math.sin(x / 2.2))
    if (y > hem) return null
    if (y > hem - 2) return [R.paper, (x % 3 === 0 || y === hem) ? 0.45 : 0.72] // 蕾丝
    const fold = Math.sin((x - cx) / 3.4) * 0.07
    return [R.rug, 0.46 + fold - Math.abs(u) * 0.12]
  })
  // 桌面
  p.area(cx - rx, cy - ry, cx + rx + 1, cy + ry + 1, (x, y) => {
    const d = Math.hypot((x - cx) / rx, (y - cy) / ry)
    if (d > 1) return null
    return [R.rug, d > 0.9 ? 0.5 : 0.62 - d * 0.08]
  })
  // 烛台（三支）
  p.sprite(cx - 7, 120, ['..bBBBBBBBBBb..', '.......B.......', '......bBb......'], { b: [R.brass, 0.5], B: [R.brass, 0.75] })
  for (const [dx, top] of [[-7, 106], [0, 101], [7, 106]]) {
    p.sprite(cx + dx - 2, top, ['..f..', '.fFf.', '..F..', '..w..', ...Array(120 - top - 5).fill('..W..'), '.bBb.'], {
      f: [R.flame, 0.1, false],
      F: [R.flame, 1, false],
      w: [R.paper, 1],
      W: [R.paper, 0.88],
      b: [R.brass, 0.5],
      B: [R.brass, 0.78],
    })
  }
  // 茶壶 + 两只杯子
  p.area(131, 115, 145, 124, (x, y) => {
    const d = Math.hypot((x - 138) / 6, (y - 120) / 4.5)
    if (d > 1) return null
    return [R.paper, 0.78 - (x - 132) * 0.025 + (y === 117 ? 0.1 : 0)]
  })
  p.area(137, 113, 140, 115, () => [R.brass, 0.7])
  p.line(144, 118, 148, 115, R.paper, 0.7) // 壶嘴
  p.sprite(128, 117, ['##', '#.', '##'], { '#': [R.paper, 0.6] }) // 把手
  for (const x of [176, 186]) {
    p.area(x - 1, 125, x + 6, 126, () => [R.paper, 0.55])
    p.area(x, 121, x + 5, 125, (xx, y) => [y === 121 ? R.wood : R.paper, y === 121 ? 0.3 : xx === x ? 0.82 : 0.68])
  }
  // 一叠稿子
  for (let k = 0; k < 3; k++) p.box(148 - k, 126 + k, 11, 2, R.paper, 0.72 - k * 0.05, { hi: 0.1, lo: -0.25 })
}

// ── 前景 ──────────────────────────────────────────────────

function coatStand(p) {
  const cx = 34
  p.shadow(cx, 172, 12, 3, 0.6)
  p.area(cx, 92, cx + 2, 170, (x) => [R.wood, x === cx ? 0.58 : 0.36])
  p.sprite(cx - 7, 167, ['.bb.........bb.', '..bbb.....bbb..', '.....bbbbb.....'], { b: [R.wood, 0.42] })
  for (const dx of [-5, 6]) p.line(cx + 1, 96, cx + dx, 92, R.brass, 0.6)
  // 挂着的斗篷：黑面红里
  p.area(cx - 9, 96, cx + 12, 150, (x, y) => {
    const hw = 4 + (y - 96) * 0.16
    const dx = x - cx - 1
    if (Math.abs(dx) > hw) return null
    if (dx > hw - 2.5 && y > 104) return [R.rug, 0.5] // 翻出来的红衬里
    return [R.iron, 0.22 + Math.sin(dx / 2) * 0.05 + (dx < 0 ? 0.04 : 0)]
  })
  // 礼帽
  p.area(cx - 4, 82, cx + 6, 92, (x, y) => [R.iron, y === 82 ? 0.36 : y > 89 ? 0.18 : x < cx ? 0.28 : 0.2])
  p.area(cx - 7, 91, cx + 9, 93, () => [R.iron, 0.25])
  p.area(cx - 4, 88, cx + 6, 89, () => [R.rug, 0.5]) // 帽带
}

function gramophone(p) {
  const cx = 270
  p.shadow(cx, 172, 18, 3, 0.6)
  // 小圆几
  p.area(cx - 16, 140, cx + 17, 146, (x, y) => {
    const d = Math.hypot((x - cx) / 16, (y - 143) / 3)
    return d > 1 ? null : [R.wood, y < 143 ? 0.64 : 0.42]
  })
  p.area(cx - 1, 146, cx + 2, 166, (x) => [R.wood, x === cx - 1 ? 0.55 : 0.32])
  p.sprite(cx - 9, 165, ['.##.......##.', '...#######...'], { '#': [R.wood, 0.4] })
  // 唱机箱：木盒 + 唱片 + 摇柄
  p.box(cx - 11, 130, 22, 11, R.wood, 0.56, { hi: 0.16, lo: -0.2 })
  p.box(cx - 8, 133, 16, 5, R.wood, 0.46, { inset: true })
  p.area(cx - 10, 128, cx + 10, 130, (x, y) => [R.iron, y === 128 ? 0.34 : 0.18]) // 唱片
  p.px(cx, 128, R.rug, 0.6)
  p.area(cx + 11, 134, cx + 14, 135, () => [R.brass, 0.7])
  p.px(cx + 14, 136, R.brass, 0.6)
  // 唱臂
  p.line(cx + 6, 128, cx + 3, 123, R.brass, 0.7)
  // 喇叭：沿轴从唱臂往左上张开，表面有几道竖棱，喇叭口一圈亮边
  const A = [cx + 3, 123]
  const B = [cx - 9, 98]
  const len = Math.hypot(B[0] - A[0], B[1] - A[1])
  const ax = [(B[0] - A[0]) / len, (B[1] - A[1]) / len]
  p.area(cx - 24, 84, cx + 8, 126, (x, y) => {
    const dx = x - A[0]
    const dy = y - A[1]
    const t = (dx * ax[0] + dy * ax[1]) / len // 沿轴 0…1
    const n = dx * -ax[1] + dy * ax[0] // 离轴的距离（左正右负）
    const hw = 0.8 + 12 * t ** 2.6
    if (t < 0 || t > 1.04 || Math.abs(n) > hw) return null
    const u = n / hw // -1…1
    if (t > 0.97) return [R.brass, 0.82 - (u + 1) * 0.15] // 喇叭口沿
    if (t > 0.9) return [R.brass, 0.18] // 口内的暗
    if (Math.abs(u - 0.5) < 0.08 || Math.abs(u + 0.3) < 0.08) return [R.brass, 0.36] // 棱
    return [R.brass, 0.5 + u * 0.22]
  })
}
