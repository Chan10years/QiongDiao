import { VirtualSessionClient } from "@/components/virtual/session-client";
import { getFarmPreset } from "@/src/domain/agriculture/presets";
export default async function MixPage({
  searchParams,
}: {
  searchParams: Promise<{ preset?: string }>;
}) {
  const preset = getFarmPreset((await searchParams).preset);
  return <VirtualSessionClient presetId={preset?.id} />;
}
