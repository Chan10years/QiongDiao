import type { PandanPart } from "@/src/domain/agriculture/pandan-flow";

export type PandanSceneKind =
  "harvest" | "wash" | "mill" | "strain" | "open" | "flesh" | "combine" | "settle" | "serve";
export interface PandanChapter {
  kind: PandanSceneKind;
  end: number;
  title: string;
  hint: string;
  action: string;
  gesture: "drag" | "rub" | "tap" | "film";
  lead: number;
  duration: number;
}
export const pandanStory: Record<PandanPart, PandanChapter[]> = {
  pandan: [
    {
      kind: "harvest",
      end: 1,
      title: "采一捧新鲜香叶",
      hint: "把轻晃的长叶放进右边竹篮，一片一片采下三片新鲜香叶。",
      action: "采下斑斓叶",
      gesture: "drag",
      lead: 0,
      duration: 1350,
    },
    {
      kind: "wash",
      end: 3,
      title: "洗净，剪成叶段",
      hint: "轻轻揉洗香叶，洗净泥沙后剪成约两厘米的叶段。",
      action: "揉洗斑斓叶",
      gesture: "rub",
      lead: 3000,
      duration: 13500,
    },
    {
      kind: "mill",
      end: 6,
      title: "打出一杯鲜绿",
      hint: "叶段与冰水入杯，盖好杯盖，再打成细细的斑斓原浆。",
      action: "观看斑斓打浆",
      gesture: "film",
      lead: 0,
      duration: 10500,
    },
    {
      kind: "strain",
      end: 7,
      title: "把清香挤出来",
      hint: "原浆倒入滤布后，握住布袋轻轻挤压，留下粗纤维。",
      action: "挤压斑斓滤袋",
      gesture: "rub",
      lead: 3600,
      duration: 2000,
    },
  ],
  coconut: [
    {
      kind: "open",
      end: 3,
      title: "打开一颗老椰子",
      hint: "轻点老椰子，先开椰眼取水，再沿壳敲开，露出白色椰肉。",
      action: "打开老椰子",
      gesture: "tap",
      lead: 0,
      duration: 9000,
    },
    {
      kind: "flesh",
      end: 6,
      title: "取出雪白椰肉",
      hint: "沿椰壳内缘取下椰肉，削去背面的棕皮，再切成小块。",
      action: "取下白色椰肉",
      gesture: "tap",
      lead: 0,
      duration: 8000,
    },
    {
      kind: "mill",
      end: 9,
      title: "打出细腻椰浆",
      hint: "白色椰肉配上冰水，盖好杯盖，打出浓白的椰浆。",
      action: "观看椰肉打浆",
      gesture: "film",
      lead: 0,
      duration: 10500,
    },
    {
      kind: "strain",
      end: 10,
      title: "挤出新鲜椰奶",
      hint: "握住滤袋轻轻挤压，把细腻椰奶收进盆中，椰渣留在布里。",
      action: "挤压椰奶滤袋",
      gesture: "rub",
      lead: 3600,
      duration: 2000,
    },
  ],
  blend: [
    {
      kind: "combine",
      end: 5,
      title: "两份鲜香，慢慢融合",
      hint: "原汁入奶，加糖和一点盐。把鼠标放到木勺上，缓慢左右移动，小火搅拌到糖融化。",
      action: "轻搅斑斓椰奶",
      gesture: "rub",
      lead: 7500,
      duration: 2800,
    },
    {
      kind: "settle",
      end: 7,
      title: "细滤，留住清香",
      hint: "再细滤一次，放凉后盖好，冷藏静置一小时。",
      action: "观看细滤与冷藏",
      gesture: "film",
      lead: 0,
      duration: 11000,
    },
    {
      kind: "serve",
      end: 8,
      title: "倒一杯斑斓椰奶",
      hint: "提起右边的奶壶，拖到杯口上方松手，倒一杯清凉鲜香。",
      action: "倒出斑斓椰奶",
      gesture: "drag",
      lead: 0,
      duration: 4800,
    },
  ],
};
export function pandanChapterIndex(part: PandanPart, saved: number) {
  const index = pandanStory[part].findIndex((scene) => saved < scene.end);
  return index < 0 ? pandanStory[part].length : index;
}
export const clampFilm = (n: number) => Math.max(0, Math.min(1, n));
export function beat(time: number, from: number, to: number) {
  const t = clampFilm((time - from) / (to - from));
  return t * t * (3 - 2 * t);
}
export function mixPoint(a: { x: number; y: number }, b: { x: number; y: number }, t: number) {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}
