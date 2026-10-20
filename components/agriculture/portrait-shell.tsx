"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, Palette } from "lucide-react";

const backgrounds = [
  { id: "wood", name: "木屋光影" },
  { id: "botanical", name: "植物纹样" },
  { id: "coast", name: "山海远景" },
] as const;
type Background = (typeof backgrounds)[number]["id"];
const storageKey = "qiongdiao:background";

export function PortraitShell({ children }: { children: ReactNode }) {
  const [background, setBackground] = useState<Background>("wood");
  const [open, setOpen] = useState(false);
  const picker = useRef<HTMLDivElement>(null);
  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (backgrounds.some((item) => item.id === saved)) {
        queueMicrotask(() => setBackground(saved as Background));
      }
    } catch {
      /* The default background also works without storage. */
    }
  }, []);
  useEffect(() => {
    if (!open) return;
    function closeOutside(event: PointerEvent) {
      if (!picker.current?.contains(event.target as Node)) setOpen(false);
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        picker.current?.querySelector<HTMLButtonElement>(".background-toggle")?.focus();
      }
    }
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);
  function choose(id: Background) {
    setBackground(id);
    setOpen(false);
    try {
      localStorage.setItem(storageKey, id);
    } catch {
      /* Selection still applies for this visit. */
    }
    picker.current?.querySelector<HTMLButtonElement>(".background-toggle")?.focus();
  }
  return (
    <div className="portrait-shell" data-background={background}>
      <div className="portrait-side-panels" aria-hidden="true">
        {["left", "right"].map((side) => (
          <span key={side}>
            {backgrounds.map((item) => (
              <div
                key={item.id}
                className="background-layer"
                data-active={background === item.id}
                style={{ backgroundImage: `url("/art/backgrounds/${item.id}-${side}.webp")` }}
              />
            ))}
          </span>
        ))}
      </div>
      <div className="portrait-content">{children}</div>
      <div className="background-picker" ref={picker}>
        {open && (
          <div
            className="background-options"
            id="background-options"
            role="group"
            aria-label="选择背景"
          >
            {backgrounds.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={background === item.id}
                onClick={() => choose(item.id)}
              >
                <span className="background-swatch" data-background={item.id} aria-hidden="true" />
                {item.name}
                {background === item.id && <Check size={16} aria-hidden="true" />}
              </button>
            ))}
          </div>
        )}
        <button
          className="background-toggle"
          type="button"
          aria-label="切换背景"
          title="切换背景"
          aria-expanded={open}
          aria-controls="background-options"
          onClick={() => setOpen((value) => !value)}
        >
          <Palette size={20} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
