export const presetIds = ["coffee", "tea", "lychee", "pandan"] as const;
export type PresetId = (typeof presetIds)[number];
export type FarmAction =
  "harvest" | "select" | "extract" | "process" | "dry" | "roast" | "roll" | "pour";
export interface FarmStep {
  unlockLiquidIds?: string[];
  name: string;
  title: string;
  action: string;
  gesture: "tap" | "drag";
  kind: FarmAction;
  image: string;
  culture: string;
  note: string;
  phases: string[];
  target: string;
}
export interface FarmExperience {
  kind: "origin" | "recipe";
  unlockLiquidIds: string[];
  recipeId?: string;
  id: PresetId;
  name: string;
  place: string;
  crop: string;
  story: string;
  color: string;
  image: string;
  baseId: string;
  steps: FarmStep[];
  sources: { title: string; url: string }[];
}
const art = (name: string) => `/art/agriculture/${name}.webp`;
export const farmPresets: readonly FarmExperience[] = [
  {
    id: "coffee",
    kind: "origin",
    unlockLiquidIds: ["hainan-coffee"],
    name: "兴隆咖啡液",
    place: "万宁 · 兴隆",
    crop: "咖啡果",
    color: "#714735",
    image: "/art/agriculture/coffee/cartoon/cherry.webp",
    baseId: "hainan-coffee",
    story: "从红色咖啡果到杯中醇香，兴隆的种植与加工，也记录着归侨在海南扎根的生活。",
    sources: [
      {
        title: "从种子到杯子：兴隆咖啡文化",
        url: "https://www.gqb.gov.cn/news/2026/0817/63007.shtml",
      },
    ],
    steps: [
      {
        name: "采果",
        title: "摘果入篮",
        action: "摘果入篮",
        gesture: "drag",
        kind: "harvest",
        image: "/art/agriculture/coffee/cartoon/cherry.webp",
        culture:
          "摘下红果，分拣、去皮、清洗、干燥与脱壳后，留下咖啡生豆。兴隆的咖啡园，也承载着归侨的种植记忆。",
        note: "采后加工由小鸟讲解",
        phases: ["采收入篮"],
        target: "咖啡果篮",
      },
      {
        name: "烘焙",
        title: "生豆烘焙",
        action: "处理高亮咖啡豆",
        gesture: "drag",
        kind: "roast",
        image: "/art/agriculture/coffee/cartoon/roaster.webp",
        culture: "生豆烘焙后，还需冷却并研磨成咖啡粉。下一幕用备好的咖啡粉冲泡，尝到兴隆的醇香。",
        note: "加工时间已压缩",
        phases: ["烘焙"],
        target: "烘焙器",
      },
      {
        name: "冲泡",
        title: "提壶冲泡",
        action: "提壶注水",
        gesture: "drag",
        kind: "pour",
        image: "/art/agriculture/drink-coffee.webp",
        culture: "热水穿过咖啡粉，滤出杯中醇香。农场的收获，来到兴隆的日常茶桌。",
        note: "冲泡时间已压缩",
        phases: ["过滤出杯"],
        target: "咖啡滤杯",
      },
    ],
  },
  {
    id: "tea",
    kind: "origin",
    unlockLiquidIds: ["hainan-tea"],
    name: "鹧鸪茶汤",
    place: "万宁 · 东山岭",
    crop: "鹧鸪茶叶",
    color: "#bb863e",
    image: art("tea"),
    baseId: "hainan-tea",
    story: "采叶、整理、卷团、挂晒，一串小小茶团，把地方植物与海南人的日常饮茶习惯连在一起。",
    sources: [
      { title: "中国热科院：鹧鸪茶", url: "https://www.catas.cn/contents/3217/229647.html" },
    ],
    steps: [
      {
        name: "采叶",
        title: "摘叶入篮",
        action: "摘叶入篮",
        gesture: "drag",
        kind: "harvest",
        image: "/art/agriculture/tea.webp",
        culture: "鲜叶采收后，要经过整理、清洗和沥水，才能进入后续加工。",
        note: "",
        phases: [],
        target: "竹篮",
      },
      {
        name: "卷茶",
        title: "亲手卷茶",
        action: "绑扎茶包",
        gesture: "tap",
        kind: "roll",
        image: "/art/agriculture/tea.webp",
        culture: "卷团、绑扎后挂晒，一串串茶团，承载着海南当地加工与饮茶的生活习惯。",
        note: "",
        phases: ["绑扎"],
        target: "竹盘",
      },
      {
        name: "冲泡",
        title: "提壶冲泡",
        action: "提壶冲泡",
        gesture: "drag",
        kind: "pour",
        image: "/art/agriculture/tea.webp",
        culture:
          "干燥后的茶料经过冲泡，成为日常饮用的茶汤。从采叶、加工到茶桌，一杯鹧鸪茶连接着地方植物、农事劳动与海南人的饮茶生活。",
        note: "浸泡时间已压缩",
        phases: ["注水", "浸泡"],
        target: "茶杯",
      },
    ],
  },
  {
    id: "lychee",
    kind: "origin",
    unlockLiquidIds: ["hainan-lychee"],
    name: "永兴荔枝汁",
    place: "海口 · 永兴",
    crop: "荔枝",
    color: "#f2edcd",
    image: "/art/agriculture/lychee.webp",
    baseId: "hainan-lychee",
    story: "从火山地区的果园到一杯未调配的荔枝汁，认识果农的采收、分拣与鲜果加工。",
    sources: [
      {
        title: "海口火山荔枝采收与分拣",
        url: "https://agri.hainan.gov.cn/hnsnyt/gzny/mtjj/202605/t20260525_4080840.html",
      },
    ],
    steps: [
      {
        name: "采收",
        title: "摘果入篮",
        action: "摘果入篮",
        gesture: "drag",
        kind: "harvest",
        image: "/art/agriculture/lychee.webp",
        culture: "永兴的火山地区果园里，一穗荔枝，藏着果农日常管护的心意。",
        note: "采收入篮后进入剥壳",
        phases: ["采收入篮"],
        target: "采收篮",
      },
      {
        name: "剥壳",
        title: "剥壳露肉",
        action: "点击荔枝剥壳取核",
        gesture: "tap",
        kind: "extract",
        image: "/art/agriculture/lychee.webp",
        culture: "点击荔枝，自动剥壳取核，清甜果肉落入碗中。果皮与果核都不进入饮品。",
        note: "去核过程为简化示意",
        phases: ["取出果核", "果肉入碗"],
        target: "果肉碗",
      },
      {
        name: "取汁",
        title: "果肉取汁",
        action: "拖动荔枝果肉到榨汁机",
        gesture: "drag",
        kind: "process",
        image: "/art/agriculture/drink-lychee.webp",
        culture: "果肉榨汁、过滤后，得到一份荔枝原汁。还没有加入糖、茶或其他饮料。",
        note: "榨汁与过滤时间已压缩",
        phases: ["榨汁", "过滤", "收集原汁"],
        target: "榨汁容器",
      },
    ],
  },
  {
    id: "pandan",
    kind: "recipe",
    recipeId: "pandan-coconut",
    unlockLiquidIds: ["hainan-pandan-liquid", "hainan-coconut-milk"],
    name: "斑兰椰奶",
    place: "屯昌 · 林下香料园",
    crop: "斑兰叶",
    color: "#cadc9b",
    image: art("pandan"),
    baseId: "hainan-pandan-liquid",
    story: "从林下的一丛香料叶，到现代调饮中的一份原料，斑兰展示着海南农产品的新用途。",
    sources: [
      {
        title: "Pandan Milk · 1∶1 奶饮参考",
        url: "https://www.greedygirlgourmet.com/pandan-milk/",
      },
      {
        title: "斑兰汁制作参考",
        url: "https://www.greedygirlgourmet.com/homemade-pandan-juice-recipe/",
      },
      {
        title: "鲜椰奶制作参考",
        url: "https://drivemehungry.com/how-to-make-homemade-coconut-milk-with-fresh-or-shredded-coconut/",
      },
      {
        title: "屯昌林下斑兰种植",
        url: "https://res.hndaily.cn/file/news/20220728/cid_153_315843.html",
      },
      {
        title: "海南斑兰叶何以飘香",
        url: "https://agri.hainan.gov.cn/hnsnyt/ywdt/zwdt/202302/t20230202_3354340.html",
      },
    ],
    steps: [
      {
        name: "采叶",
        title: "摘叶入篮",
        action: "采收斑兰叶",
        gesture: "drag",
        kind: "harvest",
        image: "/art/agriculture/pandan.webp",
        culture:
          "斑兰叶是林下种植的香料作物。采收后还要整理、清洗、剪碎；这些准备工序在这里省略，下一幕直接使用处理好的叶片。",
        note: "辅助工序由小鸟文字说明，不播放自动加工动画。",
        phases: [],
        target: "香叶篮",
      },
      {
        name: "取汁",
        title: "香叶取汁",
        action: "将斑兰叶放入榨汁容器",
        gesture: "drag",
        kind: "process",
        image: "/art/agriculture/pandan.webp",
        culture:
          "处理好的斑兰叶需加水打浆，香气与颜色进入液体。画面只展示投入叶片和打浆结果，叶片数量与演示时间不代表真实加工参数。",
        note: "辅助工序由小鸟文字说明，不播放自动加工动画。",
        phases: [],
        target: "榨汁容器",
      },
      {
        name: "过滤",
        title: "滤出斑兰原液",
        action: "倾倒斑兰汁进行过滤",
        gesture: "drag",
        kind: "pour",
        image: "/art/agriculture/pandan.webp",
        culture:
          "打浆后需要过滤，去除叶片纤维，得到斑兰原液。实际调饮要备好适合饮品使用的原液，不能直接用斑兰糖浆或浓缩香精替代。",
        note: "辅助工序由小鸟文字说明，不播放自动加工动画。",
        phases: [],
        target: "滤网",
        unlockLiquidIds: ["hainan-pandan-liquid"],
      },
      {
        name: "采椰",
        title: "采椰入篮",
        action: "采收椰子",
        gesture: "drag",
        kind: "harvest",
        image: "/art/agriculture/pandan.webp",
        culture:
          "椰奶来自成熟椰子的白色椰肉。椰壳里原有的透明液体是椰子水，与我们要制作的椰奶不同。",
        note: "辅助工序由小鸟文字说明，不播放自动加工动画。",
        phases: [],
        target: "椰子篮",
      },
      {
        name: "开椰",
        title: "开壳取肉",
        action: "点击椰子开壳",
        gesture: "tap",
        kind: "extract",
        image: "/art/agriculture/pandan.webp",
        culture:
          "开壳后取出白色椰肉，还要清洗、切块。取肉和整理在这里省略，下一幕直接使用准备好的椰肉。",
        note: "辅助工序由小鸟文字说明，不播放自动加工动画。",
        phases: [],
        target: "椰子",
      },
      {
        name: "制奶",
        title: "椰肉制奶",
        action: "将椰肉倒入加工容器",
        gesture: "drag",
        kind: "process",
        image: "/art/agriculture/pandan.webp",
        culture:
          "椰肉需要加水打浆，再过滤去除纤维，得到椰奶。画面省略加工过程，直接展示成品；它不是椰子水，也不是直接从壳中倒出的白色液体。",
        note: "辅助工序由小鸟文字说明，不播放自动加工动画。",
        phases: [],
        target: "加工容器",
        unlockLiquidIds: ["hainan-coconut-milk"],
      },
      {
        name: "成杯",
        title: "调一杯斑兰椰奶",
        action: "按配比倒入两种原液",
        gesture: "drag",
        kind: "pour",
        image: "/art/agriculture/pandan.webp",
        culture:
          "先倒入斑兰原液 120 ml，再倒入椰奶 120 ml，按 1∶1 混合。到量会自动停下。这是食谱改编的项目参考配方，未经实饮验证，不另加糖。",
        note: "辅助工序由小鸟文字说明，不播放自动加工动画。",
        phases: [],
        target: "斑兰椰奶杯",
      },
    ],
  },
];
export function getFarmPreset(id: unknown): FarmExperience | undefined {
  return farmPresets.find((preset) => preset.id === id);
}
