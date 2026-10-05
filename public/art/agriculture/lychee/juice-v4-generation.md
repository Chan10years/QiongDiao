# 荔枝取汁素材 v4

2026-10-03，内置 imagegen 生成。参考用户提供的茶壶截图，改为深色轮廓、柔和明暗与奶油色高光的卡通插画。保留已确认的侧视机器与朝下出汁嘴。透明 PNG，不是矢量源文件。

## 素材与生成提示

共同风格提示：polished cartoon game prop, strong smooth dark teal/brown contour outlines, soft rounded modeled volumes, layered gentle tonal shading, broad warm ivory painted highlights, illustrated material finish matching the mint ceramic kettle reference; not flat vector blocks, not photorealistic.

- `juice-machine-v4.png`：restyle the approved isolated jade-green juicer, preserve strict side profile facing left, L-shaped downward outlet with no opening facing viewer, empty hopper, pedestal, right crank, warm wooden grip; one isolated object, transparent background, no juice, cup or scenery.
- `juice-bowl-v4.png`：one empty shallow ivory ceramic bowl, elliptical open rim, low rounded body, small foot, cream glaze, dark warm brown contour, soft peach shadows, curved ivory highlights; transparent background, no fruit or other props.
- `juice-flesh-v4.png`：one peeled pitted lychee flesh, irregular rounded ivory-white form, small natural seed cavity, delicate tan contour, soft peach shadows, moist creamy highlights; transparent background, no peel, seed, bowl or scenery.

## 页面接入

`lychee-juice-art.tsx` 集中维护透明留白对应的 SVG viewBox、料斗投放锚点和出汁嘴坐标。空碗先绘制，果肉独立叠加，再绘制碗的近侧壁遮挡果肉底部。生成的碗带外晕，页面以轮廓 clipPath 裁去外晕；PNG 原件保留。

仅取汁场景使用此组三份素材；保留现有榨汁、过滤、收集原汁流程。共用玻璃杯与背景继续复用。
