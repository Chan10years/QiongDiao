import type { ExperienceSession } from "@/src/domain/agriculture/experience";
let inFlight: Promise<ExperienceSession> | undefined;
const key = "hainan:experience:session";
async function request(body: object): Promise<ExperienceSession> {
  const response = await fetch("/api/virtual/experiences", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error?.message ?? "无法读取体验，请重试。");
  return result.data;
}
export function getExperience(): Promise<ExperienceSession> {
  if (!inFlight)
    inFlight = (async () => {
      const id = sessionStorage.getItem(key);
      const value = await request(id ? { id } : {});
      sessionStorage.setItem(key, value.id);
      return value;
    })().finally(() => {
      inFlight = undefined;
    });
  return inFlight;
}
export async function advanceExperience(originId: string, step: number) {
  const experience = await getExperience();
  return request({ id: experience.id, originId, step });
}
export async function advancePandan(
  part: import("@/src/domain/agriculture/pandan-flow").PandanPart,
  step: number,
) {
  // The journey has already loaded this session; avoid a second read request
  // before every ordered checkpoint at the end of an animation.
  const id = sessionStorage.getItem(key) ?? (await getExperience()).id;
  return request({ id, pandanPart: part, step });
}
