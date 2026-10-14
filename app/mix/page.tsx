import { VirtualSessionClient } from "@/components/virtual/session-client";
import { getFarmPreset } from "@/src/domain/agriculture/presets";
export default async function MixPage({
  searchParams,
}: {
  searchParams: Promise<{ preset?: string; recipe?: string }>;
}) {
  const params = await searchParams;
  const preset = getFarmPreset(params.preset);
  return <VirtualSessionClient presetId={preset?.id} initialRecipeId={params.recipe} />;
}
