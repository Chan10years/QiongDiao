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
        culture: "红果采回，处理成生豆，记住兴隆的农园故事。",
        note: "",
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
        culture: "生豆烘焙、冷却，再磨成粉，香气慢慢醒来。",
        note: "",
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
        culture: "热水穿过咖啡粉，滤出兴隆茶桌上的醇香。",
        note: "",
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
        culture: "鲜叶采收后，整理、清洗并沥水，准备制茶。",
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
        culture: "卷团、绑扎后挂晒，把山野清香收进茶团。",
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
        culture: "干茶遇水，清香飘上海南茶桌。",
        note: "",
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
        culture: "一穗荔枝，藏着永兴果农日常管护的心意。",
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
        culture: "剥壳取核，留下清甜果肉，准备榨汁。",
        note: "",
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
        culture: "果肉取汁、过滤，留下一杯清甜的荔枝原汁。",
        note: "",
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
        culture: "斑兰叶是林下种植的香料作物。采收后经过整理、清洗和剪碎，就可以用来打浆取汁。",
        note: "",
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
        culture: "将处理好的斑兰叶加水打浆，让叶片的香气与颜色融入液体。",
        note: "",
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
        note: "",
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
        note: "",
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
        culture: "打开椰壳，取出白色椰肉，清洗后切成小块。",
        note: "",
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
        culture: "椰肉加水打浆，再过滤去除纤维，就能得到醇香的椰奶。",
        note: "",
        phases: [],
        target: "加工容器",
        unlockLiquidIds: ["hainan-coconut-milk"],
      },
    ],
  },
];
export function getFarmPreset(id: unknown): FarmExperience | undefined {
  return farmPresets.find((preset) => preset.id === id);
}
