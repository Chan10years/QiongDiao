"use client";
import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, Check, ChevronDown, ChevronUp, Waves } from "lucide-react";
import { Glass } from "./glass";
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
  const [localCollapsed, setCollapsed] = useState(false);
  const collapsed = collapsible && (controlledCollapsed ?? localCollapsed);
  const panelId = useId();
  const scroll = useRef<HTMLDivElement>(null);
  const scrollTop = useRef(0);
  useLayoutEffect(() => {
    if (!collapsed && scroll.current) scroll.current.scrollTop = scrollTop.current;
  }, [collapsed]);
  return (
    <main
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
