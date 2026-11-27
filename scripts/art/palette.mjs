/**
 * 永夜出版社 · 像素调色板
 *
 * 取自 public/scenes/desk-bg.png 的主色，再加少量功能色。
 * 所有房间共用这一份，保证 6 个房间的色温、明度是一套。
 */
import { hex } from './lib.mjs'

export const P = {
  // 墨线 / 最暗
  ink: hex('#0a0806'),
  black: hex('#100c0d'),

  // 砖墙（暗 → 亮）
  wall: hex('#181415'),
  wall1: hex('#1e1516'),
  wall2: hex('#261918'),
  wall3: hex('#2e1d19'),
  wall4: hex('#352423'),
  wall5: hex('#3f2b26'),
  mortar: hex('#120d0e'),

  // 木头（暗 → 亮）
  wood0: hex('#241509'),
  wood1: hex('#2f1d10'),
  wood2: hex('#3b2415'),
  wood3: hex('#4a2f18'),
  wood4: hex('#5c3a1f'),
  wood5: hex('#6d4726'),
  wood6: hex('#825830'),

  // 地毯 / 血
  rug0: hex('#2a0b10'),
  rug1: hex('#4a1218'),
  rug2: hex('#6b2325'),
  rug3: hex('#8a2a2c'),
  rug4: hex('#a33a34'),
  blood: hex('#7a1a1e'),

  // 黄铜 / 烛光
  brass0: hex('#6b431f'),
  brass1: hex('#8a5a2b'),
  brass2: hex('#b8763b'),
  brass3: hex('#d4a85a'),
  brass4: hex('#f5d878'),
  flame1: hex('#ff8c1a'),
  flame2: hex('#ffc23c'),
  flame3: hex('#fff3c4'),

  // 纸
  paper0: hex('#8f8168'),
  paper1: hex('#b9a98a'),
  paper2: hex('#d8c9a8'),
  paper3: hex('#ede0c8'),

  // 夜 / 窗
  night0: hex('#0e1028'),
  night1: hex('#171a48'),
  night2: hex('#191e54'),
  night3: hex('#242b67'),
  night4: hex('#39458e'),
  night5: hex('#5b6ba8'),
  night6: hex('#8fa0c8'),
  moon: hex('#d8e4f0'),
  moonHi: hex('#f4f8ff'),

  // 植物 / 其余功能色
  green0: hex('#26381f'),
  green1: hex('#3a5530'),
  green2: hex('#5c7d42'),
  green3: hex('#78a45a'),
  copper0: hex('#5a2f1c'),
  copper1: hex('#8a4a2a'),
  copper2: hex('#b46a3a'),
  pink: hex('#a45a78'),
  blue: hex('#3b6a9a'),
  steam: hex('#9aa0a8'),
}

/** 部门主色：编辑 / 设计 / 市场 / 版权 */
export const DEPT = [P.rug4, P.pink, P.brass3, P.green3]

/**
 * 材质色阶（暗 → 亮），给 Painter 用。
 * 暗端偏冷偏紫、亮端偏暖偏黄（像素画的色相偏移），取色基准同样是 desk-bg.png。
 */
const ramp = (...cs) => cs.map(hex)
export const R = {
  // 石墙（参考图同款三段色阶）：暗部靛紫、中段低饱和暖灰、受光段饱和橙到奶油色。
  // 平时墙停在中段，所以看着是低饱和的；只有烛光照到才变暖变艳。
  stone: ramp('#0a0912', '#130f1d', '#1d1623', '#2b1f24', '#3b2d2a', '#4b3a33', '#5e4a3e', '#7a5c44', '#9c7049', '#cf9d68'),
  // 墙纸：同样低饱和，偏紫一点，给接待室这种"体面"的房间
  damask: ramp('#0a0912', '#140f1a', '#1c1420', '#251b24', '#2f222b', '#3a2b33', '#4a3740', '#5f474c', '#7d5c58', '#a87a62'),
  // 书房墙纸：低饱和灰绿，炉火照到的地方往暖黄偏
  sage: ramp('#0a0912', '#0f111a', '#161a1b', '#1e231f', '#282c25', '#33372d', '#434639', '#5b5949', '#7d7055', '#a88a5e'),
  // 下面这些是饱和材质（木头、地毯、金属……）。最暗两级统一落到靛紫，所有房间的阴影是同一个颜色
  wood: ramp('#0a0912', '#1a0f17', '#2d1615', '#47231b', '#5f2f1f', '#79442b', '#965a35', '#b87a45', '#d9a35e'),
  rug: ramp('#0a0912', '#1e0b16', '#3a0c16', '#561b1d', '#792527', '#942d29', '#b4443a', '#d06a4c'),
  brass: ramp('#1a0f17', '#3d220f', '#5e3a14', '#89521d', '#b8763b', '#d4a85a', '#f5d878', '#fff3c4'),
  paper: ramp('#0a0912', '#2a2028', '#4e3f40', '#80705e', '#a8987c', '#cdbd9c', '#ede0c8', '#fff6e0'),
  iron: ramp('#0a0912', '#14111b', '#211b24', '#332c32', '#4a4246', '#6a6064', '#90868a', '#b8aeac'),
  night: ramp('#07070f', '#0d0d26', '#151637', '#191e54', '#242b67', '#2c3675', '#39458e', '#4650a5', '#6a76a9'),
  moon: ramp('#8d91b6', '#d8e4f0', '#f4f8ff'),
  flame: ramp('#ff8c1a', '#ffc23c', '#fff3c4'),
  copper: ramp('#0a0912', '#2a1116', '#5a2a14', '#83391c', '#b25230', '#d47a45', '#f0a565', '#ffd9a0'),
  green: ramp('#0a0912', '#111a17', '#1d2d1a', '#2c4224', '#3f5a30', '#5a7a40', '#7d9e55'),
  plum: ramp('#0a0912', '#1f0c18', '#341127', '#4e1c3d', '#6d2a55', '#8f416f', '#b0688d'),
}
