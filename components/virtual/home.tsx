"use client";
import { useState, type ReactNode } from "react";
import Image from "next/image";
import { CircleLink } from "../agriculture/circle-transition";
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Plus,
  Sparkles,
  GlassWater,
  Waves,
  Settings2,
} from "lucide-react";
import { Glass } from "./glass";
import { AiSettings } from "./ai-settings";
import type { VirtualAiConfig } from "@/src/domain/virtual/ai-config";
export function IslandHome({
  capture,
  hasPhoto,
  busy,
  onStart,
  onBack,
  aiConfig,
  onSaveAiConfig,
  onResetAiConfig,
  children,
  presetName,
}: {
  capture: boolean;
  hasPhoto: boolean;
  busy: boolean;
  onStart: () => void;
  onBack: () => void;
  aiConfig: VirtualAiConfig | null;
  onSaveAiConfig: (config: VirtualAiConfig) => void;
  onResetAiConfig: () => void;
  children?: ReactNode;
  presetName?: string;
}) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [startAfterSettings, setStartAfterSettings] = useState(false);
  function start() {
    if (aiConfig) return onStart();
    setStartAfterSettings(true);
    setSettingsOpen(true);
  }
  return (
    <main
      className={["island-app", "island-home", capture && "is-capturing", hasPhoto && "has-photo"]
        .filter(Boolean)
        .join(" ")}
      data-entry-phase={capture ? "capture" : "home"}
    >
      <div className="island-background" aria-hidden="true" />
      <header className="home-brand">
        <h1>{capture ? "拍下你的饮品" : "海南风味"}</h1>
        {presetName && <p className="farm-origin">来自农园：{presetName}</p>}
        {!capture && <Waves size={36} />}
      </header>
      {!capture && (
        <CircleLink href="/" className="farm-home-map">
          返回农业地图
        </CircleLink>
      )}
      {(!capture || presetName) && (
        <button
          className="home-settings"
          data-configured={Boolean(aiConfig)}
          onClick={() => {
            setStartAfterSettings(false);
            setSettingsOpen(true);
          }}
          aria-label="配置 AI 模型"
          title="配置 AI 模型"
        >
          <Settings2 size={22} />
        </button>
      )}
      {capture && (
        <button
          className="icon-button entry-back"
          aria-label="返回首页"
          title="返回首页"
          disabled={busy}
          onClick={onBack}
        >
          <ArrowLeft />
        </button>
      )}
      <div className="home-objects">
        <button
          className="home-glass"
          onClick={start}
          disabled={busy || capture}
          aria-label="开始调饮"
          aria-hidden={capture}
          tabIndex={capture ? -1 : 0}
        >
          <Glass
            cupId="straight_300"
            portions={[]}
            materials={[]}
            color={null}
            opacity={null}
            appearance="entry"
          />
          <span>
            <Plus size={40} />
            开始调饮
          </span>
        </button>
        <div className="home-camera" aria-hidden="true">
          <Image src="/art/camera.png" alt="" width={1346} height={1168} loading="eager" />
        </div>
      </div>
      <footer className="home-flow" aria-hidden={capture}>
        <div>
          <Camera />
          <ArrowRight />
          <GlassWater />
          <ArrowRight />
          <Sparkles />
        </div>
      </footer>
      {capture && (
        <div className="entry-capture">
          {children || (
            <p className="entry-preparing" role="status">
              正在准备拍照
            </p>
          )}
        </div>
      )}
      {settingsOpen && (
        <AiSettings
          config={aiConfig}
          onSave={(config) => {
            onSaveAiConfig(config);
            if (startAfterSettings) onStart();
          }}
          onReset={onResetAiConfig}
          onUseDefault={startAfterSettings ? onStart : undefined}
          onClose={() => {
            setSettingsOpen(false);
            setStartAfterSettings(false);
          }}
        />
      )}
    </main>
  );
}
