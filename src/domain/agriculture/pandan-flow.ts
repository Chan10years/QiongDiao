export const pandanParts = ["pandan", "coconut", "blend"] as const;
export type PandanPart = (typeof pandanParts)[number];
export interface PandanProgress {
  version: 1;
  pandan: number;
  coconut: number;
  blend: number;
}
export const emptyPandanProgress = (): PandanProgress => ({
  version: 1,
  pandan: 0,
  coconut: 0,
  blend: 0,
});
export const pandanFlow = {
  pandan: [
    {
      id: "pick",
      title: "采下新鲜香叶",
      hint: "摘下轻晃的斑斓叶，放进竹篮。",
      action: "摘叶入篮",
      mode: "drag",
    },
    {
      id: "wash",
      title: "冲洗叶间泥沙",
      hint: "在竹盆里来回轻洗，让水带走叶间的泥沙。",
      action: "反复清洗斑斓叶",
      mode: "scrub",
    },
    {
      id: "cut",
      title: "剪成小小叶段",
      hint: "点击剪刀合拢刀刃，也可以握住手柄上下轻合，将香叶剪成约两厘米的小段。",
      action: "剪短斑斓叶",
      mode: "tap",
    },
    {
      id: "load",
      title: "香叶放入搅拌杯",
      hint: "把剪好的香叶倒进搅拌杯。",
      action: "倒入斑斓叶段",
      mode: "drag",
    },
    {
      id: "water",
      title: "加入清凉冰水",
      hint: "将冰水壶提到搅拌杯右上方，让壶嘴对着杯口，慢慢注水。",
      action: "倒入冰水",
      mode: "hold",
    },
    {
      id: "blend",
      title: "打出鲜绿原汁",
      hint: "按住搅拌机开关，叶段随着水旋转，化成鲜绿的原汁。",
      action: "启动搅拌机",
      mode: "hold",
    },
    {
      id: "filter",
      title: "滤去粗纤维",
      hint: "轻轻挤压布袋，留下叶渣，让斑斓原汁流入壶中。",
      action: "挤压斑斓过滤袋",
      mode: "scrub",
    },
  ],
  coconut: [
    {
      id: "pierce",
      title: "打开成熟老椰子",
      hint: "轻敲椰眼，打开一个小口，先取出椰子水。",
      action: "打开椰子出水口",
      mode: "tap",
    },
    {
      id: "drain",
      title: "先倒出椰子水",
      hint: "提起椰子倒出椰子水，放在小杯里备用。",
      action: "倒出椰子水",
      mode: "drag",
    },
    {
      id: "crack",
      title: "敲开坚硬椰壳",
      hint: "沿着椰壳敲几下，让两半外壳慢慢分开。",
      action: "敲裂椰子外壳",
      mode: "tap",
    },
    {
      id: "flesh",
      title: "取出白色椰肉",
      hint: "用小勺沿壳内侧剥离，取下白色椰肉。",
      action: "剥离椰肉",
      mode: "scrub",
    },
    {
      id: "trim",
      title: "削去棕色硬皮",
      hint: "削掉椰肉背面的棕色硬皮，留下干净的白色椰肉。",
      action: "削去椰肉棕皮",
      mode: "scrub",
    },
    {
      id: "cut",
      title: "椰肉切成小块",
      hint: "沿砧板切下小块，方便冰水将椰肉打细。",
      action: "切小块椰肉",
      mode: "scrub",
    },
    {
      id: "load",
      title: "椰肉放入搅拌杯",
      hint: "把切好的椰肉倒入搅拌杯。",
      action: "倒入椰肉块",
      mode: "drag",
    },
    {
      id: "water",
      title: "椰肉配上冰水",
      hint: "将冰水壶提到搅拌杯右上方，让壶嘴对着杯口，为椰肉加入清凉的冰水。",
      action: "倒入冰水",
      mode: "hold",
    },
    {
      id: "blend",
      title: "打出原生椰奶",
      hint: "按住开关，让椰肉变成细腻的白色椰浆。",
      action: "启动搅拌机",
      mode: "hold",
    },
    {
      id: "filter",
      title: "挤出新鲜椰奶",
      hint: "用布袋挤压过滤，留下椰渣，收集新鲜椰奶。",
      action: "挤压椰奶过滤袋",
      mode: "scrub",
    },
  ],
  blend: [
    {
      id: "juice",
      title: "两份鲜香相遇",
      hint: "提起左边的斑斓汁壶，拖到椰奶锅上方松手，绿色慢慢晕开。",
      action: "将斑斓汁倒入椰奶",
      mode: "drag",
    },
    {
      id: "sugar",
      title: "加一点白砂糖",
      hint: "将白砂糖加入奶锅，让香气带上柔和的甜。",
      action: "加入白砂糖",
      mode: "drag",
    },
    {
      id: "salt",
      title: "一点点盐提味",
      hint: "放入一点点盐，衬出斑斓与椰奶的清香。",
      action: "加入少许盐",
      mode: "drag",
    },
    {
      id: "stir",
      title: "小火慢慢搅匀",
      hint: "小火低温，慢慢搅拌到糖完全融化。不要煮沸，保留鲜绿和清香。",
      action: "低温搅拌至糖融化",
      mode: "scrub",
    },
    {
      id: "cool",
      title: "关火，留下清香",
      hint: "糖已经融化，关掉小火，让椰奶稍稍降温。",
      action: "关火",
      mode: "tap",
    },
    {
      id: "refilter",
      title: "再滤一次，更顺滑",
      hint: "将混合液装入细密布袋，再轻轻挤压，滤掉细小纤维。",
      action: "二次挤压过滤",
      mode: "scrub",
    },
    {
      id: "chill",
      title: "冷藏融合风味",
      hint: "放凉后送进冰箱，冷藏静置一小时，等两份清香慢慢融合。",
      action: "放入冰箱冷藏",
      mode: "drag",
    },
    {
      id: "serve",
      title: "倒一杯斑斓椰奶",
      hint: "提起左边的斑斓椰奶壶，拖到右边杯口上方松手，倒好就可以饮用了。",
      action: "倒出斑斓椰奶",
      mode: "drag",
    },
  ],
} as const;
export type PandanStep = (typeof pandanFlow)[PandanPart][number];
export function pandanBasesReady(progress: PandanProgress) {
  return (
    progress.pandan >= pandanFlow.pandan.length && progress.coconut >= pandanFlow.coconut.length
  );
}
