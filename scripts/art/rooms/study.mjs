/**
 * 书房背景（320×180）：炉火是主光。大理石壁炉 + 壁炉上方一面照不出人的镜子，
 * 左边下雨的窗和红丝绒窗帘，高背皮扶手椅 + 落地灯，右前方你自己的书柜，猫睡在炉前地毯上。
 *
 * 和 src/components/scene/rooms/StudyRoom.tsx 的热区对齐：
 *   壁炉   x 122…198，y 36…104
 *   扶手椅 x 45…109，y 97…162
 *   书柜   x 237…314，y 83…158
 */
import { Painter, rand } from '../lib.mjs'
import { R } from '../palette.mjs'
import { W, H, FLOOR, ceiling, baseboard, floor, leftDoor, frame, cat, candle } from '../parts.mjs'

const rain = (x, y) => {
  // 窗外天光 + 落到窗下地板上的一片冷光
  if (x >= 22 && x < 72 && y >= 22 && y < 86) return 0.1
  if (y >= FLOOR && y < 150) {
    const c = 40 + (y - FLOOR) * 0.3
    const hw = 20 + (y - FLOOR) * 0.3
    const e = 1 - Math.abs(x - c) / hw
    return e > 0 ? 0.12 * Math.min(1, e * 2) * (1 - (y - FLOOR) / 46) : 0
  }
  return 0
}

const LIGHTS = [
  { x: 160, y: 88, r: 135, ry: 95, i: 1.15, halo: 30 }, // 炉火
  { x: 33, y: 84, r: 62, ry: 70, i: 0.7, halo: 16 }, // 落地灯
  { x: 146, y: 38, r: 24, i: 0.35, halo: 8 },
  { x: 174, y: 38, r: 24, i: 0.35, halo: 8 },
  { fn: rain, cool: true },
]

const ambient = (x, y) => {
  const dx = (x - 160) / 190
  const dy = (y - 110) / 110
  return Math.max(0.18, 0.44 - 0.25 * dx * dx - 0.3 * dy * dy - (y < 30 ? (30 - y) * 0.005 : 0))
}

export function study() {
  const p = new Painter(W, H, { ambient, lights: LIGHTS, dither: 0.2, vignette: 0.55, exposure: 1.32, haloGain: 1.1 })
  wallpaper(p)
  ceiling(p)
  baseboard(p)
  leftDoor(p)
  rainWindow(p, 22, 22, 50, 64)
  frame(p, 84, 30, 12, 15, (i, j) => (j > 7 ? [R.green, 0.3] : [R.copper, 0.5 - j * 0.03]))
  frame(p, 100, 38, 10, 12, (i, j) => (Math.hypot(i - 3, j - 4) < 2.5 ? [R.paper, 0.6] : [R.iron, 0.2]))
  landscape(p)
  floor(p)
  rug(p)
  fireplace(p)
  fireTools(p, 205)
  logBasket(p, 104)
  cat(p, 172, 122)
  floorLamp(p, 33)
  armchair(p)
  bookcase(p)
  return p
}

// ── 墙 ────────────────────────────────────────────────────

/** 竖条纹墙纸：宽条 + 细金线 */
function wallpaper(p) {
  p.area(0, 10, W, FLOOR, (x, y) => {
    const u = x % 12
    if (u === 0) return [R.brass, 0.32]
    const t = u < 6 ? 0.5 : 0.42
    return [R.sage, t + (rand(x >> 1, y >> 1, 5) - 0.5) * 0.04]
  })
  p.area(0, 10, W, 14, (x, y) => [R.wood, [0.62, 0.48, 0.4, 0.22][y - 10]])
}

function rainWindow(p, x0, y0, w, h) {
  const towers = [[8, 2, 9], [20, 3, 14], [33, 2, 8], [41, 2, 11]]
  const base = y0 + h - 14
  p.area(x0 - 3, y0 - 3, x0 + w + 3, y0 + h + 3, (x, y) => {
    const i = x - x0
    const j = y - y0
    if (i < 0 || j < 0 || i >= w || j >= h) return [R.wood, i < 0 || j < 0 ? 0.6 : 0.36] // 窗框
    if (i === Math.floor(w / 2) || j === Math.floor(h / 2)) return [R.wood, 0.5] // 十字棂
    // 雨：往左下斜的短划线（沿 i + j/3 方向成行），加玻璃上零星的水珠
    const lane = i + Math.floor(j / 3)
    const streak = lane % 5 === 0 && rand(lane, Math.floor((j + lane * 7) / 5), 9) < 0.45
    const drop = rand(i, j, 11) < 0.012
    let top = base - Math.floor(rand(i >> 1, 1, 7) * 3)
    for (const [dx, tw, th] of towers) {
      const ax = Math.abs(i - dx)
      if (ax <= tw) top = Math.min(top, base - th + ax * 2)
    }
    if (drop) return [R.moon, 0.15, false]
    if (j > top) return rand(i, j, 13) < 0.05 && j > top + 1 ? [R.brass, 0.7, false] : [R.night, streak ? 0.3 : 0.1, false]
    return [R.night, (streak ? 0.62 : 0.3) + (j / h) * 0.15, false]
  })
  // 窗台
  p.area(x0 - 5, y0 + h + 3, x0 + w + 5, y0 + h + 6, (x, y) => [R.wood, [0.66, 0.48, 0.24][y - y0 - h - 3]])
  // 红丝绒窗帘：两侧垂下，中段用金绳束起
  for (const side of [-1, 1]) {
    const edge = side < 0 ? x0 - 2 : x0 + w + 1
    p.area(edge - 12, 14, edge + 13, 100, (x, y) => {
      const tie = 66
      const pinch = y < tie ? 1 - (y - 14) / (tie - 14) * 0.55 : 0.45 + (y - tie) / 40 * 0.6
      const reach = 11 * pinch
      const dx = (x - edge) * -side // 朝窗内为正
      if (dx < -4 || dx > reach) return null
      if (Math.abs(y - tie) < 1.5 && dx < reach) return [R.brass, 0.7] // 束带
      const fold = Math.sin((dx + 4) * 1.3) * 0.1
      return [R.rug, 0.46 + fold - (dx > reach - 1.5 ? 0.12 : 0)]
    })
  }
  p.area(x0 - 16, 12, x0 + w + 16, 15, (x, y) => [R.brass, y === 12 ? 0.7 : 0.45]) // 帘杆
}

/** 书柜上方的一幅荒原风景画 */
function landscape(p) {
  frame(p, 228, 20, 66, 40, (i, j) => {
    const hill = 22 + Math.sin(i / 7) * 3 + Math.sin(i / 3.1) * 1.2
    const hill2 = 27 + Math.sin(i / 11 + 2) * 3
    if (j > hill2) return [R.green, 0.26 + (j - hill2) * 0.005]
    if (j > hill) return [R.green, 0.36]
    if (Math.hypot(i - 44, j - 9) < 3) return [R.paper, 0.7]
    return [R.copper, 0.32 + j * 0.012] // 黄昏天
  })
}

// ── 壁炉 ──────────────────────────────────────────────────

function fireplace(p) {
  const x0 = 124
  const x1 = 196
  // 炉前地上的光晕由 LIGHTS 负责，这里画结构
  // 大理石炉框（暗灰带细脉）
  p.area(x0, 54, x1, FLOOR, (x, y) => {
    const vein = Math.abs(Math.sin((x * 0.7 + y * 0.35) / 3) + Math.sin(y / 5.3)) < 0.06
    const edge = x === x0 || x === x1 - 1 ? 0.3 : x === x0 + 1 ? 0.62 : 0.5
    return [R.iron, vein ? 0.36 : edge + (rand(x >> 1, y >> 1, 21) - 0.5) * 0.05]
  })
  // 炉膛：拱口
  const fx0 = 140
  const fx1 = 180
  const fcx = 159.5
  p.area(fx0 - 2, 66, fx1 + 2, FLOOR, (x, y) => {
    const inArch = (pad) => y >= 76 || Math.hypot((x - fcx) / (20 + pad), (y - 76) / (10 + pad)) <= 1
    if (x < fx0 - 2 || x > fx1 + 1 || !inArch(2)) return null
    if (x < fx0 || x > fx1 - 1 || !inArch(0)) return [R.iron, 0.66] // 拱口亮边
    // 炉膛内壁：砖，越往里越暗
    const d = Math.min(x - fx0, fx1 - 1 - x)
    return [R.stone, 0.18 + Math.min(d, 6) * 0.02 + ((y % 4 === 0 || (x + (y >> 2) * 3) % 7 === 0) ? -0.06 : 0)]
  })
  // 铁炉架 + 木柴 + 火
  p.area(fx0 + 3, 98, fx1 - 3, 102, (x, y) => [R.iron, y === 98 || x % 4 === 0 ? 0.5 : 0.25])
  for (const [lx, ly, lw] of [[146, 95, 16], [156, 94, 17], [151, 92, 15]]) {
    p.area(lx, ly, lx + lw, ly + 3, (x, y) => [R.wood, x === lx || x === lx + lw - 1 ? 0.7 : y === ly ? 0.5 : 0.3])
    p.area(lx, ly, lx + 1, ly + 3, () => [R.flame, 0.0, false]) // 木头断面的炭火
  }
  p.area(fx0 + 2, 70, fx1 - 2, 96, (x, y) => {
    // 火苗：几簇往上收的尖，越靠底越亮
    const u = x - fcx
    const flick = Math.sin(u * 0.9) * 3 + Math.sin(u * 2.3) * 2
    const top = 76 + Math.abs(u) * 0.55 - flick
    if (y < top) return null
    const heat = (y - top) / (96 - top)
    if (heat < 0.25) return [R.flame, 0.0, false]
    if (heat < 0.6) return [R.flame, 0.5, false]
    return [R.flame, 1, false]
  })
  for (let k = 0; k < 14; k++) {
    // 火星
    p.px(fcx - 14 + rand(k, 1, 31) * 28, 70 + rand(k, 2, 31) * 8, R.flame, 0.2, false)
  }
  // 炉台（木）
  p.area(x0 - 6, 50, x1 + 6, 55, (x, y) => [R.wood, [0.82, 0.66, 0.5, 0.36, 0.2][y - 50]])
  p.area(x0 - 2, 55, x1 + 2, 57, (x, y) => [R.wood, y === 55 ? 0.4 : 0.26])
  // 炉台上：两支蜡烛、座钟、一只小骷髅
  candle(p, 144, 37, 6)
  candle(p, 172, 37, 6)
  p.box(154, 40, 13, 10, R.wood, 0.55)
  p.area(156, 42, 165, 48, (x, y) => {
    const d = Math.hypot(x - 160, y - 45)
    return d < 3.2 ? [R.paper, d < 0.8 ? 0.3 : 0.75] : null
  })
  p.line(160, 45, 160, 43, R.iron, 0.2)
  p.line(160, 45, 162, 46, R.iron, 0.2)
  p.sprite(184, 44, ['.###.', '#####', '#.#.#', '#####', '.#.#.', '.###.'], { '#': [R.paper, 0.62] })
  // 镜子：银灰镜面、两道斜反光、两点蜡烛的倒影——照得出蜡烛，照不出你
  frame(p, 138, 14, 44, 34, (i, j) => {
    const g = i + j * 0.7
    if ((g > 8 && g < 10) || (g > 13 && g < 14)) return [R.iron, 0.78]
    if ((i === 7 || i === 33) && j > 21 && j < 25) return [R.flame, j === 22 ? 0.1 : 0.9, false]
    if ((i === 7 || i === 33) && j >= 25 && j < 28) return [R.paper, 0.6]
    return [R.iron, 0.52 - j * 0.006 - Math.abs(i - 20) * 0.004]
  })
}

function fireTools(p, x) {
  p.sprite(x - 4, 76, [
    '..#.#.#..',
    '..#.#.#..',
    '..#.#.#..',
    '..#.#.#..',
    '..#.#.#..',
    '..#.#.#..',
    '..#.#.#..',
    '..#.#.#..',
    '..#.#.#..',
    '..#.#.#..',
    '.##.#.##.',
    '.##.#.##.',
    '..#.#.#..',
    '..#####..',
    '....#....',
    '....#....',
    '....#....',
    '....#....',
    '....#....',
    '....#....',
    '..#####..',
    '.#######.',
  ], { '#': [R.brass, 0.55] })
  p.sprite(x - 3, 72, ['#.#.#', '#.#.#', '#.#.#', '#####'], { '#': [R.brass, 0.75] })
}

function logBasket(p, x) {
  p.area(x, 92, x + 16, FLOOR, (xx, y) => [R.copper, y === 92 ? 0.6 : (xx + y) % 3 === 0 ? 0.3 : 0.45])
  for (const [lx, ly] of [[x + 2, 88], [x + 7, 86], [x + 4, 90]]) {
    p.box(lx, ly, 9, 3, R.wood, 0.5)
    p.px(lx + 8, ly + 1, R.wood, 0.75)
  }
}

// ── 地面与家具 ────────────────────────────────────────────

function rug(p) {
  // 炉前的长方地毯，透视：近宽远窄
  const top = 110
  const bot = 168
  const hw = (y) => 52 + (y - top) * 0.55
  p.area(90, top, 240, bot + 1, (x, y) => {
    const w = hw(y)
    const dx = Math.min(x - (160 - w), 160 + w - x)
    const dy = Math.min(y - top, bot - y) * 1.3
    if (dx < 0) return null
    const d = Math.min(dx, dy)
    if (d < 1) return [R.copper, 0.15]
    if (d < 4) return [R.copper, (Math.floor(x / 2) + Math.floor(y / 2)) % 2 ? 0.42 : 0.6]
    if (d < 5) return [R.brass, 0.5]
    // 中心纹样：一个大菱形，菱形里再套一个
    const u = Math.abs(x - 160) / w
    const v = Math.abs(y - (top + bot) / 2) / ((bot - top) / 2)
    const m = u + v
    if (Math.abs(m - 0.62) < 0.04 || Math.abs(m - 0.32) < 0.05) return [R.brass, 0.55]
    if (m < 0.32) return [R.night, 0.4]
    if (m < 0.62) return [R.rug, 0.5]
    return [R.copper, 0.44 + ((x + y) % 6 === 0 ? 0.08 : 0)]
  })
}

function floorLamp(p, cx) {
  p.shadow(cx, 158, 10, 2.5, 0.6)
  p.sprite(cx - 5, 154, ['...bBb...', '.bbbbbbb.', 'bbbbbbbbb'], { b: [R.brass, 0.45], B: [R.brass, 0.7] })
  p.area(cx, 88, cx + 1, 154, () => [R.brass, 0.6])
  // 布灯罩：梯形，透光
  p.area(cx - 10, 74, cx + 11, 89, (x, y) => {
    const hw = 6 + (y - 74) * 0.3
    const dx = x - cx
    if (Math.abs(dx) > hw) return null
    if (y === 88) return [R.brass, 0.7] // 流苏边
    return [R.copper, 0.66 + (dx < 0 ? 0.08 : 0) - (y - 74) * 0.005, false]
  })
  // 小边几 + 一杯红酒
  p.area(cx + 6, 120, cx + 22, 123, (x, y) => [R.wood, y === 120 ? 0.66 : 0.4])
  p.area(cx + 13, 123, cx + 15, 150, (x) => [R.wood, x === cx + 13 ? 0.5 : 0.3])
  p.area(cx + 9, 149, cx + 19, 151, () => [R.wood, 0.36])
  p.sprite(cx + 9, 113, ['ggggg', 'gwwwg', '.www.', '..g..', '..g..', '.ggg.', '.....'], { g: [R.iron, 0.6], w: [R.rug, 0.6] })
}

/** 高背翼椅，面朝右边的炉火；皮面按菱形拉扣 */
function armchair(p) {
  p.shadow(78, 160, 34, 4, 0.6)
  const tuft = (x, y) => (Math.abs(((x + y) % 8) - 4) < 0.5 || Math.abs(((x - y + 80) % 8) - 4) < 0.5)
  // 椅背 + 翼
  p.area(46, 94, 72, 148, (x, y) => {
    const top = 98 - Math.round(Math.sin(((x - 46) / 26) * Math.PI) * 4)
    if (y < top) return null
    if (y === top || x === 46) return [R.rug, 0.62]
    if (x === 71) return [R.rug, 0.3]
    return [R.rug, tuft(x, y) ? 0.36 : 0.5 - (x - 46) * 0.004]
  })
  // 坐垫
  p.area(60, 126, 104, 136, (x, y) => [R.rug, y === 126 ? 0.68 : y > 133 ? 0.34 : 0.54])
  // 扶手：前端卷起
  p.area(84, 116, 108, 148, (x, y) => {
    if (y < 120) return Math.hypot(x - 102, y - 121) < 5 ? [R.rug, 0.66] : null
    if (x > 97 && y < 128 && Math.hypot(x - 102, y - 123) < 5.2) return [R.rug, Math.hypot(x - 102, y - 123) < 2.2 ? 0.36 : 0.62] // 卷口
    if (x === 84) return [R.rug, 0.36]
    return [R.rug, y === 120 ? 0.68 : 0.48 - (y - 120) * 0.004]
  })
  // 椅腿 + 铜钉
  for (const lx of [50, 66, 88, 104]) p.area(lx, 148, lx + 3, 160, (x) => [R.wood, x === lx ? 0.5 : 0.3])
  p.area(48, 147, 108, 148, (x) => (x % 3 === 0 ? [R.brass, 0.7] : [R.rug, 0.3]))
  // 扶手上扣着一本书
  p.sprite(86, 113, ['..#####..', '.#++#++#.', '#++++++++#'.slice(0, 9)], { '#': [R.green, 0.5], '+': [R.paper, 0.7] })
}

/** 右前方你自己的书柜：比藏书阁的矮，书更杂，顶上一只地球仪 */
function bookcase(p) {
  const x0 = 240
  const x1 = 316
  const top = 82
  const bot = 158
  p.shadow((x0 + x1) / 2, bot + 2, 42, 4, 0.6)
  p.area(x0 - 2, top - 3, x1 + 2, top, (x, y) => [R.wood, [0.72, 0.56, 0.3][y - top + 3]])
  p.area(x0, top, x1, bot, (x, y) => {
    if (x < x0 + 3 || x >= x1 - 3) return [R.wood, x === x0 ? 0.6 : x === x1 - 1 ? 0.26 : 0.46]
    const fy = (y - top) % 19
    if (y >= bot - 4) return [R.wood, y === bot - 4 ? 0.56 : 0.36]
    if (fy >= 17) return [R.wood, fy === 17 ? 0.62 : 0.34]
    return [R.wood, 0.12]
  })
  const ramps = [R.rug, R.green, R.night, R.plum, R.copper, R.paper, R.wood]
  for (let k = 0; k < 4; k++) {
    const by = top + k * 19 + 17
    for (let x = x0 + 4; x < x1 - 5;) {
      const bw = 3 + Math.floor(rand(x, k, 71) * 3)
      const bh = 11 + Math.floor(rand(x, k, 73) * 5)
      if (rand(x, k, 79) < 0.08) { x += bw + 2; continue } // 空位
      const ramp = ramps[Math.floor(rand(x, k, 75) * ramps.length)]
      const lean = rand(x, k, 77) < 0.08
      p.area(x, by - bh, x + bw, by, (xx, yy) => {
        if (lean && yy < by - bh + (xx - x)) return null
        if (yy === by - bh + 2 || yy === by - 3) return [R.brass, 0.6]
        return [ramp, xx === x ? 0.62 : xx === x + bw - 1 ? 0.36 : 0.5]
      })
      x += bw
    }
  }
  // 地球仪
  p.area(250, 62, 268, 80, (x, y) => {
    const d = Math.hypot(x - 259, y - 70)
    if (d > 8) return null
    if (d > 6.8) return [R.brass, 0.62]
    const land = Math.sin(x * 0.8) + Math.sin(y * 1.1 + x * 0.3) > 0.6
    return [land ? R.green : R.night, (land ? 0.5 : 0.44) - (x - 259) * 0.02]
  })
  p.area(256, 78, 263, 82, (x, y) => [R.brass, y === 81 ? 0.5 : 0.62])
  // 一只插着枯玫瑰的细瓶
  p.area(294, 70, 298, 82, (x, y) => [R.iron, y < 73 ? 0.5 : x === 294 ? 0.62 : 0.4])
  p.line(296, 70, 293, 62, R.green, 0.4)
  p.sprite(290, 59, ['.#.', '###', '.#.'], { '#': [R.rug, 0.4] })
  // 一摞横放的书
  for (let k = 0; k < 3; k++) p.box(274 + k, 77 - k * 2, 14 - k * 2, 2, [R.night, R.rug, R.green][k], 0.52, { hi: 0.12, lo: -0.15 })
}
