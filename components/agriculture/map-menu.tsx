"use client";
import { useState } from "react";
import {
  ChevronDown,
  Leaf,
  Droplets,
  ArrowUpRight,
  Check,
  LockKeyhole,
  BookOpen,
  Camera,
  Plus,
} from "lucide-react";
import { drinkCatalog } from "@/src/domain/virtual/catalog";
import { CircleLink } from "./circle-transition";

const sections = [
  { id: "mix", label: "自由调饮", icon: Droplets },
  { id: "unlocked", label: "已解锁", icon: Leaf },
] as const;
const origins = drinkCatalog;
const farmId = (id: string) =>
  id === "hainan-coconut-milk" || id === "hainan-pandan-liquid"
    ? "pandan"
    : id.replace("hainan-", "");

export function MapMenu({ liquidIds, recipeIds }: { liquidIds: string[]; recipeIds: string[] }) {
  const [section, setSection] = useState<"unlocked" | "mix" | null>(null);
  const unlocked = origins.filter((preset) => liquidIds.includes(preset.id));
  return (
    <aside className="map-menu" data-open={section !== null} aria-label="风味菜单">
      <header className="map-menu-heading">
        <span aria-hidden="true">✦</span>
        <h2>今日风味</h2>
        <span className="map-menu-subtitle">从土地，到杯中</span>
        {section && (
          <button aria-label="收起菜单黑板" onClick={() => setSection(null)}>
            <ChevronDown size={20} />
          </button>
        )}
      </header>
      <div className="map-menu-tabs" aria-label="菜单分类">
        {sections.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            aria-expanded={section === id}
            aria-controls="map-menu-content"
            onClick={() => setSection(section === id ? null : id)}
          >
            <Icon size={17} />
            {label}
          </button>
        ))}
      </div>
      <div
        id="map-menu-content"
        className="map-menu-scroll"
        hidden={!section}
        tabIndex={section ? 0 : -1}
      >
        {section === "unlocked" && (
          <>
            <div className="map-collection-heading">
              <h3>我的风味收藏</h3>
              <span>
                {unlocked.length}
                <i> / {origins.length}</i>
              </span>
            </div>
            <div className="map-collection-grid">
              {origins.map((preset) => {
                const ready = liquidIds.includes(preset.id);
                return (
                  <CircleLink
                    key={preset.id}
                    href={`/farm/${farmId(preset.id)}`}
                    className="map-collection-card"
                    data-unlocked={ready}
                    aria-label={`${preset.name}，${ready ? "已解锁，重访产地" : "未解锁，探索产地"}`}
                  >
                    <span className="map-collection-art">
                      {/* Reuse the map's drink artwork so collections and origin previews stay consistent. */}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={preset.image ?? undefined} alt="" />
                      <span className="map-collection-badge">
                        {ready ? <Check size={13} /> : <LockKeyhole size={12} />}
                      </span>
                    </span>
                    <strong>{preset.name}</strong>
                    <span className="map-collection-status">{ready ? "已收获" : "去产地"}</span>
                  </CircleLink>
                );
              })}
            </div>
            <CircleLink
              className="map-recipe-status"
              href={
                recipeIds.includes("pandan-coconut")
                  ? "/mix?preset=pandan&recipe=pandan-coconut"
                  : "/farm/pandan"
              }
            >
              <BookOpen size={23} />
              <span>
                饮料配方
                <small>
                  斑斓椰奶 · {recipeIds.includes("pandan-coconut") ? "已解锁" : "原料备齐后解锁"}
                </small>
              </span>
              {recipeIds.includes("pandan-coconut") ? (
                <Check size={16} />
              ) : (
                <LockKeyhole size={16} />
              )}
            </CircleLink>
          </>
        )}
        {section === "mix" && (
          <>
            <div className="map-mix-title">
              <h3>调一杯，你的海南</h3>
              <p>产地风味，自由搭配</p>
            </div>
            <div className="map-mix-visual" aria-label="产地原料加手边饮品">
              <div>
                <span className="map-mix-art">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={unlocked[0]?.image ?? "/art/agriculture/drink-lychee.webp"} alt="" />
                </span>
                <strong>产地原料</strong>
                <small>{unlocked.length ? `${unlocked.length} 种已收获` : "探索后解锁"}</small>
              </div>
              <Plus className="map-mix-plus" size={24} />
              <div>
                <span className="map-mix-art map-mix-camera">
                  <Camera size={42} strokeWidth={1.4} />
                  <Leaf size={21} />
                </span>
                <strong>手边饮品</strong>
                <small>拍照 / 手动添加</small>
              </div>
            </div>
          </>
        )}
      </div>
      {section && (
        <footer className="map-menu-footer">
          {section === "mix" || unlocked.length > 0 ? (
            <CircleLink href="/mix" className="map-menu-start">
              {section === "mix" ? "去调一杯" : "用收获调一杯"}
              <ArrowUpRight size={21} />
            </CircleLink>
          ) : (
            <button className="map-menu-start" onClick={() => setSection(null)}>
              去地图采收
              <ArrowUpRight size={21} />
            </button>
          )}
        </footer>
      )}
    </aside>
  );
}
