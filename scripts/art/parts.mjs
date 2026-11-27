/**
 * 各房间共用的部件：砖墙、木顶、踢脚、透视木地板、壁柱、壁烛、画框、木箱、黑猫、左侧走廊门。
 * 每个房间左边都有一扇通往办公室的门（CorridorDoor side="left"），所以 leftDoor 也放这里。
 */
import { rand } from './lib.mjs'
import { R } from './palette.mjs'

export const W = 320
export const H = 180
export const FLOOR = 104

/**
 * 石墙：一行行大小不一的石块（行高 7…8，块宽 9…22，上下行错缝），
 * 每块左上受光、右下背光，再撒一点麻点和缺角。参考图那种大块毛石墙。
 * ramp 换成别的低饱和色阶就是另一种墙。
 */
export function wall(p, { ramp = R.stone, x0 = 0, x1 = W, y0 = 10, y1 = FLOOR, seed = 0 } = {}) {
  const rows = []
  for (let y = y0, r = 0; y < y1; r++) {
    const h = 7 + (rand(r, 0, 61 + seed) < 0.5 ? 1 : 0)
    const cuts = []
    for (let x = x0 - Math.floor(rand(r, 1, 63 + seed) * 16); x < x1; x += 9 + Math.floor(rand(r, x, 67 + seed) * 14)) cuts.push(x)
    cuts.push(x1 + 30)
    rows.push({ y, h, r, cuts })
    y += h
  }
  for (const { y, h, r, cuts } of rows) {
    for (let k = 0; k < cuts.length - 1; k++) {
      const bx0 = cuts[k]
      const bx1 = cuts[k + 1] - 1 // 留 1px 灰缝
      const base = 0.5 + (rand(r, k, 71 + seed) - 0.5) * 0.16
      p.area(Math.max(x0, bx0 - 1), y, Math.min(x1, bx1 + 1), Math.min(y1, y + h), (x, yy) => {
        const j = yy - y
        const i = x - bx0
        const w = bx1 - bx0
        if (x === bx1 || j === h - 1) return [ramp, 0.14] // 灰缝
        // 缺角：块的四个角随机啃掉一个像素
        if ((i === 0 || i === w - 1) && (j === 0 || j === h - 2) && rand(x, yy, 73 + seed) < 0.5) return [ramp, 0.18]
        let t = base
        if (j === 0) t += 0.13
        else if (j === 1) t += 0.04
        else if (j === h - 2) t -= 0.12
        if (i === 0) t += 0.05
        else if (i === w - 1) t -= 0.08
        const n = rand(x, yy, 75 + seed)
        if (n < 0.06) t -= 0.1 // 麻点
        else t += (n - 0.5) * 0.05
        return [ramp, t]
      })
    }
  }
}

export function ceiling(p) {
  p.area(0, 0, W, 12, (x, y) => {
    const joist = x % 40 < 7
    if (y >= 10 && !joist) return null
    if (joist) return [R.wood, y === 11 ? 0.25 : x % 40 === 0 ? 0.55 : 0.42]
    return [R.wood, y === 9 ? 0.55 : y === 8 ? 0.4 : 0.28]
  })
  p.darken(0, 10, W, 14, (x, y) => 0.5 + 0.12 * (y - 10))
}

export function baseboard(p) {
  p.area(0, FLOOR - 5, W, FLOOR, (x, y) => [R.wood, [0.62, 0.46, 0.44, 0.4, 0.22][y - (FLOOR - 5)]])
}

export function pilaster(p, x, top) {
  const T = [0.3, 0.62, 0.52, 0.48, 0.46, 0.44, 0.42, 0.36, 0.24]
  p.area(x - 1, top, x + 10, top + 4, (xx, y) => [R.wood, y === top ? 0.66 : y === top + 3 ? 0.26 : 0.5])
  p.area(x, top + 4, x + 9, FLOOR - 6, (xx, y) => {
    const c = xx - x
    if ((c === 3 || c === 6) && y > top + 7 && y < FLOOR - 10) return [R.wood, c === 3 ? 0.32 : 0.56] // 凹槽
    return [R.wood, T[c]]
  })
  p.area(x - 1, FLOOR - 6, x + 10, FLOOR, (xx, y) => [R.wood, y === FLOOR - 6 ? 0.64 : xx === x + 9 ? 0.26 : 0.46])
  p.darken(x - 2, top + 4, x, FLOOR, () => 0.8)
  p.darken(x + 10, top + 4, x + 12, FLOOR, () => 0.72)
}

export function sconce(p, cx, y) {
  p.sprite(cx - 3, y, [
    '...f...',
    '..fFf..',
    '..fFf..',
    '...w...',
    '...W...',
    '...W...',
    '..bBb..',
    '.bBBBb.',
    '...i...',
    '..iIi..',
    '...i...',
  ], {
    f: [R.flame, 0.1, false],
    F: [R.flame, 1, false],
    w: [R.paper, 1],
    W: [R.paper, 0.85],
    b: [R.brass, 0.5],
    B: [R.brass, 0.75],
    i: [R.iron, 0.4],
    I: [R.iron, 0.6],
  })
}

export function leftDoor(p) {
  // 门洞里是你的私人办公室：暖光
  p.area(0, 32, 9, FLOOR, (x, y) => [R.copper, 0.55 - (y - 32) / 400 - x * 0.01, false])
  // 半开的门扇
  p.area(3, 33, 8, FLOOR, (x) => [R.wood, x === 7 ? 0.5 : 0.3])
  p.area(9, 29, 13, FLOOR, (x) => [R.wood, [0.3, 0.6, 0.48, 0.32][x - 9]])
  p.area(0, 29, 13, 32, (x, y) => [R.wood, [0.62, 0.46, 0.25][y - 29]])
}

/** 一点透视的木地板：灭点在墙上方，木条朝镜头放射，接缝按深度错开 */
export function floor(p, { vx: VX = 160, vy: VY = 30, ramp = R.wood, t: T = 0.52 } = {}) {
  const plank = (x, y) => {
    const z = 150 / (y - VY) // 深度：近处 1，墙脚约 2
    const col = Math.floor(((x - VX) * z) / 15)
    const row = Math.floor((z + rand(col, 0, 41) * 0.4) / 0.4)
    return [col, row, z]
  }
  p.area(0, FLOOR, W, H, (x, y) => {
    const [col, row, z] = plank(x, y)
    const [colR] = plank(x + 1, y)
    const [, rowD] = plank(x, y + 1)
    if (colR !== col || rowD !== row) return [ramp, 0.15]
    let t = T + (rand(col, row, 43) - 0.5) * 0.12
    if (rand(col * 3 + Math.floor((x - VX) * z / 5), Math.floor(z * 60), 47) < 0.1) t -= 0.07 // 木纹
    return [ramp, t]
  })
  p.darken(0, FLOOR, W, FLOOR + 8, (x, y) => 0.5 + 0.06 * (y - FLOOR))
}

export function frame(p, x, y, w, h, paint) {
  p.darken(x + 1, y + h, x + w + 1, y + h + 2, () => 0.65)
  p.darken(x + w, y + 1, x + w + 2, y + h, () => 0.7)
  p.box(x, y, w, h, R.brass, 0.55, { hi: 0.2, lo: -0.2 })
  p.area(x + 1, y + 1, x + w - 1, y + h - 1, () => [R.wood, 0.15])
  p.area(x + 2, y + 2, x + w - 2, y + h - 2, (xx, yy) => paint(xx - x - 2, yy - y - 2))
}

export function crate(p, x, y, w, h) {
  for (let k = 1; k <= 4; k++) {
    p.area(x + Math.ceil(k / 2), y - k, x + w + Math.ceil(k / 2), y - k + 1, (xx) => [R.wood, (xx - x) % 6 === 0 ? 0.42 : 0.64])
  }
  p.area(x + w, y - 2, x + w + 2, y + h - 1, () => [R.wood, 0.26])
  p.area(x, y, x + w, y + h, (xx, yy) => {
    const c = xx - x
    const r = (yy - y) % 7
    if (c < 3 || c >= w - 3) return [R.wood, c === 0 ? 0.56 : c === w - 1 ? 0.24 : 0.48]
    if (r === 6) return [R.wood, 0.18]
    if (r === 0) return [R.wood, 0.56]
    return [R.wood, 0.42 + (rand(Math.floor(c / 5), yy - r, 61) - 0.5) * 0.08]
  })
}

export function cat(p, cx, cy) {
  p.area(cx - 10, cy - 6, cx + 11, cy + 5, (x, y) => {
    const body = ((x - cx - 2) / 8) ** 2 + ((y - cy) / 4.5) ** 2 <= 1
    const head = Math.hypot(x - (cx - 6), y - (cy - 1)) <= 3.3
    const ear = (y === cy - 5 || y === cy - 4) && (x === cx - 8 || x === cx - 5) && !(y === cy - 5 && x === cx - 5 + 0)
    if (!(body || head || ear)) return null
    const rim = y <= cy - 3 || (body && ((x - cx - 2) / 8) ** 2 + ((y - 1 - cy) / 4.5) ** 2 > 1)
    return [R.iron, rim ? 0.42 : 0.18]
  })
  // 绕到前面的尾巴
  p.area(cx - 5, cy + 4, cx + 9, cy + 5, (x) => [R.iron, x === cx - 5 ? 0.4 : 0.22])
  p.px(cx - 8, cy - 1, R.brass, 0.9, false) // 黑暗里只看得见两只眼睛
  p.px(cx - 5, cy - 1, R.brass, 0.9, false)
}

/** 铜烛台 + 白蜡烛，(x, y) 是火苗顶的左上角，宽 5；stem 是蜡烛长度 */
export function candle(p, x, y, stem = 7) {
  p.sprite(x, y, ['..f..', '.fFf.', '..F..', '..w..', ...Array(stem).fill('..W..'), '.bBb.', 'bBBBb', 'bbbbb'], {
    f: [R.flame, 0.1, false],
    F: [R.flame, 1, false],
    w: [R.paper, 1],
    W: [R.paper, 0.88],
    b: [R.brass, 0.5],
    B: [R.brass, 0.78],
  })
}

/**
 * 夜空像素（自发光）：上深下浅的渐变 + 星星。v 是 0（顶）…1（底）。
 * 窗户里画天空时调用，城市剪影 / 月亮各房间自己叠。
 */
export function sky(x, y, v) {
  if (rand(x, y, 17) < 0.025) return [R.moon, 0.2, false]
  return [R.night, 0.3 + v * 0.3, false]
}

/**
 * 墙上的石拱龛：拱下的墙面往里退（压暗），拱圈一圈楔形石，正中一块拱心石。
 * 参考图里那种让平墙有厚度的做法。apex 拱顶内沿，spring 起拱线。
 */
export function arch(p, x0, x1, apex, spring, ramp = R.stone) {
  const cx = (x0 + x1 - 1) / 2
  const a = (x1 - x0) / 2
  const rise = spring - apex
  const curve = (x, grow) => spring - (rise + grow) * Math.sqrt(Math.max(0, 1 - ((x - cx) / (a + grow)) ** 2))
  // 龛里往里退：整体压暗，紧贴拱圈下沿再压一道 2px 的影
  p.darken(x0, apex, x1, FLOOR, (x, y) => {
    const d = y - curve(x, 0)
    return d <= 0 ? 1 : d < 2.5 ? 0.45 : 0.66
  })
  const STEP = 0.3
  const angle = (x, y) => Math.atan2(spring - y, (x - cx) / (a / rise))
  p.area(x0 - 6, apex - 7, x1 + 6, spring + 1, (x, y) => {
    if (Math.abs(x - cx) > a + 5.5) return null
    const inner = curve(x, 0)
    const outer = curve(x, 5)
    const edge = curve(x, 6)
    if (y > inner || y < edge) return null
    if (Math.abs(x - cx) > a && y > spring - 1) return null
    if (y < outer) return [ramp, 0.12] // 拱圈外的暗线
    if (Math.floor(angle(x, y) / STEP) !== Math.floor(angle(x + 1, y) / STEP)) return [ramp, 0.18] // 楔石缝
    const key = Math.abs(x - cx) < 3.5 // 拱心石
    return [ramp, (y - outer < 1.2 ? 0.8 : y > inner - 1.2 ? 0.5 : 0.68) + (key ? 0.08 : 0)]
  })
}
