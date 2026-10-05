import { useId } from "react";
import { OriginSprite } from "./origin-art";
import type { OriginGesture, OriginGestureLayout } from "./use-origin-gesture";

export const LYCHEE_PEEL_LAYOUT: OriginGestureLayout = {
  start: { x: 620, y: 1260 },
  target: { x: 730, y: 1260 },
  radius: { x: 0, y: 0 },
  phaseDelay: 700,
  completionDelay: 3900,
};
const art = (name: string) => `/art/agriculture/lychee/${name}.png`;

function PeelShell({ side }: { side: "left" | "right" }) {
  // Ignore transparent sprite padding without distorting the thin curved skin.
  return (
    <svg
      x={side === "left" ? -80 : -4}
      y={-79}
      width={side === "left" ? 88 : 80}
      height={158}
      viewBox={side === "left" ? "284 78 636 1105" : "418 61 586 1133"}
      pointerEvents="none"
    >
      <image href={art(`peel-${side}-v3`)} width={1254} height={1254} />
    </svg>
  );
}
export function LycheeBackdrop() {
  return (
    <image
      href={art("orchard")}
      width={862}
      height={1824}
      preserveAspectRatio="none"
      pointerEvents="none"
      data-layer="lychee-backdrop"
    />
  );
}

export function LycheeWorktable({ backdrop = true }: { backdrop?: boolean }) {
  return (
    <>
      {backdrop && <LycheeBackdrop />}
      {/* Render shrubs behind the table, but start their rise after the tabletop settles. */}
      <g className="lychee-landscape-rise" pointerEvents="none">
        <image
          href="/art/agriculture/tea/packing-shrubs.png"
          y={-370}
          width={862}
          height={1800}
          preserveAspectRatio="none"
          data-layer="packing-shrubs"
        />
      </g>
      <g className="lychee-table-rise" pointerEvents="none">
        <image
          data-layer="lychee-worktable"
          href={art("peel-table-v2")}
          width={862}
          height={1824}
          preserveAspectRatio="none"
        />
      </g>
    </>
  );
}
export function LycheePeelSetting({
  gesture,
  backdrop = true,
}: {
  gesture: OriginGesture;
  backdrop?: boolean;
}) {
  return (
    <>
      <LycheeWorktable backdrop={backdrop} />
      <LycheePeelScene gesture={gesture} />
    </>
  );
}
export function LycheePeelScene({ gesture: g }: { gesture: OriginGesture }) {
  const shadow = useId();
  const { x, y } = LYCHEE_PEEL_LAYOUT.start;
  const peel = Math.max(0, Math.min(1, (g.position.x - x) / (LYCHEE_PEEL_LAYOUT.target.x - x)));
  const opened = Math.min(1, peel / 0.35);
  const fleshInTray = g.phase >= 1;
  return (
    <g data-testid="lychee-peel-scene" data-exiting={fleshInTray}>
      <defs>
        <filter id={shadow} x="-30%" y="-150%" width="160%" height="400%">
          <feGaussianBlur stdDeviation={6} />
        </filter>
      </defs>
      <g className="lychee-tray-slide" pointerEvents="none">
        <g className="lychee-tray-exit">
          <ellipse
            cx={505}
            cy={1000}
            rx={285}
            ry={30}
            fill="#814516"
            opacity={0.19}
            filter={`url(#${shadow})`}
          />
          <image
            href="/art/agriculture/tea/tray.png"
            x={195}
            y={680}
            width={630}
            height={410}
            preserveAspectRatio="none"
            data-layer="peel-basket"
          />
        </g>
      </g>
      <g className="lychee-pile-slide" pointerEvents="none">
        <g className="lychee-pile-exit">
          <ellipse
            cx={223}
            cy={1200}
            rx={174}
            ry={30}
            fill="#814516"
            opacity={0.24}
            filter={`url(#${shadow})`}
          />
          <image
            href={art("peel-pile")}
            x={35}
            y={900}
            width={400}
            height={400}
            data-layer="passive-lychee-pile"
          />
        </g>
      </g>
      <g className="lychee-active-slide">
        <g className="lychee-flesh-exit">
          <ellipse
            cx={fleshInTray ? 513 : x - 14}
            cy={fleshInTray ? 944 : y + 78}
            rx={fleshInTray ? 41 : 70}
            ry={fleshInTray ? 10 : 15}
            fill="#814516"
            opacity={g.accepted && !fleshInTray ? 0.12 : 0.24}
            filter={`url(#${shadow})`}
            pointerEvents="none"
            className="lychee-contact-shadow"
          />
          <g
            transform={`translate(${fleshInTray ? 520 : x} ${fleshInTray ? 875 : y}) scale(${fleshInTray ? 0.7 : 1})`}
            className="origin-flesh-travel"
            pointerEvents="none"
            opacity={opened}
          >
            <image href={art("peel-flesh-v2")} x={-83} y={-93.5} width={166} height={187} />
          </g>
          {/* Intact fruit dissolves only once the torn, curved peel pieces start to separate. */}
          <image
            href={art("peel-fruit")}
            x={x - 93.5}
            y={y - 93.5}
            width={187}
            height={187}
            opacity={1 - opened}
            pointerEvents="none"
          />
          <g
            pointerEvents="none"
            opacity={g.accepted ? 0 : opened * 0.18}
            filter={`url(#${shadow})`}
          >
            <ellipse cx={x - peel * 55 - 40} cy={y + 89} rx={36} ry={8.5} fill="#814516" />
            <ellipse cx={g.position.x + 35} cy={y + 89} rx={36} ry={8.5} fill="#814516" />
          </g>
          <g
            transform={`translate(${x - peel * 55} ${y + peel * 30})`}
            pointerEvents="none"
            opacity={opened}
          >
            <g className={g.accepted ? "lychee-shell-discard-left" : undefined}>
              <g transform={`rotate(${-peel * 28})`}>
                <PeelShell side="left" />
              </g>
            </g>
          </g>
          <g
            role="button"
            aria-label="向外剥开果壳"
            aria-describedby="origin-key-help"
            tabIndex={g.busy ? -1 : 0}
            className="origin-object origin-peel"
            transform={`translate(${g.position.x} ${y + peel * 30})`}
            {...g.handlers}
          >
            {/* The entire visible fruit accepts the drag, including its left half on touch screens. */}
            <ellipse rx={102} ry={98} fill="transparent" pointerEvents="all" />
            <g opacity={opened}>
              <g className={g.accepted ? "lychee-shell-discard-right" : undefined}>
                <g transform={`rotate(${peel * 28})`}>
                  <PeelShell side="right" />
                </g>
              </g>
            </g>
          </g>
          {g.accepted && g.phase === 0 && (
            <g transform={`translate(${x} ${y})`} pointerEvents="none">
              {/* Seed starts at the flesh centre, emerges first, then arcs out of the scene. */}
              <g className="origin-seed-out lychee-seed-from-flesh">
                <OriginSprite name="lychee-seed" x={-16} y={-22} width={32} height={44} />
              </g>
            </g>
          )}
        </g>
      </g>
    </g>
  );
}
