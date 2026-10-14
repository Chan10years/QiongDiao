# 咖啡果插画素材

## 步骤衔接（2026-10-11）

参考鹧鸪茶的物件进出场节奏，咖啡加工共用桌面和农园背景。刷子、木耙、木辊先离开竹盆，下一件工具再从侧面进入；盆里的水色与豆子表面渐变，剥出的种子随竹盆靠近、放大后展开。脱壳后的竹盆回到左侧备料位置，烘焙与研磨采用同一组豆子布局。倒豆动画从实际松手位置开始，料盘移动、倾斜后才落豆。

冷却时料盘留在原位，烘焙机退出后研磨机进入。研磨结束使用同一个接粉杯：先提杯，研磨机退出、滤杯入场，接粉杯倾斜，杯内咖啡粉减少、滤杯粉层增多，然后收杯并摆入水壶与配件。整个接力持续 3.5 秒，结束后才保存、进入冲泡。滤杯与水壶在两幕使用同一组件和坐标；冲泡完成时保留当前场景，液面与蒸汽不重新出现。减少动画模式直接落到各环节的最终摆放。

回归检查覆盖手动采摘、剥皮、清洗、摊晒、脱壳、入炉、出炉、入磨、研磨和冲泡；另外检查工具与机器的实际退出动画、接粉杯变空与滤杯变满、进入冲泡前后滤杯坐标一致，以及窄屏键盘操作和保存失败重试。

## 盛果篓简化与加高

使用内置 imagegen 编辑 `coffee-fruit-basket-v2.webp`，新增 `public/art/agriculture/origins/coffee-fruit-basket-v3.webp`，保留旧版本。篓壁略加高，竹编改为两三层宽条编织，去掉木纹和细碎笔触；果堆也简化为清晰的红绿轮廓与色块。宽度、摆放和采摘操作坐标保持一致，并按新版篮沿和底部校准遮挡及接触阴影。

### 本轮最终提示词（内置 imagegen）

Use case: style-transfer and precise-object-edit. Edit target: the transparent basket sprite in the reference image. Make this coffee fruit basket slightly taller/deeper: increase the visible front bamboo sidewall height by about 25 percent by extending the wall downward; preserve its width, frontal slightly overhead perspective, existing mouth ellipse, and the naturally contained cherry heap. Redraw the entire basket and cherries in a CLEAN FLAT VECTOR-LIKE children's illustrated game style matching a simple 2D cartoon scene. Broad honey-gold bamboo strips, warm brown thin consistent outlines, only two or three flat color areas for light and shade. Simplify the weave to two or three rows of broad alternating horizontal and vertical bands, no tiny strands, wood grain, cross-hatching, brushed texture, micro-details or realistic lighting. Simplify cherries to smooth red/burgundy/occasional green oval berries with one modest flat highlight and one flat shadow area, short stems, natural overlapping mound with cherries visually inside basket. Keep the basket width and cherry sizes/pile density approximately the same, top opening not steeper, flat base slightly rounded. The whole basket should feel a little deeper, not a tall bucket. Genuine transparent background; entire silhouette with modest padding, no cast shadow outside basket, no glow, no floor, no background scenery, no text, no additional objects.

## 容器透视、落点与桌面更新

当前背景已按用户要求恢复为本轮更新之前的版本：前处理使用原咖啡园配原木桌，烘焙与冲泡使用原桌面背景和前景。新容器、接触阴影、种子落盆动画及阶段 UI 保留。`coffee-workbench-v2.webp` 保留作为备选素材，当前页面不再使用。

本轮使用内置 imagegen 生成四份配套插画，保留原素材并将新素材转换为 WebP：

- `public/art/agriculture/origins/coffee-workbench-v2.webp`
- `public/art/agriculture/origins/coffee-fruit-basket-v2.webp`
- `public/art/agriculture/origins/coffee-seed-basin-v2.webp`
- `public/art/agriculture/origins/coffee-peel-basket-v2.webp`

容器统一为正面略俯视的浅圆竹篮，避免矩形篮的侧向透视与圆盆冲突。接触阴影与素材底沿相交，柔和投影朝右；前沿遮挡沿各素材的篮口重新标定。咖啡加工、烘焙、冲泡共用温暖木桌与柔和远山咖啡园背景，去除旧前景大叶片和竹扫帚。顶部加入三个制作阶段与纸色标题区；工作进度仍只显示细条。

种子入盆保存真实松手位置，将其换算为盆内坐标；在连续的落下动作后轻滚落稳，两颗种子略有时间差，接触阴影随落下加深。动画挂在每次入盆记录上，下一颗果子的状态变化不会重播旧种子。键盘、触屏、取消拖拽及减少动态效果均保留。

### 本轮最终提示词（内置 imagegen）

#### backdrop

Use case: illustration-story. Asset type: full-bleed portrait game backdrop, ratio 862:1824. A quiet, refined hand-painted gouache illustration of a shaded coffee farm worktable in Xinglong Hainan. Camera looks down at the tabletop at exactly 25 degrees; broad warm weathered honey-brown wooden table occupies the entire bottom 48 percent, back edge at 52 percent image height, planks almost horizontal, gently receding to a distant vanishing point. No objects on the table: leave clear empty working area for separately animated baskets. Upper 52 percent: soft pale cream-blue sky with plenty of clear space at the very top for an interface, distant layered sage green hills, softly painted coffee bushes and a few slim palms in the middle distance, tranquil plantation rather than beach. Soft late morning light from upper left; restrained muted warm ochre, sage, teal and cream palette; textured painterly brush strokes and fine warm outlines, cohesive storybook style, atmospheric depth, tasteful and composed. Very subtle leaves framing extreme bottom corners only. Avoid oversaturated orange wood, cyan sky, busy hyperdetailed repeating foliage, props, baskets, beans, text, labels, people, birds, watermarks. Generate portrait image.

#### fruit

Use case: illustration-story. Asset type: transparent game sprite, a single shallow round bamboo basket full of small ripe red coffee cherries and a few green cherries. Hand-painted gouache storybook illustration with warm fine outlines, muted honey bamboo and burgundy fruit, soft brush texture, modest highlights not photorealistic gloss. Exact camera: frontal looking down 25 degrees, circular opening ellipse width to height 2.35:1, no sideways rotation or tilt. Basket exterior is shallow, front wall height only one quarter of its width; grounded flat base. Pile gently mounded, cherries consistently sized, about 12 across. Basket fills horizontal canvas with small transparent margin, object completely visible, straight horizontal front rim. Light from upper left, soft shading under front wall. No table, no background, no exterior floating cast shadow or glow, no text. Genuinely transparent background.

#### basin

Use case: illustration-story. Asset type: transparent game sprite, one empty shallow round bamboo processing basin, light muted sage-green waterproof lining inside. Hand-painted gouache storybook illustration with warm fine outlines, muted honey bamboo and pale sage lining, soft brush texture, no shiny photorealism. Exact camera: frontal looking down 25 degrees, circular opening ellipse width to height 2.35:1, no sideways rotation or tilt. Basket exterior is shallow, front wall height only one quarter of its width; flat bottom. The entire visible flat interior floor should be a broad light sage ellipse with a softly shaded narrow inner back wall, unobstructed, ready for game beans placed on it. Basket fills horizontal canvas with small transparent margin, completely visible, straight horizontal front rim. Light from upper left. No beans, no tools, no water, no table, no background, no exterior cast shadow or glow, no text. Genuinely transparent background.

#### peels

Use case: illustration-story. Asset type: transparent game sprite, one empty shallow round woven bamboo tray for discarded coffee fruit skins. Hand-painted gouache storybook illustration with warm fine outlines, muted honey bamboo, soft brush texture. Exact camera: frontal looking down 25 degrees, circular opening ellipse width to height 2.35:1, no sideways rotation or tilt. Basket exterior shallow, front wall height one quarter of width; grounded flat base. Broad unobstructed woven beige bamboo interior floor, gently shaded narrow back inner wall. Basket fills horizontal canvas with small transparent margin, completely visible, straight horizontal front rim. Light from upper left. No fruit skins, no fruit, no objects, no table, no background, no exterior cast shadow or glow, no text. Genuinely transparent background.

## 落篮与篮内铺豆修正

2026-10-10：落篮红果由原来 44×53 缩至 25×28 的最终尺寸，落下时转向侧躺并沉入果堆，使用原有果子素材。清洗、摊晒与脱壳采用同一组 28 颗豆子的错落布局，前后顺序按纵坐标排列，尺寸和朝向略有差异；洗豆仅推动刷子附近的豆子，摊晒从洗后的布局逐渐展开。裁剪沿完整篮口，前沿遮挡由竹盆近侧边缘负责。边界回归检查覆盖洗豆的左右移动、摊晒各进度和旋转后的整颗豆子轮廓，避免背景裁剪线切掉豆子的一角。

早期素材：`public/art/agriculture/origins/coffee-cherry-storybook.webp`。使用内置 imagegen 生成和细化，保留透明通道，转成 WebP 供网页使用。当前单果素材已改用下面记录的 `coffee-cherry-painted.webp`，早期素材保留。

风格目标：哑光、少量柔和色块、细棕色轮廓、短果梗，减少反光和写实感。

## 初次生成提示词

Use case: illustration-story. Asset type: transparent coffee cherry sprite for an illustrated Hainan coffee picking web game. Input images: Image 1 is style reference ONLY (coffee branch); Image 2 is style reference ONLY (bamboo basket). Primary request: create ONE ripe red coffee cherry, small oval berry with a delicate short green-brown stem at its top, completely isolated on genuinely transparent background. Match the simple children's book 2D painted/cel-shaded illustration style of the references: muted warm coral red, dark warm brown thin outline, two or three broad matte color areas, a tiny soft subdued highlight, rounded appealing silhouette. Front three-quarter view, upright, entire cherry and stem visible, centered and filling 85 percent of canvas height. Natural small coffee berry, not an apple, not a glossy jewel. No leaves, branch, basket, text, watermark, ground shadow, background, photorealistic texture, complex facets, strong shiny specular reflections or 3D rendering. Output a clean raster cutout with preserved alpha, soft but crisp hand-drawn contours.

参考图：项目中的 `coffee-branch.webp` 与 `empty-basket.webp`，仅用于风格参照。

## 最终细化提示词

Edit this coffee cherry sprite to make it a simple matte storybook cartoon berry. Keep one oval red coffee fruit centered and isolated, but make the stem VERY SHORT, only 5 percent of fruit height, thin and modest. Simplify red body to only THREE flat softly painted color shapes: warm coral mid-red, muted burgundy shadow at lower right, a small subdued lighter red patch upper left. Remove glossy white highlight, layered reflective bands, sharp faceting and ALL outer glow / halo. Thin dark brown outline. Minimal flat 2D children's illustration, deliberately not glossy, not realistic and not 3D. True transparent background including right up to the outer contour, no diffuse colored pixels surrounding it. Entire silhouette visible with small transparent padding. No leaves, scenery, cast shadow, words or additional objects.

## 采摘布局

树位于画板左侧，完整树层统一绘制；竹篓位于右侧，底部远离前景叶片。果子通过短果梗连接枝条，拖动目标与可见篓口使用共享坐标。篓内已有一堆果子，新增果子落入果堆，并由竹篓前沿遮挡。鼠标、触屏和键盘仍使用原有采摘手势。

## 2026-10-10 咖啡园与容器更新

使用内置 imagegen 生成。选用素材均已转成 WebP，保存在 `public/art/agriculture/origins/`：`coffee-orchard.webp`、`coffee-fruit-basket.webp`、`coffee-seed-basin.webp`、`coffee-peel-basket.webp`、`coffee-cherry-painted.webp`。矩形篮与单果在 SVG 中按外轮廓裁剪，去掉素材外围光晕；单果使用与果堆相近的手绘质感。

### 单果画风统一提示词

Use case: style-transfer. Edit target is the single red coffee cherry in image 1; image 2 is style/shape reference for ripe cherries in an illustrated basket. Generate just ONE isolated whole ripe red coffee cherry with a small short green-brown stem, matching the matte warm painterly children's game basket illustration. Keep the simple slightly oval fruit silhouette from image 1, but soften overly geometric cel highlights with subtle brushed shading, red and burgundy volume, muted organic brown thin outline. This is a small stylized coffee cherry, not a tomato, apple, photorealistic fruit or shiny plastic ball. Preserve a complete rounded bottom. Centered fully visible on genuine transparent background with generous padding. No basket, no leaves, no scenery, no text, no ground shadow. One fruit only.

参考：早期单果和本轮盛果篮。

采摘与加工共用同一盛果篮：树向左退、桌面从下方进入、篮子移到桌后侧。桌面三个容器彼此分开，中心没有操作盘；仅一颗红果高亮，选中后按实际空间位置移至剥皮区，无缩放模糊镜头。果皮沿弧线进入左前篮，种子放入右侧竹盆。移动过程保持前沿遮挡；容器就位前不接受选果。

### 咖啡园提示词

Use case: illustration-story / style-transfer. Edit the reference background into a Hainan Xinglong coffee-growing plantation environment for an illustrated interactive learning game. Reference image is STYLE and UI composition reference; preserve the bright hand-painted clean cartoon style, pale turquoise sky in the upper 45%, corner palm fronds, small yellow sun high right, layered distant green hills. Replace ALL sea, water, beach and coastline with gently rolling inland farmland, rows of low coffee shrubs bearing small red cherries and dark green oval leaves, warm earthy paths, dappled green shade. Lower 35% is an open warm ochre farm path clearing, no large hero tree or basket (those are separate interactive layers). Coffee rows recede into depth in the middle 35%, visually recognisable as a tropical coffee orchard. Slightly simplified matte gouache/cel shading, crisp but organic edges and muted brown outlines, consistent with a Chinese children's illustrated game. Portrait aspect ratio matching reference. No people, no typography, no UI, no floating objects, no photographic textures. Full-bleed opaque background.

参考：`public/art/agriculture/tea/backdrop-reference.png`，仅用于画风和构图。

### fruitBasket 提示词

Use case: illustration-story. Create one game sprite: a deep oval hand-woven bamboo harvest basket already containing a natural dense heap of ripe red coffee CHERRIES, with occasional dark red and green cherries. Perspective: viewed from about 30 degrees above, front visible, open elliptical top. Rounded large coffee cherries naturally overlap, differing rotations, proper contact shadows, cherries mostly below the rim, a small mound slightly above the back opening. Basket uses warm golden bamboo broad woven strips with a dark thin organic brown outline. Illustration style: clean matte gouache/cel shaded children's tropical farming game, simplified shapes, soft warm shading, NOT photographic or shiny plastic. No handles arching across the opening. One isolated basket only, centered and fully visible, generous transparent margin, genuine transparent background, no text, no table, no ground, no background scenery. Broad width to height ratio around 1.8:1. Front wall high enough to visibly contain fruit. Fully integrated illustrated object, not loose cutout cherries pasted on.

### seedBasin 提示词

Use case: illustration-story. Create one transparent game sprite of an EMPTY round wide deep bamboo washing basin lined with a smooth muted pale green interior, viewed from 30 degrees above. An open elliptical mouth and visible near/front wall, no handles. Golden bamboo woven exterior, broad rim with small bindings, coherent clean matte gouache/cel shaded cartoon children's tropical farming game style, thin organic brown outlines, warm sunlit shaded depth, no realism, no plastic shine. The interior is empty and unobstructed so animated coffee beans can be drawn inside later; visible inner floor, darker rear inner wall. One isolated bowl centered fully visible on a genuine transparent background with generous margins. Width:height approximately 1.8:1. No beans, no water, no plants, no hands, no text, no scenery, no table, no extra objects.

### peelBasket 提示词

Use case: illustration-story. Create one transparent game sprite of an EMPTY small rounded RECTANGULAR bamboo offcut collection basket. Viewed from 30 degrees above, open interior and front wall. Woven warm golden bamboo strips with bound corners, softly rounded rectangle lip, width about 1.8 times height, low but visibly deep walls with a warm tan inside floor. Clean matte gouache/cel shaded children's tropical farming game style, thin organic dark brown lines and gentle warm shadow, slightly handmade weave, not photo, not glossy plastic. Shape must clearly differ from a round basin. One isolated basket fully visible centered on genuinely transparent background with generous margin. No fruit, no leaves, no contents, no table, no ground scenery, no handles, no text, no other objects.

### 矩形篮清理提示词

Use case: background-extraction. Edit target: the rectangular bamboo basket in this image. Keep the entire basket exactly as drawn, same open empty inside, same perspective, same warm cartoon weave and outlines. Remove ALL surrounding brown/amber glow, vignette, ground shadows, backdrop and haze. Pixels outside the actual basket must be genuinely transparent including corners and beneath basket. A clean isolated game sprite with alpha transparency. Do not alter basket, do not add any text, contents or background.
