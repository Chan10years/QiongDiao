"use client";
import Image from "next/image";
import { useEffect, useState } from "react";
import { farmPresets, getFarmPreset, type PresetId } from "@/src/domain/agriculture/presets";
import { CircleLink } from "./circle-transition";
import { OceanMotion } from "./ocean-motion";
import { getExperience } from "./experience-client";
import { MapMenu } from "./map-menu";
import { PreviewFrame } from "./preview-frame";

export function FarmMap() {
  const [unlocked, setUnlocked] = useState<string[]>([]);
  const [liquidIds, setLiquidIds] = useState<string[]>([]);
  const [recipeIds, setRecipeIds] = useState<string[]>([]);
  useEffect(() => {
    getExperience()
      .then((value) => {
        setUnlocked(value.completed);
        setLiquidIds(value.liquidIds);
        setRecipeIds(value.recipeIds);
      })
      .catch(() => {});
  }, []);
  const [recent, setRecent] = useState<PresetId | null>(null);
  const [preview, setPreview] = useState<PresetId | null>(null);
  useEffect(() => {
    try {
      const saved = getFarmPreset(sessionStorage.getItem("farm:v1:recent") ?? "");
      if (saved) queueMicrotask(() => setRecent(saved.id));
    } catch {
      /* Browsing does not depend on session storage. */
    }
  }, []);
  return (
    <main className="farm-map-page" aria-label="海南农业风味地图">
      <div className="farm-ocean" aria-hidden="true" />
      <OceanMotion />
      <div className="farm-frame farm-frame-top" aria-hidden="true" />
      <div className="farm-frame farm-frame-bottom" aria-hidden="true" />
      <h1 className="farm-map-brand">
        <Image
          src="/art/agriculture/qiongdiao-logo.webp"
          alt="琼调 QiongDiao"
          width={1000}
          height={402}
          sizes="28vw"
          loading="eager"
        />
      </h1>
      <nav className="farm-map" aria-label="选择农园">
        {/* Art and accessible hit targets share one aspect ratio across viewport sizes. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/art/agriculture/map-hainan-v3.png"
          alt="海南农业地图：荔枝园、斑斓园、茶园与咖啡园"
          fetchPriority="high"
        />
        {farmPresets.map((preset) => (
          <CircleLink
            key={preset.id}
            className={`farm-pin farm-pin-${preset.id}`}
            href={`/farm/${preset.id}`}
            aria-label={`${preset.place}，${preset.name}${preset.id === recent ? "，最近浏览" : ""}`}
            data-recent={preset.id === recent}
            data-kind={preset.kind}
            data-preview={preview === preset.id}
            onPointerEnter={(event) => {
              if (event.pointerType === "mouse") setPreview(preset.id);
            }}
            onPointerLeave={(event) => {
              if (event.pointerType === "mouse") setPreview(null);
            }}
            onFocus={() => setPreview(preset.id)}
            onBlur={() => setPreview(null)}
            onPointerDown={(event) => {
              if (event.pointerType === "touch" && preview !== preset.id) {
                event.currentTarget.dataset.previewFirstTap = "true";
              }
            }}
            onClick={(event) => {
              // Touch reveals the same card as hover before the second tap navigates.
              if (event.currentTarget.dataset.previewFirstTap === "true") {
                delete event.currentTarget.dataset.previewFirstTap;
                event.preventDefault();
                setPreview(preset.id);
              }
            }}
          >
            <span className="farm-hotspot-ring" aria-hidden="true" />
            <span className="farm-preview-card">
              <PreviewFrame />
              <span className="farm-preview-place">
                {preset.kind === "origin" ? "原料产地" : "饮料预设"} ·{" "}
                {preset.kind === "recipe"
                  ? recipeIds.includes("pandan-coconut")
                    ? "已解锁"
                    : "去制作"
                  : unlocked.includes(preset.id)
                    ? "已解锁"
                    : "未解锁"}
              </span>
              <strong>{preset.name}</strong>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/art/agriculture/drink-${preset.id}.webp`}
                alt={`${preset.name}成品预览`}
              />
            </span>
          </CircleLink>
        ))}
      </nav>
      <MapMenu liquidIds={liquidIds} recipeIds={recipeIds} />
    </main>
  );
}
