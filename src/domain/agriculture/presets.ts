export const presetIds = ["coffee", "tea", "lychee", "pandan"] as const;
export type PresetId = (typeof presetIds)[number];
export type FarmAction =
  "harvest" | "select" | "extract" | "process" | "dry" | "roast" | "roll" | "pour";
export interface FarmStep {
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
    image: art("coffee"),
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
        image: "/art/agriculture/coffee.webp",
        culture: "咖啡，先是一颗果实。归侨带来的种植经验，在兴隆的农场里生根。",
        note: "挑出红熟果，洗净、晒干，得到咖啡生豆",
        phases: ["分拣鲜果", "去果皮", "脱胶清洗", "摊晒干燥", "脱壳成生豆"],
        target: "咖啡果篮",
      },
      {
        name: "烘焙",
        title: "生豆入炉",
        action: "倾倒生豆",
        gesture: "drag",
        kind: "roast",
        image: "/art/agriculture/coffee-process.webp",
        culture:
          "把生豆送入烘焙机，观察豆子翻动、颜色加深。手动取出熟豆，冷却后倒进研磨机，来回摇动手柄，让咖啡粉逐渐堆入接粉杯。",
        note: "烘出香气，再把熟豆研成咖啡粉",
        phases: ["入炉", "烘焙", "手动出炉", "冷却", "熟豆入磨", "手摇研磨", "咖啡粉"],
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
        note: "热水浸润咖啡粉，香气随水缓缓流出",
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
        action: "向外剥开果壳",
        gesture: "drag",
        kind: "extract",
        image: "/art/agriculture/lychee.webp",
        culture: "轻轻剥开果壳，露出清甜果肉。果皮与果核都不进入饮品。",
        note: "去核过程为简化示意",
        phases: ["取出果核", "果肉入碗"],
        target: "果肉碗",
      },
      {
        name: "取汁",
        title: "果肉取汁",
        action: "倾倒去核果肉",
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
    name: "斑斓椰奶",
    place: "屯昌 · 林下香料园",
    crop: "斑斓叶",
    color: "#cadc9b",
    image: art("pandan"),
    baseId: "hainan-pandan-liquid",
    story:
      "从新鲜香叶与成熟老椰子开始，分别打汁、过滤，再低温搅匀、细滤与冷藏，让两份鲜香融合成顺滑的斑斓椰奶。",
    sources: [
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
        name: "斑斓汁",
        title: "采叶制成斑斓原汁",
        action: "采收斑斓叶",
        gesture: "drag",
        kind: "harvest",
        image: art("pandan"),
        culture: "采下新鲜斑斓叶，反复洗净泥沙，剪成约两厘米小段，与冰水打浆并用布袋过滤。",
        note: "",
        phases: ["采叶", "清洗", "剪段", "加冰水打浆", "布袋过滤"],
        target: "香叶篮",
      },
      {
        name: "椰奶",
        title: "老椰子制成新鲜椰奶",
        action: "开椰取肉",
        gesture: "drag",
        kind: "extract",
        image: art("pandan"),
        culture: "先倒出椰子水，敲裂椰壳、取出白色椰肉，削掉棕皮并切块，与冰水打浆、挤压过滤。",
        note: "",
        phases: ["取椰子水", "开壳取肉", "削皮切块", "加冰水打浆", "布袋过滤"],
        target: "椰肉盆",
      },
      {
        name: "调配",
        title: "两份鲜香合成一杯",
        action: "混合斑斓汁与椰奶",
        gesture: "drag",
        kind: "pour",
        image: art("drink-pandan"),
        culture:
          "混合两份原汁，加白砂糖与一点盐，小火低温搅拌到糖融化，关火、二次过滤，放凉后冷藏静置一小时。",
        note: "",
        phases: ["混合", "糖盐调味", "低温搅拌", "二次过滤", "放凉冷藏", "成杯"],
        target: "斑斓椰奶杯",
      },
    ],
  },
];
export function getFarmPreset(id: unknown): FarmExperience | undefined {
  return farmPresets.find((preset) => preset.id === id);
}
