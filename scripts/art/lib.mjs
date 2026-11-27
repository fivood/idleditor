/**
 * 代码像素画工具：一个按像素操作的画布 + 最小 PNG 编码器。
 *
 * 和 fivood 主站的做法同源：
 * - 颜色全部走固定调色板，不产生抗锯齿中间色；
 * - 渐变 / 光照用 Bayer 4×4 有序抖动，保证放大后是硬边马赛克；
 * - 输出原始分辨率 PNG（320×180），交给 image-rendering: pixelated 放大。
 *
 * 用法：
 *   import { Art, P } from './lib.mjs'
 *   const a = new Art(320, 180)
 *   a.fill(0, 0, 320, 180, P.wallDark)
 *   a.save('public/scenes/office-bg.png')
 */
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'

/** '#rrggbb' → [r, g, b] */
export const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))

/** [r, g, b] → '#rrggbb' */
export const css = (rgb) =>
  '#' + rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')

/** 两色线性插值，t = 0 取 a，t = 1 取 b */
export const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)

/** 乘一个亮度系数 */
export const shade = (c, k) => c.map((v) => v * k)

/** 加亮（往白 / 暖色推） */
export const lighten = (c, k, toward = [255, 245, 220]) => mix(c, toward, k)

const BAYER = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
]
/** Bayer 4×4 阈值，0…15 */
export const bayer = (x, y) => BAYER[y & 3][x & 3]

/** 确定性哈希，0…1。同一个坐标每次跑都一样，方便复现。 */
export function rand(x, y, seed = 0) {
  let n = (x | 0) * 374761393 + (y | 0) * 668265263 + (seed | 0) * 1442695040888963407
  n = (n ^ (n >>> 13)) * 1274126177
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

export class Art {
  constructor(w, h) {
    this.w = w
    this.h = h
    this.data = new Uint8ClampedArray(w * h * 4)
  }

  /** 写一个像素（不透明） */
  set(x, y, c) {
    x |= 0
    y |= 0
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return
    const i = (y * this.w + x) * 4
    this.data[i] = c[0]
    this.data[i + 1] = c[1]
    this.data[i + 2] = c[2]
    this.data[i + 3] = 255
  }

  /** 半透明叠色，alpha = 0…1 */
  blend(x, y, c, alpha = 1) {
    x |= 0
    y |= 0
    if (x < 0 || y < 0 || x >= this.w || y >= this.h || alpha <= 0) return
    const i = (y * this.w + x) * 4
    const a = alpha + this.data[i + 3] / 255 * (1 - alpha)
    if (a <= 0) return
    for (let k = 0; k < 3; k++) {
      this.data[i + k] = (c[k] * alpha + this.data[i + k] * (1 - alpha)) / a
    }
    this.data[i + 3] = a * 255
  }

  /** 读像素 [r,g,b,a]（调试用） */
  get(x, y) {
    const i = (y * this.w + x) * 4
    return [this.data[i], this.data[i + 1], this.data[i + 2], this.data[i + 3]]
  }

  fill(x, y, w, h, c) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c)
  }

  hline(x, y, w, c) {
    for (let i = 0; i < w; i++) this.set(x + i, y, c)
  }

  vline(x, y, h, c) {
    for (let j = 0; j < h; j++) this.set(x, y + j, c)
  }

  outline(x, y, w, h, c) {
    this.hline(x, y, w, c)
    this.hline(x, y + h - 1, w, c)
    this.vline(x, y, h, c)
    this.vline(x + w - 1, y, h, c)
  }

  /** 竖直渐变，两色之间用 Bayer 抖动过渡（像素画里最稳的渐变方式） */
  vgrad(x, y, w, h, top, bottom) {
    for (let j = 0; j < h; j++) {
      const t = h <= 1 ? 0 : j / (h - 1)
      for (let i = 0; i < w; i++) {
        const d = bayer(x + i, y + j) / 16
        this.set(x + i, y + j, t > d ? bottom : top)
      }
    }
  }

  /** 在矩形内撒噪点（每像素从 colors 里挑一个，按 hash） */
  noise(x, y, w, h, colors, seed = 0) {
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const r = rand(x + i, y + j, seed)
        this.set(x + i, y + j, colors[Math.floor(r * colors.length) % colors.length])
      }
    }
  }

  /** 砖墙：错缝 + 每块砖独立明暗 + 灰缝 */
  bricks(x, y, w, h, { brick = 30, row = 12, mortar, colors, seed = 7 }) {
    this.fill(x, y, w, h, mortar)
    for (let j = 0, r = 0; j < h; j += row, r++) {
      const oy = y + j
      const bh = Math.min(row - 1, y + h - oy)
      const off = r % 2 ? Math.floor(brick / 2) : 0
      for (let bx = x - off; bx < x + w; bx += brick) {
        const bw = Math.min(brick - 1, x + w - bx)
        const sx = Math.max(x, bx)
        const ex = Math.min(x + w, bx + bw)
        if (ex - sx <= 0) continue
        const c = colors[Math.floor(rand(bx, oy, seed) * colors.length) % colors.length]
        for (let jj = 0; jj < bh; jj++) {
          for (let xx = sx; xx < ex; xx++) this.set(xx, oy + jj, c)
        }
      }
    }
  }

  /** 径向光晕：在 (cx, cy) 附近把颜色加亮，r 内衰减 */
  glow(cx, cy, rx, ry, color, strength = 0.35, steps = 4) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const d = Math.hypot((x - cx) / rx, (y - cy) / ry)
        if (d >= 1) continue
        const a = strength * (1 - d) ** 2
        const i = (y * this.w + x) * 4
        if (i < 0 || i >= this.data.length) continue
        for (let k = 0; k < 3; k++) {
          this.data[i + k] = this.data[i + k] + (255 - this.data[i + k]) * a * (color[k] / 255)
        }
      }
    }
    void steps
  }

  /** 暗角：按到中心的椭圆距离乘暗 */
  vignette(strength = 0.45, cx = this.w / 2, cy = this.h / 2) {
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const d = Math.hypot((x - cx) / (this.w * 0.62), (y - cy) / (this.h * 0.62))
        if (d <= 0.55) continue
        const k = 1 - strength * Math.min(1, (d - 0.55) / 0.75) ** 1.6
        const i = (y * this.w + x) * 4
        for (let c = 0; c < 3; c++) this.data[i + c] *= k
      }
    }
  }

  /** 横向扫描线 / 轻微压暗，统一氛围 */
  wash(color, alpha) {
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) this.blend(x, y, color, alpha)
  }

  /** 写 PNG */
  save(file) {
    const { w, h, data } = this
    const raw = Buffer.alloc((w * 4 + 1) * h)
    for (let y = 0; y < h; y++) {
      raw[y * (w * 4 + 1)] = 0
      Buffer.from(data.buffer, y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1)
    }
    const idat = zlib.deflateSync(raw, { level: 9 })
    const chunk = (type, body) => {
      const len = Buffer.alloc(4)
      len.writeUInt32BE(body.length, 0)
      const t = Buffer.from(type, 'ascii')
      const crc = Buffer.alloc(4)
      crc.writeUInt32BE(crc32(Buffer.concat([t, body])) >>> 0, 0)
      return Buffer.concat([len, t, body, crc])
    }
    const ihdr = Buffer.alloc(13)
    ihdr.writeUInt32BE(w, 0)
    ihdr.writeUInt32BE(h, 4)
    ihdr[8] = 8 // bit depth
    ihdr[9] = 6 // RGBA
    const png = Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      chunk('IHDR', ihdr),
      chunk('IDAT', idat),
      chunk('IEND', Buffer.alloc(0)),
    ])
    const abs = path.resolve(file)
    fs.mkdirSync(path.dirname(abs), { recursive: true })
    fs.writeFileSync(abs, png)
    console.log(`  ✓ ${path.relative(process.cwd(), abs)}  ${w}×${h}  ${(png.length / 1024).toFixed(1)} KB`)
  }
}

const CRC_TABLE = (() => {
  const t = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    t[n] = c >>> 0
  }
  return t
})()

function crc32(buf) {
  let c = 0xffffffff
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

/**
 * 带光照的像素画布。
 *
 * 画的时候每个像素只记「材质色阶 + 本身明暗 t(0…1)」，
 * render() 时统一乘光照（环境光 + 点光源），再量化回色阶，
 * Bayer 抖动只出现在相邻两级之间的过渡带。
 * 整张图只有一套光源，物件不会各亮各的；颜色也只来自色阶，不产生杂色。
 *
 *   const p = new Painter(320, 180, { ambient: (x, y) => 0.6, lights: [{ x, y, r, ry, i }] })
 *   p.area(0, 0, 320, 180, (x, y) => [R.stone, 0.5])   // 返回 null 跳过；第三项 false = 自发光不吃光照
 *   p.save('public/scenes/office-bg.png')
 */
const MOON_TINT = [120, 140, 205]

export class Painter {
  /** vignette：画面四角压暗的比例（0 = 不压），连灯光一起压，像参考图那样四周沉下去 */
  /** exposure：整体曝光，乘在光照上（参考图的亮度大约是 1.3） */
  constructor(w, h, { ambient = () => 0.6, lights = [], dither = 0.6, vignette = 0, exposure = 1, haloGain = 0.75 } = {}) {
    Object.assign(this, { w, h, ambient, lights, dither, vignette, exposure, haloGain })
    this.ramp = new Array(w * h).fill(null)
    this.tone = new Float32Array(w * h)
    this.lit = new Uint8Array(w * h)
  }

  px(x, y, ramp, t, lit = true) {
    x = Math.round(x)
    y = Math.round(y)
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return
    const i = y * this.w + x
    this.ramp[i] = ramp
    this.tone[i] = t
    this.lit[i] = lit ? 1 : 0
  }

  /** [x0, x1) × [y0, y1) 内逐像素调用 fn(x, y) → [ramp, t, lit?] | null */
  area(x0, y0, x1, y1, fn) {
    for (let y = Math.round(y0); y < y1; y++) {
      for (let x = Math.round(x0); x < x1; x++) {
        const r = fn(x, y)
        if (r) this.px(x, y, r[0], r[1], r[2] ?? true)
      }
    }
  }

  /** 字符画：rows 是字符串数组，key 把字符映射到 [ramp, t, lit?]，没映射的字符透明 */
  sprite(x, y, rows, key) {
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const k = key[row[i]]
        if (k) this.px(x + i, y + j, k[0], k[1], k[2] ?? true)
      }
    })
  }

  /** 带倒角的矩形：上 / 左边 +hi，下 / 右边 +lo；inset 反过来（凹进去的面板） */
  box(x, y, w, h, ramp, t, { hi = 0.12, lo = -0.15, inset = false } = {}) {
    this.area(x, y, x + w, y + h, (xx, yy) => {
      let e = yy === y || xx === x ? hi : yy === y + h - 1 || xx === x + w - 1 ? lo : 0
      if (inset) e = -e
      return [ramp, t + e]
    })
  }

  line(x0, y0, x1, y1, ramp, t, lit = true) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1)
    for (let k = 0; k <= n; k++) this.px(x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n, ramp, t, lit)
  }

  /** 已画像素的明暗乘 fn(x, y)，用来压接触阴影 / 投影 */
  darken(x0, y0, x1, y1, fn) {
    for (let y = Math.max(0, y0); y < Math.min(this.h, y1); y++) {
      for (let x = Math.max(0, x0); x < Math.min(this.w, x1); x++) this.tone[y * this.w + x] *= fn(x, y)
    }
  }

  /** 椭圆软投影，中心乘 1 - k，边缘回到 1 */
  shadow(cx, cy, rx, ry, k = 0.5) {
    this.darken(Math.floor(cx - rx), Math.floor(cy - ry), Math.ceil(cx + rx) + 1, Math.ceil(cy + ry) + 1, (x, y) => {
      const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2
      return d >= 1 ? 1 : 1 - k * (1 - d)
    })
  }

  /**
   * 返回 [暖光, 冷光]。点光源 { x, y, r, ry?, i, halo? }；任意形状的光 { fn(x, y) → 强度 }（比如窗户投下的光柱）。
   * halo 是火苗周围一圈很亮的小光晕半径（烛火打在身后墙上的那团光），强度 0.75。
   * 带 cool: true 的光（月光）照亮的同时把颜色往冷蓝推。
   */
  light(x, y) {
    let L = this.ambient(x, y)
    let C = 0
    for (const l of this.lights) {
      let v = 0
      if (l.fn) v = l.fn(x, y)
      else {
        const d = Math.hypot((x - l.x) / l.r, (y - l.y) / (l.ry ?? l.r))
        if (d < 1) v = l.i * (1 - d) ** 1.5
        if (l.halo) {
          const dh = Math.hypot(x - l.x, y - l.y) / l.halo
          if (dh < 1) v += this.haloGain * (1 - dh) ** 2
        }
      }
      if (l.cool) C += v
      else L += v
    }
    return [L, C]
  }

  render() {
    const art = new Art(this.w, this.h)
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const i = y * this.w + x
        const ramp = this.ramp[i]
        if (!ramp) {
          art.set(x, y, [0, 0, 0])
          continue
        }
        const [L, C] = this.lit[i] ? this.light(x, y) : [1, 0]
        let v = this.tone[i] * (L + C) * (this.lit[i] ? this.exposure : 1)
        if (this.vignette && this.lit[i]) {
          const d = Math.hypot((x - this.w / 2) / (this.w / 2), (y - this.h / 2) / (this.h / 2))
          v *= 1 - this.vignette * Math.max(0, d - 0.6) ** 1.4
        }
        const f = Math.max(0, Math.min(1, v)) * (ramp.length - 1)
        const b = Math.floor(f)
        const th = 0.5 + (bayer(x, y) / 15 - 0.5) * this.dither
        let c = ramp[Math.min(ramp.length - 1, f - b > th ? b + 1 : b)]
        if (C > 0.02) {
          // 冷光染色：按 0.12 一档量化（Bayer 决定落哪档），色数可控
          const k = Math.min(0.48, C * 0.9) / 0.12
          const kq = (Math.floor(k) + (k % 1 > bayer(x, y) / 16 ? 1 : 0)) * 0.12
          if (kq > 0) c = mix(c, MOON_TINT, kq).map(Math.round)
        }
        art.set(x, y, c)
      }
    }
    return art
  }

  save(file) {
    this.render().save(file)
  }
}
