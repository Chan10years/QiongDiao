"use client";

import { useState } from "react";

type Point = { x: number; y: number };

/** Keep mounted so both pickup and release have a real opacity transition. */
export function FarmDragGuide({ from, to, visible }: { from: Point; to: Point; visible: boolean }) {
  const [last, setLast] = useState({ from, to });
  if (
    visible &&
    (last.from.x !== from.x || last.from.y !== from.y || last.to.x !== to.x || last.to.y !== to.y)
  ) {
    setLast({ from, to });
  }
  // Freeze the last held path while fading out, even if the object snaps home.
  if (!visible) ({ from, to } = last);
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy);
  const ux = length ? dx / length : 0;
  const uy = length ? dy / length : 1;
  const inset = Math.min(65, length * 0.18);
  const start = { x: from.x + ux * inset, y: from.y + uy * inset };
  const end = { x: to.x - ux * 20, y: to.y - uy * 20 };
  const bend = Math.min(70, length * 0.16);
  const control = { x: (start.x + end.x) / 2 - uy * bend, y: (start.y + end.y) / 2 + ux * bend };
  const angle = (Math.atan2(end.y - control.y, end.x - control.x) * 180) / Math.PI;
  return (
    <g
      className="farm-drag-guide"
      data-visible={visible && length > 55}
      pointerEvents="none"
      aria-hidden="true"
    >
      <path
        className="farm-drag-guide-line"
        d={`M${start.x} ${start.y}Q${control.x} ${control.y} ${end.x} ${end.y}`}
      />
      <path
        className="farm-drag-guide-arrow"
        d="m-28 -18 28 18-28 18"
        transform={`translate(${end.x} ${end.y}) rotate(${angle})`}
      />
      <ellipse className="farm-drag-guide-target" cx={to.x} cy={to.y} rx={35} ry={19} />
    </g>
  );
}
