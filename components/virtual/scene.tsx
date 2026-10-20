"use client";
import { useContext, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, Check, ChevronDown, ChevronUp, Waves } from "lucide-react";
import { Glass } from "./glass";
import { TabletopPosition, type SceneGeometry } from "./tabletop-position";
export function Scene({
  children,
  title,
  subtitle,
  onBack,
  className = "",
  status,
  visual,
  collapsedContent,
  panelTitle = "饮品信息",
  collapsible = true,
  collapsed: controlledCollapsed,
  onCollapsedChange,
  locked = false,
}: {
  children: ReactNode;
  title: string;
  subtitle?: string;
  onBack?: () => void;
  className?: string;
  status?: string;
  visual?: ReactNode;
  collapsedContent?: ReactNode;
  panelTitle?: string;
  collapsible?: boolean;
  collapsed?: boolean;
  onCollapsedChange?: (value: boolean) => void;
  locked?: boolean;
}) {
  const root = useRef<HTMLElement>(null);
  const continuity = useContext(TabletopPosition);
  const [localCollapsed, setCollapsed] = useState(false);
  const collapsed = collapsible && (controlledCollapsed ?? localCollapsed);
  const panelId = useId();
  const scroll = useRef<HTMLDivElement>(null);
  const scrollTop = useRef(0);
  useLayoutEffect(() => {
    const main = root.current;
    const stage = main?.querySelector<HTMLElement>(".scene-stage");
    const panel = main?.querySelector<HTMLElement>(".scene-panel");
    const svg = main?.querySelector<SVGSVGElement>(".mix-glass");
    const cup = svg?.closest<HTMLElement>(".glass-scene");
    if (!continuity || !stage || !panel || !svg?.getScreenCTM || !cup) return;
    const geometry = (): SceneGeometry | null => {
      // Pouring replaces the cup subtree; always sample the currently mounted SVG.
      const activeSvg = Array.from(stage.querySelectorAll<SVGSVGElement>(".mix-glass")).find(
        (node) => !node.closest(".cup-leaving"),
      );
      const matrix = activeSvg?.getScreenCTM();
      if (!matrix || matrix.d <= 0) return null;
      const table = getComputedStyle(stage, "::before");
      const translateY = table.transform === "none" ? 0 : new DOMMatrix(table.transform).f;
      return {
        tableY: stage.getBoundingClientRect().top + parseFloat(table.top) + translateY,
        cupX: matrix.e + 130 * matrix.a,
        cupY: matrix.f + 304 * matrix.d,
        cupScale: matrix.d,
        panelY: panel.getBoundingClientRect().top,
      };
    };
    const previous = continuity.current;
    const next = geometry();
    const animations: Animation[] = [];
    let disposed = false;
    if (previous && next && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const timing = { duration: 320, easing: "cubic-bezier(0.22, 1, 0.36, 1)" };
      // Apply the old geometry before the first paint, then move all parts together.
      stage.dataset.sceneMotion = "true";
      animations.push(
        stage.animate(
          [
            { transform: `translateY(${previous.tableY - next.tableY}px)` },
            { transform: "translateY(0)" },
          ],
          { ...timing, pseudoElement: "::before" },
        ),
      );
      const bounds = cup.getBoundingClientRect();
      const origin = `${next.cupX - bounds.left}px ${next.cupY - bounds.top}px`;
      animations.push(
        cup.animate(
          [
            {
              transform: `translate(${previous.cupX - next.cupX}px, ${previous.cupY - next.cupY}px) scale(${previous.cupScale / next.cupScale})`,
              transformOrigin: origin,
            },
            { transform: "translate(0, 0) scale(1)", transformOrigin: origin },
          ],
          timing,
        ),
        panel.animate(
          [
            { transform: `translateY(${previous.panelY - next.panelY}px)` },
            { transform: "translateY(0)" },
          ],
          timing,
        ),
      );
      void Promise.allSettled(animations.map((animation) => animation.finished)).then(() => {
        if (disposed) return;
        delete stage.dataset.sceneMotion;
        stage.dispatchEvent(new Event("scene-motion-end"));
      });
    }
    return () => {
      // Capture the rendered position, including an interrupted return transition.
      continuity.current = geometry();
      disposed = true;
      animations.forEach((animation) => animation.cancel());
      delete stage.dataset.sceneMotion;
    };
  }, [continuity]);
  useLayoutEffect(() => {
    if (!collapsed && scroll.current) scroll.current.scrollTop = scrollTop.current;
  }, [collapsed]);
  return (
    <main
      ref={root}
      className={`island-app island-scene ${className}`}
      data-panel-collapsed={collapsed}
      data-has-peek={Boolean(collapsedContent)}
    >
      <div className="island-background" aria-hidden="true" />
      <div className="island-content">
        <header className="island-header">
          {onBack ? (
            <button
              className="icon-button back-button"
              title="返回"
              aria-label="返回"
              onClick={onBack}
              disabled={locked}
            >
              <ArrowLeft />
            </button>
          ) : (
            <Waves className="brand-wave" aria-hidden="true" />
          )}
          <div>
            <h1>{title}</h1>
            {subtitle && <p>{subtitle}</p>}
          </div>
          {status && (
            <span className="save-status" role="status">
              {status === "已保存" && <Check size={14} aria-hidden="true" />}
              {status}
            </span>
          )}
        </header>
        <div className="scene-stage">
          {visual ?? (
            <Glass
              cupId="straight_300"
              portions={[]}
              materials={[]}
              color={null}
              opacity={null}
              appearance="entry"
            />
          )}
        </div>
        <div className="scene-panel">
          {collapsible ? (
            <button
              className="sheet-handle"
              aria-expanded={!collapsed}
              aria-controls={panelId}
              aria-label={collapsed ? "展开操作面板" : "收起操作面板"}
              title={collapsed ? "展开操作面板" : "收起操作面板"}
              onClick={() => {
                if (scroll.current) scrollTop.current = scroll.current.scrollTop;
                setCollapsed(!collapsed);
                onCollapsedChange?.(!collapsed);
              }}
            >
              <span className="sheet-grip" aria-hidden="true" />
              <span>{panelTitle}</span>
              {collapsed ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
            </button>
          ) : (
            <div className="sheet-heading">{panelTitle}</div>
          )}
          {collapsed ? (
            <div id={panelId} className="scene-panel-peek">
              {collapsedContent ?? <p>{subtitle ?? title}</p>}
            </div>
          ) : (
            <div
              id={panelId}
              ref={scroll}
              className="scene-panel-scroll"
              aria-label="操作面板内容"
              tabIndex={0}
            >
              {children}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
