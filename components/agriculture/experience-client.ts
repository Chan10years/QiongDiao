import type { ExperienceSession } from "@/src/domain/agriculture/experience";
let inFlight: Promise<ExperienceSession> | undefined;
const key = "hainan:experience:session";
async function request(body: object, signal?: AbortSignal): Promise<ExperienceSession> {
  const response = await fetch("/api/virtual/experiences", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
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
export async function advanceExperience(originId: string, step: number, signal?: AbortSignal) {
  const experience = await getExperience();
  signal?.throwIfAborted();
  return request({ id: experience.id, originId, step }, signal);
}
