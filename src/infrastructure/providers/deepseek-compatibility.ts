export function isDeepSeekBaseUrl(baseURL: string): boolean {
  return new URL(baseURL).hostname === "api.deepseek.com";
}
