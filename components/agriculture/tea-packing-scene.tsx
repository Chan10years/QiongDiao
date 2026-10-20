"use client";

import { FarmTapGuide } from "./farm-tap-guide";

import { useEffect, useState } from "react";
import { TeaCup, TeaKettle } from "./tea-art";
import {
  TeaTableSetting,
  TeaTableForeground,
  TEA_POUR_TRANSFORM,
  TEA_KETTLE_REST,
  TEA_KETTLE_SCALE,
} from "./tea-table-setting";

const art = (name: string) => `/art/agriculture/tea/${name}.png`;

export function TeaPackingScene({ packed, onPack }: { packed: boolean; onPack: () => void }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(
      () => setReady(true),
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 2000,
    );
    return () => clearTimeout(timer);
  }, []);
  return (
    <g className={packed ? "tea-packing-scene is-packed" : "tea-packing-scene"}>
      {/* The rack rises behind the shrubs and table, which share one entrance transform. */}
      <g className="tea-pack-rack" data-layer="packing-rack" pointerEvents="none">
        <image
          href={art("hanging-rack-reference")}
          x={470}
          y={610}
          width={420}
          height={430}
          preserveAspectRatio="none"
        />
      </g>
      <TeaTableSetting entering />
      <g className="tea-pack-tray" data-layer="packing-tray">
        <image
          href={art("tray")}
          x={-15}
          y={810}
          width={890}
          height={840}
          preserveAspectRatio="none"
          pointerEvents="none"
        />
        <image
          href={art("packing-leaves-reference")}
          x={122}
          y={1020}
          width={550}
          height={440}
          preserveAspectRatio="none"
          pointerEvents="none"
        />
      </g>
      {packed && (
        <g className="tea-cup-enter" pointerEvents="none">
          <g transform={TEA_POUR_TRANSFORM}>
            <g
              transform={`translate(${TEA_KETTLE_REST.x} ${TEA_KETTLE_REST.y}) scale(${TEA_KETTLE_SCALE})`}
              data-layer="kettle-back"
            >
              <TeaKettle />
            </g>
            <TeaCup />
          </g>
        </g>
      )}
      <g className="tea-pack-ball-arrival">
        <g className="tea-pack-ball-position" transform="translate(623 1190)">
          <g
            role="button"
            aria-label="绑扎茶包"
            aria-describedby="tea-key-help"
            aria-disabled={!ready || packed}
            tabIndex={ready && !packed ? 0 : -1}
            className="tea-pack-ball"
            data-packed={packed}
            onClick={() => {
              if (ready && !packed) onPack();
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                if (ready && !packed) onPack();
              }
            }}
          >
            <g className={packed ? "tea-pack-ball-art is-packed" : "tea-pack-ball-art"}>
              {/* Keep both matched sprites loaded so the binding change never flashes blank. */}
              <image
                href={art("packing-ball-unbound")}
                x={-150}
                y={-150}
                width={300}
                height={300}
                opacity={packed ? 0 : 1}
                data-tea-state="unbound"
              />
              <image
                href={art("packing-ball-bound")}
                x={-150}
                y={-150}
                width={300}
                height={300}
                opacity={packed ? 1 : 0}
                data-tea-state="bound"
              />
            </g>
          </g>
          <FarmTapGuide x={105} y={85} visible={ready && !packed} />
        </g>
      </g>
      {packed && (
        <g className="tea-cup-enter" pointerEvents="none">
          <g transform={TEA_POUR_TRANSFORM}>
            <TeaCup front />
          </g>
        </g>
      )}
      <TeaTableForeground entering />
    </g>
  );
}
