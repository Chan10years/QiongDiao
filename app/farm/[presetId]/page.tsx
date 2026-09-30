import { notFound } from "next/navigation";
import { FarmJourney } from "@/components/agriculture/farm-journey";
import { getFarmPreset } from "@/src/domain/agriculture/presets";

export default async function FarmPage({ params }: { params: Promise<{ presetId: string }> }) {
  const preset = getFarmPreset((await params).presetId);
  if (!preset) notFound();
  return <FarmJourney key={preset.id} preset={preset} />;
}
