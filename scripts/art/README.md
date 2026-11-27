# 代码像素画管线

房间背景不再靠手绘整张 PNG，也不靠图像模型直接出图，而是**用代码画到一块 320×180 的画布上，再导出 PNG**。
思路和 fivood 主站的 `home/js/hills-art.js` / `scene.js` 同源：固定调色板、Bayer 抖动、硬边像素，
区别是室内场景用了更多几何图元（砖墙、木地板、家具），有机形状再叠字符画。

## 跑

```bash
npm run art -- office
npm run art -- office --out public/scenes/office-bg.png
```

输出默认是 `public/scenes/<room>-bg.png`，丢掉即可被 `OfficeRoom` / `DeskRoom` 的
`hasPngBg` 逻辑接管；缺图自动回退到 `src/assets/scenes/*.tsx` 的 SVG 占位。

## 新增一间房

1. 复制 `rooms/office.mjs` 为 `rooms/<room>.mjs`，导出 `export function <room>()`，返回一个 `Painter`。
2. 先定光源：`LIGHTS`（烛火 / 窗 / 门缝）和 `ambient(x, y)`（整体明暗、暗角）。
3. 画物件时只给「材质色阶 + 本身明暗 t」：`p.area(x0, y0, x1, y1, (x, y) => [R.wood, 0.5])`，
   受光面 t 高、背光面 t 低；火焰、窗外夜空这类自发光加第三项 `false`。
   常用：`box`（倒角矩形）、`sprite`（字符画小物件）、`line`、`shadow` / `darken`（接触阴影）。
4. 色阶只用 `palette.mjs` 的 `R`，不要临时 `#rrggbb`，否则 6 个房间的色温会散。
5. 对照 `src/components/scene/rooms/<Room>.tsx` 里的 Hotspot 百分比摆物件。
6. `npm run art -- <room>`，放大 4× / 8× 看，改代码再跑。

## 约定

- 画布固定 320×180（和 `desk-bg.png` 一致），不预放大。
- 明暗靠 `Painter` 统一结算：t × 光照 → 量化回色阶，只在两级之间少量 Bayer 抖动（`dither` 0.2 左右，
  再大放大后满屏棋盘格）。不要自己往像素里混中间色。
- 透视：地板、地毯共用一个灭点（办公室是 y = 30），否则地毯会"浮"在地上。
- 一个房间一个模块，纯函数、无 DOM、无浏览器 API，可以直接在 Node 里跑。

## 目录

```
scripts/art/
├── lib.mjs          # Painter（材质 + 暖光 / 冷光）、Art 画布 + PNG 编码器（无第三方依赖）
├── palette.mjs      # 材质色阶 R（墙用低饱和的 brick / damask / sage，木头地毯用饱和的）+ 旧调色板 P
├── parts.mjs        # 共用部件：砖墙、木顶、透视地板、壁柱、壁烛、蜡烛、画框、木箱、黑猫、左侧走廊门
├── render.mjs       # CLI：node scripts/art/render.mjs <room>
└── rooms/
    ├── office.mjs   # 办公室：4 工位 + 圆窗 + 茶水间
    ├── shelf.mjs    # 藏书阁：一点透视书墙 + 彩色玻璃窗 + 月光 + 阅读桌
    ├── authors.mjs  # 作者接待室：四幅作家肖像 + 圆桌 + 留声机
    ├── study.mjs    # 书房：壁炉 + 照不出人的镜子 + 雨窗 + 翼椅 + 书柜
    ├── archive.mjs  # 档案室：卡片目录墙 + 日志架 + 文学奖卷轴 + 账本桌
    └── desk.mjs     # 你的办公室：大窗 + 夜城 + 月光窗格投在桌面（桌上物件是 DeskRoom 叠的精灵）
```
