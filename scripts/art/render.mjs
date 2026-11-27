#!/usr/bin/env node
/**
 * 房间背景渲染器。
 *
 *   node scripts/art/render.mjs office
 *   node scripts/art/render.mjs office --out public/scenes/office-bg.png
 *
 * 一个房间一个模块：scripts/art/rooms/<name>.mjs，导出同名函数返回 Art。
 * 默认输出到 public/scenes/<name>-bg.png。
 */
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const args = process.argv.slice(2)
const name = args.find((a) => !a.startsWith('-'))
const outIdx = args.indexOf('--out')
const out = outIdx >= 0 ? args[outIdx + 1] : null

if (!name) {
  console.error('用法: node scripts/art/render.mjs <room> [--out path.png]')
  process.exit(1)
}

const mod = await import(pathToFileURL(path.resolve('scripts/art/rooms', `${name}.mjs`)).href)
const draw = mod[name] ?? mod.default
if (typeof draw !== 'function') {
  console.error(`scripts/art/rooms/${name}.mjs 没有导出 ${name}()`)
  process.exit(1)
}

console.log(`room: ${name}`)
const art = draw()
art.save(out ?? `public/scenes/${name}-bg.png`)
